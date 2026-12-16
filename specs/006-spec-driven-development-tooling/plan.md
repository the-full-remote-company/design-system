# Implementation Plan: Make the Spec-Driven Process Guided and Enforced

**Input:** `specs/006-spec-driven-development-tooling/spec.md` (approved 2026-12-17)
**Prerequisite:** `checklist.md` passed.
**Status:** Approved 2026-12-17 by the owner

## Technical Context

- **Packages touched:** none. No version changes, nothing to publish.
- **New tokens, reserved hues, runtime dependencies:** none.
- **External tool:** GitHub Spec Kit, `specify-cli`, pinned to release **1.5.1**. It generates files that
  are committed, so contributors and CI do not need it installed.

## Constitution Check *(Phase -1)*

- [x] **Simplicity (Article VII):** no package. One check script, one test script and one workflow. The
  optional Spec Kit extensions are not installed.
- [x] **Anti-abstraction (Article VIII):** Spec Kit's own commands are used as generated, with no wrapper.
- [x] **Contract and boundaries (Articles III, IV, VI):** no token, component or cross-package change.
- [x] **Reserved hues (Article V):** N/A.
- [x] **Text-auditable governance (Article II):** the process becomes a dependency-free script with an exit
  code, shipped with its test.
- [x] **Real input (Article IX):** the check reads the real repository. Its test builds small temporary Git
  repositories, the same exception already recorded for the consumer tool in `specs/002`.

**Constitution amendment: 1.0.1 → 1.0.2 (PATCH).** Article VII points to
`.specify/templates/plan-template.md` for the "no future-proofing" gate. That file moves (see Design 1),
so the path changes. No rule changes. The ADR and an updated Sync Impact Report come with it, as the
constitution requires.

## Research

Tried on throwaway copies of this repository, with the installed 1.5.1 development build:

| Question | Finding | Decision |
|---|---|---|
| What does the installer change? | Adds nine commands and helper scripts. Leaves the constitution alone. Overwrites the four templates | Move ours first |
| Can our templates survive a refresh? | Yes. `.specify/templates/overrides/` was untouched, and Spec Kit's resolver picked ours for all four | Use overrides |
| Do the commands stop for approval? | No, only for open questions or unticked checklists. Spec Kit's separate terminal workflow does, but before the tasks exist | State the stops in `AGENTS.md`, record them in our templates, check them in CI |
| Do the commands create branches? | No. A separate Git extension does | Keep it a written rule. One command does not justify an extension |
| Where does the quality checklist go? | `checklists/requirements.md`, not `checklist.md` | New specs use the new place. The check accepts both |
| Can the check use today's status lines? | Yes, for the amendments to 003 and 005 | Keep the wording, and fix its form in the templates |

## Design

### 1. Guided commands and templates (FR-001, FR-002, FR-003)

1. Move our four templates to `.specify/templates/overrides/`.
2. Run the pinned release for Claude Code:
   `uvx --from specify-cli==1.5.1 specify init --here --force --non-interactive --integration claude --script sh`
3. Commit what it generates, unedited. Upstream copies of the templates then sit in
   `.specify/templates/`, and ours take priority.
4. Add `.claude/settings.local.json` to `.gitignore`. Spec Kit already ignores its own local state.
5. Update our templates:
   - Spec and plan: a fixed status form, `Draft` → `Approved YYYY-MM-DD by <name>` → adding
     `Implemented YYYY-MM-DD`.
   - Tasks: a last task, "Run `/speckit-converge` and resolve what it finds", and the form
     `**Open:** <reason>` for a task that cannot be finished yet.
   - Command names in the current `/speckit-plan` style.

### 2. Rules (FR-004, FR-005, FR-012)

`AGENTS.md` gets one section that replaces "Building a new feature?":

| Step | Command | Required |
|---|---|---|
| Specification and quality checklist | `/speckit-specify` | yes |
| Clarification | `/speckit-clarify` | optional |
| **Stop: the owner approves the specification** | | **yes** |
| Plan | `/speckit-plan` | yes |
| Tasks | `/speckit-tasks` | yes |
| Consistency analysis | `/speckit-analyze` | optional |
| **Stop: the owner approves the plan and tasks** | | **yes** |
| Implementation | `/speckit-implement` | yes |
| Comparison of the result with the specification | `/speckit-converge` | yes |
| Proposed change, reviewed and merged by the owner | | yes |

It also says:
- Only the owner's own words in the conversation or the pull request count as approval. A decision about
  *what* to do does not approve a plan for *how*.
- One branch per specification, named after its folder, cut from the current `master`.
- An amendment is a numbered `Amendment N` section in all three documents, with its own status. It
  follows the same stops, on a branch with the specification's name.
- Pull requests target `master` and use a merge commit. Stacked pull requests are avoided.
- A small fix may carry `Spec-Exempt: <reason>` in its commit message.

