# ADR 0012: Consumers run the self-check through a package script, and a release ships a complete set

**Status:** Accepted
**Date:** 2026-12-17
**Supersedes:** the part of `0009` that tells consumers to run `npx tfrc-verify`

## Context

An audit before release 1.3.8 found that what we released was not what a consumer got:

- Both dialects at 1.1.0 named foundation 1.0.0. The layered reset of `0010`, and every later improvement of
  `tfrc-verify`, never reached anyone.
- Only `@tfrc/product` had a `tfrc-verify` command of its own, and that was not released. With a strict package
  manager, a marketing consumer had none.
- `npx tfrc-verify` looks on the public registry when the tool is not installed. We do not own that name. With a
  fake package under that name on a local registry, `npx` ran it. `npx --no` ran it too, once an earlier run had
  left it in the cache.

`publish.yml` also skips a version that npm already has. A corrected dialect with an unchanged number would have
looked like a successful release.

## Decision

- Consumers run the check from a script in their own `package.json`: `"verify:design": "tfrc-verify"`. Every
  dialect ships that command.
- Every foundation release raises both dialects, which name it exactly.
- Guides do not name version numbers for installing.
- `scripts/check-release.js` enforces all three. With `--published` it also stops a release in which a package
  changed under a version that npm already has.

## Consequences

- One documented command works for every package manager and cannot run a stranger's code.
- The two dialects are released more often, sometimes only for a new foundation.
- Even a corrected typo in a package's README needs a new version before the next release, because npm shows
  that file.
- A release now depends on npm answering. If it does not, the release stops and can be started again.
- A consumer who keeps using `npx` is not warned. The danger exists only while the tool is not installed, so the
  tool cannot see it.

## Alternatives considered

- **Claim the name `tfrc-verify` on npm.** Rejected: a fourth package to own and keep safe, against Article VII.
- **`npx --no tfrc-verify`.** Rejected: not safe once the cache holds a package of that name.
- **A different command for each package manager.** Rejected: npm has no safe one.
- **Let dialects name a range of foundation versions.** Rejected: a consumer's look could change without a
  decision, which is why versions are exact.
- **Compare packed files instead of commits.** Rejected: a newer npm can pack the same files differently.
