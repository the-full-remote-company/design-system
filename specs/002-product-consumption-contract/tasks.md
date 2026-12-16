# Tasks: Product Consumption Contract

**Input:** `specs/002-product-consumption-contract/plan.md`; `spec.md` for
acceptance scenarios.
**Completed:** 2026-08-08 (all tasks except T017–T019, which need network
access and a business credential — see Not done).

Contract-first ordering per Article III: the check that proves a rule is
enforceable comes before the thing that satisfies it.

## Phase 1 — Repair the spec's own record

- [x] **T001** Write `checklist.md`, which `spec.md` already claimed
      existed and had passed, and record its two borderline items instead
      of suppressing them
- [x] **T002** Correct the false "run and passing as of 2026-08-05" claim
      in `spec.md`, leaving a visible correction note rather than
      overwriting it silently
- [x] **T003** Write `plan.md` with the Constitution Check gated, including
      the Article IX exception in Complexity Tracking

## Phase 2 — Rename (decisions/0008.md)

- [x] **T004** `git mv packages/web packages/marketing`,
      `git mv packages/app packages/product`
- [x] **T005** Replace `@tfrc/web` → `@tfrc/marketing` and `@tfrc/app` →
      `@tfrc/product` across all *live* files; leave `decisions/0001`–`0007`
      and `specs/001` as written (`AGENTS.md` rule 7) and forward-link
      `0001` and `0007` to `0008`
- [x] **T006** Re-point `scripts/check-contract.js` and
      `scripts/lint-boundaries.js` at the real new paths, and make the
      boundary lint also match the pre-rename names so a stale import
      reports as a boundary violation
- [x] **T007** Confirm both scripts still pass against the real shipped
      `tokens.css` files (Article IX)
- [x] **T008** Amend the constitution to 1.0.1 with a Sync Impact Report;
      Articles I, V, VI, VII renamed, Article II clarified. Update
      `.specify/templates/plan-template.md`

## Phase 3 — Make the packages consumable (FR-001, FR-002, FR-010)

- [x] **T009** Drop `"private": true` from all three packages; add
      `license`, `repository`, `homepage`, `bugs`, `files`, `exports`,
      `publishConfig`
- [x] **T010** Add `LICENSE` (MIT) at the repo root
- [x] **T011** Add `.github/workflows/publish.yml`, tag-triggered, running
      the contract and boundary checks *before* publishing (Article III),
      publishing `foundation` first since the dialects depend on an exact
      version of it

## Phase 4 — Consumer-side enforcement (FR-006, FR-007, FR-008)

- [x] **T012** Write the deliberately-broken fixtures in
      `scripts/fixtures/`, one per rule, plus one compliant consumer —
      **before** the checker, so the checker is written against known-bad
      input rather than validated against its own assumptions
- [x] **T013** Write `scripts/test-verify-consumer.js` asserting the exact
      exit code and violation codes for each fixture, and confirm it FAILS
      while no checker exists
- [x] **T014** Implement `packages/foundation/bin/tfrc-verify.js`; wire it
      as the `tfrc-verify` bin of `@tfrc/foundation`
- [x] **T015** Confirm `scripts/test-verify-consumer.js` now PASSES,
      including that the `tfrc-allow-raw` allowance is printed and counted
      rather than silently accepted
- [x] **T016** Add both to CI (`.github/workflows/ci.yml`), plus a smoke
      test of the bin itself so a crash surfaces here and not in a product
      repo via `npx`

## Phase 5 — Adoption surface (FR-009, SC-001)

- [x] **T017** Write `CONSUMING.md` — the dialect table, install and import
      snippets for both dialects, every violation code with its fix, the
      four unbreakable rules, and what to do when a token is missing
- [x] **T018** Write `CONSUMERS.md` — the consumer register, with both
      imminent products listed as "expected, not yet started" and the
      native client recorded as having no path yet
- [x] **T019** Point the checker's failure output at `CONSUMING.md`

## Phase 6 — Close out

- [x] **T020** Update `ARCHITECTURE.md` and `README.md` to state, in those
      words, that the two dialects are not two projects — the root cause
      `decisions/0007.md` identified and never got around to fixing
- [x] **T021** Update `AGENTS.md` and `CONTRIBUTING.md` for the new names,
      the consumer boundary, and the new script
