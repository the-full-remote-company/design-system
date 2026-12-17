# Implementation Plan: Make the Next Release Reach Its Consumers

**Input:** `specs/007-release-readiness/spec.md` (approved 2026-12-17)
**Prerequisite:** `checklists/requirements.md` passed, no open questions.
**Status:** Approved 2026-12-17 by the owner

## Technical Context

- **Packages touched:** all three. No stylesheet changes in any of them.

| Package | From | To | Change |
|---|---|---|---|
| `@tfrc/foundation` | 1.2.2 | 1.2.3 | Help text and comments of `tfrc-verify`, README |
| `@tfrc/product` | 1.2.4 | 1.2.5 | Pin to foundation 1.2.3, README |
| `@tfrc/marketing` | 1.1.0 | 1.2.0 | Pin from foundation 1.0.0 to 1.2.3, `tfrc-verify` command, README |

- **Repository version:** 1.3.8.
- **New tokens:** none.
- **Reserved hues:** not touched.
- **Dependencies:** none added.

## Constitution Check *(Phase -1)*

#### Simplicity Gate (Article VII)
- [x] Stays within 3 top-level packages. The name `tfrc-verify` is not claimed on npm, because that would be a
      fourth.
- [x] Nothing speculative. Every check covers a failure that has happened or that a test reproduced.

#### Anti-Abstraction Gate (Article VIII)
- [x] No new abstraction layer. Marketing gets the same four-line file that product already has.
- [x] No token changes.

#### Contract Gate (Article III / IV)
- [x] `tokens.css` files are unchanged.
- [x] No raw value added to component code.

#### Boundary Gate (Article VI)
- [x] Marketing and product still import only from foundation.

#### Article II and IX
- [x] The new rules are scripts with exit codes, each with a test that is seen to fail.
- [x] The check reads the real packages and guides. Its test works on temporary copies with one fault each, the
      exception already used in `specs/002` and `specs/006`.

## Phase 0 — Research

All of this was run, not assumed.

### Which command is safe

A registry on this machine served a fake `tfrc-verify`. Each command ran in a project without the real tool:

| Command | Ran the fake package |
|---|---|
| `npx tfrc-verify` (documented today) | **yes** |
| `npm exec tfrc-verify` | **yes** |
| `npx --no tfrc-verify` | no on a clean machine, **yes** after one earlier `npx` run left it in the cache |
| `pnpm exec tfrc-verify`, `yarn tfrc-verify` | no |
| A `package.json` script, through `npm run`, `pnpm run` or `yarn run` | no, it fails with "command not found" |

**Decision:** document one way for everyone, a script in the consumer's `package.json`:

```json
"scripts": { "verify:design": "tfrc-verify" }
```

It is the same for every package manager, works from a subfolder, and needs no `--dir` in a larger repository
when it sits in the part that installs the dialect.
**Rejected:** `npx --no`, because of the cache. A separate command per package manager, because npm has no safe
one.

### Does it run for everyone

With a marketing package that has the new command, the script ran with npm, pnpm and Yarn 1, for both dialects,
in a single project and in a workspace. **Not tested yet:** a current Yarn (4). A task covers it.

### How to notice changed contents

npm records the commit that each version was published from. All published versions of ours have it.
**Decision:** before publishing, compare each package folder with that commit. Any difference under an
already published version stops the release.
**Rejected:** comparing packed files, because a newer npm can pack the same files differently. Comparing with the
last tag, because a tag whose release failed says nothing about what npm has.

### How to keep the guide current

**Decision:** name no version number. `npm install @tfrc/marketing --save-exact` installs the newest version and
pins it exactly. A number that is not there cannot go stale.
**Rejected:** a number that every release must update, which is what failed.

## Phase 1 — Design

### 1. Packages (FR-001, FR-006)

- `packages/marketing/package.json`: version, pin, `bin`, and `bin` in `files`.
- `packages/marketing/bin/tfrc-verify.js`: passes on to foundation's tool, as in product.
- Versions and pins as in the table above.

### 2. One script: `scripts/check-release.js` (FR-002, FR-003, FR-005, FR-007)

Without options it needs no network, and runs in `npm run verify`, `ci.yml` and `publish.yml`:

