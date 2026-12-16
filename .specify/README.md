# .specify

This repo follows GitHub's [Spec-Driven Development](https://github.com/github/spec-kit)
methodology. `AGENTS.md` lists the steps and the two points where work stops
for the owner's approval. This file explains the machinery.

| Path | What it is | Edit it? |
|---|---|---|
| `memory/constitution.md` | The nine articles. Supreme over every other document | Only by amendment, with an ADR |
| `templates/overrides/` | **Our** templates for spec, plan, tasks and checklist | Yes |
| `templates/*.md` | Spec Kit's own templates. The ones in `overrides/` win | No, generated |
| `scripts/`, `integrations/`, `workflows/`, `*.json` | Spec Kit's helper files | No, generated |
| `../.claude/skills/speckit-*/` | The commands for Claude Code | No, generated |

The generated files come from Spec Kit **1.5.1** and are committed, so nobody
needs to install anything to use the commands. The helper scripts need `bash`,
and some need `python3`.

## Using the commands

In Claude Code, type `/speckit-specify` and describe the feature. The next
steps are in `AGENTS.md`.

The commands remember the current specification in `.specify/feature.json`,
which is not committed. To work on an existing specification from a fresh
copy, name it once:

```bash
SPECIFY_FEATURE_DIRECTORY=specs/00N-feature-name .specify/scripts/bash/check-prerequisites.sh --paths-only
```

`specify workflow run speckit` is a separate way to run the steps from a
terminal. It is not used here: it asks for the second approval before the
tasks exist.

## Amending a finished specification

Add the `Amendment N` sections by hand. `/speckit-specify` would create a new
folder, and `/speckit-plan` leaves an existing `plan.md` as it is. The other
commands work as usual once the specification is named as shown above.

## Doing it by hand

The commands fill in templates in the right place and order. Anyone can do the
same: copy each file from `templates/overrides/` into
`specs/00N-feature-name/` as `spec.md`, `checklists/requirements.md`, `plan.md`
and `tasks.md`, and follow the steps in `AGENTS.md`.

## Updating Spec Kit

On a branch, with a clean working tree:

```bash
uvx --from specify-cli==<version> specify init --here --force --non-interactive --integration claude --script sh
```

Then, before committing:

1. `git status` must show no change to `memory/constitution.md`,
   `templates/overrides/` or this file. If it does, restore them.
2. Read the diff of the generated files. Do not edit them by hand.
3. Compare `templates/*.md` with our overrides, and take over what is useful.
4. Update the version above and in `STATE.md`.

Never put our templates directly in `templates/`: the installer overwrites
them there.