- [x] **T022** Update `STATE.md` and `CHANGELOG.md` in the same commit
      (`AGENTS.md` rule 8)
- [x] **T023** Write `decisions/0008.md` and `decisions/0009.md`
- [x] **T024** Re-run all three scripts; grep the whole repo for surviving
      `@tfrc/web` / `@tfrc/app` / `packages/web` / `packages/app`
      references and confirm every survivor is an intentional historical one

## Not done — needs something this session cannot provide

Listed so the next reader knows these are pending, not overlooked. T026
and T028 are now done, though both took more attempts than planned — see
each task's own note for what actually happened. T027 needs a human
action this session cannot supply.

- [x] **T025** Verify the `@tfrc` npm scope is available. Checked
      2026-08-08 against the public registry: `@tfrc/foundation`,
      `@tfrc/marketing`, `@tfrc/product` all 404, and
      `registry.npmjs.org/-/org/tfrc/package` returns "Scope not found" —
      the scope itself, not just those three names, is unclaimed. See
      `STATE.md`'s `resolved_risks`. **Correction (2026-08-31):** the
      original caveat here — "claimed automatically on first publish" — is
      wrong for `@tfrc` specifically. Per npm's own docs, a scope is
      granted when you register a user or organization of that exact name;
      it is not squatted by whoever publishes into it first. `@tfrc` is
      unusable until an npm organization literally named `tfrc` is
      created — see T026. Re-verify availability immediately before
      creating it if significant time has passed.
- [x] **T026** Done 2026-08-30. The `tfrc` npm org was created, 2FA
      enabled, a granular `NPM_TOKEN` scoped to `@tfrc` (Read and write,
      under Packages and scopes — not Organizations access, which does not
      grant publish rights) added as a repository secret, and `v1.2.0`
      tagged and pushed. The `publish` GitHub Actions run for that tag
      completed successfully; `@tfrc/foundation`, `@tfrc/marketing` and
      `@tfrc/product` are all live at `1.0.0` on the public registry.
      FR-001 is now proven, not just implemented — a consumer really can
      `npm install @tfrc/product@1.0.0` today. **Caveat that produced the
      1.2.1 patch release below:** the tag was cut from commit `2ea2ea9`,
      before the documentation and fixture-coverage corrections in this
      same file landed, so `@tfrc/product@1.0.0`'s published description
      permanently carries the "~40 components" claim this session
      corrected. See `CHANGELOG.md`'s `1.2.1` entry — a new consumer
      should prefer `1.0.1` once it publishes.
      **Second caveat, from actually running 1.2.1's publish:**
      `foundation` and `marketing` reached `1.0.1` cleanly, but
      `@tfrc/product`'s own npmjs.com "Publishing access" setting was on
      "Require two-factor authentication and disallow tokens" — the
      strict mode `T028` describes enabling *after* migrating to OIDC —
      which rejected the automation token outright. Worse, once that
      setting was corrected, GitHub's "Re-run failed jobs" re-runs the
      *entire* `publish` job from its first step, so every retry re-hit
      `foundation`'s now-already-published version before ever reaching
      `product` again. `publish.yml` had no way to skip an
      already-published version, so this was unrecoverable without either
      a version bump or a workflow fix. `CHANGELOG.md`'s `1.2.2` entry
      fixes the workflow itself (skip-if-already-published, per step) so
      this can't recur. Lesson for T028: don't set "disallow tokens" on
      any package before its trusted publisher is actually configured and
      verified working, or the same lockout happens for OIDC instead of
      recovering from it.
- [ ] **T027** Prove SC-001 the only way it can be proven — have someone
      who has not read this repo build a styled page from `CONSUMING.md`
      alone. Until then, SC-001 is asserted, not measured.
      **Open:** needs a person from outside this project.