`CONTRIBUTING.md`, `.specify/README.md`, `README.md` and `STATE.md` are brought into line. The README of
`.specify/` gets the refresh instructions.

### 3. The process check (FR-006 to FR-010)

`scripts/check-process.js` compares the working tree with the point where the branch left `master`. It
uses only Node and Git.

**What needs a specification:** any change under `packages/`, except `README.md` files. `CONTRACT.md`
counts, because it is the token contract.

**What is checked:** each scope that changed. A scope is a specification's original text, or one of its
amendments.

| Recorded stage | Must hold |
|---|---|
| Draft | nothing more |
| Approved | dated approval, quality checklist complete, no open question |
| Implemented, or any change to shipped packages | all of the above, plus a plan with a dated approval, and every task ticked or marked `**Open:**` with a reason |

- If shipped packages changed, at least one scope must have changed with them and be complete.
- `Spec-Exempt: <reason>` in a commit lifts the specification requirement and is always printed. An empty
  reason fails. It does not excuse a changed specification from its own stage.
- The original scopes of 001–005 are skipped when they already exist on `master`. Their amendments are not.
- Each failure names the specification, what is missing and what to do.

`scripts/test-check-process.js` builds temporary repositories and proves one failure per reason, plus
these passes: complete, documentation only, exempt, draft only, task open with a reason, and a
grandfathered specification.

**Where it runs:** a new workflow, `process.yml`, on pull requests and on pushes to `master`, with the job
name `spec-process`. It is separate from `ci.yml` so that the required check has one unambiguous result.
The test script joins `npm run verify` and `ci.yml`.

### Prototype evidence

The check replayed this repository's history (updated with the results of the finished script):

| Change | Result | Reason given |
|---|---|---|
| Release 1 | fails | no approval in the spec or plan, no separate checklist |
| Release 2 | fails | the same, and 26 unfinished tasks |
| Release 3 | fails | the same, and 16 unfinished tasks |
| PR #1 (003 amendment) | passes | |
| PR #3 (004 amendment) | fails | no recorded approval in the spec amendment or its plan, no checklist |
| PR #4 (005 amendment) | passes | |

PR #3 is a correct failure. The owner decided to remove the components, but the specification and plan
were never put forward for approval before the work was done. That is why the rules above say that a
decision is not a plan approval.

### 4. Main branch settings (FR-011), done by the owner

On GitHub, under Settings → Rules → Rulesets → **Default**:

1. Keep "Restrict deletions" and "Block force pushes".
2. Turn on **Require a pull request before merging**, with **0** required approvals. GitHub does not let
   people approve their own pull requests, so 1 would block a sole maintainer. Allow only merge commits.
3. Turn on **Require status checks to pass**, and add `contract-and-boundaries` and `spec-process`. The
   second can be chosen only after it has run once.
4. Bypass list: remove it, or change each entry to **For pull requests only**. Direct pushes are then
   refused for everyone, and an emergency merge still leaves a pull request behind.

### 5. Decision record and cleanup (FR-012, FR-013)

- `decisions/0011`: Spec Kit's generated tooling replaces the hand-written setup of 0006, with CI
  enforcement. `0006` is marked as superseded in that part and linked forward.
- `specs/004` original tasks: re-check each against `32e2c0f` and tick those that hold.
- `specs/002` T027: add `**Open:**` with its existing reason.

## Files

```
.claude/skills/speckit-*/                  ← generated, 9 commands
.specify/scripts, integrations, workflows  ← generated
.specify/templates/overrides/              ← our four templates, moved and updated
.specify/memory/constitution.md            ← 1.0.2, path only
.specify/README.md                         ← setup, refresh, steps
AGENTS.md, CONTRIBUTING.md, README.md      ← the steps, stops, branches, exemption
scripts/check-process.js                   ← new
scripts/test-check-process.js              ← new
.github/workflows/process.yml              ← new
.github/workflows/ci.yml, package.json     ← run the new test
decisions/0011-*.md, decisions/0006-*.md   ← new record, forward link
specs/002, specs/004 tasks.md              ← cleanup
STATE.md, CHANGELOG.md                     ← 1.3.7, no package changes
```

## Limits

- The stops depend on the assistant following `AGENTS.md`. CI catches a missing record, not a false one.
- A pull request can edit the check itself. The owner's review is the safeguard.
- Scenarios 3 and 4 cannot be tested by a script. The contrast work (Release 4) is their first real use.

## Complexity Tracking

| Choice | Why | Simpler option rejected because |
|---|---|---|
| About 20 generated files in the repository | Commands must work from a fresh copy | Installing per person means some people lack them |
| A script that parses documents | Article II requires a check | A pull request template only asks |

## Ready for tasks

- [x] Constitution Check complete
- [x] Design concrete enough to derive tasks
