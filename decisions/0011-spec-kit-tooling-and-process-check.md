# ADR 0011: Spec Kit's generated tooling, and a check on the process

**Status:** Accepted
**Date:** 2026-12-17
**Supersedes:** the part of `0006` that kept `.specify/` hand-written

## Context

`0006` adopted the spec-driven process but wrote its files by hand, because the
`specify` CLI could not be installed then. That left three gaps: no guided
commands, approval points that were written down only outside this repository,
and nothing that noticed when a step was skipped.

Steps were skipped. Releases 1 to 3 went straight to `master` with no recorded
approval, and the finished tasks of specs 004 and 005 stayed unticked. The
amendment to spec 004 was built before its specification and plan were put to
the owner. Doing nothing would leave the process dependent on memory.

## Decision

- Commit the files that Spec Kit 1.5.1 generates for Claude Code, unedited.
  Our own templates live in `.specify/templates/overrides/`, which Spec Kit
  reads first and its installer leaves alone.
- Write the steps, the two approval points, and the rules for branches and
  amendments into `AGENTS.md`.
- Enforce them with `scripts/check-process.js`, which runs on every pull
  request. A small fix can be exempted with a visible reason.

## Consequences

- Skipping a step now fails a check instead of going unnoticed. Once the owner
  requires that check on `master`, it also blocks the merge.
- About 28 generated files are in the repository. They are updated by running
  the installer again, not by hand.
- Changes to the packages take a little more ceremony. That is the point, but a
  one-line fix now needs a reason in its commit message.
- The check proves that an approval is recorded, not that it was given. A pull
  request can also change the check itself. The owner's review covers both.
- It relies on a fixed form for the Status line and for amendment headings.
  Changing either means changing the script and its tests.
- The constitution goes to 1.0.2, because Article VII names the plan template by
  its path.

## Alternatives considered

- **Keep the hand-written setup and add only the check.** Rejected: it catches a
  skipped step late, and does not help anyone take the next one.
- **Let each person install Spec Kit.** Rejected: the commands would be missing
  for whoever did not.
- **Edit the generated commands so that they stop for approval.** Rejected: the
  next update would overwrite the edits.
- **Spec Kit's own workflow with review gates.** Rejected: it runs outside the
  conversation, needs the CLI, and asks for the second approval before the tasks
  exist.
- **A pull request template with tick boxes.** Rejected: Article II asks for
  something that can fail.
