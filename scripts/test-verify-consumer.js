#!/usr/bin/env node
/**
 * test-verify-consumer.js
 *
 * Proves that `packages/foundation/bin/tfrc-verify.js` fails on each rule
 * it claims to enforce, and passes on a compliant consumer. Required by
 * specs/002's SC-003: a deliberately-introduced violation of each rule must
 * fail a check. A governance script that has never been observed failing is
 * indistinguishable from one that always exits 0.
 *
 * Dependency-free, like every other script here (Article II).
 *
 * Exit code 0 = every expectation held, 1 = the checker is wrong.
 */

"use strict";

const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const BIN = path.join(ROOT, "packages", "foundation", "bin", "tfrc-verify.js");
const FIXTURES = path.join(ROOT, "scripts", "fixtures");

const cases = [
  {
    fixture: "consumer-clean",
    expectExit: 0,
    expectCodes: [],
    forbidCodes: ["RAW_VALUE", "RESERVED_TOKEN", "RESERVED_HUE", "MIXED_DIALECT", "VERSION_PIN", "NO_DIALECT", "LAYER_ORDER"],
    why: "a compliant product consumer must pass, including its legitimate use of gain/loss for market direction",
  },
  {
    fixture: "consumer-mixed-dialect",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "combining both dialects violates Article VI and is invisible to the in-repo boundary lint",
  },
  {
    fixture: "consumer-raw-value",
    expectExit: 1,
    expectCodes: ["RAW_VALUE"],
    why: "raw color literals violate Article IV",
  },
  {
    fixture: "consumer-reserved-color",
    expectExit: 1,
    expectCodes: ["RESERVED_TOKEN", "RESERVED_HUE"],
    why: "the marketing dialect may not reference market-direction color, and a raw oklch in a reserved band is the half of the rule a token grep cannot see",
  },
  {
    fixture: "consumer-unpinned",
    expectExit: 1,
    expectCodes: ["VERSION_PIN"],
    why: "a range specifier lets a consumer's appearance change without a decision (FR-002)",
  },
  {
    fixture: "consumer-redefines-reserved",
    expectExit: 1,
    expectCodes: ["RESERVED_REDEFINE"],
    why: "a product consumer may use the reserved tokens but never redefine them — otherwise 'green means up' silently becomes product-specific (decisions/0002.md)",
  },
  {
    fixture: "consumer-no-dialect",
    expectExit: 1,
    expectCodes: ["NO_DIALECT"],
    forbidCodes: ["NO_MANIFEST"],
    why: "a repo with a manifest but no dialect must be told there was nothing to verify, not silently passed",
  },
  {
    fixture: "consumer-no-manifest",
    expectExit: 1,
    expectCodes: ["NO_MANIFEST"],
    why: "without a package.json the checker cannot know the dialect or the pinned version, and must say so rather than guess",
  },
  {
    fixture: "consumer-layer-order",
    expectExit: 1,
    expectCodes: ["LAYER_ORDER"],
    why: "a consumer that declares its utility layer before base/components silently loses the cascade to this system's reset and component styles instead of winning it (decisions/0010.md)",
  },
  // DS-3 fixtures: prove that non-import mentions of @tfrc/marketing do not
  // trigger MIXED_DIALECT, while genuine import contexts still do.
  {
    fixture: "consumer-dialect-mention-only",
    expectExit: 0,
    expectCodes: [],
    forbidCodes: ["MIXED_DIALECT"],
    why: "a depruiser config pattern and a comment that name @tfrc/marketing are not imports — MIXED_DIALECT must not fire (DS-3 false-positive fix)",
  },
  {
    fixture: "consumer-dialect-cdn",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "a CDN link that loads @tfrc/marketing is a genuine dialect reference and must still trigger MIXED_DIALECT after DS-3 (DS-3 true-positive preservation)",
  },
  // DS-7 fixture: primitive-token use is a warning (exit 0), not an error.
  {
    fixture: "consumer-primitive-token",
    expectExit: 0,
    expectCodes: ["PRIMITIVE_TOKEN"],
    forbidCodes: ["MIXED_DIALECT", "RAW_VALUE", "VERSION_PIN"],
    why: "var(--product-capital) is a primitive token — PRIMITIVE_TOKEN warning must appear, exit must be 0 (not an error until foundation 2.0.0); var(--theme-product-hue) in the same file must NOT produce a second warning (DS-7)",
    primitiveTokenWarnCount: 1,  // exactly one [PRIMITIVE_TOKEN] line in output
  },
  // specs/003 Amendment 1: one fixture per reference form, because the tool
  // reports a single MIXED_DIALECT per run and one form could hide another.
  {
    fixture: "dialect-forms/css-url-unquoted",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "an unquoted url() import loads the marketing dialect",
  },
  {
    fixture: "dialect-forms/css-import-no-space",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "CSS allows no space between @import and its target",
  },
  {
    fixture: "dialect-forms/css-tilde",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "a bundler-style ~ prefix still loads the package",
  },
  {
    fixture: "dialect-forms/css-installed-path",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "importing by installed-file path still loads the package",
  },
  {
    fixture: "dialect-forms/link-installed-path",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "linking an installed file still loads the package",
  },
  {
    fixture: "dialect-forms/link-no-scheme",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "a web address without its scheme is still a CDN load",
  },
  {
    fixture: "dialect-forms/dynamic-template",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "a template literal with no substitution is a literal specifier",
  },
  {
    fixture: "dialect-forms/dynamic-next-line",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "a line break inside import() does not change what it loads",
  },
  {
    fixture: "dialect-forms/from-next-line",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "a line break after from does not change what it loads",
  },
  {
    fixture: "dialect-forms/comment-disabled-import",
    expectExit: 0,
    expectCodes: [],
    forbidCodes: ["MIXED_DIALECT"],
    why: "a commented-out import loads nothing",
  },
  {
    fixture: "dialect-forms/comment-public-link",
    expectExit: 0,
    expectCodes: [],
    forbidCodes: ["MIXED_DIALECT"],
    why: "a web address in a comment loads nothing",
  },
  {
    fixture: "dialect-forms/lint-message",
    expectExit: 0,
    expectCodes: [],
    forbidCodes: ["MIXED_DIALECT"],
    why: "import-like wording inside a longer quoted sentence is prose",
  },
  {
    fixture: "dialect-forms/script-import",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "a script import alone, with no manifest entry, must be enough",
  },
  {
    fixture: "dialect-forms/manifest-only",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "a manifest declaring both dialects must be enough with no source reference",
  },
  {
    fixture: "dialect-forms/load-beside-comment",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "a trailing comment does not disable the import before it",
  },
  {
    fixture: "dialect-forms/load-after-comment",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "a comment that has ended does not disable what follows it",
  },
  {
    fixture: "dialect-forms/script-web-address",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "the // in a web address is not the start of a comment",
  },
  {
    fixture: "dialect-forms/page-link",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "a web address outside a comment is reported even if it is only a link (specs/003 edge case)",
  },
  {
    fixture: "dialect-forms/unclear-quote",
    expectExit: 1,
    expectCodes: ["MIXED_DIALECT"],
    why: "an unclosed quote is ambiguous, and ambiguous references are reported",
  },
  // specs/005 Amendment 1: the forms a primitive-token reference can take.
  {
    fixture: "primitive-forms/ramp",
    expectExit: 0,
    expectCodes: ["PRIMITIVE_TOKEN"],
    primitiveTokenWarnCount: 1,
    expectText: ["CONTRACT.md"],
    forbidText: ["--theme-product-hue"],
    why: "a palette ramp has public equivalents, so the advice names the contract",
  },
  {
    fixture: "primitive-forms/product-advice",
    expectExit: 0,
    expectCodes: ["PRIMITIVE_TOKEN"],
    primitiveTokenWarnCount: 1,
    expectText: ["--theme-product-hue"],
    forbidText: ["CONTRACT.md"],
    why: "a product hue has no equivalent in the contract, so the advice names the theme's identity color",
  },
  {
    fixture: "primitive-forms/split-reference",
    expectExit: 0,
    expectCodes: ["PRIMITIVE_TOKEN"],
    primitiveTokenWarnCount: 1,
    expectText: ["src/app.css:2"],
    why: "a line break inside var() does not change what it references, and the reported line is where it starts",
  },
  {
    fixture: "primitive-forms/two-on-line",
    expectExit: 0,
    expectCodes: ["PRIMITIVE_TOKEN"],
    primitiveTokenWarnCount: 2,
    expectText: ["var(--product-capital)", "var(--ramp-neutral-50)"],
    why: "each different primitive token on a line is named",
  },
  {
    fixture: "primitive-forms/same-token-twice",
    expectExit: 0,
    expectCodes: ["PRIMITIVE_TOKEN"],
    primitiveTokenWarnCount: 1,
    why: "repeating one token on a line adds nothing to fix",
  },
  {
    fixture: "primitive-forms/allowed",
    expectExit: 0,
    expectCodes: [],
    primitiveTokenWarnCount: 0,
    expectText: ["1 explicitly-allowed"],
    why: "tfrc-allow-raw replaces the warning with a counted allowance",
  },
  {
    fixture: "primitive-forms/allowed-two-on-line",
    expectExit: 0,
    expectCodes: [],
    primitiveTokenWarnCount: 0,
    expectText: ["2 explicitly-allowed"],
    why: "one annotation covers every primitive token on the line, and each is counted",
  },
  {
    fixture: "primitive-forms/allowed-split",
    expectExit: 0,
    expectCodes: [],
    primitiveTokenWarnCount: 0,
    expectText: ["1 explicitly-allowed"],
    why: "an annotation covers a split reference that starts on the next line",
  },
  {
    fixture: "primitive-forms/own-name",
    expectExit: 0,
    expectCodes: [],
    primitiveTokenWarnCount: 0,
    why: "a consumer's own variable is not ours just because its name starts the same way",
  },
];

