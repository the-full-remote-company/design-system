# Tasks: Release 1 — Verification False-Positive Fix & Tool Discoverability

**Input:** `specs/003-release-1-mixed-dialect-and-bin/plan.md`

No token or component changes in this release. Phase 1 (Contract) and Phase 2 (Foundation) from
the standard template are not applicable; tasks begin at the equivalent of Phase 3 — the actual
source changes — following the same contract-first spirit: the new fixture that must PASS is
written before the code change that makes it pass, confirming the bug exists; the fixture that must
FAIL is written alongside, confirming the detection still works.

---

## Phase 1 — Prove the bug (write fixtures first)

- [x] **T001** Create `scripts/fixtures/consumer-dialect-mention-only/` with:
  - `package.json` — exact pin `"@tfrc/product": "1.1.1"`, no `@tfrc/marketing` dep
  - `.dependency-cruiser.cjs` — contains `to: { path: "^@tfrc/marketing" }` (string pattern, not import)
  - `src/app.ts` — contains `// never import @tfrc/marketing` (comment, not import)

- [x] **T002** Create `scripts/fixtures/consumer-dialect-cdn/` with:
  - `package.json` — exact pin `"@tfrc/product": "1.1.1"`, no `@tfrc/marketing` dep
  - `index.html` — contains `<link href="https://cdn.jsdelivr.net/npm/@tfrc/marketing@1.1.0/src/index.css">`

- [x] **T003** Add both fixtures to `scripts/test-verify-consumer.js`:
  - `consumer-dialect-mention-only`: `expectExit: 0`, `forbidCodes: ["MIXED_DIALECT"]`
  - `consumer-dialect-cdn`: `expectExit: 1`, `expectCodes: ["MIXED_DIALECT"]`

- [x] **T004** Run `node scripts/test-verify-consumer.js` and confirm:
  - `consumer-dialect-mention-only` **FAILS** (exit 1, unexpected MIXED_DIALECT) — proves the bug
  - `consumer-dialect-cdn` **PASSES** — the CDN pattern already fires (bare string test hits it)
  - All pre-existing cases still pass

## Phase 2 — Fix DS-3 (tfrc-verify)

- [x] **T005** In `packages/foundation/bin/tfrc-verify.js`, define a new constant
  `MARKETING_IMPORT_CTX` (a `RegExp`) above the source-scan loop. It matches
  `@tfrc/marketing` only in genuine import/require/CDN contexts:
  - `\bfrom\s+['"]@tfrc\/marketing` — ES named/default import or re-export
  - `\bimport\s+['"]@tfrc\/marketing` — bare ES import
  - `(?:require|import)\s*\(\s*['"]@tfrc\/marketing` — CJS require or dynamic import
  - `@import\s+(?:url\s*\(\s*)?['"]@tfrc\/marketing` — CSS @import (with or without url())
  - `\burl\s*\(\s*['"]@tfrc\/marketing` — CSS url() reference
  - `https?:\/\/[^\s'"]*@tfrc\/marketing` — CDN or https URL

- [x] **T006** Replace the bare-string detection on the existing line
  `if (/@tfrc\/marketing/.test(line))` with `if (MARKETING_IMPORT_CTX.test(line))`.
  The product-side detection (`/@tfrc\/product/.test(line)`) is unchanged.

- [x] **T007** Run `node scripts/test-verify-consumer.js` and confirm ALL cases pass,
  including `consumer-dialect-mention-only` (now exit 0) and the unchanged
  `consumer-mixed-dialect` (still exit 1 with MIXED_DIALECT).

## Phase 3 — DS-4 exports entry

- [x] **T008 [P]** In `packages/foundation/package.json`, add to the `"exports"` object:
  ```json
  "./bin/tfrc-verify": "./bin/tfrc-verify.js"
  ```

## Phase 4 — Version bumps

- [x] **T009** Bump `packages/foundation/package.json` `"version"` from `1.1.0` to `1.1.1`.

