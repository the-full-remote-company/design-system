# Tasks: Release 2 — Product Component Improvements & Token Housekeeping

**Input:** `specs/004-release-2-product-components/plan.md`

Tasks are ordered contract-first. Independent tasks are marked `[P]`.

*Ticked on 2026-12-17 (specs/006 FR-013), not while the work was done. Each task was re-checked
against the release commit `32e2c0f`, where the three checks were run again and passed. T004 and
T009 were done then and withdrawn later by Amendment 1. T015 to T020 were checked as text. The
pnpm and yarn commands from T015 were not run.*

---

## Phase 1 — tokens.css additions

- [x] **T001** Add DS-1 overlay tokens to `packages/product/src/tokens.css` (product-only section).
- [x] **T002 [P]** Add DS-2A `--product-*` hue tokens to `packages/product/src/tokens.css`.
- [x] **T003 [P]** Add DS-5 dimension tokens to `packages/product/src/tokens.css`.
- [x] **T004 [P]** Add DS-6 `--color-scrim` token to `packages/product/src/tokens.css`.
- [x] **T005** Run `node scripts/check-contract.js` → must exit 0 (new tokens are product-only;
      contract requires the same 24 tokens as before).

## Phase 2 — components.css changes

- [x] **T006** DS-1: replace `color: #fff` in `.balance` with `color: var(--color-accent-fg)`.
- [x] **T007** DS-5: replace all twelve dimension/spacing literals with their tokens per plan.md's
      replacement table. Leave the exclusions unchanged.
- [x] **T008** DS-6: change `.field input {` to `.field input, .field select, .field textarea {`.
      Keep `.field input.num` selector unchanged.
- [x] **T009** DS-6: add `.table` and `.dialog` components inside `@layer components`.
- [x] **T010** Verify: `grep -nE '#[0-9a-fA-F]{3,8}\b|rgba?\(|oklch\(' packages/product/src/components.css`
      returns no results.
- [x] **T011** Run `node scripts/lint-boundaries.js` → must exit 0.

## Phase 3 — DS-4 shim

- [x] **T012 [P]** Create `packages/product/bin/tfrc-verify.js` with the shim content.
- [x] **T013 [P]** Add `"bin": { "tfrc-verify": "bin/tfrc-verify.js" }` to `packages/product/package.json`.
- [x] **T014 [P]** Add `"bin"` to the `"files"` array in `packages/product/package.json`.

## Phase 4 — Documentation

- [x] **T015 [P]** `CONSUMING.md`: update the "Verify your repo" section with per-package-manager
      invocations (DS-4 docs).
- [x] **T016 [P]** `CONSUMING.md`: add a `## Fonts` section (DS-9).
- [x] **T017 [P]** `CONSUMING.md`: update the cascade layers section to `@layer theme, base,
      components, app, utilities;` with `app` layer explanation and updated Tailwind v4 guidance (DS-10).
- [x] **T018 [P]** `CONSUMERS.md`: add a "Component promotion decisions" section recording the
      four finance-manager candidates and their outcomes (DS-6).
- [x] **T019 [P]** `packages/product/README.md`: replace `~23 components` with `11 component families`.
- [x] **T020 [P]** `packages/product/package.json`: update description string to match README.

## Phase 5 — Version bump and final verification

- [x] **T021** Bump `packages/product/package.json` `"version"` from `1.1.1` to `1.2.0`.
- [x] **T022** Run `node scripts/check-contract.js` → exit 0.
- [x] **T023** Run `node scripts/lint-boundaries.js` → exit 0.
- [x] **T024** Run `node scripts/test-verify-consumer.js` → exit 0, all 12 cases pass.

## Phase 6 — Close out

- [x] **T025** Add Release 2 entry to `CHANGELOG.md`.
- [x] **T026** Update `STATE.md`: bump `@tfrc/product` to `1.2.0`; update last_updated.

---

# Amendment 1 — Withdraw the table and dialog components (2026-12-16)

- [x] **T027** Delete the Table and Dialog blocks from `components.css`, and `--color-scrim` from
  `tokens.css`.
- [x] **T028** Confirm the diff of `packages/product/src` contains deletions only, and that no
  reference to the removed names remains in shipped files or `CONSUMING.md`.
- [x] **T029 [P]** Update the count and list in `README.md` and `package.json` to nine families.
- [x] **T030 [P]** Update `CONSUMING.md` and the promotion record in `CONSUMERS.md`.
- [x] **T031** Bump product to 1.2.3. Update `CHANGELOG.md` (1.3.5) and `STATE.md`.
- [x] **T032** Run the three repo checks; each must exit 0.
