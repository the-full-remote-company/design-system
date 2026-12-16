# Implementation Plan: Release 1 — Verification False-Positive Fix & Tool Discoverability

**Input:** `specs/003-release-1-mixed-dialect-and-bin/spec.md`
**Prerequisite:** spec.md Review Checklist passed (inline, no unresolved markers).

## Technical Context

- **Package(s) touched:** `@tfrc/foundation` (bin, package.json exports). `@tfrc/product` package.json
  receives a pin bump only — zero source changes.
- **New tokens required:** none — this release touches tooling and package metadata only.
- **New reserved-hue considerations:** none.

### Version numbers

The briefing proposed `foundation 1.0.1` / `product 1.1.1`. The repository's `STATE.md` records
`@tfrc/foundation` at `1.1.0`; a 1.0.x patch release is not possible on a superseded minor line.
Correct next versions:

| Package | Current | This release | Change |
|---|---|---|---|
| `@tfrc/foundation` | 1.1.0 | **1.1.1** | patch — bug fix + exports entry |
| `@tfrc/product` | 1.1.0 | **1.1.1** | patch — pin bump only |

`@tfrc/product`'s current pin of `@tfrc/foundation@1.0.0` has never been bumped to 1.1.0 (cascade
layers). The Release 1 pin bump brings it to 1.1.1, picking up both cascade layers (1.1.0) and
this fix (1.1.1) in one step. The cascade-layers change was classified MINOR/non-breaking when it
shipped (`decisions/0010.md`; `consumers: none_yet` at that time).

## Constitution Check *(Phase -1)*

#### Simplicity Gate (Article VII)
- [x] Stays within 3 top-level packages — no new package; changes are inside existing packages
- [x] No speculative tokens or components — zero tokens added

#### Anti-Abstraction Gate (Article VIII)
- [x] No new abstraction layer — this is a bug fix to an existing script and a metadata entry
- [x] Every concept has exactly one semantic token — unchanged

#### Contract Gate (Article III / IV)
- [x] `scripts/check-contract.js` passes before and after — no token changes
- [x] No raw color or magic-number literal introduced — no component CSS touched

#### Boundary Gate (Article VI)
- [x] `scripts/lint-boundaries.js` passes — no cross-import changes

#### Reserved Hue Gate (Article V)
- N/A — no color decisions in this release.

## Project Structure

```
packages/foundation/bin/tfrc-verify.js       ← DS-3: refined MIXED_DIALECT detection
packages/foundation/package.json             ← DS-3: version bump; DS-4: exports entry
packages/product/package.json                ← pin bump to foundation 1.1.1; version bump
scripts/fixtures/consumer-dialect-mention-only/  ← new: false-positive is now a pass
scripts/fixtures/consumer-dialect-cdn/           ← new: CDN link is a genuine violation
scripts/test-verify-consumer.js              ← new fixture cases added
CHANGELOG.md                                 ← Release 1 entry
STATE.md                                     ← version numbers updated
```

**Structure Decision:** all changes are within existing packages and scripts; no new directories at
the top level. `specs/003` is consumed per Article I — no product lives here.

## Phase 0 — Research (pre-flight)

Pre-flight results (run before writing this plan):
- `node scripts/check-contract.js` → exit 0 ✓
- `node scripts/lint-boundaries.js` → exit 0 ✓
- `node scripts/test-verify-consumer.js` → exit 0, all 10 expectations held ✓

No open technical questions.

## Phase 1 — Design Artifacts

### DS-3: `MARKETING_IMPORT_CTX` regex

Replace the unconditional bare-string test (`/@tfrc\/marketing/.test(line)`) with a
set of import-context patterns combined as a single regex. A line counts as a
marketing dialect reference only when `@tfrc/marketing` appears in one of these
positions:

