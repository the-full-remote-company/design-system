# Implementation Plan: Release 2 — Product Component Improvements & Token Housekeeping

**Input:** `specs/004-release-2-product-components/spec.md`
**Prerequisite:** spec.md Review Checklist passed (inline).

## Technical Context

- **Package(s) touched:** `@tfrc/product` only. No foundation changes in this release.
  `CONSUMING.md` and `CONSUMERS.md` at repo root are updated (documentation, not packages).
- **New tokens required (product-only, not added to CONTRACT.md):**

  | Token | Value | Purpose |
  |---|---|---|
  | `--color-accent-fg-line` | `oklch(1 0 0 / 0.30)` | translucent accent-fg for lines on an accent surface |
  | `--color-accent-fg-line-hover` | `oklch(1 0 0 / 0.50)` | hover variant |
  | `--color-accent-fg-hover-bg` | `oklch(1 0 0 / 0.12)` | subtle hover fill on an accent surface |
  | `--product-capital` | `oklch(0.545 0.185 275)` | finance product hue (moved here from meridian) |
  | `--product-estate` | `oklch(0.590 0.130 65)` | estate product hue |
  | `--product-lending` | `oklch(0.545 0.100 195)` | lending product hue |
  | `--product-insight` | `oklch(0.560 0.150 235)` | insight product hue |
  | `--product-legal` | `oklch(0.545 0.200 305)` | legal product hue |
  | `--product-market` | `oklch(0.560 0.185 340)` | market product hue |
  | `--radius-xs` | `0.375rem` | pill border-radius |
  | `--radius-icon` | `0.625rem` | row icon tile corner |
  | `--size-icon` | `2rem` | row icon tile side |
  | `--size-control-sm` | `2.25rem` | segmented-control segment min-height |
  | `--step-2xs` | `0.625rem` | tab bar label font-size |
  | `--step-xl` | `2rem` | balance figure font-size |
  | `--color-scrim` | `oklch(0.166 0.024 270 / 0.40)` | dialog backdrop (= `--ramp-neutral-950` at 40% alpha) |

- **New reserved-hue considerations:** none — the `--product-*` values are identical copies of
  what already exists in meridian.css; no new hue is claimed.

- **Version:** `@tfrc/product` 1.1.1 → **1.2.0** (MINOR — adds new tokens and CSS classes;
  all additions are backward-compatible). Foundation pin stays at `1.1.1` (no foundation release
  in this round).

## Constitution Check *(Phase -1)*

#### Simplicity Gate (Article VII)
- [x] Stays within 3 top-level packages — no new package; all changes are inside `@tfrc/product`
      or repo-root documentation files
- [x] No speculative tokens or components — every new token and class has a concrete use case
      confirmed by the finance-manager consumer (see DS-5, DS-6 preconditions)

#### Anti-Abstraction Gate (Article VIII)
- [x] No new abstraction layer — purely CSS custom properties and component selectors
- [x] Every concept has exactly one semantic token — the new tokens each have a distinct meaning;
      `--size-icon` and `--step-xl` both happen to equal `2rem` but represent different design
      decisions (UI dimension vs. type scale step)

#### Contract Gate (Article III / IV)
- [x] `scripts/check-contract.js` passes — no CONTRACT.md tokens are removed or renamed; new
      tokens are product-only extensions outside the shared contract
- [x] No raw color literals in `components.css` after DS-1 — verified below

#### Boundary Gate (Article VI)
- [x] `scripts/lint-boundaries.js` passes — no cross-import changes

#### Reserved Hue Gate (Article V)
- [x] No new gain/loss use — `--color-scrim` uses oklch hue 270 (well clear of reserved bands
      130–170 and 5–40); the `--product-*` copies match existing values, no hue changes

## Project Structure

```
packages/product/src/tokens.css        ← new product-only tokens (DS-1, DS-2A, DS-5, DS-6)
packages/product/src/components.css    ← DS-1, DS-5, DS-6 component changes
packages/product/bin/tfrc-verify.js    ← new DS-4 shim
packages/product/package.json          ← version bump; bin + files update (DS-4)
CONSUMING.md                           ← DS-4 invocation docs, DS-9 fonts, DS-10 layers
CONSUMERS.md                           ← DS-6 promotion decisions recorded
packages/product/README.md             ← DS-10 component count update
CHANGELOG.md                           ← Release 2 entry
STATE.md                               ← version updated
```

**Structure Decision:** all source changes in `packages/product`; no new directories.
`packages/product/bin/` is new but `bin/` is a standard npm convention, not a novel directory.

## Phase 0 — Research (pre-flight)

Pre-flight results (run before writing this plan):
- `node scripts/check-contract.js` → exit 0 ✓
- `node scripts/lint-boundaries.js` → exit 0 ✓
- `node scripts/test-verify-consumer.js` → exit 0, 12 cases pass ✓

No open technical questions.

