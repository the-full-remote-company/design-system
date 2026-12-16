# scripts/fixtures — deliberately broken consumer repos

Every directory here is a miniature stand-in for a *consumer* repo: a
product or site that installs this design system from the registry. They
exist so `scripts/test-verify-consumer.js` can prove that
`packages/foundation/bin/tfrc-verify.js` actually fails on each rule it
claims to enforce — `specs/002`'s SC-003 requires exactly that
("a deliberately-introduced violation of each of the three fails a
check"), and a check nobody has ever seen fail is a check nobody should
trust.

**These files violate the constitution on purpose.** `consumer-raw-value`
contains a hex literal (Article IV), `consumer-reserved-color` uses
`--color-gain` from the marketing dialect (Article V),
`consumer-redefines-reserved` redefines it from the product dialect
(Article V), and `consumer-mixed-dialect` imports both dialects
(Article VI). `consumer-layer-order` declares its `@layer` order with
`utilities` before `components`/`base`, which violates `decisions/0010.md`
rather than a constitution article directly, but the same rule applies:
do not copy any of them as an example of correct usage — `CONSUMING.md` at
the repo root is the correct example. `consumer-clean` is the model
compliant consumer. `consumer-dialect-mention-only` also passes, and
`consumer-primitive-token` exits 0 with a warning; both exist to prove that
the tool does not over-report.

Two fixtures cover *preconditions* rather than rule violations:
`consumer-no-dialect` has a manifest but has adopted neither dialect, and
`consumer-no-manifest` has no `package.json` at all. Both must fail loudly
rather than exit 0, because a silent pass in those states is
indistinguishable from a real pass — a consumer would believe it was
covered while the checker never had anything to check.

`dialect-forms/` holds one small consumer per way of referring to the
marketing dialect (`specs/003`, Amendment 1). They are separate because the
tool reports a single `MIXED_DIALECT` per run, so one form in a shared fixture
could hide a failure to detect another. Three of them, `comment-disabled-import`,
`comment-public-link` and `lint-message`, only mention the dialect and must pass.
The rest must fail.

`primitive-forms/` does the same for `PRIMITIVE_TOKEN` (`specs/005`, Amendment 1).
All of them exit 0, because the code is a warning until foundation 2.0.0. Their cases
check how many warnings appear and what the message says.

Between them these fixtures cover every violation code the tool can emit —
`consumer-reserved-color` covers two, the rest one each — and
`test-verify-consumer.js` asserts the exact codes for every fixture. Adding
a code to the checker without covering it here makes that script's closing
claim — "tfrc-verify enforces every rule it documents" — false, so add both
in the same PR (`AGENTS.md` rule 3).

Note on Article IX (checks run against real source, not fixtures): the
repo's own two checks, `check-contract.js` and `lint-boundaries.js`, still
run exclusively against the real shipped `tokens.css` files and never look
in here. Fixtures are used only to test the *consumer* tool, whose real
inputs live in repositories this one cannot see. That exception is
recorded in `specs/002-product-consumption-contract/plan.md` under
Complexity Tracking rather than taken silently.