| Context | Example |
|---|---|
| ES `from` / bare `import` | `import "@tfrc/marketing"` · `from "@tfrc/marketing"` |
| CJS `require` / dynamic `import()` | `require("@tfrc/marketing")` · `import("@tfrc/marketing")` |
| CSS `@import` (with or without `url()`) | `@import "@tfrc/marketing"` · `@import url("@tfrc/marketing")` |
| `url()` reference | `url("@tfrc/marketing")` |
| CDN / https URL | `https://cdn.jsdelivr.net/npm/@tfrc/marketing@1.1.0/...` |

The two new fixtures prove both the fixed false-positive (exit 0) and a new true-positive
(CDN link → MIXED_DIALECT). The existing `consumer-mixed-dialect` fixture (CSS `@import` + package.json
dep) stays unchanged and continues to exercise the violation path.

### DS-4 (foundation exports entry only)

Add to `packages/foundation/package.json` `"exports"`:

```json
"./bin/tfrc-verify": "./bin/tfrc-verify.js"
```

No new files. The bin entry already exists in `"bin"` for `npx`; this entry makes it
resolvable via package-manager `exec` from a consumer that depends on `@tfrc/product`
(which depends on foundation as a transitive dep). The product-side shim and
CONSUMING.md docs ship in Release 2.

### New fixtures

**`consumer-dialect-mention-only`** — a product-only consumer that mentions `@tfrc/marketing`
only in non-import contexts; must exit 0 with no MIXED_DIALECT.
- `package.json`: `"@tfrc/product": "1.1.1"` (exact pin)
- `.dependency-cruiser.cjs`: `to: { path: "^@tfrc/marketing" }` pattern
- `src/app.ts`: `// never import @tfrc/marketing` comment

**`consumer-dialect-cdn`** — a product-only consumer that loads marketing via CDN; must exit 1
with MIXED_DIALECT.
- `package.json`: `"@tfrc/product": "1.1.1"` (exact pin, no marketing dep)
- `index.html`: `<link href="https://cdn.jsdelivr.net/npm/@tfrc/marketing@1.1.0/src/index.css">`

## Ready for `/speckit.tasks`

- [x] All Constitution Check boxes are either checked or N/A
- [x] Phase 1 artifacts are concrete enough to derive tasks from

---

# Amendment 1 — Close the detection gaps (2026-12-16)

**Input:** `spec.md`, Amendment 1 (approved 2026-12-16).
**Status:** Approved by the owner and implemented 2026-12-16.

## Technical context

- **Packages touched:** `@tfrc/foundation` (bin). `@tfrc/product` gets a pin bump only.
- **New tokens, reserved hues, dependencies:** none.

| Package | `master` now (unpublished) | This amendment | Change |
|---|---|---|---|
| `@tfrc/foundation` | 1.2.0 | **1.2.1** | patch: bug fix |
| `@tfrc/product` | 1.2.1 | **1.2.2** | patch: pin bump to foundation 1.2.1 |
| `@tfrc/marketing` | 1.1.0 | unchanged | pins foundation 1.0.0 |

The changelog entry is 1.3.4. New numbers are used, although 1.2.0 and 1.2.1 were
never published, so the existing changelog entries stay true.

## Constitution Check

- [x] **Articles I, VII:** no new package; no speculative capability.
- [x] **Article VIII:** no token or styling abstraction. The scanner is private to the
  existing script.
- [x] **Article II:** the tool stays dependency-free, with the same exit codes.
- [x] **Articles III, IV, VI:** no token, component or cross-package change. All three
  repo checks run before and after.
- [x] **Article V:** N/A, no color decision.
- [x] **Article IX:** fixtures test only the consumer tool. This exception is already
  recorded in `specs/002`'s plan.

### Complexity tracking

Comment and string awareness needs a small scanner, not one regex. A line-based regex
cannot see a statement that spans lines, or tell `// import "x"` from `import "x"`. A real
parser would add a dependency, which Article II and the briefing rule out.

## Design

`MARKETING_IMPORT_CTX` is replaced by two steps that run once per file. Only marketing
detection uses them. Every other rule, including product detection, keeps its line loop.

