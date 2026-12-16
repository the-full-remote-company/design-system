# Feature Specification: Release 2 — Product Component Improvements & Token Housekeeping

**Branch:** `004-release-2-product-components` | **Date:** 2026-12-03 | **Amended:** 2026-12-16
**Status:** Original scope implemented (`32e2c0f`), unpublished. Amendment 1 (2026-12-16) removes
the table and dialog components and supersedes scenarios 5–6, FR-005, FR-006 and the DS-6
assumption below.
**Input:** `tfrc-design-system.sonnet.md` (2026-12-02) — DS-1, DS-2 part A, DS-4 (shim + docs),
DS-5, DS-6, DS-9, DS-10 (docs); Release 2 from the consumer-driven fixes briefing.

---

## User Scenarios & Testing

### Primary story

A developer on the finance product team has seven things they need fixed before they can
confidently adopt the design system: the balance card has a raw color literal that blocks their
linter; several component dimensions are magic numbers that resist a future reskin; the field
element only covers text inputs, leaving selects and textareas unsupported; two more complex
components (table and modal dialog) exist in three or more places across the product and deserve
a canonical definition here; nobody documented which fonts to load; running the verification tool
from a workspace package that depends on the product package fails; and the product hue tokens
used for theming are defined only inside the foundation's palette, making the product layer
depend on palette internals that the product is supposed to own.

This release addresses all seven, in a single product minor version with no changes to the
visual output of any existing component.

### Acceptance scenarios

1. **Given** a product consumer's CSS linter scans `components.css`,
   **When** it checks for raw color literals,
   **Then** it finds none — the balance card's text color resolves through a named token.

2. **Given** a designer changes the balance card's foreground from white to a tinted value,
   **When** they update `--color-accent-fg` in the product tokens,
   **Then** every place that token is used — including the balance card — updates together
   with no other change.

3. **Given** a developer working in a monorepo workspace that depends directly on the product package,
   **When** they run the verification tool using their package manager's standard
   executable-discovery command,
   **Then** the tool runs successfully.

4. **Given** a developer building a form with a `<select>` or `<textarea>`,
   **When** they apply the `.field` class,
   **Then** those elements receive the same styling treatment as a text input inside `.field`.

5. **Given** the design system gains a `.table` component,
   **When** a developer applies it to a native HTML `<table>`,
   **Then** the table renders with the documented header style, cell padding, row separators,
   and right-aligned numeric column support — using only design-system tokens.

6. **Given** the design system gains a `.dialog` component,
   **When** a developer applies it to a native HTML `<dialog>` element,
   **Then** the dialog renders on the raised surface with the standard border, radius, and
   padding, and its backdrop uses a correctly-scrimmed overlay — using only design-system tokens.

7. **Given** a developer reskins the product to a new visual scale,
   **When** they adjust component dimension tokens,
   **Then** pill radii, icon tile sizes, control heights, and type steps update from a single
   token change rather than a search-and-replace across the CSS.

8. **Given** an engineer building their first product consumer from scratch,
   **When** they read the documentation for fonts,
   **Then** they can identify every font family and weight used by the component system and
   know how to self-host them without sending visitor requests to a third party.

9. **Given** an engineer setting up cascade layers in their consumer stylesheet,
   **When** they follow the documented layer order,
   **Then** their own application styles sit above the kit's components, their utilities win
   over everything, and Tailwind v4's layer scheme is compatible.

### Edge cases

- What happens when both `.field input` and `.field select` are on the same form?
  Both receive the same layout treatment; there is no specificity conflict.
- What happens when `.field input.num` applies alongside `.field select`?
  `.field input.num` remains input-only by design — it stays unchanged.
- What if a consumer already has a `.dialog` class? The design system rule is in `@layer components`;
  an unlayered consumer rule or a rule in a later layer wins without `!important`.
- What if a consumer uses `--product-capital` from the foundation palette?
  After this release it is defined in both places with identical values; DS-7 (Release 3) will
  warn when a consumer references it directly.

## Functional Requirements

- **FR-001**: `components.css` MUST contain zero raw color literals after this release.
- **FR-002**: The `.balance` card's text color MUST resolve through the standard accent-foreground
  token, so a palette change propagates automatically.
- **FR-003**: The product package MUST expose the verification tool's bin via standard package-manager
  executable discovery (not only via the global `npx` path).
- **FR-004**: The `.field` selector MUST extend to `select` and `textarea` elements with identical
  declarations; `.field input.num` MUST remain input-only.
- **FR-005**: The system MUST provide a `.table` component for native HTML tables, with header
  styling, cell padding and separators, and a numeric column modifier, using only contract tokens.
- **FR-006**: The system MUST provide a `.dialog` component for native HTML `<dialog>`, with
  surface, border, radius, padding, and a scrim backdrop, using only product tokens.
- **FR-007**: The six component dimension literals listed below MUST be replaced with named tokens
  so they are adjustable as a single-source design decision:
  pill border-radius, icon tile size (width + height), icon tile border-radius,
  segmented-control min-height, tab-label font size, balance-figure font size.
