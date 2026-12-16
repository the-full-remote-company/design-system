# Feature Specification: Make the Spec-Driven Process Guided and Enforced

**Branch:** `006-spec-driven-development-tooling` | **Date:** 2026-12-17 | **Status:** Approved 2026-12-17 by the owner, implemented 2026-12-17
**Input:** Owner request, 2026-12-17: find out whether this repository is fully set up for Spec Kit
with Claude Code, so that every step of the process is followed every time, and close the gaps.

---

## Background

The repository adopted the process in August 2026 (`decisions/0006`). Its documents were written by
hand because the official tool could not be installed then. A check on 2026-12-17 found:

| Part | Today |
|---|---|
| Principles, document templates, numbered specs | In place and adapted to this repository |
| Guided steps inside the coding assistant | None |
| Approval points | Written only in a briefing that is not part of the repository |
| Automatic check that a change went through the process | None |
| Rules on the main branch | Deleting and force-pushing are blocked. Direct pushes, and merges with failing checks, are possible |

The effect is visible. Releases 1–3 went straight to the main branch. Specs 003–005 keep their quality
checklist inside the specification instead of in its own file. The 26 original tasks of spec 004 are still unticked although the work is finished.

## User Scenarios & Testing

### Primary story

The owner directs changes to the design system, and a coding assistant carries most of them out. The
owner wants each change to be described, approved, planned and checked before it ships, without
having to remind anyone. Today that depends on whoever does the work reading and remembering the
rules. The owner wants the steps to be offered at the right moment, and a change that skipped them to
be stopped before it reaches the main branch.

### Acceptance scenarios

1. **Given** a fresh copy of the repository opened in the coding assistant,
   **When** someone starts a new feature,
   **Then** every step of the process is available as a ready-made command, with no extra setup.

2. **Given** someone uses those commands,
   **When** a document is created,
   **Then** it follows this repository's own templates, including its checks against the constitution.

3. **Given** a specification has just been written,
   **When** the owner has not approved it,
   **Then** the assistant stops and asks, and does not write the plan.

4. **Given** a plan and task list have just been written,
   **When** the owner has not approved them,
   **Then** the assistant stops and asks, and does not start the work.

5. **Given** a proposed change to what the packages ship,
   **When** it belongs to no specification, or to one with a missing document, an open question, a
   missing approval or an unexplained unfinished task,
   **Then** an automatic check fails and says what is missing and how to fix it.

6. **Given** a small fix that the contribution guide exempts from the process,
   **When** its author declares the exemption with a reason,
   **Then** the check passes and shows the exemption and its reason.

7. **Given** a change that only edits documentation or specifications,
   **When** the automatic check runs,
   **Then** it passes without asking for a specification or an exemption.

8. **Given** a change whose automatic checks are failing or have not finished,
   **When** someone tries to put it on the main branch,
   **Then** they cannot, either directly or through a proposed change.

9. **Given** the official tool is updated later,
   **When** a maintainer refreshes it by following the repository's instructions,
   **Then** the constitution and this repository's own templates are unchanged.

10. **Given** a contributor who reads the repository's guidance,
    **When** they look for how the process works,
    **Then** every document describes the same steps, and none says the tool was never used.

### Edge cases

- **An amendment to an existing specification** goes through the same steps and approvals. It stays in
  that specification's folder and on a branch with its name.
- **An amendment to a finished specification after its branch was merged** starts from the current main
  branch.
- **Older specifications** (001–005) are not failed for gaps in their original scope. Their amendments
  are checked like any other.
- **A task that cannot be finished yet**, such as one waiting for an outside person, may stay open if it
  states why. Spec 002 has one.
- **A change that touches shipped packages and several specifications** must satisfy the check for each
  specification it changes.
- **An approval the assistant wrote without the owner's say** cannot be detected automatically. The
  check proves that an approval is recorded, not that it was given. The owner's review of the proposed
  change is the safeguard.
- **An urgent fix** uses the exemption. There is no silent way around the check.

## Functional Requirements