**DS-5 verification method:** Because this repo has no specimen page or headless-browser test
infrastructure (STATE.md known gaps), the "computed styles identical" guarantee is verified
statically: for each literal being replaced, the replacing token's declared value in `tokens.css`
equals the original literal. This is a value-equality check, not a rendered-output check. The
limitation is recorded; a visual regression suite remains a known gap for a future release.

## Phase 1 — Design Artifacts

### DS-1 — On-accent overlay tokens; `.balance` raw value fix

Add three tokens to the product-only section of `tokens.css`:

```css
/* Translucent accent-fg for borders and hover fills on an accent surface
   (e.g. a top bar). Product-only — not part of CONTRACT.md. */
--color-accent-fg-line:       oklch(1 0 0 / 0.30);
--color-accent-fg-line-hover: oklch(1 0 0 / 0.50);
--color-accent-fg-hover-bg:   oklch(1 0 0 / 0.12);
```

In `components.css`, change `.balance { ... color: #fff; ... }` →
`.balance { ... color: var(--color-accent-fg); ... }`.
Computed value unchanged (`--color-accent-fg: #fff` in tokens.css).

### DS-2 part A — Product hue tokens in product

Add below the `--color-gain`/`--color-loss` block in `tokens.css`:

```css
/* Portfolio product spectrum — owned by this package. See decisions/0005.md.
   Identical values to meridian.css until DS-2 part B (Release 3) deprecates
   those copies in foundation. */
--product-capital: oklch(0.545 0.185 275);
--product-estate:  oklch(0.590 0.130 65);
--product-lending: oklch(0.545 0.100 195);
--product-insight: oklch(0.560 0.150 235);
--product-legal:   oklch(0.545 0.200 305);
--product-market:  oklch(0.560 0.185 340);
```

Values are identical to meridian.css (G1 confirmed); no computed change. `finance.css`'s
`--theme-product-hue: var(--product-capital)` now resolves from both sources simultaneously
(cascade order: tokens.css in product is loaded via finance.css which imports product) — this
produces a single, correct value.

### DS-4 — Product shim

New file `packages/product/bin/tfrc-verify.js`:
```js
#!/usr/bin/env node
// Re-exposes @tfrc/foundation's consumer check so `<pm> exec tfrc-verify` works
// wherever @tfrc/product is a direct dependency. See decisions/0009.md.
require("@tfrc/foundation/bin/tfrc-verify");
```

`packages/product/package.json` additions:
- `"bin": { "tfrc-verify": "bin/tfrc-verify.js" }`
- `"bin"` added to `"files"`

`CONSUMING.md` "Verify your repo" section: replace `npx tfrc-verify` with per-package-manager
commands:
- npm: `npx tfrc-verify --dir <repo-root>`
- pnpm: `pnpm --filter <package> exec tfrc-verify --dir <repo-root>`
- yarn: `yarn workspace <package> tfrc-verify --dir <repo-root>`

The `require("@tfrc/foundation/bin/tfrc-verify")` path resolves via the `exports` entry added
in Release 1 (`"./bin/tfrc-verify": "./bin/tfrc-verify.js"`).

### DS-5 — Dimension tokenisation

New tokens in `tokens.css` (product-only section):

```css
/* Component dimensions — tokenised from components.css literals. */
--radius-xs:       0.375rem;   /* pill border-radius */
--radius-icon:     0.625rem;   /* row icon tile corner */
--size-icon:       2rem;       /* row icon tile side */
--size-control-sm: 2.25rem;    /* segmented-control segment min-height */
--step-2xs:        0.625rem;   /* tab bar label font-size (below --step-xs) */
--step-xl:         2rem;       /* balance figure font-size (above --step-lg) */
```

Replacements in `components.css` (all computed values identical — static check):

| Literal | Location | Replaced with |
|---|---|---|
| `border-radius: 0.375rem` | `.pill` | `var(--radius-xs)` |
| `width: 2rem; height: 2rem` | `.row__icon` | `var(--size-icon)` × 2 |
| `border-radius: 0.625rem` | `.row__icon` | `var(--radius-icon)` |
| `font-size: 2rem` | `.balance__v` | `var(--step-xl)` |
| `margin-top: 0.25rem` | `.balance__v` | `var(--space-1)` |
| `min-height: 2.25rem` | `.seg button` | `var(--size-control-sm)` |
| `font-size: 0.625rem` | `.tabs button` | `var(--step-2xs)` |
| `gap: 0.5rem` | `.btn` | `var(--space-2)` |
| `padding: 0 1rem` | `.btn` | `0 var(--space-4)` |
| `padding: 0 0.75rem` | `.field input` | `0 var(--space-3)` |
| `padding: 0.1875rem 0.5rem` | `.pill` | `0.1875rem var(--space-2)` (optical offset preserved) |
| `gap: 0.75rem` | `.row` | `var(--space-3)` |

