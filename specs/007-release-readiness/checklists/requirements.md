# Specification Quality Checklist: Make the Next Release Reach Its Consumers

Run against `spec.md` on 2026-12-17, before asking the owner to approve it.

## Content Quality

- [x] Written for a non-technical stakeholder
- [x] Focused on user value, not implementation
- [x] Zero mentions of a package name, framework, or CSS mechanism — *the assumptions name the three package
      managers, because "supported" has to mean something testable. Requirements and scenarios name none.*
- [x] Zero mentions of specific token names or hex/oklch values

## Requirement Completeness

- [x] No `[NEEDS CLARIFICATION]` markers remain — *the defaults are under Assumptions, for the owner to confirm
      or change*
- [x] Every functional requirement is independently testable
- [x] Success criteria are measurable and technology-agnostic
- [x] All acceptance scenarios use Given/When/Then and are unambiguous

## Feature Readiness

- [x] Every functional requirement traces to at least one acceptance scenario or criterion:
      FR-001→S1,S2 · FR-002→S3 · FR-003→S4,S5 · FR-004→S6 · FR-005→S7 · FR-006→S8 · FR-007→S9 ·
      FR-008→S10 · FR-009→SC-005
- [x] Edge cases are documented, not just happy paths
- [x] No speculative ("might need") requirements without a concrete scenario — *FR-003 goes beyond the owner's
      four points. It covers a failure that point 1 would run into, and is marked as an addition.*

## Constitution Pre-Check *(a preview of plan.md's gates — not a substitute for them)*

- [x] Nothing in this spec implies a 4th top-level package (Article VII) — *the reason the public name is
      avoided, not claimed*
- [x] Nothing in this spec implies reusing the gain/loss hue bands for anything but market direction
      (Article V)

**Result:** [x] PASS — ready for the owner's approval