- **FR-001**: Every step of the process MUST be available in the coding assistant from a fresh copy of
  the repository: principles, specification, clarification, checklist, plan, tasks, consistency
  analysis, implementation, and comparison of the result with the specification.
- **FR-002**: Those steps MUST produce documents from this repository's own templates.
- **FR-003**: Adding or refreshing the official tool MUST NOT change the constitution or this
  repository's templates.
- **FR-004**: The repository's rules MUST state the required steps in order, which are optional, and the
  two points where work stops for the owner's approval: after the specification, and after the plan and
  tasks.
- **FR-005**: The repository's rules MUST state how branches, amendments and merges work in the process.
- **FR-006**: An automatic check MUST fail when a change to what the packages ship has no complete
  specification. Complete means: all required documents exist, no question is open, the owner's approval
  is recorded, and every task is done or says why it is not.
- **FR-007**: Each failure MUST say what is missing and how to fix it.
- **FR-008**: The check MUST accept a declared exemption with a reason, and MUST always show it.
- **FR-009**: The check MUST NOT apply to changes that leave shipped packages untouched, except that a
  specification changed by the proposal must still be complete for its recorded stage.
- **FR-010**: The check itself MUST be tested with examples that pass and examples that fail for each
  reason in FR-006.
- **FR-011**: The main branch MUST accept changes only through a proposed change whose automatic checks
  have passed.
- **FR-012**: The repository's documents MUST agree with each other and with the new setup, including the
  statements that the official tool was never run.
- **FR-013**: The original tasks of spec 004 MUST be re-checked and ticked where they hold, as was done
  for spec 005.

## Success Criteria

- **SC-001**: From a fresh copy, a person can start a new specification with one command and no setup.
- **SC-002**: Each reason in FR-006 is shown to fail the check, and a complete example is shown to pass.
- **SC-003**: Replaying the history, the check would have failed Release 2 for its missing approval and
  unticked tasks.
- **SC-004**: A direct push to the main branch is refused.
- **SC-005**: Refreshing the official tool in a copy of the repository changes neither the constitution nor
  the repository's templates.
- **SC-006**: All existing checks still pass, and nothing the packages ship changes.
- **SC-007**: No specification has an unfinished task without a stated reason.

## Assumptions

- **Approval is recorded in the specification's status line**, with the date, as in specs 003–005. The
  plan has its own status line for the second approval.
- **One approval covers the plan and tasks together.** That is how specs 003–005 were handled.
- **The optional steps stay optional.** Spec Kit marks clarification, the extra checklist and consistency
  analysis as optional. This repository already requires the quality checklist, so that one is required
  here. Comparing the result with the specification is also required, because the gaps in specs 003 and
  005 were the kind it looks for.
- **The exemption follows the contribution guide**, which already lets a small fix go without a
  specification. This feature does not change what counts as small.
- **The owner changes the main-branch settings**, because they are security settings of the hosting
  service. This feature supplies the exact settings to choose.
- **The owner may keep a personal bypass for emergencies.** The current rule gives a bypass to
  organization administrators and to one named account. Whether to keep it is the owner's choice. SC-004 is tested with an account that has no bypass,
  or with the bypass switched off.
- **An architecture decision record is needed.** This changes decision 0006, which chose hand-written
  files, so a new record supersedes that part.
- **The constitution may need a small amendment** if the process check becomes one of its named checks.
  The plan decides this, following the constitution's own amendment rules.

## Out of scope

- Judging automatically whether a specification is good, or whether an approval was really given.
- Rewriting specs 001–005, beyond ticking the tasks in FR-013.
- The wording of `AGENTS.md` rule 4, and the contrast work (Release 4). The contrast work should be the
  first feature to use this setup.
- Publishing a release.

## Corrections after approval

Made on 2026-12-17 during implementation:

- **Background:** the approved text said that specs 003–005 have no quality checklist. They have one,
  inside `spec.md`.
- **Older specifications (edge case):** the approved text would have failed an old specification as soon
  as its documents changed. FR-013 changes one, so the two contradicted each other. The text now says what
  the approved plan says.

## Review Checklist

See `checklist.md` in this folder.
