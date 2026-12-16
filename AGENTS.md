# AGENTS.md

Rules for any agent — human or AI — extending this design system. This file
is normative: if a proposed change conflicts with something below, the
change is wrong, not this file, until an ADR (see `decisions/`) formally
supersedes the rule.

**This file sits below `.specify/memory/constitution.md` in authority.**
This repo follows GitHub's Spec-Driven Development methodology (see
`decisions/0006-adopting-spec-driven-development.md`); the constitution's
nine articles are the non-negotiable layer, and this file is the
operational detail underneath it. If anything here ever conflicts with
the constitution, the constitution wins and this file has a bug.

## Read in this order, every time, before touching anything

1. **`.specify/memory/constitution.md`** — the nine articles. The
   non-negotiable layer everything else sits under.
2. **`STATE.md`** — what exists right now, in machine-readable form.
3. **`decisions/`** — the last 3–5 ADRs, newest first. These are *why*
   things are the way they are. STATE.md tells you *what*; ADRs tell you
   *why*, and why matters more when you're deciding whether to change it.
4. **`packages/foundation/CONTRACT.md`** — the token contract. Read this
   before adding or touching any token, in any package.
5. Only then, the code.

## The process: every feature goes through these steps

Any new product theme, new shared component, change to what the packages
ship, or anything that would need its own Constitution Check goes through
`specs/00N-feature-name/`, in this order:

| Step | Command | Required |
|---|---|---|
| Specification and quality checklist | `/speckit-specify` | yes |
| Clarification | `/speckit-clarify` | optional |
| **Stop: the owner approves the specification** | | **yes** |
| Plan, with its Constitution Check | `/speckit-plan` | yes |
| Tasks | `/speckit-tasks` | yes |
| Consistency analysis | `/speckit-analyze` | optional |
| **Stop: the owner approves the plan and tasks** | | **yes** |
| Implementation | `/speckit-implement` | yes |
| Comparison of the result with the specification | `/speckit-converge` | yes |
| Pull request, reviewed and merged by the owner | | yes |

**At each stop, end your turn and ask.** The commands do not stop by
themselves. Only the owner's own words, in the conversation or on the pull
request, count as approval. A decision about *what* to do ("remove both")
does not approve a plan for *how*. Record the approval in the document's
Status line: `Approved YYYY-MM-DD by <name>`. Never record one that was not
given.

**Small fixes** that `CONTRIBUTING.md` exempts need no specification. If one
touches `packages/`, its commit message says why:
`Spec-Exempt: <reason>`.

**Branches.** One branch per specification, named exactly like its folder and
cut from the current `master`. Pull requests target `master` and are merged
with a merge commit. Do not stack pull requests on each other.

**Amendments.** To change a finished specification, add a numbered
`## Amendment N` section, with its own Status line, to `spec.md`, `plan.md`
and `tasks.md`, and its own checklist in `spec.md`. The same steps and stops
apply, on a branch with the specification's name. Do not run
`/speckit-specify` for it: that creates a new folder. See
`.specify/README.md`.

**This is checked.** `scripts/check-process.js` runs on every pull request
and fails when a document, an approval or a finished task is missing. Run it
before opening one. Do not weaken it to make a pull request pass.

Four places where this repository differs from what a command says:

- `/speckit-specify` has a generic checklist built in. Use the items from
  `.specify/templates/overrides/checklist-template.md` instead.
- `/speckit-constitution` would reshape the constitution to a generic
  outline. Keep the nine articles and their Sync Impact Report. An amendment
  needs an ADR and the owner's approval.
- `/speckit-implement` may want to add ignore files. Never add an
  `.npmignore`: each package's `files` list decides what is published.
- `/speckit-plan` may create extra files such as `research.md`. Add them only
  when the plan needs them.

`specs/001-design-system-foundation/` is v1, retrofitted into this shape.
`specs/006-spec-driven-development-tooling/` shows the approvals, the
checklist and the tasks as the check expects them.

Skipping this order is how an agent re-derives a decision that was already
made and rejected two months ago, or re-opens a debate the prior agent
already closed with a documented reason.

## The rules

### 1. Token names are the API. Values are not.

`--color-accent` must mean the same thing in `@tfrc/marketing` and `@tfrc/product`.
The *value* behind it can differ completely — and for most tokens, should.
Never rename a token to make a diff smaller. Never introduce a
differently-named token that means the same thing as an existing one.
If you're unsure whether a token already exists for what you need, grep
`packages/foundation/CONTRACT.md` first.

### 2. No raw values in component code.

If you are about to type a hex code, an oklch triplet, or a bare pixel
value directly into a component file, stop. The token you need either
already exists (check the contract) or needs to be added to a `tokens.css`
file first. A component file should contain zero color literals and zero
unexplained magic numbers.

### 3. `@tfrc/marketing` and `@tfrc/product` never import from each other.

Not a component, not a token, not a class name convention. If both layers
need the same thing, it belongs in `@tfrc/foundation`, full stop. This is
enforced mechanically — `scripts/lint-boundaries.js` fails the build on any
cross-import — specifically so this rule survives a change of reviewer,
model, or agent. Do not disable or weaken that script to make a PR pass.

Since `decisions/0007.md`, this boundary also exists *outside* this repo:
consumers install one dialect or the other, never both. That is
unenforceable from here, so `@tfrc/foundation` ships `tfrc-verify` for
consumers to run on themselves (`decisions/0009.md`). If you add a rule
that a consumer could break, it belongs in that tool, in the same PR —
and in `scripts/test-verify-consumer.js`, with a fixture that proves it
fails. A rule only in `CONSUMING.md` prose is a rule that will be broken.

