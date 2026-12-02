# Tasks: Release 3 — Foundation Deprecations & Primitive-Token Warning

**Input:** `specs/005-release-3-foundation-deprecations/plan.md`

---

## Phase 1 — Prove the gap (fixture first)

- [ ] **T001** Create `scripts/fixtures/consumer-primitive-token/` with package.json
      pinned to `@tfrc/product@1.2.1` and `src/styles.css` containing both
      `var(--product-capital)` (should warn) and `var(--theme-product-hue)` (should not).

- [ ] **T002** Add the fixture case to `scripts/test-verify-consumer.js`:
      `expectExit: 0`, `expectCodes: ["PRIMITIVE_TOKEN"]`,
      `forbidCodes: ["MIXED_DIALECT", "RAW_VALUE", "VERSION_PIN"]`.
      Add a second assertion that `[PRIMITIVE_TOKEN]` appears exactly once in output
      (proves `--theme-product-hue` does not trigger a second warning).

- [ ] **T003** Run `node scripts/test-verify-consumer.js` and confirm
      `consumer-primitive-token` **FAILS** (expected `[PRIMITIVE_TOKEN]` not found,
      or exit code mismatch) — proves the gap exists before the fix.

## Phase 2 — DS-7: `PRIMITIVE_TOKEN` warning in `tfrc-verify.js`

- [ ] **T004** Add `const PRIMITIVE_TOKEN_USE` regex and `const warnings = []` / `warn()`
      function to `packages/foundation/bin/tfrc-verify.js`.

- [ ] **T005** Add the per-line `PRIMITIVE_TOKEN` check inside the source-scan loop,
      respecting the `allowed` (tfrc-allow-raw) flag.

- [ ] **T006** Add the warning report block after the allowances block and before the
      violations block in the report section. Warnings use `console.warn`; exit code
      unchanged.

- [ ] **T007** Run `node scripts/test-verify-consumer.js` → all 13 cases must pass,
      including `consumer-primitive-token` (exit 0, `[PRIMITIVE_TOKEN]` in output).

## Phase 3 — DS-2B and DS-10: `meridian.css`

- [ ] **T008 [P]** Add deprecation comments above the gain/loss and product-hue token
      groups in `packages/foundation/src/palettes/meridian.css`. Values unchanged.

- [ ] **T009 [P]** Delete the empty `.dark {}` block (and its comment) from `meridian.css`.

- [ ] **T010 [P]** Run `node scripts/check-contract.js` → must exit 0.
- [ ] **T011 [P]** Run `node scripts/lint-boundaries.js` → must exit 0.

## Phase 4 — Version bumps

- [ ] **T012** Bump `packages/foundation/package.json` `"version"` from `1.1.1` to `1.2.0`.

- [ ] **T013** In `packages/product/package.json`:
  - Bump `"version"` from `1.2.0` to `1.2.1`
  - Update `"dependencies"."@tfrc/foundation"` from `"1.1.1"` to `"1.2.0"`

## Phase 5 — Final verification and close out

- [ ] **T014** Run all three scripts → all exit 0, all 13 fixture cases pass.

- [ ] **T015 [P]** Add dark-mode known gap to `STATE.md`; bump versions; update last_updated.

- [ ] **T016 [P]** Add Release 3 entry to `CHANGELOG.md`.