Literals left unchanged (per DS-5 exclusion rules):
- `margin-bottom: 0.375rem` (`.field label`) — not a space step; not a named DS-5 token position
- `font-size: 1rem` (`.field input`) — font-size, not spacing
- `font-size: 1.25rem` (`.field input.num`) — font-size, not spacing
- `gap: 0.3125rem` (`.pill`) — 5 px sub-4px optical offset
- `font-size: 0.875rem` (`.row__icon`) — not a DS-5 token; not a space step
- `padding: 1.125rem` (`.balance`) — not a space step (18 px)
- `padding: 2px; gap: 2px` (`.seg`) — pixel values, leave
- `gap: 0.1875rem` (`.tabs button`) — 3 px sub-4px optical offset
- `letter-spacing` values — em-based, excluded

### DS-6 — `.field` extension; `.table` and `.dialog`

**Selector change:**
`.field input {` → `.field input, .field select, .field textarea {`
(same declarations, same specificity; `.field input.num` unchanged — input-only intentionally)

**New `.table` component (in `@layer components`):**
```css
.table { width: 100%; border-collapse: collapse; }
.table th {
  font-size: var(--step-xs); font-weight: 700; text-transform: uppercase;
  letter-spacing: 0.06em; color: var(--color-text-muted);
  background: var(--color-surface-sunken);
  padding: var(--pad-row) var(--space-5);
}
.table td { padding: var(--pad-row) var(--space-5); border-top: 1px solid var(--color-border-subtle); }
.table td.num, .table th.num { font-variant-numeric: tabular-nums; text-align: right; }
```

**New `.dialog` component (in `@layer components`):**
```css
.dialog {
  background: var(--color-surface-raised);
  border: 1px solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-5);
  max-width: 32rem;
}
.dialog::backdrop { background: var(--color-scrim); }
```

`--color-scrim: oklch(0.166 0.024 270 / 0.40)` added to tokens.css — this is `--ramp-neutral-950`
at 40% opacity, expressed as a literal because CSS has no `/` alpha shorthand for `var()`.

**CONSUMERS.md** — promotion decisions table (new section):

| Component | Finance-manager uses | Decision |
|---|---|---|
| Select | 6 | Covered by `.field` extension in this release |
| DatePicker | 7 | Covered by `.field` extension in this release |
| Table | 3 | Accepted — meets rule-4 threshold (3 uses); ships as `.table` in 1.2.0 |
| Modal | 4 | Accepted — meets rule-4 threshold (4 uses); ships as `.dialog` in 1.2.0 |

### DS-9 — Font documentation

New `## Fonts` section in `CONSUMING.md`:
- Family + weight requirements: Bricolage Grotesque 800, IBM Plex Sans 400/500/600/700,
  JetBrains Mono 400
- Self-hosting recommendation (`next/font/google` or `@fontsource/*`)
- `font-display: swap`
- SIL OFL licence note

### DS-10 (docs) — README count + cascade layers

`packages/product/README.md`: replace `~23 components` with `11 component families`
(counted after DS-6: btn, field, pill, amt, list, row, balance, seg, tabs, table, dialog).
Also update `package.json` description string for consistency.

`CONSUMING.md` cascade section: update the layer-order declaration from
`@layer base, components, utilities;` to `@layer theme, base, components, app, utilities;`.
Explain `app` as the consumer's own application-style layer (above kit components, below
utilities). Update the Tailwind v4 guidance accordingly.

## Ready for `/speckit.tasks`

- [x] All Constitution Check boxes are either checked or N/A
- [x] Phase 1 artifacts are concrete enough to derive tasks from

---

# Amendment 1 — Withdraw the table and dialog components (2026-12-16)

**Input:** `spec.md`, Amendment 1. Supersedes the `.table`, `.dialog`, `--color-scrim` and
promotion-table parts of DS-6 above. The `.field` extension stays.

## Technical context

- **Package touched:** `@tfrc/product`, 1.2.2 → **1.2.3**. The published version is 1.1.0, so no
  consumer loses anything. Foundation stays at 1.2.1. The changelog entry is 1.3.5.
- **Tokens:** removes `--color-scrim`. It is product-only, not in `CONTRACT.md`, and only
  `.dialog::backdrop` uses it. `--color-surface-sunken` and `--pad-row` stay: the contract
  requires the first, and rows use the second.

## Constitution Check

- [x] **Articles I, VII:** no new package; removes components that lack the required demand.
- [x] **Articles III, IV:** contract check passes; no token in the contract changes.
- [x] **Articles V, VI, VIII:** no reserved hue, cross-import or abstraction involved.

No ADR: the token contract is unchanged and no ADR is reversed (`AGENTS.md` rule 7).

## Changes

```
packages/product/src/components.css   ← delete the Table and Dialog blocks
packages/product/src/tokens.css       ← delete --color-scrim
packages/product/README.md            ← 11 → 9 component families
packages/product/package.json         ← description, version 1.2.3
CONSUMING.md                          ← stop naming .table as a kit class
CONSUMERS.md                          ← Table and Modal: declined, 1 of 3 products
CHANGELOG.md, STATE.md                ← same commit
```

**Verification:** the diff of `packages/product/src` contains deletions only, and the nine
remaining families are counted from `components.css`.