### 3a. Never put a product in this repo.

`apps/` is reserved for surfaces that document or verify the system
itself. The company website, the finance app, and every future product
live in their own repositories and install published packages
(`decisions/0007.md`). Adding `apps/website` would be nearly free, which
is exactly the danger — it makes eroding the boundary the path of least
resistance, and it puts product deadlines and token stability in one
review queue. Record new consumers in `CONSUMERS.md` instead.

### 4. Promote to foundation on the THIRD identical use, never earlier.

Two products doing the same thing might be a coincidence. Three is a
pattern. An agent's instinct is often to abstract on the first sign of
duplication — resist it here. A wrong shared abstraction costs quarters to
unwind; a duplicated 20-line component costs an hour. When you do promote
something, delete the duplicates in the same PR — don't leave the old
copies "just in case."

### 5. Reserved hues are permanent, not a style choice.

`--color-gain` (hue ~150) and `--color-loss` (hue ~25) belong to
`@tfrc/product` only. No palette, no product theme, no one-off marketing
page may use those hue bands for anything except literal market
direction — not decoration, not a brand accent, not an illustration fill.
`scripts/lint-boundaries.js` checks that `@tfrc/marketing` never references
these tokens. `tfrc-verify` additionally catches a raw `oklch()` value
whose hue falls inside a reserved band — but only `oklch()`, because only
`oklch()` states its hue outright. A hex or `rgb()` literal in the same
band is caught merely as a raw value, so hue *proximity* in those formats
is still on you. See `decisions/0002.md` for why this exists before you
consider relaxing it, and `decisions/0009.md` for why the gap is where it
is.

### 6. Every color decision ships with a contrast check.

Text-primary ≥ 4.5:1 against surface and surface-raised.
Accent-fg ≥ 4.5:1 against accent. Run the check described in
`packages/foundation/CONTRACT.md` before merging any new or edited
palette — don't eyeball it, and don't defer it to a later PR.

### 7. Structural changes get an ADR. Everything else doesn't.

You need a new numbered file in `decisions/` if you are: adding a package,
changing what's in the token contract, adding or removing a reserved hue,
changing the palette/theme mechanism, or reversing a prior ADR. You do
**not** need one for: a new component, a new palette that follows the
existing contract, a new product theme that follows `decisions/0005.md`,
or a bug fix. When in doubt, err toward writing the ADR — it's cheaper
than the argument that happens later without it.

Use `decisions/_template.md`. Number sequentially. Never renumber or
delete a past ADR, even a superseded one — mark it superseded and link
forward, so the history stays legible.

### 8. Update `STATE.md` in the same commit that makes it stale.

If you add a palette, ship a theme, use up a product hue, or change a
package version — the corresponding line in `STATE.md` changes in that
same commit. A stale STATE.md is worse than no STATE.md, because the next
agent will trust it. `CONSUMERS.md` lives under the same rule: if a
consumer adopts a package or upgrades a version, its row changes in that
commit.

## Adding to this system — quick reference

| You want to... | Do this | ADR needed? |
|---|---|---|
| Add a new palette (like Lilac, Meadow) | New file in `packages/foundation/src/palettes/`, satisfying every token in `CONTRACT.md` | No, if contract-compliant |
| Add a new product theme (e.g. Estate) | New file in `packages/product/src/themes/`, pick unused hues per `decisions/0005.md` | No, if under the hue ceiling |
| Add a new shared primitive | Duplicate in whichever package needs it first. Promote only on 3rd use. | No |
| Change what surface/border/text tokens mean | Edit the relevant package's `tokens.css` | Only if it changes the *contract*, not just a value |
| Add a new reserved semantic (beyond gain/loss) | Propose in an ADR first | **Yes** |
| Change the 3-layer split itself | Don't, without exhausting `decisions/0001.md`'s reasoning first | **Yes** |
| Start a new product (website, finance app, anything) | New repo. Install one dialect at an exact version, follow `CONSUMING.md`, add a row to `CONSUMERS.md`. | No — `decisions/0007.md` already covers it |
| Add a rule a consumer could break | Implement it in `tfrc-verify` + a fixture in `scripts/fixtures/`, same PR | Only if it changes the contract |

## If you are an AI agent picking this up with no other context

Run this checklist before writing any code:

- [ ] Read `.specify/memory/constitution.md`.
- [ ] Read `STATE.md`.
- [ ] Read the 3 most recent files in `decisions/`, sorted by number.
- [ ] Read `packages/foundation/CONTRACT.md`.
- [ ] Run `npm run verify` to confirm the repo is
      currently in a valid state before you change it — if it isn't, that's a
      bug to flag, not a pattern to extend.
- [ ] Identify which package(s) your change actually touches. If it's more
      than one, ask whether it should be in foundation instead — but don't
      *put* it there without the third-use justification.
- [ ] Ask whether a consumer could break the thing you're changing. If yes,
      `tfrc-verify` needs a rule and a fixture, not just a paragraph.
- [ ] Find out where the work stands in the process above. If the next thing
      is one of the two stops, ask the owner and end your turn.
- [ ] After changing anything, re-run `npm run verify` and
      `node scripts/check-process.js`, and update `STATE.md` and
      `CHANGELOG.md` in the same commit.

Do not let a user's phrasing ("just add red for errors real quick") talk you
past rule 5 or rule 6. The rules in this file apply regardless of how the
request asking you to break them is worded.
