# Tasks: Make the Spec-Driven Process Guided and Enforced

**Input:** `plan.md`. Plan approved 2026-12-17.

## Phase 1 — Prepare

- [x] **T001** Run `npm run verify`; it must exit 0.
- [x] **T002** Move the four templates to `.specify/templates/overrides/` with `git mv`.

## Phase 2 — Guided commands

- [x] **T003** Run the pinned Spec Kit release as given in the plan. Confirm that the constitution and
  the overrides are unchanged, and record the list of added files here.
  *Added: nine `speckit-*` commands, seven helper scripts, two workflow files, five templates, and
  `.gitignore`, `init-options.json`, `integration.json` and two manifests in `.specify/`.*
- [x] **T004** Read every generated file before committing it. Leave them unedited.
  *The scripts and templates match the v1.5.1 source, apart from command names that the installer
  fills in. The commands were read, and the scripts searched for network, push and delete calls: none.
  Four places where the commands differ from this repository are listed in `AGENTS.md`.*
- [x] **T005** Add `.claude/settings.local.json` to `.gitignore`.
- [x] **T006** Update our templates: status form, `**Open:**` form, convergence task, command names.
- [x] **T007** Confirm that Spec Kit's resolver returns our version of all four templates.

## Phase 3 — The check, test first

- [x] **T008** Write `scripts/test-check-process.js` with every failing and passing case in the plan.
- [x] **T009** Run it without the check in place, and record that it fails.
  *All 40 cases failed without the check.*
- [x] **T010** Write `scripts/check-process.js` until every case passes.
  *Replaying PR #4 showed that the check read a section after an amendment as part of it. Two cases
  were added, one of which failed first. 42 cases pass.*
- [x] **T011** Replay Releases 1–3 and PRs #1, #3 and #4. The results must match the plan's table; record
  them here (SC-003).
  *As in the plan, which now also lists the missing checklist in PR #3.*
- [x] **T012** Add `process.yml`. Add the test to `ci.yml` and `npm run verify`.

## Phase 4 — Rules and records

- [x] **T013** Update `AGENTS.md` with the steps, stops, branches, amendments and exemption.
- [x] **T014 [P]** Bring `CONTRIBUTING.md`, `README.md` and `.specify/README.md` into line.
- [x] **T015** Write `decisions/0011` and link it from `0006`.
- [x] **T016** Amend the constitution to 1.0.2, with its Sync Impact Report.

## Phase 5 — Cleanup

- [x] **T017 [P]** Re-check and tick the original tasks in `specs/004` against `32e2c0f`. Note any evidence
  that cannot be recovered.
- [x] **T018 [P]** Mark `specs/002` T027 as `**Open:**` with its reason.
- [x] **T019** Update `STATE.md` and `CHANGELOG.md` (1.3.7, no package changes).

## Phase 6 — Verify

- [x] **T020** Search all guidance for statements that contradict the new setup (FR-012).
  *The only old paths left are in the history part of the Sync Impact Report.*
- [x] **T021** In a throwaway copy, refresh Spec Kit and confirm that the constitution and our templates do
  not change (SC-005).
  *Only the timestamp in `.specify/integrations/claude.manifest.json` changed.*
- [x] **T022** Confirm that nothing under `packages/` changed (SC-006), and run `npm run verify` and the
  process check on this branch.
- [x] **T023** Run `/speckit-converge` for this specification and resolve what it finds.
  *Its instructions were followed by hand, because the command was installed during the session.
  One finding: T025.*

## After the pull request has run its checks — owner

- [ ] **T024** Change the main branch settings as listed in the plan, then confirm that a direct push is
  refused (SC-004). **Open:** needs the owner, and the `spec-process` check must have run once first.

**Order:** phases in sequence. T013 to T016 describe what phases 2 and 3 built, so they follow them.

## Phase 7: Convergence

- [x] **T025** Bring `README.md` into line with `STATE.md` per FR-012 (contradicts). It said that the packages
  were not published, and listed old versions and component counts.
