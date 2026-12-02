# Implementation Plan: Release 3 — Foundation Deprecations & Primitive-Token Warning

**Input:** `specs/005-release-3-foundation-deprecations/spec.md`
**Prerequisite:** spec.md Review Checklist passed (inline).

## Technical Context

- **Package(s) touched:** `@tfrc/foundation` (meridian.css, tfrc-verify.js); `@tfrc/product`
  package.json (pin bump only — zero source changes in product).
- **New tokens required:** none.
- **New reserved-hue considerations:** none.

### Version numbers

| Package | Current | This release | Change |
|---|---|---|---|
| `@tfrc/foundation` | 1.1.1 | **1.2.0** | MINOR — DS-7 adds new tool behaviour |
| `@tfrc/product` | 1.2.0 | **1.2.1** | PATCH — pin bump to foundation 1.2.0 |

The briefing proposed foundation 1.1.0 for this release; corrected to 1.2.0 (1.1.x line is
already at 1.1.1). DS-7 is a MINOR bump because tfrc-verify gains a new check; the check exits 0
(non-breaking for consumers), but new output is produced that consumers will see. MINOR is
correct per semver: new, backward-compatible functionality.

## Constitution Check *(Phase -1)*

#### Simplicity Gate (Article VII)
- [x] No new package — all changes are inside `@tfrc/foundation`
- [x] No speculative additions — deprecation comments and a new warning rule both have
      immediate, concrete purpose

#### Anti-Abstraction Gate (Article VIII)
- [x] No new abstraction layer — deprecation comments in CSS; a new code path in a Node script
- [x] One semantic token per concept — no token changes

#### Contract Gate (Article III / IV)
- [x] `check-contract.js` unaffected — no token additions or removals from CONTRACT.md;
      the deprecation comment does not remove the token values from meridian.css
- [x] No raw color literals in component CSS — no component changes

#### Boundary Gate (Article VI)
- [x] `lint-boundaries.js` unaffected — no cross-import changes

#### Reserved Hue Gate (Article V)
- N/A — no color decisions in this release.

## Project Structure

```
packages/foundation/src/palettes/meridian.css  ← DS-2B deprecation comments; DS-10 .dark removal
packages/foundation/bin/tfrc-verify.js         ← DS-7 PRIMITIVE_TOKEN warning rule
packages/product/package.json                  ← pin bump to foundation 1.2.0; version bump
scripts/fixtures/consumer-primitive-token/     ← new DS-7 fixture
scripts/test-verify-consumer.js                ← new fixture case
STATE.md                                       ← dark mode known gap; versions updated
CHANGELOG.md                                   ← Release 3 entry
```

**Structure Decision:** all changes in `packages/foundation` and scripts. No new directories
except the fixture (standard pattern).

## Phase 0 — Research (pre-flight)

Pre-flight results (run before writing this plan):
- `node scripts/check-contract.js` → exit 0 ✓
- `node scripts/lint-boundaries.js` → exit 0 ✓
- `node scripts/test-verify-consumer.js` → exit 0, 12 cases pass ✓
- No existing fixture references `var(--ramp-*)` or `var(--product-*)` —
  DS-7 adds no warnings to any existing test case ✓

## Phase 1 — Design Artifacts

### DS-2B — Deprecation comments in `meridian.css`

Add this comment immediately before each deprecated token group (the four
gain/loss tokens and the six product tokens), keeping values unchanged:

```css
/* DEPRECATED in foundation 1.2.0, removed in 2.0.0 — owned by @tfrc/product.
   Use the definitions in packages/product/src/tokens.css instead. */
```

### DS-7 — `PRIMITIVE_TOKEN` warning rule in `tfrc-verify.js`

**New constant** (placed near the other regex constants):
```js
// Primitive palette tokens that consumers should never reference directly.
// Use a semantic token from CONTRACT.md instead. These become an error in 2.0.0.
const PRIMITIVE_TOKEN_USE = /var\(\s*--(ramp|product)-[a-zA-Z0-9_-]+/;
```

**New `warnings[]` array** (alongside `violations[]` and `allowances[]`):
```js
const warnings = [];
function warn(code, file, line, message) {
  warnings.push({ code, file, line, message });
}
```

**New check inside the per-line scan loop** (after the existing checks):
```js
/* --- Check 6: primitive token use (DS-7) --- */
if (PRIMITIVE_TOKEN_USE.test(line) && !allowed) {
  warn(
    "PRIMITIVE_TOKEN",
    rel,
    lineNo,
    `references a primitive palette token (${line.match(PRIMITIVE_TOKEN_USE)[0].trim()}…) — ` +
    `use a semantic token from CONTRACT.md instead. This becomes an error in @tfrc/foundation 2.0.0.`
  );
} else if (PRIMITIVE_TOKEN_USE.test(line) && allowed) {
  allowances.push({ rel, lineNo, value: line.match(PRIMITIVE_TOKEN_USE)[0].trim() });
}
```

**Warning report** (before the violations report, after the allowances report):
```js
if (warnings.length) {
  console.warn(`! ${warnings.length} warning${warnings.length === 1 ? "" : "s"} (exit code unchanged — becomes error in foundation 2.0.0):\n`);
  for (const w of warnings) {
    const loc = w.line ? `${w.file}:${w.line}` : w.file;
    console.warn(`  [${w.code}] ${loc}`);
    console.warn(`      ${w.message}`);
  }
  console.warn("");
}
```

Exit code: unchanged (warnings do not set exit code 1).

**Output format:** `[PRIMITIVE_TOKEN]` appears in stdout so the existing test-framework
string-search logic (`output.includes("[PRIMITIVE_TOKEN]")`) works without changes to
the test harness.

### DS-7 — New fixture

**`consumer-primitive-token`**: a product consumer with one primitive-token reference
and one theme-token reference. Must exit 0 (warning, not error); `[PRIMITIVE_TOKEN]`
must appear in output; `--theme-product-hue` reference must NOT produce a second warning.

- `package.json`: `"@tfrc/product": "1.2.1"` (exact pin)
- `src/styles.css`:
  ```css
  /* WRONG: direct palette token — tfrc-verify will warn */
  .accent-bar { background: var(--product-capital); }

  /* OK: theme token — public surface, no warning */
  .product-badge { color: var(--theme-product-hue); }
  ```

Test case: `expectExit: 0`, `expectCodes: ["PRIMITIVE_TOKEN"]`,
`forbidCodes: ["MIXED_DIALECT", "RAW_VALUE", "VERSION_PIN"]`.

A second assertion in the test verifies exactly one `[PRIMITIVE_TOKEN]` appears
(not two — the `--theme-product-hue` line must not trigger a second warning).

### DS-10 — Remove `.dark {}` placeholder from `meridian.css`

Delete lines 66–69:
```css
.dark {
  /* Ramps don't change in dark mode — only the semantic layer in each
     consuming package's tokens.css does. Nothing to override here. */
}
```

After deletion, `meridian.css` ends with the closing `}` of the `:root` block.

**STATE.md** — add to `known_gaps_for_v1.3` (renaming section to `known_gaps` or adding
a note in the existing section):
```
  - Dark semantic layer: planned, not scheduled. Placeholder .dark {} removed
    from meridian.css in foundation 1.2.0; a real dark mode requires overrides
    in each package's tokens.css — open an ADR before starting.
```

## Ready for `/speckit.tasks`

- [x] All Constitution Check boxes checked or N/A
- [x] Phase 1 artifacts are concrete enough to derive tasks from
