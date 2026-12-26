---
name: nextjs-best-practices
description: Next.js conventions for this repository - routing, pages and layouts, rendering strategy, server/client boundary, module structure, TypeScript, error handling and performance. Use when adding or changing a page, route, component, hook or module, or when planning a move to the App Router.
---

# Next.js best practices

## 1. Check which router applies first

```bash
node -p "require('next/package.json').version"
ls -d src/app src/pages app pages 2>/dev/null
```

When this skill was written the project used **Next.js 15.2, React 19 and the Pages Router** (`src/pages`), with no `src/app`. If that is still true, use section 2 and ignore section 3.

Do not create `src/app` as part of a feature. Moving to the App Router is a separate refactoring the user must ask for, and the `i18n` block in `next.config.js` does not work with it.

## 2. Pages Router (current)

| Need | Use |
|---|---|
| A page | `src/pages/<route>.tsx`, default export, `next/head` for title and description |
| A dynamic route | `src/pages/conversations/[id].tsx` |
| A shared layout | A component returned by the page's `getLayout(page, pageProps)`, which `_app.tsx` calls: React keeps it, with its scroll and focus, when another page returns the same one. `_app.tsx` itself only for what every page needs |
| Data that differs per request or user | `getServerSideProps` |
| Data known at build time | `getStaticProps`, with `revalidate` if it changes |
| Data after an interaction | A fetch from the client, through the data access layer |
| A server endpoint | `src/pages/api/<name>.ts`. Check the method and validate the input |

- Every `.ts`/`.tsx` file in `src/pages` becomes a route. Keep components, hooks and tests out of it.
- `'use client'`, Server Components, Server Actions, `loading.tsx` and `error.tsx` **do not exist here**. Every component is rendered on the server and hydrated in the browser.
- Whatever `getServerSideProps` or `getStaticProps` returns as props is visible in the page source. Return only the fields the page displays.
- Return `{ notFound: true }` for a missing resource. Use `404.tsx` and `500.tsx` for route-level errors, and an error boundary for rendering errors. An error boundary does not catch failed requests: handle those as state.
- Validate `router.query` values: they are `string | string[] | undefined`, and `undefined` on the first render of a statically optimised page.

## 3. App Router (only if `src/app` exists)

- Pages and layouts are Server Components by default. Put `'use client'` on the smallest component that needs state, effects, event handlers or browser APIs, and pass server-rendered content to it as `children`.
- `params`, `searchParams`, `cookies()` and `headers()` are asynchronous in Next.js 15: await them.
- `fetch` and `GET` Route Handlers are not cached by default in Next.js 15. State the caching you want explicitly.
- Use `loading.tsx` or `<Suspense>` for loading, `error.tsx` (a Client Component) for errors, and `not-found.tsx` for missing resources.
- Server Actions are public endpoints: validate the input and check permissions inside each one, then revalidate what changed. Use Route Handlers for external callers.
- Add `import 'server-only'` to modules that hold secrets.

## 4. Module structure

Folders and import rules: see "File organisation" and "Import rules" in `AGENTS.md`.

- A component used by one feature goes in that feature; move it to `src/shared` when a second feature needs it.
- Pages stay thin: get data, choose the state to show, compose components.
- Compose with `children` and small props rather than a component with many boolean options.
- Extract a hook when stateful logic is reused or makes a component hard to read, not by default.

## 5. TypeScript

- `strict` is on. No `any`, no `@ts-ignore`, no `as` to silence an error. Use `unknown` and narrow it for external data.
- Reuse and derive from the feature's domain types (`Message['id']`, `Pick`, `Omit`) instead of redeclaring shapes.
- Import types with `import type`.
- Describe exclusive states with a union, for example `{ status: 'error'; message: string } | { status: 'success'; data: Message[] }`, not several booleans.

## 6. Server/client security

- Only variables prefixed with `NEXT_PUBLIC_` reach the browser, and everyone can read them. Never put a secret in one.
- Never render user content with `dangerouslySetInnerHTML`.
- External links with `target="_blank"` keep `rel="noopener noreferrer"`.
- Before adding middleware, Server Actions or an App Router route, run `npm audit --omit=dev`: several Next.js advisories concern exactly those features. Report the result rather than upgrading inside a feature task.

## 7. Performance

- Render on the server what the user sees first, and avoid request waterfalls (`Promise.all` for independent requests).
- Use `next/image` with dimensions, `priority` only for the main image above the fold, and `next/link` for internal navigation.
- Load heavy, rarely used components with `next/dynamic`.
- Do not read `Date.now()`, `window` or a locale-dependent format during render if the server and browser can disagree: it causes hydration errors.
- Add `memo`, `useMemo` or `useCallback` only for a slowness you measured.
