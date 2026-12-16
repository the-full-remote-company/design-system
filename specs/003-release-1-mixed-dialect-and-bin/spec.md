# Feature Specification: Release 1 — Verification False-Positive Fix & Tool Discoverability

**Branch:** `003-release-1-mixed-dialect-and-bin` | **Date:** 2026-12-03 | **Amended:** 2026-12-16
**Status:** Original scope implemented (`507d4b2`), unpublished. Amendment 1 approved and implemented 2026-12-16, unpublished.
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

---

## Amendment 1 — Close the detection gaps (2026-12-16)

**Status:** Approved by the owner on 2026-12-16. Designed in `plan.md` and broken
down in `tasks.md`, under the same heading. Implemented 2026-12-16.

### Why

A re-check on 2026-12-16 found that the implementation does not fully meet
FR-001 or FR-002. Some genuine loads of the marketing dialect, which the
published tool catches, now pass unnoticed unless the root dependency
manifest also declares that dialect. Some harmless comments still raise a
false alarm. Two reference kinds from the briefing have no test of their own.
None of this has been published, so no consumer is affected yet.

| Observed on `aeb429a`, product-only manifest | Expected | Actual |
|---|---|---|
| `@import url(@tfrc/marketing)` (no quotes) | violation | pass |
| `@import"@tfrc/marketing"` (no space) | violation | pass |
| `@import "~@tfrc/marketing"` | violation | pass |
| `@import` or `<link href>` of a `node_modules/@tfrc/marketing/…` path | violation | pass |
| `<link href="//cdn…/@tfrc/marketing@…">` | violation | pass |
| `import()` with a template literal and no substitution | violation | pass |
| `import()`, or `import … from`, with the specifier on the next line | violation | pass |
| `// do not write: import "@tfrc/marketing"` | pass | violation |
| `// see https://www.npmjs.com/package/@tfrc/marketing` | pass | violation |
| `message: "Do not import from '@tfrc/marketing' here"` | pass | violation |

### Additional acceptance scenarios

7. **Given** a consumer that declares only the product dialect,
   **When** a file genuinely loads the marketing dialect in any form marked
   "violation" in the table above,
   **Then** the verification tool reports a MIXED_DIALECT violation.

8. **Given** the same consumer,
   **When** a comment contains a disabled import of the marketing dialect, or a
   link to its public page,
   **Then** the verification tool reports zero violations.

9. **Given** the same consumer,
   **When** a lint message tells developers, in a sentence, not to import the
   marketing dialect,
   **Then** the verification tool reports zero violations.

10. **Given** a consumer whose dependency manifest declares both dialects and
    whose files mention neither,
    **Then** the verification tool reports a MIXED_DIALECT violation.

11. **Given** a consumer that declares only the product dialect,
    **When** a script imports the marketing dialect and nothing else refers to it,
    **Then** the verification tool reports a MIXED_DIALECT violation.

### Additional edge cases

- A genuine load with a comment beside it, on the same line, is still reported.
- A web address contains the same characters that begin a comment in some
  languages. That must not cause a genuine load by web address to be ignored.
- A load is still reported when it follows a comment that has already ended.
- A non-comment web address containing the marketing dialect's name is still
  reported, even if it is only a link. This keeps FR-002(d) and the briefing's
  DS-3 decision as they are.
- If the tool cannot tell whether a reference is genuine, it reports it. A false
  alarm is visible; a missed mix is not.

### Additional functional requirements

- **FR-006**: The dialect-mixing rule MUST detect a genuine load regardless of
  optional quoting, optional spacing, line breaks within the statement, or
  whether the address is a package name, an installed-file path, or a web
  address with or without its scheme. This clarifies FR-002.
- **FR-007**: The dialect-mixing rule MUST ignore commented-out loads, web
  addresses in comments, and import-like wording inside a longer quoted
  sentence. This clarifies FR-001.
- **FR-008**: Every form in the table above, and each edge case that states an
  outcome, MUST have an automated test.
- **FR-009**: Script import and manifest-only declaration MUST each be tested in
  isolation, so that one kind of reference cannot hide a failure to detect another.

### Additional success criteria

- **SC-004**: All ten forms in the table produce their expected result.
- **SC-005**: Each new test for a form whose actual result is wrong today is
  observed failing before the fix and passing after it.
- **SC-006**: Every test that exists today still passes unmodified.

### Amendment assumptions

- **Publication.** Foundation 1.1.1 and product 1.1.1 were never published, and
  `master` has moved on to 1.2.0 and 1.2.1. The fix therefore ships in the next
  published versions, not as 1.1.1. `plan.md` settles the exact numbers.
- **No new escape hatch, runtime dependency or ADR.** The briefing rules out the
  first two. This is a bug fix to an existing rule (`AGENTS.md` rule 7).

### Out of scope for this amendment

- The same false alarm in the other direction: a marketing consumer that only
  mentions the product dialect.
- Dependencies declared in workspace manifests below the scanned root.
- Names assembled at run time, as already stated in the original edge cases.
- The R4 reading in the Task 0 table, which is disputed and awaits an owner
  ruling. It affects DS-6 in Release 2, not this release.

### Amendment review checklist

- [x] Requirements and scenarios focus on outcomes; literal code appears only in
  the evidence table
- [x] No `[NEEDS CLARIFICATION]` markers remain
- [x] Every requirement is independently testable
- [x] Success criteria are measurable
- [x] Scenarios use Given/When/Then and are unambiguous
- [x] Every requirement traces to a scenario or criterion (FR-006→S7; FR-007→S8,S9;
  FR-008→SC-004,SC-005; FR-009→S10,S11)
- [x] Edge cases documented; no speculative requirements
- [x] Nothing implies a 4th package (Article VII) or reuses the reserved hues (Article V)

**Result:** [x] PASS — approved 2026-12-16

---

## Review Checklist (original scope)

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