**1. Classify each character as code, string or comment.**

| File type | Comments recognised |
|---|---|
| `.css` | `/* */` |
| `.js .jsx .mjs .cjs .ts .tsx` | `//` and `/* */`, outside strings and regex literals |
| `.html .vue .svelte .astro` | `<!-- -->`; script rules in `<script>` and Astro frontmatter; CSS rules in `<style>` |

- Comments are blanked with spaces and newlines are kept, so line numbers stay correct.
- Code inside a template literal's `${…}` counts as code.
- An unclosed quote or unclosed `/*` is treated as code. This implements the spec's
  "if unclear, report it".
- A `//` straight after `:` or `\` does not start a comment.

**2. Match loads across the whole blanked file.**

| Form | Where it counts |
|---|---|
| `from`, bare `import`, `import(…)`, `require(…)`, with any quote style and line breaks | keyword must be in code, not in a string |
| `@import`, `url(…)`, with optional quotes and spacing | anywhere outside comments |
| `href=` / `src=` | anywhere outside comments |
| `https://…`, `http://…`, or `//…` after a quote, bracket, `=` or space | anywhere outside comments |

In each form the target may have a prefix (`~`, `../node_modules/`, a host) before
`@tfrc/marketing`. The prefix is capped at 2048 characters to keep matching fast. The name
must end there, so `@tfrc/marketing-x` does not match.

### Prototype evidence

A throwaway prototype, not committed, gave the expected result on 51 inline cases: every
form in the spec's table, the forms caught today, and the edge cases. It exposed two
problems the design now covers: quotes inside regex literals hid a later import, and
unbounded prefixes made one pathological input take 3 seconds (now about 0.1 s). A
1.2 MB script scanned in under 0.1 s.

### Known limits

- Regex literals are recognised by the character before them, not by parsing. An unusual
  position can still confuse the scanner.
- A quoted sentence containing CSS `@import` or `url(…)` syntax is still reported, because
  CSS inside a script string can be a real load.

## Fixtures

Nineteen small consumers go in `scripts/fixtures/dialect-forms/<name>/`, one form each,
because the tool prints a single MIXED_DIALECT result per run. Unless noted, each manifest
declares only the product dialect.

| Fixture | Expected | Fails before the fix |
|---|---|---|
| `css-url-unquoted` | violation | yes |
| `css-import-no-space` | violation | yes |
| `css-tilde` | violation | yes |
| `css-installed-path` | violation | yes |
| `link-installed-path` | violation | yes |
| `link-no-scheme` | violation | yes |
| `dynamic-template` | violation | yes |
| `dynamic-next-line` | violation | yes |
| `from-next-line` | violation | yes |
| `comment-disabled-import` | pass | yes |
| `comment-public-link` | pass | yes |
| `lint-message` | pass | yes |
| `script-import` (FR-009) | violation | no |
| `manifest-only` (FR-009, declares both, no source) | violation | no |
| `load-beside-comment` | violation | no |
| `load-after-comment` | violation | no |
| `script-web-address` | violation | no |
| `page-link` | violation | no |
| `unclear-quote` (unclosed quote, then a load) | violation | no |

## Files changed

```
packages/foundation/bin/tfrc-verify.js    ← scanner and matcher replace MARKETING_IMPORT_CTX
packages/foundation/package.json          ← 1.2.1
packages/product/package.json             ← 1.2.2, pin foundation 1.2.1
scripts/fixtures/dialect-forms/*/         ← 19 new fixtures
scripts/fixtures/README.md                ← describe the new group
scripts/test-verify-consumer.js           ← 19 new cases; existing cases unmodified
CHANGELOG.md, STATE.md                    ← same commit (AGENTS.md rule 8)
```

`STATE.md` must also stop implying these versions are on npm: the registry still serves
1.1.0 of all three packages (checked 2026-12-16).

Publishing is not part of this plan. A tag would publish releases 1–3 together, and the
R4 ruling on `.table` and `.dialog` is still open.
