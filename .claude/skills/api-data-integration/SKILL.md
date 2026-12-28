---
name: api-data-integration
description: How data is served and consumed in this repository - the JSON Server mock API, db.json, its real behaviour versus the swagger file, types, API client, validation, error handling and caching. Use when reading, creating, updating or deleting conversations, messages or users, or when touching src/server, domain types or any fetch call.
---

# API and data integration

## 1. Establish the current state

Do this before proposing or writing anything; the project may have moved on since this was written.

```bash
grep -rnE "fetch\(|axios|swr|react-query|getServerSideProps|getStaticProps|db\.json" src --include=*.ts --include=*.tsx
cat src/server/routes.json package.json
```

When this skill was written: `json-server` 0.17 is a dev dependency and serves `src/server/db.json` on port **3005** (`npm run start-server`), `docs/api-swagger.yaml` documents the contract, and the application reads the conversations and messages on the server, in `getServerSideProps`, through `getConversations`, `getMessages` and `getUsers` (`src/features/<feature>/data/`) and the API client `src/shared/api.ts`. The browser writes through the app's own routes in `src/pages/api`, and receives the changes from `src/pages/api/live-updates.ts`.

## 2. What the mock API really does

Verified by calling every route. The swagger file and the mock differ, and the code must work with the mock:

| Request | Real behaviour |
|---|---|
| `GET /conversations/:userId` | Conversations where the user is sender **or** recipient. Unknown user: `200 []`, not `404`. The middleware reads the live data and dates each conversation by its last message |
| `GET /conversation/:id` | **Always `200 []`.** The middleware intercepts it. Find the conversation in the user's list instead |
| `GET /messages/:conversationId` | Array of messages. Unknown conversation: `200 []` |
| `GET /user/:id` | An **array** of one user, not an object |
| `GET /users`, `GET /user/:id` | Include each user's `token` |
| `POST /messages/:conversationId` | `201` with the created object. **The URL id is not saved**: send `conversationId`, `authorId`, `timestamp` and `body`, or the message never appears. An empty body is accepted |
| `POST /conversations/:userId` | `201`, but only the fields sent are saved. Send the complete `Conversation` without `id`. |
| `PATCH /conversations/:id` | **`404`**: the date of the last message cannot be updated |
| `DELETE /message/:id`, `DELETE /conversation/:id` | **`404`**: these rewrites do not work for deletion |

- Timestamps are Unix **seconds**: `Math.floor(Date.now() / 1000)`, and `new Date(timestamp * 1000)` to display.
- Successful writes modify the tracked file `src/server/db.json`. Never include such changes in a commit by accident.
- If a feature cannot work because of one of these limits, say so in the plan and let the user choose. Do not quietly patch `src/server`.

### Supabase, for the online version

`usesSupabase()` in `src/shared/api.ts` is true when `SUPABASE_URL` or `SUPABASE_SECRET_KEY` is set. Only the `data` functions call it: both sources must return the same result.

- The tables are in `supabase/schema.sql`. Columns are in `snake_case`; the requests rename them with `alias:column`. Dates are text, read with `parseIsoDate`.
- The names of the people come from `users`, through the foreign keys. Their constraint names are part of the request.
- A list is limited to 1000 rows by default: ask for the most recent first.
- A refused duplicate conversation answers `409`. A message from someone outside the conversation answers `400`.
- One missing setting gives the error `missing-settings`, without a request.
- Tests never call the real Supabase: they replace `fetch`, and `playwright.config.ts` empties the two settings.

## 3. Data access layer

- Components never call `fetch` or import `data`. The page passes them data and actions as props.
- `src/shared/api.ts` is the **only** API client. It owns the base URL, JSON parsing, status checks, timeout and error type (`ApiError`). Extend it rather than calling `fetch` elsewhere. Add one typed function per use in `src/features/<feature>/data/`, such as `getConversations(userId)`. Do not write functions nobody calls yet.
- Write with `apiCreate(path, body)`: it returns the new id, and its `ApiError` says with `isUncertainWrite` whether the write may have been saved. Answer the browser with `sendWriteError`.
- Read a list with `apiGetList(path, parseRow)`: it drops and counts the malformed rows, and fails when none is valid.
- The base URL is `API_URL`, defaulting to `http://localhost:3005` (see `.env.example`). It is server-only: never prefix it with `NEXT_PUBLIC_`.
- Use native `fetch`. A data library needs a justification in the plan.
- Get the current user from the cookie of the request, with `readLoggedUser` or `readExpectedUser` (`src/features/users/data/loggedUser.ts`); never write the id by hand.
- Do not import `db.json` in the application: it would put all data, tokens included, in the bundle and bypass the API. Importing JSON is fine for static, public configuration.
- Supabase was added at the user's request. Never add another backend or database unless the user explicitly asks.

## 4. Types, validation and mapping

- The domain types (`Conversation`, `Message`, `User`) are the contract. Extend them only when the API really changes, and keep them in step with `db.json` and the swagger file.
- `response.json()` returns untrusted data. Check at the boundary that it has the expected shape (at least that it is an array with the fields you use) instead of trusting `as Message[]`.
- Put display logic, such as "the other participant's name", in a small pure function in the feature's `domain` folder, with a test. Do not store derived fields.
- Trim and validate user input before sending: reject empty messages and set a maximum length, because the mock does not.

## 5. Errors and loading

- `fetch` does not reject on HTTP errors: check `response.ok`.
- Distinguish "no data" (`200 []`), "server unavailable" (`503` or a network failure) and "invalid request" (`4xx`). The README says the servers sometimes crash, so failure is a normal case here.
- Offer a retry for failed reads. `apiGet` already tries again once, after a network failure or a `5xx`, within the same 3 seconds. Never retry a `POST`: it can create duplicates.
- When sending fails, keep the user's text. When the result is unknown, say so: never write that the message was not sent.
- Cancel or ignore outdated responses when the selected conversation changes (`AbortController`).
- Show loading, empty, error and success states (see `frontend-design`).

## 6. CRUD and caching

- After a write, update from the server's response or fetch again. With an optimistic update, restore the previous state on failure.
- Conversations and messages belong to one user and change often: do not generate them statically and do not put them in a shared cache. Call `preventCaching(res)` first in `getServerSideProps`: it also stops the client router from reusing the answer of a cancelled navigation.
- Sort explicitly by timestamp; do not rely on the API's order.

## 7. Security

- `token` must never reach the browser, the logs or the page props. If user data is needed, fetch it on the server and return only `id` and `nickname`.
- Encode values placed in URLs (`encodeURIComponent`), and check that ids are positive integers.
- Do not log message contents.
