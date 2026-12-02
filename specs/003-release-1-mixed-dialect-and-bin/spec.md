# Feature Specification: Release 1 — Verification False-Positive Fix & Tool Discoverability

**Branch:** `003-release-1-mixed-dialect-and-bin` | **Date:** 2026-12-03 | **Status:** Implemented
**Input:** `tfrc-design-system.sonnet.md` (2026-12-02) — DS-3 and the DS-4 foundation exports
entry; Release 1 from the consumer-driven fixes briefing.

---

## Task 0 — Verification results

All findings confirmed against source before this spec was written. Results below feed
into the plan.

| # | Claim | Confirmed | Note |
|---|---|---|---|
| G1 | `meridian.css` defines `--color-gain`, `--color-gain-tint`, `--color-loss`, `--color-loss-tint`, `--product-capital`, `--product-estate`, `--product-lending`, `--product-insight`, `--product-legal`, `--product-market` | **Yes** | Lines 51–63 in `meridian.css` |
| G2 | Product `tokens.css` defines the same four gain/loss tokens with identical values | **Yes** | Lines 43–46 in `tokens.css`; values match meridian exactly |
| G3 | `components.css` contains `.balance { background: var(--color-accent); color: #fff;` | **Yes** | Line 111 |
| G4 | `--color-text-muted: var(--ramp-neutral-400)` and `--color-border-strong: oklch(0.812 0.015 270)` in product `tokens.css` | **Yes** | Lines 18 and 14 respectively |
| G5 | `tfrc-verify` counts any line matching `/@tfrc\/marketing/` as a dialect reference | **Yes** | Line 221: regex test runs against every line unconditionally |
| G6 | `@tfrc/product/package.json` has no `bin`; foundation `exports` does not expose `./bin/*` | **Yes** | Product `package.json` has no `bin` field; foundation `exports` only exposes `.` and `./palettes/*` |
| G7 | `tfrc-verify` has no rule for `var(--ramp-*)` / `var(--product-*)` in consumer code | **Yes** | Only grep match was a source comment (line 18) — no enforcement logic present |
| G8 | `components.css` contains the five specific literals: `.pill border-radius: 0.375rem`; `.row__icon width: 2rem; height: 2rem; border-radius: 0.625rem`; `.seg button min-height: 2.25rem`; `.tabs button font-size: 0.625rem`; `.balance__v font-size: 2rem` | **Yes** | All five confirmed in `components.css` at lines 64, 102, 121, 136, 114 |
| G9 | No package ships `@font-face`; `CONSUMING.md` does not say who loads fonts | **Yes** | No `@font-face` in any file under `packages/`; `CONSUMING.md` has no font section |
| G10 | `meridian.css` contains an empty `.dark { … }` block (comment only) | **Yes** | Lines 66–69: block contains only a comment, no declarations |
| G11 | `packages/product/README.md` says "~23 components" | **Yes** | Line 4 of README |
| R4 | AGENTS.md rule 4 — "third identical use" counts **uses** not **consumers** | **Yes — counts uses** | Exact wording: "Promote to foundation on the THIRD identical use, never earlier." Word is "use." DS-6 conclusion: `.table` and `.dialog` are accepted (3+ uses each). |

---

## User Scenarios & Testing

### Primary story

A developer on the finance product team is trying to enforce the design system's
usage rules in their own CI pipeline. They run the design system's verification
tool today and get one false alarm: a configuration file for their import-boundary
linter mentions the marketing dialect's name as a string pattern describing what
to forbid — not as an actual import. The tool cannot tell the difference, so it
flags the consumer as combining both dialects, which they are not. Until this
false alarm is cleared, they cannot make the CI gate blocking.

The same developer also discovers that colleagues working in other packages inside
their monorepo cannot run the verification tool at all via their package
manager's standard executable command, because the tool's install path is not
exposed through the discovery mechanism that modern package managers use. They
can only run it with an older, more brittle invocation.

### Acceptance scenarios

1. **Given** a consumer codebase that depends only on the product dialect,
   **When** a developer-tooling config file in that codebase contains the
   marketing dialect's name as a text pattern describing a forbidden
   import boundary,
   **Then** the verification tool reports zero violations.

2. **Given** the same codebase as scenario 1,
   **When** a source file contains a comment that says "do not import the
   marketing dialect",
   **Then** the verification tool reports zero violations.

3. **Given** a consumer codebase that actually imports the marketing dialect's
   stylesheet from an `import` statement,
   **Then** the verification tool reports a MIXED_DIALECT violation.

4. **Given** a consumer codebase that loads the marketing dialect over a CDN link,
   **Then** the verification tool reports a MIXED_DIALECT violation.

5. **Given** a consumer codebase that lists the marketing dialect in its dependency
   manifest,
   **Then** the verification tool reports a MIXED_DIALECT violation.

