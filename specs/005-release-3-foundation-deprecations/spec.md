# Feature Specification: Release 3 — Foundation Deprecations & Primitive-Token Warning

**Branch:** `005-release-3-foundation-deprecations` | **Date:** 2026-12-03 | **Amended:** 2026-12-16
**Status:** Original scope implemented (`aeb429a`), unpublished. Amendment 1 approved
and implemented 2026-12-17, unpublished.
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

---

## Amendment 1 — Finish the primitive-token warning (2026-12-16)

**Status:** Approved by the owner on 2026-12-17. Designed in `plan.md` and broken down in
`tasks.md`, under the same heading. Implemented 2026-12-17.

### Why

A check on 2026-12-16 found the original scope in place and working, with the gaps below. The
warning becomes an error in the next major version, so consumers need it to be complete, explained
and tested before then. Nothing from this release has been published yet.

| Observed on `4b87a9f` | Expected | Actual |
|---|---|---|
| A reference split over several lines: `var(`, then `--product-capital` on the next line | warning | nothing |
| Two different primitive tokens on one line | both named | only the first is named |
| The advice given for `--product-*` | a replacement that exists | points to `CONTRACT.md`, which has no equivalent |
| A consumer's own `--product-card-gap` | nothing | a misleading warning |
| The violation table in `CONSUMING.md` | explains the warning | does not mention it |
| The check list in `tfrc-verify --help` | lists the check | does not mention it |
| A test for `--ramp-*` (scenario 4) | exists | none; works when tried by hand |
| A test for `tfrc-allow-raw` on a primitive token (FR-005) | exists | none; works when tried by hand |
| `tasks.md` | shows what was done | all 16 tasks unticked |

### Additional acceptance scenarios

7. **Given** a consumer stylesheet with a primitive-token reference split over several lines,
   **When** the developer runs the verification tool,
   **Then** it prints the warning with the line where the reference starts, and exits with code 0.

8. **Given** one line that references two different primitive tokens,
   **When** the developer runs the tool,
   **Then** each token is named in a warning.

9. **Given** a warning about a product hue,
   **When** the developer reads it,
   **Then** it directs them to the active theme's identity color, not to a list without an equivalent.

10. **Given** a warning about a palette ramp,
    **When** the developer reads it,
    **Then** it directs them to the public token contract, as it does today.

11. **Given** a developer who has just seen the warning,
    **When** they look it up in the consumer guide or the tool's help,
    **Then** they find what it means, how to fix it, that it does not fail the build today, and which
    version turns it into an error.

12. **Given** a consumer with its own variable whose name merely begins like a product hue,
    **When** the developer runs the tool,
    **Then** no warning is printed for it.

### Additional edge cases

- An approved exception on the line before a split reference, or on the line where it starts, covers
  that reference. It is still counted in the summary.
- An approved exception covers every primitive token on its line.
- A token named only in a comment may still raise the warning. The original edge case stands: this is
  accepted while the check is only a warning. It must be reconsidered before it becomes an error.

### Additional functional requirements

- **FR-009**: The warning MUST be raised for a reference split over several lines, and MUST report
  the line where it starts. This clarifies FR-002.
- **FR-010**: Each different primitive token on a line MUST be named in a warning.
- **FR-011**: The advice MUST match the kind of token: product hues point to the theme's identity
  color, palette ramps to the public contract.
- **FR-012**: The consumer guide and the tool's help MUST describe the warning, its fix, its effect on
  the exit code, and the version that makes it an error.
- **FR-013**: Palette ramps, split references, several tokens on one line, the advice for each kind,
  and the approved exception MUST each have an automated test.
- **FR-014**: The original task list MUST be ticked only where each task is re-checked against the
  code. Evidence that cannot be recovered MUST be noted, not assumed.
- **FR-015**: For product hues, the warning MUST fire only for the names the system defines, not for
  every name with the same beginning. This narrows FR-002 (owner decision, 2026-12-17). An automated
  test MUST fail if the tool's names and the defined names differ. Palette ramps are unchanged.

### Additional success criteria

- **SC-005**: Every "Actual" in the table above matches its "Expected".
- **SC-006**: Tests for behavior that is wrong today are observed failing before the fix and passing
  after it.
- **SC-007**: Every test that exists today passes unmodified, and no exit code changes.

### Amendment assumptions

- **Theme identity color.** A consumer that uses no theme has no such color. The advice must say that
  it comes from the theme, and the guide must say to ask for a token when no theme fits.
- **Versions.** Foundation 1.2.1 and product 1.2.3 are on `master`, unpublished. `plan.md` settles the
  next numbers.
- **No ADR.** This completes an existing check. It does not change the contract, the reserved hues or
  the theme mechanism (`AGENTS.md` rule 7).

### Out of scope

- Turning the warning into an error, and removing the deprecated definitions. Both belong to the next
  major version.
- Ignoring tokens named in comments (see edge cases).
- The contrast work (DS-8, Release 4).

### Amendment review checklist

- [x] Requirements describe outcomes; literal code appears only in the evidence table
- [x] No `[NEEDS CLARIFICATION]` markers remain
- [x] Every requirement is testable; success criteria are measurable
- [x] Scenarios use Given/When/Then and are unambiguous
- [x] Every requirement traces to a scenario or criterion (FR-009→S7; FR-010→S8; FR-011→S9,S10;
  FR-012→S11; FR-013→SC-006; FR-014→SC-005; FR-015→S12)
- [x] Edge cases documented; no speculative requirements
- [x] Nothing implies a 4th package (Article VII) or reuses the reserved hues (Article V)

**Result:** [x] PASS — approved 2026-12-17

---

## Review Checklist (original scope)

Corrected 2026-12-16: two boxes below were ticked although the scenarios and requirements name
specific files and tokens. They are now unticked. The wording stays as the record of what was built.


- [x] Written for a non-technical stakeholder
- [x] Focused on user value, not implementation
- [ ] Zero package/framework/CSS mentions in FR/SC/scenario sections
- [ ] Zero specific token names or hex/oklch values in FR/SC/scenario sections
- [x] No `[NEEDS CLARIFICATION]` markers
- [x] Every FR is independently testable
- [x] Success criteria are measurable and technology-agnostic
- [x] All scenarios use Given/When/Then
- [x] Every FR traces to a scenario (FR-001→S1; FR-002–005→S2–4; FR-006–007→S5; FR-008→S6)
- [x] Edge cases documented
- [x] Nothing implies a 4th package (Article VII)
- [x] Nothing implies gain/loss hues used for non-market purposes (Article V)

**Result:** [x] PASS — ready for plan.md
