---
name: testing-code-review
description: Quality checks and review checklist for this repository - lint, type check, Jest and Testing Library, build, responsive and accessibility checks, security review and defect reporting. Use when writing tests, validating a change before a commit, or reviewing a diff.
---

# Testing and code review

## 1. Setup

If `node_modules` is missing, run `npm ci`. It installs the locked versions and does not change `package-lock.json`. Look in `package.json` for the tools that exist now; do not install others to run a check.

## 2. Commands

| Check | Command |
|---|---|
| Lint | `npm run lint` |
| Types | `npx --no-install tsc --noEmit --incremental false` |
| Related tests | `npx --no-install jest --findRelatedTests <changed files>` |
| All tests | `npm test` |
| Build | `npm run build` |
| E2E | Only if a `playwright.config.*` exists: `npx --no-install playwright test` |

**Types: known baseline.** Jest's type definitions are not installed, so test files report `Cannot find name 'describe' / 'it' / 'expect'` (TS2582, TS2304, TS2552). The check **passes** when nothing else is reported. Any other error fails it, in a test file too. Quote the baseline in the report; do not call it "no errors". `--incremental false` avoids leaving an untracked `tsconfig.tsbuildinfo`.

**Build: do not run it while `npm run dev` runs in the same folder.** Both write to `.next`, which breaks the running server. If port 3000 is in use, report the build as not run and why; the type check covers most of what it would find. The build ignores lint errors, so it never replaces `npm run lint`.

**CI** (`.github/workflows/test.yml`) runs only `npm test`. A green CI does not mean lint or types pass.

## 3. Which checks to run

| Change | Mandatory |
|---|---|
| Text, colour, spacing | Lint, types, related tests, look at the diff |
| Component or bug fix | Lint, types, all tests, responsive and accessibility if visible |
| New feature, data/API, refactoring | All of the above, plus the build when it can run safely |
| Dependencies or configuration | Lint, types, all tests, build |

## 4. Writing tests

- Place them in a `__tests__` folder next to the code, named `<Name>.spec.tsx` or `.spec.ts`. Never put them in `src/pages`: they would become routes.
- **Unit**: pure functions in `src/utils`, including edge cases.
- **Integration**: render the page or feature with Testing Library and replace only the network (`global.fetch = jest.fn()`, restored after each test). Cover success, empty, failure and retry.
- Query by role, label or text, as a user would. Use `findBy…` for asynchronous content.
- `@testing-library/user-event` and `jest-axe` are not installed. Use `fireEvent`, and check accessibility with role queries and by hand.
- Test behaviour, not implementation details or CSS class names. Avoid large snapshots.
- A bug fix comes with a test that fails without the fix.
- For a refactoring, the existing tests must pass unchanged. If the area has none, first write tests of its current behaviour.

## 5. Running the app to check it

The mock API writes to its data file, so run it from a temporary copy (Git Bash):

```bash
MOCK=$(mktemp -d) && cp -r src/server/. "$MOCK"
npx --no-install json-server --watch "$MOCK/db.json" --routes "$MOCK/routes.json" --middlewares "$MOCK/middleware/conversations.js" --port 3005
```

Start it and `npm run dev` in the background. If port 3000 or 3005 is already in use, the user's own servers are running: reuse them for reading, do not stop them, and do not send test writes to them. Stop what you started.

**Responsive**: 375, 768 and 1280 px, plus 320 px for overflow. Try long names, a very long word, an empty list and a long list.

**Accessibility**: keyboard only, visible focus, labels, heading order, contrast (4.5:1 for text), announced errors, 200% zoom.

**Failure**: stop the mock API and check that the interface explains the problem and recovers.

Without a browser, list these under "Not verified". Do not present reading the code as a visual check.

## 6. Review checklist

- **Requirement**: every acceptance criterion has evidence, and nothing was added that was not asked for.
- **Correctness**: empty, null, slow and failed cases; race conditions; effects cleaned up; stable list keys.
- **Regression**: callers of every changed function, type, prop and CSS class still work.
- **Security**: no secret or user `token` in the browser, props or logs; input validated; no `dangerouslySetInnerHTML`; safe URLs.
- **Maintainability**: no duplicate of existing code, no unused code, no abstraction with a single use, clear names.
- **Repository**: no stray `src/server/db.json`, `next-env.d.ts`, `package-lock.json` or generated file changes; no `console.log`; no `.only` or `.skip`; new dependencies justified in the plan.

## 7. Reporting a failure

Give the exact command, the relevant lines of output, the file and line, the steps to reproduce, and the expected and actual results. Check whether the failure also exists on the base branch before blaming the change, and rerun a flaky test once before calling it flaky. A check that was not run is reported as "not run", with the reason.
