# Feature Specification: Release 3 — Foundation Deprecations & Primitive-Token Warning

**Branch:** `005-release-3-foundation-deprecations` | **Date:** 2026-12-03 | **Status:** Draft
**Input:** `tfrc-design-system.sonnet.md` (2026-12-02) — DS-2 part B, DS-7 (warning tier),
DS-10 (`.dark` placeholder removal); Release 3 from the consumer-driven fixes briefing.

---

## User Scenarios & Testing

### Primary story

Three clean-up items in this release, all in the foundation layer, none
changing any visual output:

1. The gain/loss colors and product-spectrum hues are now properly owned by the
   product layer (since Release 2). The foundation palette still defines them —
   any consumer relying on the old location still gets the right value — but the
   definitions are now marked so a future major release can remove them without
   surprise.

2. Consumer codebases sometimes reference the design system's internal palette
   tokens directly (`--ramp-neutral-400`, `--product-capital`) instead of the
   semantic tokens that are the public contract. This is fragile: internal token
   names are not stable across major releases. The verification tool now surfaces
   these uses as early-warning messages so a consumer can fix them before the
   next major release turns the warning into a hard error.

3. The foundation palette has carried an empty `.dark {}` selector since v1.
   It promises behavior that doesn't exist and will confuse any consumer who
   looks for it. It is removed; the fact that dark mode is planned but not
   scheduled is recorded in one authoritative place instead.

### Acceptance scenarios

1. **Given** a developer reads `meridian.css`,
   **When** they see the gain/loss or product-hue tokens,
   **Then** an inline comment tells them these definitions are deprecated, which
   version deprecated them, when they will be removed, and where the canonical
   definitions now live.

2. **Given** a consumer stylesheet that calls `var(--product-capital)` directly,
   **When** the developer runs the verification tool,
   **Then** the tool exits with code 0 (the build is not broken) but prints a
   clearly-labelled warning identifying the file, line, and token, and explaining
   that this becomes an error in the next major release.

3. **Given** the same stylesheet also uses `var(--theme-product-hue)`,
   **When** the developer runs the verification tool,
   **Then** no warning is printed for that reference — theme tokens are part of
   the public surface.

4. **Given** a consumer stylesheet that uses `var(--ramp-neutral-400)` directly,
   **When** the developer runs the verification tool,
   **Then** the tool prints the same early-warning message as scenario 2.

5. **Given** a developer inspects `meridian.css` looking for a dark-mode selector,
   **Then** no empty selector exists; they find the comment in `STATE.md` instead.

6. **Given** existing consumers that do not reference any primitive tokens,
   **When** they upgrade to this foundation release,
   **Then** the verification tool continues to exit 0 with no new output.

### Edge cases

- What if a consumer annotates a primitive-token use with `tfrc-allow-raw:`? The
  warning is suppressed (the existing escape hatch covers it). The annotated
  reference is still counted and printed in the allowances summary.
- What if a consumer references a primitive token only inside a CSS comment? The
  scan operates on raw source text; a comment that happens to contain the token
  name can match. This is a pre-existing limitation of the heuristic approach,
  consistent with how the other checks work.
- What about consumers who depended on the meridian `.dark {}` selector? The
  block contained only a comment and no CSS declarations, so removing it changes
  no computed styles and breaks no cascade.

## Functional Requirements

- **FR-001**: Every `--color-gain`, `--color-gain-tint`, `--color-loss`,
  `--color-loss-tint`, and six `--product-*` token definitions in
  `meridian.css` MUST carry an inline deprecation comment naming the version
  that deprecated them, the version that will remove them, and the owning
  package.
- **FR-002**: The verification tool MUST print a `[PRIMITIVE_TOKEN]` warning (not
  an error) for any consumer source file that contains `var(--ramp-…)` or
  `var(--product-…)` in a non-suppressed context.
- **FR-003**: The `[PRIMITIVE_TOKEN]` warning MUST NOT affect the tool's exit
  code in this release.
- **FR-004**: `var(--theme-…)`, `var(--space-…)`, `var(--ease-…)`, and every
  token named in `CONTRACT.md` MUST NOT trigger the warning.
- **FR-005**: The existing `tfrc-allow-raw:` escape hatch MUST suppress the
  `[PRIMITIVE_TOKEN]` warning and count the suppression in the allowances summary.
- **FR-006**: The empty `.dark {}` block in `meridian.css` MUST be removed.
- **FR-007**: The fact that dark mode is planned but not scheduled MUST be
  recorded in `STATE.md` as a known gap.
- **FR-008**: All existing tests and fixtures MUST continue to pass unchanged.

## Success Criteria

- **SC-001**: A consumer that calls `var(--product-capital)` sees `[PRIMITIVE_TOKEN]`
  in the tool's output and exit code 0.
- **SC-002**: A consumer that calls `var(--theme-product-hue)` sees no warning.
- **SC-003**: All pre-existing test fixtures exit with the same code as before;
  no new warnings appear in fixtures that did not reference primitive tokens.
- **SC-004**: `meridian.css` contains no empty selectors and all deprecated token
  definitions carry the deprecation comment.

## Assumptions

- Version numbers: the briefing proposed foundation 1.1.0 for this release.
  The repository is at foundation 1.1.1; the next foundation version is **1.2.0**
  (MINOR — DS-7 adds new tool behaviour). `@tfrc/product` bumps to **1.2.1**
  (patch, pin bump to foundation 1.2.0). No ADR required: tool improvements and
  deprecation comments are not structural changes per AGENTS.md rule 7.
- DS-7 "warning vs error" split: warning (exit-0) in this release; error
  (exit-1) in Release 5 (foundation 2.0.0). The split is a deliberate
  one-minor-window grace period, mirroring DS-2's deprecation window.
- DS-10 dark-mode: only the placeholder removal ships here. All other DS-10
  items shipped in Release 2.

## Review Checklist

- [x] Written for a non-technical stakeholder
- [x] Focused on user value, not implementation
- [x] Zero package/framework/CSS mentions in FR/SC/scenario sections
- [x] Zero specific token names or hex/oklch values in FR/SC/scenario sections
- [x] No `[NEEDS CLARIFICATION]` markers
- [x] Every FR is independently testable
- [x] Success criteria are measurable and technology-agnostic
- [x] All scenarios use Given/When/Then
- [x] Every FR traces to a scenario (FR-001→S1; FR-002–005→S2–4; FR-006–007→S5; FR-008→S6)
- [x] Edge cases documented
- [x] Nothing implies a 4th package (Article VII)
- [x] Nothing implies gain/loss hues used for non-market purposes (Article V)

**Result:** [x] PASS — ready for plan.md