let failures = 0;

for (const c of cases) {
  const dir = path.join(FIXTURES, c.fixture);
  const res = spawnSync(process.execPath, [BIN, "--dir", dir], { encoding: "utf8" });
  const output = `${res.stdout || ""}${res.stderr || ""}`;
  const problems = [];

  if (res.status !== c.expectExit) {
    problems.push(`expected exit ${c.expectExit}, got ${res.status}`);
  }
  for (const code of c.expectCodes) {
    if (!output.includes(`[${code}]`)) problems.push(`expected violation code ${code} in output`);
  }
  for (const code of c.forbidCodes || []) {
    if (output.includes(`[${code}]`)) problems.push(`unexpected violation code ${code} in output`);
  }
  if (c.primitiveTokenWarnCount !== undefined) {
    const actual = (output.match(/\[PRIMITIVE_TOKEN\]/g) || []).length;
    if (actual !== c.primitiveTokenWarnCount) {
      problems.push(`expected exactly ${c.primitiveTokenWarnCount} [PRIMITIVE_TOKEN] in output, got ${actual}`);
    }
  }

  for (const text of c.expectText || []) {
    if (!output.includes(text)) problems.push(`expected "${text}" in output`);
  }
  for (const text of c.forbidText || []) {
    if (output.includes(text)) problems.push(`unexpected "${text}" in output`);
  }

  if (problems.length) {
    failures++;
    console.error(`✗ ${c.fixture} — ${c.why}`);
    for (const p of problems) console.error(`    ${p}`);
    console.error(output.split("\n").map((l) => `    | ${l}`).join("\n"));
  } else {
    console.log(`✓ ${c.fixture} — exit ${res.status}${c.expectCodes.length ? ` [${c.expectCodes.join(", ")}]` : ""}`);
  }
}