- [x] **T028** Done 2026-08-31. Migrated off the long-lived `NPM_TOKEN` to
      npm's trusted publishing (OIDC), following the plan below with two
      real deviations along the way — recorded because the plan as
      written was incomplete on two points that only surfaced by actually
      running it, not from re-reading the docs harder:
      1. Bumped `.github/workflows/publish.yml`'s `node-version` to
         `22.14.0`. **This alone was insufficient** — Node's `node-version`
         input controls only the Node binary, not the npm CLI it bundles,
         and `22.14.0` still ships npm `10.9.2`, which predates OIDC
         entirely. Confirmed the hard way: with `NPM_TOKEN` deleted,
         `v1.2.4`'s publish failed with `ENEEDAUTH` *before any registry
         write was attempted* — npm 10.x never even tried OIDC. Fixed by
         adding an explicit npm upgrade step. First attempt at that step,
         `npm install -g npm@latest`, itself failed with `EBADENGINE` on
         `v1.2.5` — current `npm@latest` (`12.0.2`) requires Node
         `>=22.22.2`, newer than the Node version pinned for OIDC's
         *minimum*. Two independent version constraints, wrongly treated
         as one. Fixed in `v1.2.6` by pinning `npm@11.5.1` exactly — the
         documented OIDC minimum — after checking its own `engines` field
         (`^20.17.0 || >=22.9.0`) against the pinned Node version first,
         rather than assuming compatibility again.
      2. Configured a trusted publisher (GitHub Actions, organization
         `the-full-remote-company`, repo `design-system`, workflow
         `publish.yml`) for all three packages on npmjs.com.
      3. `permissions: id-token: write` was already present.
      4. **Proven, not assumed:** `v1.2.3` published `1.0.2` successfully
         with a trusted publisher configured *and* `NODE_AUTH_TOKEN` still
         wired as a fallback — genuinely ambiguous evidence, since
         `--provenance` signs a Sigstore attestation using GitHub's OIDC
         identity regardless of which credential actually authenticated
         the registry write. Unambiguous proof required the fallback
         removed entirely: `NPM_TOKEN` was deleted from GitHub ahead of
         `v1.2.4`, and after the two npm-version failures above,
         `v1.2.6` published `1.0.3` successfully with **no token existing
         anywhere** — confirmed against the registry directly, not just
         CI's exit code.
      5. Set "Require two-factor authentication and disallow tokens" on
         all three packages' Publishing access — done only after step 4's
         proof, deliberately, per the lesson recorded under T026: setting
         this before OIDC is confirmed working is what caused that
         incident's lockout in the first place.
      6. Revoked the `NPM_TOKEN` value on npmjs.com directly, not just the
         GitHub secret — deleting the GitHub secret only stops the
         workflow from *reading* it; the token itself remains a valid,
         separately-revocable credential until revoked at npm's end.
      7. Updated `decisions/0009.md`'s Consequences (dated addendum, not a
         rewrite — `AGENTS.md` rule 7) and `STATE.md`'s `publishing`
         block. `publish.yml` itself was also cleaned up: the now-dead
         `NODE_AUTH_TOKEN` env var was removed from all three publish
         steps, since leaving it wired would misleadingly imply a token
         fallback still exists when Publishing access now disallows one
         outright.
      Full narrative, including the exact failing log lines: `CHANGELOG.md`'s
      `1.2.3`–`1.2.7` entries. Rationale unchanged from the original plan:
      a long-lived write token to a public scope is a standing
      credential-exposure risk for as long as it exists; OIDC issues a
      short-lived, workflow-scoped credential per run instead.

## Verification against spec.md

| Scenario | Status |
|---|---|
| S1 — marketing consumer builds a page from documented names only | `CONSUMING.md` provides the path and packages are installable (T026 done); the page itself is unproven until T027 |
| S2 — product consumer gets the product dialect + finance identity, not the corporate one | Covered by `CONSUMING.md` and enforced by `MIXED_DIALECT` |
| S3 — pinned version unaffected by later changes | Enforced by `VERSION_PIN`; exact-version deps |
| S4 — a release states whether it breaks | `CHANGELOG.md` convention + tag-triggered publish |
| S5 — mixed dialects reported as an error in the consumer's own CI | ✅ proven by `consumer-mixed-dialect` fixture |
| S6 — "who is using this, on what version?" answerable in one place | `CONSUMERS.md` |

**SC-003 is fully met and demonstrated:** every rule in FR-006–FR-008 has a
fixture that makes it fail, asserted in CI. **SC-001, SC-002 and SC-004 are
implemented and now installable, but not yet observed** — packages exist
on the registry as of T026, but no consumer repo exists yet to prove SC-001
(`CONSUMING.md` alone gets someone to a styled page). That observation is
T027, the only item in this file still blocked on something this session
cannot do.
