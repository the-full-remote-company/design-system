# Feature Specification: Make the Next Release Reach Its Consumers

**Branch:** `007-release-readiness` | **Date:** 2026-12-17 | **Status:** Approved 2026-12-17 by the owner, implemented 2026-12-17
**Input:** Owner request, 2026-12-17, after an audit of the repository: make the next release reach its
consumers correctly. Both published dialects still install an outdated shared foundation, the setup guide
names an old version, one group of consumers cannot run the self-check, and the documented self-check
command can run a stranger's code.

---

## Background

The design system ships in three parts: a shared foundation, and two dialects built on it (marketing and
product). A consumer installs one dialect, and the foundation comes with it. A self-check tool, which is part
of the foundation, tells a consumer whether they follow the rules.

An audit on 2026-12-17 found four gaps between what we released and what a consumer gets:

| # | Gap | Evidence |
|---|---|---|
| 1 | Both published dialects bring along the very first foundation, not the one released with them | The improvement released on 2026-09-01, which lets a consumer's own styles win over ours, arrived only in part: our reset still wins. The self-check they get is just as old |
| 2 | The setup guide tells people to install an old version | It then describes features which that version does not have |
| 3 | Marketing consumers who use a strict package manager have no self-check | Trying to run it gives "command not found" |
| 4 | The documented self-check command looks on the public registry when the tool is not installed | Nobody owns that name there today, so anyone could claim it. Their code would then run on our consumers' build machines |

The product dialect is already corrected for gap 1 in this repository, but not released. The marketing dialect
is not corrected. Nothing noticed, because no check compares the versions.

## User Scenarios & Testing

### Primary story

An engineer starts the company website. They follow the setup guide, install the marketing dialect, and add the
self-check to their build. They expect to get what the guide describes: their own styles win where the guide
says they do, and the self-check runs the current rules. They also expect that following our guide never runs
code from someone we do not know.

### Acceptance scenarios

1. **Given** the next release of either dialect,
   **When** a consumer installs it,
   **Then** they get the shared foundation from that same release.

2. **Given** a consumer on that release with their own base style, such as a page margin, placed as the guide
   describes,
   **When** the page is shown,
   **Then** their style wins over ours, in both dialects.

3. **Given** a change that leaves either dialect on an outdated foundation,
   **When** the automatic checks run,
   **Then** they fail, and name the dialect, the version it has and the version it should have.

4. **Given** a part whose contents changed while its version number stayed the same as one already published,
   **When** a release is started,
   **Then** it stops before anything is published, and names that part.

5. **Given** a release that failed halfway,
   **When** it is started again without changes,
   **Then** the parts already published are skipped and the rest are published.

6. **Given** an engineer who follows the setup guide word for word,
   **When** they install either dialect,
   **Then** they get a version that has every feature the guide describes.

7. **Given** a change that makes the guide name an outdated version,
   **When** the automatic checks run,
   **Then** they fail and say where.

8. **Given** a consumer of either dialect, with any supported package manager,
   **When** they run the self-check as documented for that package manager,
   **Then** it runs, with the current rules.

9. **Given** a build where the self-check is not installed,
   **When** the documented command runs,
   **Then** it fails with an error, and no package is downloaded or run from the public registry.

10. **Given** an existing marketing consumer who is deciding whether to upgrade,
    **When** they read the changelog,
    **Then** it says what may look different and which new self-check messages they may see.

### Edge cases

- **Only the foundation changes.** Both dialects still need a new version, because a consumer only receives the
  foundation through a dialect.
- **A consumer already relies on our reset winning.** Their page can look different after upgrading. They stay
  on their version until they choose to upgrade, and the changelog warns them.
- **The guide is read between the merge and the release.** For that short time, a version it names may not exist
  yet. If the guide names no number at all, this cannot happen.
- **The self-check is run from a subfolder, or from one part of a larger repository.** The documented command
  must work there, or the guide must say where to run it.
- **Someone claims the name on the public registry later.** The documented commands stay safe, because they
  never use it.

## Functional Requirements

- **FR-001**: Each dialect MUST bring along the shared foundation that is released with it.
- **FR-002**: An automatic check MUST fail when a dialect names any other foundation version, and MUST say which
  version is expected.
- **FR-003**: A release MUST stop before publishing anything if a part changed but kept a version number that is
  already published. Restarting a half-finished release MUST still work.
- **FR-004**: The setup guide MUST lead to a version that has every feature it describes.
- **FR-005**: An automatic check MUST fail when a guide for consumers names an outdated version.
- **FR-006**: Consumers of both dialects MUST be able to run the self-check with every supported package
  manager, without installing anything else.
- **FR-007**: Every documented way to run the self-check MUST fail when the tool is not installed, and MUST NOT
  download or run a package from the public registry. This includes the help text of the tool itself.
- **FR-008**: The changelog MUST tell marketing consumers what may look different and which new self-check
  messages they may see.
- **FR-009**: Each new check MUST be shown to fail on a wrong example and to pass on a correct one.

## Success Criteria

- **SC-001**: For both dialects, a test installation of the release contains the matching foundation.
- **SC-002**: For both dialects, a consumer's own page margin wins over ours in a real browser.
- **SC-003**: The self-check runs in all six combinations of dialect and supported package manager.
- **SC-004**: With the tool missing, no documented command downloads or runs a package, even if someone has
  claimed its name on the public registry.
- **SC-005**: The checks for FR-002 and FR-005 fail on the repository as it was before this change. The check
  for FR-003 fails when the marketing dialect is corrected without a new version number.
- **SC-006**: Apart from the corrected reset, no rendered value of any component changes.

## Assumptions

- **The marketing dialect may be changed here.** The original briefing said not to touch it, because that work
  came from a product consumer. The owner's request for this feature replaces that limit, for the foundation
  version and the self-check only. Its look is not touched.
- **Supported package managers** are the three that the guide already names: npm, pnpm and Yarn.
- **This is not a breaking release.** The correction was announced as a minor change in September. No consumer is
  registered, and nobody is upgraded automatically.
- **FR-003 was added during the audit.** The release process silently skips a version that is already published.
  Correcting the marketing dialect without raising its number would therefore look like a success and ship
  nothing.
- **The public name is avoided, not claimed.** Claiming it would also work, but it adds a fourth package to
  look after, and the constitution allows three.
- **Old versions stay on the registry as they are.** Whether to mark them as outdated there is a separate
  decision for the owner.

## Out of scope

- Contrast (release 4), the raw colour in the marketing call-to-action, and any other change to a component.
- The main-branch bypass, protection for release tags, and secret scanning. These are settings for the owner.
- Starting the release. The owner does that once this is merged.
- Outdated numbers in documents that do not affect installing, such as component counts.

## Review Checklist

See `checklists/requirements.md` in this folder.