// The escape hatch must be visible, not silent (specs/002 edge cases).
const hatch = spawnSync(process.execPath, [BIN, "--dir", path.join(FIXTURES, "consumer-raw-value")], { encoding: "utf8" });
if (!`${hatch.stdout}${hatch.stderr}`.includes("tfrc-allow-raw")) {
  failures++;
  console.error("✗ consumer-raw-value — an allowed raw value must still be reported and counted, never accepted silently");
} else {
  console.log("✓ consumer-raw-value — tfrc-allow-raw allowance is reported, not silent");
}

// A code the tool can print but the guide does not explain leaves a consumer
// with nowhere to look it up (specs/005 Amendment 1, FR-012).
const source = fs.readFileSync(BIN, "utf8");
const guide = fs.readFileSync(path.join(ROOT, "CONSUMING.md"), "utf8");
const codes = [...new Set([...source.matchAll(/\b(?:violation|warn)\(\s*"([A-Z_]+)"/g)].map((m) => m[1]))];
const undocumented = codes.filter((code) => !guide.includes(`| \`${code}\` |`));
if (!codes.length || undocumented.length) {
  failures++;
  console.error(`✗ CONSUMING.md — every code the tool can print must be in its table; missing: ${undocumented.join(", ") || "could not read any code from the tool"}`);
} else {
  console.log(`✓ CONSUMING.md — explains all ${codes.length} codes the tool can print`);
}

const help = spawnSync(process.execPath, [BIN, "--help"], { encoding: "utf8" });
if (!/primitive tokens/.test(help.stdout)) {
  failures++;
  console.error("✗ --help — must list the primitive-token check");
} else {
  console.log("✓ --help — lists the primitive-token check");
}

// The tool carries its own list of product hues because it must run without
// @tfrc/product installed. This keeps that list honest (FR-015).
const productTokens = fs.readFileSync(path.join(ROOT, "packages", "product", "src", "tokens.css"), "utf8");
const defined = [...productTokens.matchAll(/^\s*--product-([a-z0-9-]+)\s*:/gm)].map((m) => m[1]).sort();
const listed = ((/const PRODUCT_HUES = \[([^\]]*)\]/.exec(source) || [])[1] || "").match(/[a-z0-9-]+/g) || [];
if (!defined.length || defined.join() !== [...listed].sort().join()) {
  failures++;
  console.error(`✗ PRODUCT_HUES — tool lists [${listed.join(", ")}], packages/product/src/tokens.css defines [${defined.join(", ")}]`);
} else {
  console.log(`✓ PRODUCT_HUES — matches the ${defined.length} hues @tfrc/product defines`);
}

if (failures) {
  console.error(`\n✗ ${failures} expectation${failures === 1 ? "" : "s"} failed — tfrc-verify does not enforce what it documents.`);
  process.exit(1);
}

console.log("\n✓ tfrc-verify enforces every rule it documents (specs/002 SC-003).");