| Rule | Fails when |
|---|---|
| Pin | a dialect does not name exactly the foundation version in this repository |
| Self-check | a dialect does not ship a `tfrc-verify` command, or the file is missing |
| Guide versions | a guide names an `@tfrc/*` version other than the one in this repository |
| Guide commands | a guide or the tool's help tells people to run `tfrc-verify` through `npx`, `npm exec`, `pnpm dlx` or `yarn dlx` |

With `--published` it also asks npm, and runs in `publish.yml` before anything is published:

| npm's answer | Result |
|---|---|
| The version does not exist | pass, it will be published |
| It exists, and the folder is the same as at its commit | pass, it will be skipped |
| It exists, and the folder differs | fail, and name the package and files |
| No answer, or no commit recorded | fail, because it cannot be checked |

The last-but-one row is what stops a silent skip. The second row keeps a half-finished release restartable.
`--published` is not part of the pull request checks, so that an npm outage cannot block a merge.
`publish.yml` needs the full Git history for it.

*Guides* are `README.md`, `CONSUMING.md`, `CONSUMERS.md`, `ARCHITECTURE.md` and the Markdown files in
`packages/`. ADRs, specs and the changelog are history and are not checked.

### 3. Test: `scripts/test-check-release.js` (FR-009)

Copies the files the check reads into a temporary repository, adds one fault, and expects a failure that names
it. For `--published`, a small stand-in for `npm` gives each answer in the table. It joins `npm run verify` and
`ci.yml`.

### 4. Guides (FR-004, FR-007, FR-008)

- `CONSUMING.md`: install commands without a number, for all three package managers. One section on the
  `verify:design` script, the CI step that runs it, and a sentence on why not `npx`.
- `CONSUMERS.md`, `README.md`, `ARCHITECTURE.md`, `packages/foundation/README.md` and the tool's help: the new
  command.
- `CONTRIBUTING.md`: every foundation release raises both dialects. Run `check-release.js --published` before
  tagging.
- `CHANGELOG.md`, for marketing consumers:
  - Their own layered base styles now win over our reset, for example page margin, box sizing and focus outline.
  - The reduced-motion rule can no longer be overridden by layered `!important` rules in later layers.
  - New self-check messages: `LAYER_ORDER`, `PRIMITIVE_TOKEN` (a warning), and more ways of loading the other
    dialect are found by `MIXED_DIALECT`.

### 5. Records

- `decisions/0012`: consumers run the self-check through a package script, and every dialect ships the command.
  `0009` gets a forward link, because it names `npx`.
- `STATE.md`: versions, and the command consumers use.

### 6. How the outcome is proven (SC-001 to SC-006)

| Criterion | Proof |
|---|---|
| SC-001, SC-003 | Pack all three and install each dialect with npm, pnpm, Yarn 1 and Yarn 4. Check the foundation version and run the script |
| SC-002 | Show a page with a layered body margin in the built-in browser, before and after, for both dialects |
| SC-004 | Repeat the fake registry test with the documented commands |
| SC-005 | Run the new check on `master`, and on a copy with marketing corrected but not raised |
| SC-006 | Compare computed styles of every component, published against new, for both dialects |

The packages are packed locally, because the new versions are not on npm before the release.

## Files

```
packages/{foundation,marketing,product}/package.json
packages/marketing/bin/tfrc-verify.js              ← new
packages/foundation/bin/tfrc-verify.js             ← help text and comments only
packages/*/README.md
scripts/check-release.js, test-check-release.js    ← new
.github/workflows/ci.yml, publish.yml, package.json
CONSUMING.md, CONSUMERS.md, README.md, ARCHITECTURE.md, CONTRIBUTING.md
decisions/0012-*.md, 0009-*.md (forward link)
STATE.md, CHANGELOG.md
```

## Limits

- `publish.yml` cannot be tried without publishing. Its new step is run by hand against the real npm first.
- Versions already on npm keep their old foundation. Consumers get the fix when they upgrade.
- If a consumer keeps using `npx`, we cannot see it. The tool itself cannot warn, because the danger only exists
  when it is not installed.

## Complexity Tracking

No gate is unchecked.

## Ready for `/speckit-tasks`

- [x] All Constitution Check boxes are either checked or justified above
- [x] Phase 1 artifacts are concrete enough to derive tasks from