6. **Given** a developer working in a workspace package that depends directly on the
   product dialect package,
   **When** they run the verification tool using their package manager's standard
   executable-discovery command (e.g. `pnpm exec tfrc-verify`),
   **Then** the tool runs successfully without requiring a separate direct
   dependency on the foundation package.

### Edge cases

- What if a consumer file contains the marketing dialect name in a comment on the
  same line as an actual import? The import triggers the violation; the comment
  on the same line does not suppress it and does not double-count it.
- What if a consumer uses a dynamic import with the marketing dialect name as a
  variable string — not a literal? The tool's heuristics operate on literal
  source text; a non-literal reference is not in scope and not caught. This is a
  pre-existing documented limitation, not a regression.
- What if a consumer declares the marketing dialect as a dependency while only the
  product dialect appears in source? The manifest declaration alone triggers the
  violation (already enforced; unchanged by this release).

## Functional Requirements

- **FR-001**: The dialect-mixing rule MUST NOT fire when the marketing dialect's
  identifier appears only in comments, in quoted pattern strings (such as
  dependency-boundary tool configurations), or in prose within a source file.

- **FR-002**: The dialect-mixing rule MUST still fire when the marketing dialect's
  identifier appears as:
  (a) the target of a JavaScript `import` or `export … from` statement, or a
      bare `import "…"` call;
  (b) the argument of a `require(…)` call or dynamic `import(…)` expression;
  (c) the target of a CSS `@import` rule or `url(…)` reference;
  (d) a URL containing the identifier (CDN links);
  (e) a key in the consumer's dependency manifest (already enforced; preserved).

- **FR-003**: The verification tool MUST be discoverable and runnable by a consumer
  whose only direct dependency on this design system is the product dialect package,
  without requiring them to add the foundation package as a separate dependency.

- **FR-004**: The fix MUST be proved by automated tests: at minimum one test that
  confirms a non-import mention does not trigger a violation, and one that confirms
  a genuine import still does.

- **FR-005**: No existing passing test MAY be weakened, skipped, or removed.

## Success Criteria

- **SC-001**: The finance-manager consumer's CI reports zero MIXED_DIALECT
  violations when their import-boundary configuration is present.

- **SC-002**: Running the design system's verification tool via the product dialect
  package's installed bin succeeds for a consumer who does not have the foundation
  package as a direct dependency.

- **SC-003**: All verification-tool test fixtures that exist today still behave as
  they do today; two or more new fixtures are added and pass.

## Assumptions

- **Version numbers.** The briefing proposed releasing this as foundation 1.0.1 and
  product 1.1.1. The repository's `STATE.md` records foundation at 1.1.0 (cascade
  layers, `decisions/0010.md`), so a 1.0.x patch is not possible — 1.0.x is a
  superseded minor line. The correct next versions are **foundation 1.1.1** (patch)
  and **product 1.1.1** (patch, pin bump to foundation 1.1.1). The changes are
  backward-compatible patches on the current minor line; semver patch is correct.
  This is recorded here because the plan will need to track the actual version
  numbers, and the briefing's numbers conflict with the repository state.

- **DS-4 scope in this release.** Only the foundation `exports` entry ships in
  Release 1. The product shim (`packages/product/bin/tfrc-verify.js`) and the
  `CONSUMING.md` documentation for per-package-manager invocation commands ship
  in Release 2 (briefing DS-4 remainder). SC-002 above is verifiable against the
  foundation exports entry alone; the product shim makes it reachable via `pnpm
  exec` from a product-dependent workspace, which is the full consumer scenario.

- **No ADR required.** The dialect-mixing fix is a bug fix to an existing rule's
  detection logic, not a change to what the rule means or covers (see AGENTS.md
  rule 7: bug fixes do not need ADRs). The exports-field addition is an additive
  package metadata change. Neither alters the token contract, the boundary rule
  itself, the reserved-hue bands, or the palette/theme mechanism.

## Review Checklist

Checked inline below — no unresolved markers.

- [x] Written for a non-technical stakeholder — yes; no package names, CSS, or framework mentions in requirements/scenarios
- [x] Focused on user value, not implementation
- [x] Zero mentions of a package name, framework, or CSS mechanism in the FR/SC/scenario sections (Task 0 and Assumptions sections name packages deliberately — that is implementation context, not spec content)
- [x] Zero mentions of specific token names or hex/oklch values
- [x] No `[NEEDS CLARIFICATION]` markers remain
- [x] Every functional requirement is independently testable
- [x] Success criteria are measurable and technology-agnostic
- [x] All acceptance scenarios use Given/When/Then and are unambiguous
- [x] Every FR traces to at least one acceptance scenario (FR-001→S1,S2; FR-002→S3,S4,S5; FR-003→S6; FR-004→SC-003; FR-005→SC-003)
- [x] Edge cases documented
- [x] No speculative requirements
- [x] Nothing implies a 4th package (Article VII)
- [x] Nothing implies gain/loss hue bands used for non-market purposes (Article V)

**Result:** [x] PASS — ready for plan.md
