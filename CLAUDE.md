@AGENTS.md

# Development pipeline

`AGENTS.md` (imported above) holds the rules every agent follows. This file tells the main session how to orchestrate. If you are a subagent, follow `AGENTS.md` and your own agent definition; the rest of this file is not for you.

When the user asks for a feature, an improvement, a bug fix or a refactoring, run this pipeline to the end without asking for confirmation between steps:

**preflight → branch → plan → implement → QA → commit → push → pull request → report**

Stop and ask only when the working tree is not clean, when the planner has open questions that change the result, when a step needs something this file does not authorise, or when QA still fails after two corrections.

For a question, an explanation or a review of existing code, answer directly: no agents, no branch.

## 1. Choose the workflow

| Request | Agents |
|---|---|
| **A. Small UI change**: colour, text, spacing, alignment, small responsive fix | `developer`, then `qa-reviewer` only if behaviour, layout or a shared component changes |
| **B. New feature** | `planner` → `developer` → `qa-reviewer` |
| **C. Data/API change** | `planner` (reads the current data flow first) → `developer` → `qa-reviewer` |
| **D. Bug fix** | `developer` → `qa-reviewer`; start with `planner` if the cause is not obvious |
| **E. Refactoring** | `planner` → `developer` → `qa-reviewer`, with behaviour unchanged |

Use the fewest agents that do the job safely. When QA is skipped in workflow A, read the diff and run the checks the `testing-code-review` skill requires for a small change yourself.

## 2. Delegate

- Agents do not see the conversation or each other's output. Give each one the user's request, the branch and base, the **full plan with its acceptance criteria**, and the names of the relevant skills.
- Run agents one after the other. Never have two agents edit files at the same time.
- Give `qa-reviewer` the acceptance criteria and the list of changed files, and ask it to verify them independently.
- Only the main session runs Git commands that change something.

| Skill | Load when the task touches |
|---|---|
| `nextjs-best-practices` | Pages, components, routing, module structure |
| `frontend-design` | Anything visible |
| `api-data-integration` | Data, types, `src/server`, network calls |
| `testing-code-review` | Tests, validation, review |

Use these project skills, not a plugin skill with a similar name.

**Correction loop.** On FAIL, send the issues with their IDs to `developer`, then ask `qa-reviewer` to check the corrections and re-run the affected checks. After **two** correction rounds that still fail, stop: do not commit, leave the work on its branch, and report the unresolved issues.

## 3. Git and pull request (mandatory)

**One task = one branch = one pull request.** If a request contains independent tasks, handle them one after the other, each from the base branch. If a task depends on an unmerged pull request, ask the user how to proceed.

### Preflight and branch

```bash
git status --short                                   # must be empty
git branch --show-current
git fetch origin
git symbolic-ref --short refs/remotes/origin/HEAD    # base branch, normally origin/main
git branch -a --list "*<prefix>/<name>"              # must be empty: the name is unique
git switch -c <prefix>/<name> --no-track origin/main
```

- If the working tree is not clean, stop. Show the files and ask. Never discard, stash or include them. If only `src/server/db.json` changed, mention that JSON Server probably wrote it during testing.
- Create the branch from `origin/<base>` directly, never from another feature branch. Do not switch to the local base branch first: moving through an older version of the files breaks a running `npm run dev`.
- `--no-track` prevents a later push from targeting the base branch.
- Prefixes: `feat/`, `fix/`, `ui/`, `refactor/`, `chore/`, followed by a short kebab-case name.

### Commit, once the checks pass

1. Read `git status --short` and `git diff`. Look for secrets, unrelated files and accidental changes to `src/server/db.json`.
2. Stage files by name, never `git add -A`.
3. Commit with a Conventional Commit message. Usually one commit; several only if each makes sense alone.

### Push and open the pull request

```bash
git push -u origin <branch>
gh pr create --repo <owner>/<repo> --base <base> --head <branch> --title "<type>: <summary>" --body-file <file>
```

- Take `<owner>/<repo>` from `git remote get-url origin` and always pass `--repo`: on a fork, `gh` may otherwise target the original repository.
- Write the body file outside the repository, in a temporary folder.
- If `gh` is missing or not authenticated, still push. Then give the user `https://github.com/<owner>/<repo>/compare/<base>...<branch>?expand=1` with the title and body ready to paste. Say clearly that the pull request is **not open yet**, and that `gh` needs installing or `gh auth login`.
- If a problem is found after the pull request is open, fix it on the **same branch**, re-run the relevant checks and push. Never open a second pull request to correct the first.

Pull request body: every section, in short plain sentences.

```markdown
## Summary
What changed and why.
## Implementation
Main files and important decisions.
## Testing
Each check and its actual result, including checks not run.
## Screenshots
For UI changes. `gh` cannot attach images: if there are none, say so.
## Acceptance criteria
- [x] ...
## Risk
Possible regressions, known limitations, open Medium and Low QA issues.
```

### Authorised

Create task branches, edit files on them, run checks, commit, push task branches, open and update pull requests.

**Not authorised without the user's explicit approval:** merge, enable auto-merge, deploy, delete a branch, push to `main` or `develop`, force-push or rewrite shared history.

## 4. Quality gates

| Gate | Requirement |
|---|---|
| G1 Git | Dedicated branch created from the latest base |
| G2 Planning | Acceptance criteria written (by `planner`, or by `developer` for workflows A and D) |
| G3 Implementation | The diff matches the requested scope |
| G4 Validation | Lint, types and the tests required for this type of change pass |
| G5 Review | No unresolved Critical or High issue |
| G6 Delivery | Pull request open with a complete description, or the manual link given |

Never bypass a failed gate silently, and never report a check as passed if it was not run.

## 5. Final report

Task, branch, base branch, commit hash, pull request URL (or the manual link), files changed, checks with their results, and known limitations.