- **FR-008**: Spacing literals equal to a space-scale step (four values: 0.25, 0.5, 0.75, 1, 1.25 rem)
  MUST be replaced with the corresponding spacing token in component CSS; sub-4px optical offsets,
  zero values, pixel values, and non-spacing contexts (font-size) are excluded.
- **FR-009**: The six product-spectrum hue tokens MUST be defined in the product package so the
  product layer does not depend on palette internals for its own theme identity.
- **FR-010**: `CONSUMING.md` MUST document which font families and weights the component system
  expects, how to self-host them, and the full recommended cascade-layer order.
- **FR-011**: The computed output of every existing component MUST be identical before and after
  the tokenisation changes (FR-007, FR-008). No visual regressions.

## Success Criteria

- **SC-001**: A grep for raw color literals in `components.css` returns no results.
- **SC-002**: Running the verification tool via `pnpm exec tfrc-verify` from a consumer workspace
  package that depends only on `@tfrc/product` succeeds.
- **SC-003**: A form with `<input>`, `<select>`, and `<textarea>` inside `.field` renders
  consistently across all three element types.
- **SC-004**: `check-contract.js` and `lint-boundaries.js` both pass.
- **SC-005**: The README component count matches the actual number of component families shipped
  in `components.css`.

## Assumptions

- All seven DS items are pre-decided by the briefing (`tfrc-design-system.sonnet.md`). No
  architectural choices remain open.
- DS-6 adds `.table` and `.dialog` because AGENTS.md rule 4 counts **uses** (confirmed by R4 in
  Task 0): Table has 3 uses, Modal has 4 uses — both meet the threshold. Select and DatePicker
  are covered by the `.field` extension.
- DS-10 dark-mode: removing the `.dark {}` placeholder from `meridian.css` requires a foundation
  change and ships in Release 3. This release covers only the product README count and the
  CONSUMING.md cascade-layers and fonts documentation.
- No ADR required: no package is added, the token contract is not changed (new tokens are
  product-only extensions), no reserved hue is added or removed, and the palette/theme mechanism
  is unchanged.

---

## Amendment 1 — Withdraw the table and dialog components (2026-12-16)

**Decision:** the owner ruled on 2026-12-16 that both components come out before release.

### Why

The original scope accepted them because it read `AGENTS.md` rule 4 as counting uses. One
product, finance-manager, asked for them: 3 table uses and 4 dialog uses. The wider wording
points to counting products instead:

- Rule 4's text: "Two products doing the same thing might be a coincidence. Three is a pattern."
- Constitution, Article VI: "third identical use across packages".
- `packages/product/README.md`: "once a third consumer needs it".

By that count each component has one of the three it needs. The briefing said to decline both in
that case. Neither has been published, so withdrawing them now breaks no consumer. After a
release, it would need a major version.

### Acceptance scenarios

10. **Given** a consumer that installs the next release,
    **When** they look for a shared table or dialog component,
    **Then** there is none, and the promotion record says why and what would change that.

11. **Given** a form with a text input, a select and a multi-line field,
    **When** the next release is installed,
    **Then** all three are still styled alike (scenario 4 is unchanged).

### Edge cases

- finance-manager keeps its own table and dialog styles, built on the shared tokens.
- If two more products come to need the same component, it can be added in a minor release.

### Functional requirements

- **FR-012**: The product package MUST NOT ship a table or dialog component, or any token used
  only by them. This replaces FR-005 and FR-006.
- **FR-013**: The promotion record MUST state the decision, the count by product, and the reason.
- **FR-014**: Every remaining component MUST be unchanged.

### Success criteria

- **SC-006**: No shipped file or consumer-facing guide mentions the removed components or token
  as available.
- **SC-007**: The only change to shipped styles is the removal of those rules and that token.
- **SC-008**: The documented component count matches the nine families that ship (SC-005).

### Out of scope

- Rewording rule 4 itself.

**Checklist result:** [x] PASS — no open markers; each requirement is testable and traces to a
scenario or criterion (FR-012→S10; FR-013→S10; FR-014→S11, SC-007).

---

## Review Checklist (original scope)

- [x] Written for a non-technical stakeholder — yes; no package names, CSS, or framework mentions in requirements/scenarios
- [x] Focused on user value, not implementation
- [x] Zero mentions of a package name, framework, or CSS mechanism in the FR/SC/scenario sections
- [x] Zero mentions of specific token names or hex/oklch values
- [x] No `[NEEDS CLARIFICATION]` markers remain
- [x] Every functional requirement is independently testable
- [x] Success criteria are measurable and technology-agnostic
- [x] All acceptance scenarios use Given/When/Then and are unambiguous
- [x] Every FR traces to at least one acceptance scenario
- [x] Edge cases documented
- [x] No speculative requirements
- [x] Nothing implies a 4th package (Article VII)
- [x] Nothing implies gain/loss hue bands used for non-market purposes (Article V)

**Result:** [x] PASS — ready for plan.md
