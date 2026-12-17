# Tasks: Make the Next Release Reach Its Consumers

**Input:** `specs/007-release-readiness/plan.md`, and the scenarios (S) and criteria (SC) in `spec.md`.

**Stop here once this file is written.** Implementation starts only after the owner approves `plan.md` and
these tasks, and the Status line in `plan.md` records it.

Tests come first: each check is seen to fail before the fix that makes it pass. `[P]` marks tasks that touch
different files and can be done in any order.

## Phase 1 — Prepare

- [x] **T001** Run `npm run verify`; it must exit 0. Pack the three packages as they are now, to compare with
  later (SC-006).

## Phase 2 — The checks, test first

- [x] **T002** Write `scripts/test-check-release.js` with one failing case per rule in both tables of the plan,
  and these passing cases: correct repository, new version, unchanged published version. Cover a half-finished
  release, where one package is published and two are not (FR-009, S5).
- [x] **T003** Run it without `scripts/check-release.js`, and record that every case fails.
  *Result:* All 37 cases failed without the script.
- [x] **T004** Write `scripts/check-release.js` until every case passes (FR-002, FR-003, FR-005, FR-007; S3, S4,
  S7).
  *Result:* All 37 cases pass (39 after T026).
- [x] **T005** Run the check on the repository before any fix. It must fail for the marketing pin, the missing
  marketing command, the versions in `CONSUMING.md` and every documented `npx tfrc-verify` (SC-005). Record
  the output here.
  *Result:* 13 problems on the repository as it was: marketing named foundation 1.0.0 (expected 1.2.2); marketing had no
  `tfrc-verify` command; `CONSUMING.md` named 1.0.1 twice; and nine lines in six files ran the tool through
  `npx`.

## Phase 3 — Packages

- [x] **T006** Foundation: help text and comments in `packages/foundation/bin/tfrc-verify.js`, version 1.2.3 in
  `packages/foundation/package.json` (FR-007). Confirm that the diff of the tool changes no logic.
  *Result:* Only comments and help text differ.
- [x] **T007** Marketing: add `packages/marketing/bin/tfrc-verify.js`. In `packages/marketing/package.json` add
  `bin`, add it to `files`, and pin foundation 1.2.3. **Keep version 1.1.0 for now** (FR-001, FR-006).
- [x] **T008** Run `node scripts/check-release.js --published` against the real npm. It must fail and name
  marketing (SC-005, S4).
  *Result:* It failed with "@tfrc/marketing 1.1.0 is already on npm, but these files changed since" and named both files.
- [x] **T009** Raise marketing to 1.2.0. Raise product to 1.2.5 and pin foundation 1.2.3 in
  `packages/product/package.json`. Run T008's command again; it must pass.
  *Result:* It passed: all three versions are new.

## Phase 4 — Guides

- [x] **T010** `CONSUMING.md`: install commands without a version for npm, pnpm and Yarn, and the
  `verify:design` script with its CI step (FR-004, FR-007, S6).
- [x] **T011 [P]** `CONSUMERS.md`, `README.md`, `ARCHITECTURE.md`, and the README of each package where it
  names the command or a version.
- [x] **T012 [P]** `CONTRIBUTING.md`: a foundation release raises both dialects, and
  `check-release.js --published` runs before tagging.
- [x] **T013** `node scripts/check-release.js` must now pass.

## Phase 5 — Wiring and records

- [x] **T014** Add the check and its test to `package.json` (`verify`) and `.github/workflows/ci.yml`. Add the
  check with `--published` and the full Git history to the `verify` job of `.github/workflows/publish.yml`.
- [x] **T015** Write `decisions/0012`, and link to it from `0009`.
- [x] **T016** `CHANGELOG.md` (1.3.8), with what marketing consumers may notice (FR-008, S10). Update `STATE.md`.

## Phase 6 — Prove the outcome

- [x] **T017** Pack the new packages. Install each dialect with npm, pnpm, Yarn 1 and Yarn 4, as a single project
  and in a workspace. Each must contain foundation 1.2.3 and run `verify:design` (SC-001, SC-003, S1, S8).
  *Yarn 4 is downloaded to the scratch folder for this, outside the repository.*
  *Result:* All 16 installs worked (Yarn 1.22 and 4.19). Those needed an override to find the packed files, so the
  guide's own commands were also run against a registry on this machine, without one: each dialect brought
  foundation 1.2.3 by itself and passed the check, with all four package managers.
- [x] **T018** Repeat the fake registry test with every documented command. None may run the fake package, also
  with a cache that already holds it (SC-004, S9).
  *Result:* The fake package never ran and was never asked for, with a clean and a filled npm cache. As a control, plain
  `npx tfrc-verify` did run it.
- [x] **T019** Show a page with a layered body margin in the built-in browser, with the published and the new
  packages, for both dialects. The margin must lose before and win after (SC-002, S2).
  *Result:* Published: margin `0px`. New: the consumer's `40px`. Same in both dialects.
- [x] **T020** Compare the computed styles of every component, published against new, for both dialects. Only
  differences caused by the corrected reset are allowed (SC-006).
  *Result:* No difference in 43,575 values for marketing and 92,856 for product. The component stylesheets are also
  identical to the ones before this change.
- [x] **T021** Compare what the changelog announces with what T019 and T020 showed (S10).
  *Result:* Page margin, `box-sizing`, focus outline (with a real Tab press) and the reduced-motion rule behave as
  announced. Font smoothing and text size adjustment moved in the same block and were not measured.

## Phase 7 — Close out

- [x] **T022** Run `npm run verify`, and walk through all ten scenarios in `spec.md`.
- [x] **T023** Run `/speckit-converge` and resolve what it finds.
  *Result:* two small gaps, T026 and T027, both closed. A second look found nothing more.
- [x] **T024** Set the Status line in `spec.md` to implemented, with the date, and run
  `node scripts/check-process.js`.

## After the merge — owner

- [x] **T025** Tag the release, then confirm on npm that all three new versions are there and that both dialects
  name foundation 1.2.3.
  *Result:* the owner released v1.3.8 on 2026-12-17, and npm has all three versions. Installed from npm with npm
  and Yarn 1, both dialects bring foundation 1.2.3 and the self-check passes. On the day of the release pnpm
  still installed 1.1.0 unless the version was named, because it avoids very new packages. `CONSUMING.md` now says
  so. T017 missed it, because the local registry gave the packages an old date.

## Order

Phases in sequence. T007 leaves the version alone on purpose, so that T008 can show the check stopping the exact
mistake it exists for. T011 and T012 can run beside T010.

## Phase 8: Convergence

- [x] T026 Let `scripts/check-release.js` accept an older version in a table row of `CONSUMERS.md`, which records
  what a consumer uses, with a passing and a failing case in `scripts/test-check-release.js`, per FR-005 (partial)
- [x] T027 Remove `npx` from the comments in `.github/workflows/ci.yml` and
  `scripts/fixtures/consumer-no-manifest/src/page.css`, per FR-007 (partial)