- [x] **T010** In `packages/product/package.json`:
  - Bump `"version"` from `1.1.0` to `1.1.1`
  - Update `"dependencies"."@tfrc/foundation"` from `"1.0.0"` to `"1.1.1"`

## Phase 5 — Verification

- [x] **T011** Run `node scripts/check-contract.js` → must exit 0.

- [x] **T012** Run `node scripts/lint-boundaries.js` → must exit 0.

- [x] **T013** Run `node scripts/test-verify-consumer.js` → must exit 0, all cases pass.

## Phase 6 — Close out

- [x] **T014** Add a Release 1 entry to `CHANGELOG.md` (patch, no visual changes).

- [x] **T015** Update `STATE.md`: bump `@tfrc/foundation` to `1.1.1`, `@tfrc/product` to `1.1.1`;
  update `invoked_by_consumers_as` to note the exports entry; update `last_updated`.

## Parallel execution notes

T001, T002, T003 are independent and may be done in any order (they only add files).
T008 is marked [P] because it touches only `package.json` and is independent of the
source-scan fix. T009 and T010 are independent of T005–T007 but should come after the
test suite is green (T007) to avoid releasing under a version that isn't fully verified.

---

# Amendment 1 — Close the detection gaps (2026-12-16)

**Input:** `plan.md`, Amendment 1. Plan approved 2026-12-16.

## Phase 7 — Prove the gaps

- [x] **T016** Run the three repo checks and confirm each exits 0 before any change.
- [x] **T017 [P]** Create the 19 fixtures in `scripts/fixtures/dialect-forms/`, as listed
  in the plan's Fixtures table.
- [x] **T018** Add one case per fixture to `scripts/test-verify-consumer.js`. Do not edit
  any existing case.
- [x] **T019** Run the test against the unfixed tool. Confirm that exactly the 12 fixtures
  marked "yes" fail and the other seven pass, and record the output here (SC-005). If the
  result differs, stop and correct the plan.
  **Result, 2026-12-16:** exit 1, `12 expectations failed`. Failed: `css-url-unquoted`,
  `css-import-no-space`, `css-tilde`, `css-installed-path`, `link-installed-path`,
  `link-no-scheme`, `dynamic-template`, `dynamic-next-line`, `from-next-line`,
  `comment-disabled-import`, `comment-public-link`, `lint-message`. The other seven new
  cases and every existing case passed.

## Phase 8 — Fix

- [x] **T020** In `packages/foundation/bin/tfrc-verify.js`, add the character classifier
  (plan, step 1).
- [x] **T021** Replace `MARKETING_IMPORT_CTX` with the whole-file matcher (plan, step 2).
  Leave product detection and all other rules unchanged.
- [x] **T022** Run `node scripts/test-verify-consumer.js`. Every old and new case must pass
  (SC-004, SC-006).
- [x] **T023** Time the tool on a generated script of at least 1 MB and on a repeated
  `href=` input. Each must finish in under 1 second.
  **Result:** 0.14 s for a 1.2 MB script; 0.14 s for 20,000 repeated `href=`.

## Phase 9 — Close out

- [x] **T024** Bump foundation to 1.2.1. Bump product to 1.2.2 with an exact foundation
  pin of 1.2.1.
- [x] **T025** Update `scripts/fixtures/README.md` for the new group, including its claim
  that `consumer-clean` is the only compliant fixture.
- [x] **T026** Add the 1.3.4 entry to `CHANGELOG.md`. Update `STATE.md` with the new
  versions and the fact that npm still serves 1.1.0.
- [x] **T027** Run the three repo checks again; each must exit 0. Mark the spec amendment
  implemented. T017–T027 land in one commit, and only when the owner asks for it.

Tagging and publishing are not tasks here. They wait for the owner's R4 ruling.

**Order:** T016 → T017 → T018 → T019 → T020 → T021 → T022, then T023–T026 in any order,
then T027.
