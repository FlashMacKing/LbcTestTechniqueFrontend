# Shared project rules

Rules for every agent working in this repository. Detailed guidance lives in `.claude/skills/`; the delegation and Git procedure live in `CLAUDE.md`.

These facts describe the project when this file was written. If the code disagrees, trust the code and report the difference.

## Project

A messaging interface for leboncoin users: list conversations, read one, send messages, on mobile and desktop. The requirements are at the end of `README.md`, the wireframes in `sketches/`.

- Next.js 15 with the **Pages Router**, React 19, TypeScript in strict mode
- In French (default, at `/`) and in English (at `/en`), with the i18n routing of Next.js and no library
- Tailwind CSS 4, configured in `src/styles/globals.css`; no UI library
- Data from the mock REST API (JSON Server) by default, or from Supabase (PostgreSQL) when its two settings exist, for the online version. Supabase is called with `fetch`, without its library
- Jest and Testing Library, Playwright and axe in real browsers. ESLint; no Prettier
- npm, Node 22 (`.nvmrc`)

## Commands

| Purpose | Command |
|---|---|
| App, port 3000 | `npm run dev` |
| Mock API, port 3005 | `npm run start-server` |
| Tests, lint, types, build | `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` |
| Browser and accessibility tests, after a build | `npm run test:e2e` |

How and when to run the checks is described in the `testing-code-review` skill.

## File organisation

| Path | Content |
|---|---|
| `src/pages/` | Routes only: load data, pick the state, compose components |
| `src/pages/api/` | Routes the browser calls to write: check the request and the owner, then call the `data` functions. `session.ts` keeps the person chosen on the welcome page, `live-updates.ts` sends what changes (Server-Sent Events) |
| `src/features/<feature>/domain/` | Types and pure business rules, in plain TypeScript |
| `src/features/<feature>/data/` | API calls and response checks. `sendMessage` and `openConversation` run in the browser, the others on the server |
| `src/features/<feature>/components/` | The feature's components |
| `src/shared/` | Code used by several features: `api.ts` (API client, server only), `apiRoute.ts` (request checks and error answers of `pages/api`), `browserApi.ts` (POST from the browser to `pages/api`), `writeFailure.ts` (reasons a write can fail), `comfort.ts` (comfort choices: cookie and `<html>` attributes), `search.ts` (search by name), `date.ts` (dates in the language of the page, such as “hier”), `validation.ts` (response checks), `pageResponse.ts` (headers, status and redirection of personal pages), `pageProps.ts` (props read by `_app.tsx`), `liveUpdates.ts` and `useLiveProps.ts` (real time in the browser), `changeSignal.ts` (real time on the server), `useIsMounted.ts` (late answers), `ui/` (reusable presentational components) |
| `src/shared/i18n/` | `fr.ts` and `en.ts` (every text of the interface), `translations.ts` (both together), `locales.ts` (list of languages, addresses, cookie), `LocaleContext.tsx` (`useTranslations`, `useLocale`) |
| `src/assets/fonts/` | Nunito Sans and Atkinson Hyperlegible Next, with their licences. Loaded in `_app.tsx`, never from another site |
| `src/styles/` | `globals.css`: Tailwind import, design tokens, base styles |
| `e2e/` | Browser tests (`*.e2e.ts`), with their own mock API in memory. Never imported by the app |
| `src/server/` | Mock API data and configuration; never imported by the app |
| `supabase/` | Tables (`schema.sql`) and sample data (CSV) of the online version |
| `docs/`, `dist/`, `index.html` | API contract, screenshots of the README (`docs/screenshots/`) and generated Swagger UI. Do not edit `dist/` |

## Import rules

- Features: `conversations`, `messages`, `users`. Every file goes in `domain`, `data` or `components` (hooks in `components`). Create a folder only when a file goes in it.
- `domain` imports only `domain`, `shared/date` and `shared/i18n/locales`: no React, Next.js or `fetch`. `data` may use `domain` and `shared`. `components` may use `domain` and `shared`, never `data`, `fetch` or the API clients (`api.ts`, `apiRoute.ts`, `browserApi.ts`, `changeSignal.ts` in `src/shared`).
- `shared/ui` follows the same rule as `components`: no `fetch`, no API client.
- `shared` never imports a feature. Features never import each other; pages combine them. Only tests in `src/__tests__/` import pages.
- Relative imports inside a feature, `@/` everywhere else. No barrel `index.ts`: it can pull server code into the browser bundle.
- ESLint enforces which layer and feature may import which. Import style, barrels, and indirect forms such as `window.fetch` or `import('react')` are checked in review. A new feature needs its zone and its name in `.eslintrc`.

## Conventions

- Components and their files: `PascalCase`. Functions, hooks (`useX`) and utilities: `camelCase`. Folders and routes: `kebab-case`.
- Style in `src`: two spaces, single quotes, no semicolons. Follow the file you are editing.
- TypeScript: no `any`, no `@ts-ignore`; reuse the types in each feature's `domain`; `import type` for types.
- Components: one purpose each; small props; presentation separate from data access.
- Data: components never call `fetch` directly; API calls live in the feature's `data` folder; handle loading, empty, error and success.
- Logged-in user: `readLoggedUser(req.cookies)` in a page, `readExpectedUser` in an API route. Without one, a page redirects to `/welcome`. This is a choice, not an authentication.
- Real time: a page that returns `liveUpdatesPath` receives its changed props by itself, through `_app.tsx`.
- Texts: never written in a component. Add them to `fr.ts` and `en.ts`, then read them with `useTranslations()`. Domain functions that write a date receive the `locale`. API routes return no text to display.
- Styling: Tailwind utilities, mobile first, colours from the `@theme` tokens. Reuse `src/shared/ui` before writing a new component.
- Layout: from `md`, the list on the left and the detail on the right (`ConversationsLayout`, through each page's `getLayout`); below, one screen at a time.
- Tests: `__tests__/<Name>.spec.ts(x)` next to the code. Changed behaviour comes with a test.

## Security

- The Supabase key gives access to everything: read it only in `src/shared/api.ts`.
- No secret, credential or user `token` in the browser, the logs or a commit.
- Validate user input and API responses. Never render user content as HTML.

## Git

- One task = one branch = one pull request.
- Never commit to or push to `main` or `develop`. Never merge, deploy, delete a branch or rewrite shared history.
- Never discard, stash or commit changes the user made.
- Conventional Commits: `feat:`, `fix:`, `ui:`, `refactor:`, `chore:`.

## Scope

- Read existing code before creating anything, and reuse it.
- Change only what the task needs: no unrelated refactoring, renaming or formatting.
- Add a dependency only with a justification in the plan and the pull request.
- Report results truthfully: a check that was not run is "not run", never "passed".
