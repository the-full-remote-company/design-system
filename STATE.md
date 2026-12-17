# STATE

Machine-readable-ish snapshot of where this design system is right now. Read
this file FIRST — before ARCHITECTURE.md, before the decisions/ log, before
touching any code. It exists so an agent picking up this repo cold doesn't
have to reconstruct history to find out what's already decided.

If you make a change that invalidates a line below, update that line in the
same commit. This file drifting out of sync with reality is the single
fastest way this repo becomes unmaintainable for the next agent.

```yaml
repo_version: 1.3.8
last_updated: 2026-12-17  # 1.3.8
status: All three packages are LIVE on npm at the versions listed under
        `packages:` below, released with v1.3.8 (checked 2026-12-17).
        Versions 1.3.1–1.3.7 of this repo were never tagged; 1.3.8
        includes them. All three were published via trusted
        publishing (OIDC) exclusively — proven, not assumed: v1.2.6
        published 1.0.3 with NO npm token existing anywhere (GitHub secret
        deleted, npm-side token revoked), and v1.2.7 confirms the fully
        locked-down state (Publishing access: "Require two-factor
        authentication and disallow tokens" on all three packages) still
        works. T026 and T028 are both fully done — see
        specs/002-product-consumption-contract/tasks.md for the complete
        history, including two CI-tooling failures along the way (Node
        22.14.0 bundles npm 10.x, which predates OIDC; a subsequent
        `npm@latest` fix had its own Node-version mismatch) — neither was
        an OIDC or npmjs.com configuration problem. CHANGELOG.md's
        1.2.0–1.2.7 entries carry the full narrative. Only T027 remains
        open: proving SC-001 by having someone unfamiliar with this repo
        build a page from CONSUMING.md alone. See decisions/0008.md and
        0009.md (dated addendum recording the OIDC migration).

        v1.3.0 (2026-09-01) adds CSS cascade layers — see decisions/0010.md.
        The reset (`@tfrc/foundation`'s base.css) now ships in @layer base
        and every component file (@tfrc/marketing and @tfrc/product's
        components.css, and the finance theme's .theme-tag) ships in
        @layer components, so a consumer's own utility layer (Tailwind's
        or hand-written) reliably wins the cascade instead of losing to
        this system's unlayered CSS. Custom-property :root blocks stay
        unlayered on purpose — see the ADR. A MINOR bump, not MAJOR,
        because consumers: none_yet at the time of this change — no real
        consumer's rendered output changes. tfrc-verify gained the
        LAYER_ORDER rule for the one way a consumer can still get this
        wrong (declaring their layer order backwards).

spec_driven_development:
  adopted: true
  constitution_version: 1.0.2     # PATCH: path of the plan template.
                                  # No rule changed.
  constitution_path: .specify/memory/constitution.md
  specs_retrofitted: [001-design-system-foundation]
  specs_implemented: [002-product-consumption-contract,
                      003-release-1-mixed-dialect-and-bin,
                      004-release-2-product-components,
                      005-release-3-foundation-deprecations,
                      006-spec-driven-development-tooling,
                      007-release-readiness]
  spec_kit_version: 1.5.1   # generated files are committed; update them as
                             # .specify/README.md says. decisions/0011.md
  our_templates: .specify/templates/overrides/
  process_check: scripts/check-process.js   # on every pull request, in
                             # .github/workflows/process.yml
  self_test: scripts/test-check-process.js
  required_on_master: false  # the owner still has to require a pull request
                             # and both checks: specs/006 T024

packages:                     # renamed 2026-08-08 by decisions/0008.md.
                              # Versions in this repo, the same as on npm.
                              # Both dialects at 1.1.0 there name foundation
                              # 1.0.0; do not use them (specs/007,
                              # decisions/0012.md).
  "@tfrc/foundation": 1.2.3   # v1.3.6: PRIMITIVE_TOKEN completed
                              # (specs/005 Amdt 1). v1.3.4: MIXED_DIALECT detection gaps
                              # (specs/003 Amdt 1). v1.3.3: DS-2B comments in
  "@tfrc/marketing":  1.2.0   # meridian.css; DS-7 PRIMITIVE_TOKEN warning
  "@tfrc/product":    1.2.5   # rule; DS-10 .dark placeholder removed.
                              # v1.1.1: DS-3/4. v1.1.0: cascade layers.
                              # Both dialects pin foundation 1.2.3;
                              # .table/.dialog withdrawn (specs/004 Amdt 1).
                              # Prior to this, all three were at 1.0.4,
                              # published via OIDC with Publishing access
                              # fully locked down (tokens disallowed at the
                              # registry, not just absent from CI) — verify
                              # against the registry before trusting this
                              # if it's been a while. Old names were never
                              # published, so 1.0.0 under the new names was
                              # a first release, not a successor.

release_check:                  # would a release reach its consumers?
  tool: scripts/check-release.js            # in npm run verify and CI.
                                            # --published asks npm, and runs in
                                            # publish.yml before publishing
  self_test: scripts/test-check-release.js

publishing:
  registry: https://registry.npmjs.org   # public. decisions/0009.md
  scope: "@tfrc"                          # requires an npm ORG literally
                                          # named "tfrc" — a scope is not
                                          # claimed by first publish, it is
                                          # granted with the org. See
                                          # specs/002 tasks.md T025's
                                          # 2026-08-31 correction.
  license: MIT                            # LICENSE at repo root
  private: false                          # all three, as of 1.2.0
  published_yet: true                     # confirmed on the registry,
                                          # latest release via OIDC,
                                          # 2026-12-17 (v1.3.8 tag).
  auth: OIDC only (trusted publishing)    # T028 complete. No NPM_TOKEN
                                          # exists on GitHub OR npmjs.com —
                                          # both revoked. Each package's
                                          # npmjs.com Publishing access is
                                          # "Require two-factor
                                          # authentication and disallow
                                          # tokens", so a token literally
                                          # cannot authenticate here even
                                          # if one existed. Trusted
                                          # publisher: GitHub Actions,
                                          # the-full-remote-company/
                                          # design-system, workflow
                                          # publish.yml. Proven by v1.2.6
                                          # (1.0.3 published with zero
                                          # tokens anywhere) and confirmed
                                          # again by v1.2.7 under the fully
                                          # locked-down setting. Full
                                          # migration history, including
                                          # two CI-tooling failures
                                          # unrelated to OIDC itself, in
                                          # CHANGELOG.md's 1.2.3–1.2.7
                                          # entries and specs/002
                                          # tasks.md's T028.
  pipeline: .github/workflows/publish.yml # tag-triggered, verifies first
  publish_order: [foundation, marketing, product]  # dialects depend on
                                          # an exact foundation version

consumer_verification:          # the half of governance that runs OUTSIDE
                                # this repo. decisions/0009.md, specs/002.
  tool: packages/foundation/bin/tfrc-verify.js   # bin name: tfrc-verify
  invoked_by_consumers_as: "verify:design"   # a script in their package.json.
                                              # Never npx: decisions/0012.md.
                                              # Both dialects ship the command
                                              # (from 1.2.5 and 1.2.0)
  self_test: scripts/test-verify-consumer.js     # runs in CI
  fixtures: scripts/fixtures/consumer-*          # one per violation code;
                                                 # most deliberately broken
  dialect_fixtures: scripts/fixtures/dialect-forms/*   # one per way of
                                                 # referring to marketing
  primitive_fixtures: scripts/fixtures/primitive-forms/*   # one per way of
                                                 # using a primitive token
  rules_enforced:
    - MIXED_DIALECT       # never both dialects        (Article VI)
    - RESERVED_TOKEN      # marketing using gain/loss  (Article V)
    - RESERVED_REDEFINE   # consumer redefines them    (Article V)
    - RESERVED_HUE        # raw oklch in reserved band (Article V)
    - RAW_VALUE           # any raw color literal      (Article IV)
    - PRIMITIVE_TOKEN     # var(--ramp-*) or one of the six --product-* hues, by
                          # name, in a consumer (DS-7). WARNING now (exit 0);
                          # ERROR in foundation 2.0.0. A new product hue must be
                          # added to PRODUCT_HUES in the tool; the self-test checks.
                          # Still fires on a name in a comment: settle before 2.0.0.
    - VERSION_PIN         # non-exact @tfrc/* dep      (specs/002 FR-002)
    - NO_MANIFEST         # no package.json to read    (precondition)
    - NO_DIALECT          # neither dialect present    (precondition)
    - LAYER_ORDER         # utilities before base/components (decisions/0010.md)
  known_limit: RESERVED_HUE reads oklch hue only. A hex or rgb() literal
               inside a reserved band is caught merely as RAW_VALUE.
               MIXED_DIALECT reads only the root package.json, and still
               flags a marketing consumer that merely mentions @tfrc/product.

consumers: none_yet          # see CONSUMERS.md. Two imminent: the company
                             # website (@tfrc/marketing) and the personal
                             # finance app (@tfrc/product + finance theme).
                             # Products live in their OWN repos —
                             # decisions/0007.md. Never add one to apps/.

active_palette: meridian      # packages/foundation/src/palettes/meridian.css
                                # the only palette wired into a shipped package.
alternate_palettes_on_file:    # designed, documented, NOT wired into any package.
  - lilac                     # packages/foundation/src/palettes/lilac.css
  - meadow                    # packages/foundation/src/palettes/meadow.css
  - daylight                  # packages/foundation/src/palettes/daylight.css
                                # switching active_palette = point marketing/product
                                # tokens.css at a different palette file. See decisions/0003.

reserved_hue_bands:             # @tfrc/product only. @tfrc/marketing must never
                                 # define or reference --color-gain / --color-loss.
                                 # Enforced by scripts/lint-boundaries.js in this
                                 # repo, and by tfrc-verify in consumer repos.
  gain: "130–170"               # oklch hue, currently 150
  loss: "5–40"                  # oklch hue, currently 25

product_hues_in_use:            # portfolio product spectrum — @tfrc/product only.
                                 # constant L=.545 C=.185(ish), hue varies. See
                                 # decisions/0005. Before adding a 7th product,
                                 # read that ADR — 8 is the documented ceiling.
  capital:  275   # indigo   — investing (also the parent brand accent)
  estate:   65    # gold     — property
  lending:  195   # teal
  insight:  235   # lagoon blue (also --color-focus and --color-info-line)
  legal:    305   # violet
  market:   340   # rose
  free_hues_below_8_ceiling: 2

themes_shipped_on_product_layer:
  - finance    # packages/product/src/themes/finance.css — the only theme so far.

open_risks:                      # unverified assumptions that would need a
                                 # decision reversed, not a patch, if wrong.
  - tfrc-verify's raw-value detection is heuristic and will produce some
    false positives. The tfrc-allow-raw escape hatch exists for those, and
    every use of it is printed and counted so erosion stays visible.

resolved_risks:
  - the "@tfrc" npm scope is real, owned by the company, and all three
    packages are published on it. The npm org `tfrc` was created, an
    `NPM_TOKEN` with publish rights was added, and `v1.2.0` was tagged and
    published successfully on 2026-08-30 — specs/002 T026 is done. (Earlier
    entries here said the scope would be "claimed automatically by
    whichever account first publishes to it" — that was wrong for a scope
    this specific; a scope is granted only by registering a user or org of
    that exact name. Corrected in specs/002 tasks.md T025.)
  - publishing no longer depends on a long-lived NPM_TOKEN. specs/002 T028
    migrated to npm trusted publishing (OIDC), completed and proven
    2026-08-31: v1.2.6 published with no token existing anywhere (GitHub
    secret deleted, npm-side token revoked), and Publishing access on all
    three packages is set to disallow tokens entirely, not just lack one.
    The migration took more attempts than planned — two CI-tooling
    failures (Node 22.14.0 bundles npm 10.x, which predates OIDC; a
    subsequent npm-upgrade fix had its own Node-version mismatch) — see
    CHANGELOG.md's 1.2.3–1.2.7 entries and specs/002 tasks.md's T028 for
    the full narrative.

known_gaps:                      # intentionally out of scope, not
                                 # forgotten. Don't silently re-decide these —
                                 # open an ADR first if you're tackling one.
  - packages are published (T026 done, 2026-08-30) but FR-001 is still
    unproven in the sense that matters: no real consumer has installed a
    real package yet (see CONSUMERS.md, still "none yet"). T027 tracks
    this specifically.
  - no icon set yet (foundation/src/icons/ does not exist)
  - apps/docs is a stub; live prototypes exist only as chat deliverables,
    not wired to consume the packages in this repo
  - no build tooling wired (no actual `pnpm install` has been run — this
    repo has never left this container with node_modules present)
  - no visual regression / contrast CI check, only static grep-based lint
  - Dark semantic layer: planned, not scheduled. The empty .dark {} placeholder
    was removed from meridian.css in foundation 1.2.0. A real dark mode requires
    semantic token overrides in each package's tokens.css — open an ADR before
    starting.
  - no real estate theme yet (packages/product/src/themes/estate.css does
    not exist)
  - NO PATH FOR A NATIVE CLIENT. @tfrc/product ships CSS; a native runtime
    can't consume it. Deliberately unsolved — the runtime is unchosen and
    the product doesn't exist. Needs its own spec, and an ADR amending
    Article VIII if it needs a platform-neutral token source. See
    decisions/0007.md's Alternatives before "just adding a JSON export".
  - SC-001 of specs/002 is asserted, not measured: nobody unfamiliar with
    this repo has yet built a page from CONSUMING.md alone
```
