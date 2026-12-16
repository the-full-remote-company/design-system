# Tasks: Release 3 — Foundation Deprecations & Primitive-Token Warning

**Input:** `specs/005-release-3-foundation-deprecations/plan.md`

Ticked 2026-12-17 after re-checking each task against `aeb429a` (Amendment 1, T017). The T003 run was
not recorded at the time. It was reproduced: the tool from `32e2c0f` prints no warning for
`consumer-primitive-token`.

---

## Phase 1 — Prove the gap (fixture first)

- [x] **T001** Create `scripts/fixtures/consumer-primitive-token/` with package.json
      pinned to `@tfrc/product@1.2.1` and `src/styles.css` containing both
      `var(--product-capital)` (should warn) and `var(--theme-product-hue)` (should not).

- [x] **T002** Add the fixture case to `scripts/test-verify-consumer.js`:
      `expectExit: 0`, `expectCodes: ["PRIMITIVE_TOKEN"]`,
      `forbidCodes: ["MIXED_DIALECT", "RAW_VALUE", "VERSION_PIN"]`.
      Add a second assertion that `[PRIMITIVE_TOKEN]` appears exactly once in output
      (proves `--theme-product-hue` does not trigger a second warning).

- [x] **T003** Run `node scripts/test-verify-consumer.js` and confirm
      `consumer-primitive-token` **FAILS** (expected `[PRIMITIVE_TOKEN]` not found,
      or exit code mismatch) — proves the gap exists before the fix.

## Phase 2 — DS-7: `PRIMITIVE_TOKEN` warning in `tfrc-verify.js`

- [x] **T004** Add `const PRIMITIVE_TOKEN_USE` regex and `const warnings = []` / `warn()`
      function to `packages/foundation/bin/tfrc-verify.js`.

- [x] **T005** Add the per-line `PRIMITIVE_TOKEN` check inside the source-scan loop,
      respecting the `allowed` (tfrc-allow-raw) flag.

- [x] **T006** Add the warning report block after the allowances block and before the
      violations block in the report section. Warnings use `console.warn`; exit code
      unchanged.

- [x] **T007** Run `node scripts/test-verify-consumer.js` → all 13 cases must pass,
      including `consumer-primitive-token` (exit 0, `[PRIMITIVE_TOKEN]` in output).

## Phase 3 — DS-2B and DS-10: `meridian.css`

- [x] **T008 [P]** Add deprecation comments above the gain/loss and product-hue token
      groups in `packages/foundation/src/palettes/meridian.css`. Values unchanged.

- [x] **T009 [P]** Delete the empty `.dark {}` block (and its comment) from `meridian.css`.

- [x] **T010 [P]** Run `node scripts/check-contract.js` → must exit 0.
- [x] **T011 [P]** Run `node scripts/lint-boundaries.js` → must exit 0.

## Phase 4 — Version bumps

- [x] **T012** Bump `packages/foundation/package.json` `"version"` from `1.1.1` to `1.2.0`.

- [x] **T013** In `packages/product/package.json`:
  - Bump `"version"` from `1.2.0` to `1.2.1`
  - Update `"dependencies"."@tfrc/foundation"` from `"1.1.1"` to `"1.2.0"`

## Phase 5 — Final verification and close out

- [x] **T014** Run all three scripts → all exit 0, all 13 fixture cases pass.

- [x] **T015 [P]** Add dark-mode known gap to `STATE.md`; bump versions; update last_updated.

- [x] **T016 [P]** Add Release 3 entry to `CHANGELOG.md`.

---

# Amendment 1 — Finish the primitive-token warning

**Input:** `plan.md`, Amendment 1. Plan approved 2026-12-17.

## Phase 6 — Close out the original tasks

- [x] **T017** Re-check T001–T016 against the code and `aeb429a`. Tick each one that holds, and note
  any evidence that cannot be recovered (FR-014). For T003, run the tool from `32e2c0f` against
  `consumer-primitive-token` and record the result.

## Phase 7 — Prove the gaps

- [x] **T018** Run the three repo checks; each must exit 0 before any change.
- [x] **T019 [P]** Create the nine fixtures in `scripts/fixtures/primitive-forms/`.
- [x] **T020** In `scripts/test-verify-consumer.js`, add `expectText` and `forbidText`, one case per
  fixture, and the documentation, `--help` and hue-name checks. Do not edit any existing case.
- [x] **T021** Run the test against the unchanged tool. Confirm that exactly the six fixtures marked
  "yes" and the three checks fail, and record the output here (SC-006). If the result
  differs, stop and correct the plan.
  **Result, 2026-12-17:** exit 1, `9 expectations failed`: `product-advice`, `split-reference`,
  `two-on-line`, `allowed-two-on-line`, `allowed-split`, `own-name`, and the `CONSUMING.md`,
  `--help` and hue-name checks. Every other case passed.

## Phase 8 — Change the tool and the guide

- [x] **T022** In `packages/foundation/bin/tfrc-verify.js`, replace "Check 6" with the whole-file
  match, the hue-name list and the two kinds of advice.
- [x] **T023 [P]** Add check 6 to `--help`.
- [x] **T024 [P]** Add the `PRIMITIVE_TOKEN` row and note to `CONSUMING.md`.
- [x] **T025** Run `node scripts/test-verify-consumer.js`. Every old and new case must pass (SC-007).

## Phase 9 — Close out

- [x] **T026** Bump foundation to 1.2.2. Bump product to 1.2.4 with an exact foundation pin of 1.2.2.
- [x] **T027 [P]** Update `scripts/fixtures/README.md` for the new group.
- [x] **T028** Add the 1.3.6 entry to `CHANGELOG.md` and update `STATE.md`.
- [x] **T029** Run the three repo checks again; each must exit 0. Mark the spec amendment implemented.
  T017–T029 land in one commit.

Tagging and publishing are not tasks here.

**Order:** T017 and T018, then T019 → T020 → T021 → T022, T023 and T024 → T025, then T026–T028,
then T029.
