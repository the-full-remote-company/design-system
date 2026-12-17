#!/usr/bin/env node
/**
 * tfrc-verify — the consumer-side half of this design system's governance.
 *
 * Ships with @tfrc/foundation so that a product repo, which this design
 * system's maintainers cannot see, can check itself:
 *
 *   "scripts": { "verify:design": "tfrc-verify" }   in its package.json
 *
 * Never through npx: when this package is not installed, npx downloads
 * whatever public package has that name (decisions/0012.md).
 *
 * Why this exists: once the packages are installed from a registry
 * (decisions/0007.md), nothing inside the design-system repo can stop a
 * consumer from mixing the two dialects, using a reserved market-direction
 * color as decoration, or hard-coding a hex value next to a token. Both of
 * the first two are forbidden by Articles VI and V of the constitution, and
 * both were unreachable states while the only consumers lived in-repo.
 * Article II ("every rule that can be mechanically checked must be")
 * therefore obliges us to ship a check a consumer can run. See
 * specs/002-product-consumption-contract/ for the requirements this
 * implements (FR-002, FR-006, FR-007, FR-008).
 *
 * Dependency-free by design: it must run in a repo that has installed
 * nothing but a dialect.
 *
 * Exit codes: 0 = compliant, 1 = violation(s) found, 2 = usage error.
 *
 * LAYER_ORDER (decisions/0010.md): this design system ships its reset and
 * components in `@layer base` and `@layer components` respectively, so a
 * consumer's own utility layer (Tailwind's or hand-written) reliably wins
 * the cascade against them. That only holds if the consumer declares its
 * own layer order with `components` (and `base`) before `utilities` — a
 * consumer that writes the list backwards silently reinstates the exact
 * unlayered specificity problem cascade layers exist to solve. See
 * CONSUMING.md for the required declaration.
 */

"use strict";

const fs = require("fs");
const path = require("path");

const SCAN_EXTENSIONS = new Set([
  ".css",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".html",
  ".svelte",
  ".vue",
  ".astro",
]);

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".hg",
  "dist",
  "build",
  "out",
  "coverage",
  "vendor",
  ".next",
  ".nuxt",
  ".svelte-kit",
  ".output",
  ".turbo",
  ".cache",
  ".vercel",
  ".astro",
]);

const MARKETING_PKG = "@tfrc/marketing";
const PRODUCT_PKG = "@tfrc/product";
const RESERVED_TOKENS = ["--color-gain", "--color-loss"];

// oklch hue bands reserved for market direction. Kept in sync with
// STATE.md's reserved_hue_bands and decisions/0002.md.
const RESERVED_HUE_BANDS = [
  { name: "gain", min: 130, max: 170 },
  { name: "loss", min: 5, max: 40 },
];

// An escape hatch that is deliberately NOT silent: a raw value preceded by
// `tfrc-allow-raw: <reason>` is downgraded from a violation to a reported
// allowance, and the summary always prints how many exist. specs/002's edge
// cases require that a local override be visible rather than accepted
// quietly; a hatch that produced no output would fail that.
const ALLOW_RAW = /tfrc-allow-raw:\s*\S/;

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  console.log(
    [
      "tfrc-verify — verify a consumer repo against The Full Remote Company design system",
      "",
      "Usage: tfrc-verify [--dir <path>] [--quiet]",
      "",
      "Run it from a script in your package.json: \"verify:design\": \"tfrc-verify\"",
      "",
      "  --dir <path>   directory to verify (default: current working directory)",
      "  --quiet        print only violations and the summary line",
      "",
      "Checks:",
      "  1. exactly one dialect     — @tfrc/marketing and @tfrc/product are never combined",
      "  2. reserved colors         — gain/loss tokens and hue bands mean market direction only",
      "  3. no raw values           — every color resolves through a named token",
      "  4. pinned version          — every @tfrc/* dependency is an exact version",
      "  5. layer order             — an @layer statement never lists utilities before base/components",
      "  6. primitive tokens        — warning only: --ramp-* and product hues are not for direct use",
      "",
      "Exit codes: 0 compliant, 1 violations found, 2 usage error.",
    ].join("\n")
  );
  process.exit(0);
}

const quiet = args.includes("--quiet");
const dirFlag = args.indexOf("--dir");
const ROOT = path.resolve(dirFlag === -1 ? process.cwd() : args[dirFlag + 1] || "");

if (!fs.existsSync(ROOT) || !fs.statSync(ROOT).isDirectory()) {
  console.error(`✗ Not a directory: ${ROOT}`);
  process.exit(2);
}

const violations = [];
const warnings = [];
const allowances = [];

function violation(code, file, line, message) {
  violations.push({ code, file, line, message });
}

function warn(code, file, line, message) {
  warnings.push({ code, file, line, message });
}

function walk(dir, out = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(full, out);
    } else if (SCAN_EXTENSIONS.has(path.extname(entry.name)) && !/\.min\.(css|js)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Check 4 (first, because it also tells us which dialect we are)      */
/* FR-002: one explicit, recorded version. FR-003: one dialect only.   */
/* ------------------------------------------------------------------ */

const EXACT_VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const pkgPath = path.join(ROOT, "package.json");
let declaredDeps = {};

if (!fs.existsSync(pkgPath)) {
  violation("NO_MANIFEST", "package.json", 0, "no package.json found — cannot determine which dialect or version this consumer adopted");
} else {
  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  } catch (err) {
    console.error(`✗ package.json is not valid JSON: ${err.message}`);
    process.exit(2);
  }
  declaredDeps = Object.assign({}, pkg.dependencies, pkg.devDependencies, pkg.peerDependencies);
  for (const [name, range] of Object.entries(declaredDeps)) {
    if (!name.startsWith("@tfrc/")) continue;
    if (!EXACT_VERSION.test(String(range))) {
      violation(
        "VERSION_PIN",
        "package.json",
        0,
        `${name} is declared as "${range}" — must be an exact version (e.g. "1.0.0") so this consumer's appearance cannot change without a deliberate upgrade`
      );
    }
  }
}

const dependsOnMarketing = Object.prototype.hasOwnProperty.call(declaredDeps, MARKETING_PKG);
const dependsOnProduct = Object.prototype.hasOwnProperty.call(declaredDeps, PRODUCT_PKG);

const files = walk(ROOT);

// Source-level dialect references, so a dialect reached around package.json
// (a transitive dep, a vendored copy, a CDN link) is still caught.
const referencedInSource = { marketing: [], product: [] };
const RESERVED_TOKEN_USES = [];

const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/;
const FUNCTIONAL_COLOR = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^)\n]*\)?/;
const OKLCH_LITERAL = /\boklch\(\s*([0-9.]+%?)\s+([0-9.]+%?)\s+([0-9.]+)/g;

// A layer-order *statement* — e.g. `@layer base, components, utilities;` —
// registers the relative cascade order of the names it lists, in one go.
// It is distinct from `@layer name { ... }` (a block, which only adds one
// layer) — only the statement form can list `utilities` before
// `components`/`base` in a single line, so only that form is checked here.
const LAYER_STATEMENT = /@layer\s+([a-zA-Z0-9_-]+(?:\s*,\s*[a-zA-Z0-9_-]+)+)\s*;/g;

// DS-7, specs/005: primitive tokens that consumers should never reference
// directly, because they may change or disappear in a major release.
// `--ramp-*` is internal to the foundation palette. `--product-*` hues belong to
// @tfrc/product and reach consumers through a theme. Hues are matched by name,
// not prefix, so a consumer's own `--product-card-gap` is left alone;
// scripts/test-verify-consumer.js fails if this list and product's differ.
// A warning (exit code unchanged) until foundation 2.0.0 makes it an error.
const PRODUCT_HUES = ["capital", "estate", "lending", "insight", "legal", "market"];
const PRIMITIVE_TOKEN_USE = new RegExp(
  `var\\(\\s*(--ramp-[a-zA-Z0-9_-]+|--product-(?:${PRODUCT_HUES.join("|")})(?![a-zA-Z0-9_-]))`,
  "g"
);

// DS-3, specs/003 Amendment 1: a source-level marketing reference counts only
// when it loads the package, not when a comment, lint pattern, or sentence
// mentions it. That takes two steps per file: classify() finds comments and
// strings, then findMarketingLoads() matches load statements across the whole
// file, so quoting, spacing, and line breaks cannot hide one. When the scanner
// cannot tell, it leaves text as code: a false alarm is visible, a miss is not.
const CODE = 0;
const STRING = 1;
const COMMENT = 2;
const MARKUP_EXTENSIONS = new Set([".html", ".vue", ".svelte", ".astro"]);

// A `/` after one of these starts a regex literal rather than a division.
const REGEX_MAY_FOLLOW = /(?:^|[(,=:[!&|?{};>]|\breturn)\s*$/;
const REGEX_LITERAL = /\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\[\n])+\//y;

function classifyScript(src, kinds, start, end) {
  const substitutions = []; // open-brace count for each enclosing `${…}`
  let inTemplate = false;
  let i = start;
  while (i < end) {
    const ch = src[i];
    const next = src[i + 1];
    if (inTemplate) {
      if (ch === "$" && next === "{") {
        substitutions.push(0);
        inTemplate = false;
        i += 2;
        continue;
      }
      const width = ch === "\\" ? 2 : 1;
      kinds.fill(STRING, i, Math.min(i + width, end));
      if (ch === "`") inTemplate = false;
      i += width;
      continue;
    }
    if (ch === "`") {
      kinds[i] = STRING;
      inTemplate = true;
    } else if (ch === "{" && substitutions.length) {
      substitutions[substitutions.length - 1]++;
    } else if (ch === "}" && substitutions.length) {
      if (substitutions[substitutions.length - 1] === 0) {
        substitutions.pop();
        inTemplate = true;
      } else {
        substitutions[substitutions.length - 1]--;
      }
    } else if (ch === '"' || ch === "'") {
      let close = i + 1;
      while (close < end && src[close] !== ch && src[close] !== "\n") close += src[close] === "\\" ? 2 : 1;
      if (close < end && src[close] === ch) {
        kinds.fill(STRING, i, close + 1);
        i = close;
      }
    } else if (ch === "/" && next === "/" && src[i - 1] !== ":" && src[i - 1] !== "\\") {
      const newline = src.indexOf("\n", i);
      const stop = newline === -1 || newline > end ? end : newline;
      kinds.fill(COMMENT, i, stop);
      i = stop;
      continue;
    } else if (ch === "/" && next === "*") {
      const close = src.indexOf("*/", i + 2);
      if (close !== -1 && close + 2 <= end) {
        kinds.fill(COMMENT, i, close + 2);
        i = close + 2;
        continue;
      }
    } else if (ch === "/" && next !== "/" && next !== ">" && REGEX_MAY_FOLLOW.test(src.slice(Math.max(start, i - 40), i))) {
      REGEX_LITERAL.lastIndex = i;
      if (REGEX_LITERAL.test(src) && REGEX_LITERAL.lastIndex <= end) {
        i = REGEX_LITERAL.lastIndex;
        continue;
      }
    }
    i++;
  }
}

function classifyStyle(src, kinds, start, end) {
  // Strings are matched only so that a `/*` inside one is not a comment.
  const token = /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g;
  token.lastIndex = start;
  let m;
  while ((m = token.exec(src)) && token.lastIndex <= end) {
    if (m[0][0] === "/") kinds.fill(COMMENT, m.index, token.lastIndex);
  }
}

function classifyMarkup(src, kinds, ext) {
  const token = /<!--[\s\S]*?-->|(<(script|style)\b[^>]*>)([\s\S]*?)<\/\2\s*>/gi;
  const frontmatter = ext === ".astro" && /^(\s*---\r?\n)[\s\S]*?\r?\n---/.exec(src);
  if (frontmatter) {
    classifyScript(src, kinds, frontmatter[1].length, frontmatter[0].length - 3);
    token.lastIndex = frontmatter[0].length;
  }
  let m;
  while ((m = token.exec(src))) {
    if (!m[1]) {
      kinds.fill(COMMENT, m.index, token.lastIndex);
      continue;
    }
    const start = m.index + m[1].length;
    const classifyBody = m[2].toLowerCase() === "script" ? classifyScript : classifyStyle;
    classifyBody(src, kinds, start, start + m[3].length);
  }
}

function classify(src, ext) {
  const kinds = new Uint8Array(src.length); // all CODE
  if (ext === ".css") classifyStyle(src, kinds, 0, src.length);
  else if (MARKUP_EXTENSIONS.has(ext)) classifyMarkup(src, kinds, ext);
  else classifyScript(src, kinds, 0, src.length);
  return kinds;
}

// The package name, with whatever leads up to it in the same target: `~`, an
// installed-file path, a host. The length cap keeps matching linear.
const MARKETING_TARGET = "[^\\s'\"`()<>]{0,2048}@tfrc\\/marketing(?![\\w-])";

// Script loads: the keyword itself must be code, never part of a string.
const SCRIPT_LOAD = new RegExp(
  [
    `(?<![\\w@$.-])(?:from|import)\\s*['"\`]${MARKETING_TARGET}`,
    `(?<![\\w$.])(?:require|import)\\s*\\(\\s*['"\`]${MARKETING_TARGET}`,
  ].join("|"),
  "g"
);

// Loads that count anywhere outside a comment, because CSS, markup, and web
// addresses inside a script string can all be real loads.
const ANYWHERE_LOAD = new RegExp(
  [
    `@import\\s*(?:url\\(\\s*)?['"]?${MARKETING_TARGET}`,
    `\\burl\\(\\s*['"]?${MARKETING_TARGET}`,
    `\\b(?:href|src)\\s*=\\s*\\{?\\s*['"\`]?${MARKETING_TARGET}`,
    `(?:https?:|(?<=['"\`(=\\s]))\\/\\/${MARKETING_TARGET}`,
  ].join("|"),
  "g"
);

/** Line numbers (1-based, ascending) where the file loads @tfrc/marketing. */
function findMarketingLoads(src, ext) {
  if (!src.includes(MARKETING_PKG)) return [];
  const kinds = classify(src, ext);
  let visible = "";
  let copied = 0;
  for (let i = 0; i < src.length; i++) {
    if (kinds[i] !== COMMENT || src[i] === "\n") continue;
    visible += src.slice(copied, i) + " ";
    copied = i + 1;
  }
  visible += src.slice(copied);

  const lines = new Set();
  const record = (index) => lines.add(visible.slice(0, index).split("\n").length);
  for (const m of visible.matchAll(SCRIPT_LOAD)) if (kinds[m.index] === CODE) record(m.index);
  for (const m of visible.matchAll(ANYWHERE_LOAD)) record(m.index);
  return [...lines].sort((a, b) => a - b);
}

for (const file of files) {
  const rel = path.relative(ROOT, file) || path.basename(file);
  let content;
  try {
    content = fs.readFileSync(file, "utf8");
  } catch {
    continue;
  }
  const lines = content.split("\n");

  for (const lineNo of findMarketingLoads(content, path.extname(file))) {
    referencedInSource.marketing.push(`${rel}:${lineNo}`);
  }

  /* --- Check 6: primitive token use (DS-7) --- */
  // Matched across the whole file, so a line break inside var() hides nothing.
  const reported = new Set();
  let lineNo = 1;
  let counted = 0;
  for (const match of content.matchAll(PRIMITIVE_TOKEN_USE)) {
    const token = match[1];
    // Count only the newlines since the last match, so a large file stays fast.
    for (; counted < match.index; counted++) if (content[counted] === "\n") lineNo++;
    if (reported.has(`${lineNo} ${token}`)) continue;
    reported.add(`${lineNo} ${token}`);
    if (ALLOW_RAW.test(lines[lineNo - 1]) || ALLOW_RAW.test(lines[lineNo - 2] || "")) {
      allowances.push({ rel, lineNo, value: `var(${token})` });
      continue;
    }
    const advice = token.startsWith("--product-")
      ? "use var(--theme-product-hue) instead, which your product theme sets"
      : "use a semantic token from CONTRACT.md instead";
    warn(
      "PRIMITIVE_TOKEN",
      rel,
      lineNo,
      `var(${token}) references a primitive palette token — ${advice}. This becomes an error in @tfrc/foundation 2.0.0.`
    );
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNo = i + 1;
    const prev = i > 0 ? lines[i - 1] : "";
    const allowed = ALLOW_RAW.test(line) || ALLOW_RAW.test(prev);

    if (/@tfrc\/product/.test(line)) referencedInSource.product.push(`${rel}:${lineNo}`);

    /* --- Check 2: reserved market-direction colors (FR-008) --- */
    for (const token of RESERVED_TOKENS) {
      const defines = new RegExp(`${token}\\s*:`).test(line);
      const uses = new RegExp(`var\\(\\s*${token}\\s*[,)]`).test(line);
      if (defines) {
        violation(
          "RESERVED_REDEFINE",
          rel,
          lineNo,
          `redefines ${token}, which is owned by ${PRODUCT_PKG} — a consumer may use it, never redefine it`
        );
      } else if (uses) {
        RESERVED_TOKEN_USES.push({ rel, lineNo, token });
      }
    }

    /* --- Check 5: layer order (decisions/0010.md) --- */
    LAYER_STATEMENT.lastIndex = 0;
    let layerMatch;
    while ((layerMatch = LAYER_STATEMENT.exec(line))) {
      const names = layerMatch[1].split(",").map((n) => n.trim());
      const utilitiesIdx = names.indexOf("utilities");
      if (utilitiesIdx === -1) continue;
      const laterRequired = ["base", "components"].filter(
        (required) => names.includes(required) && names.indexOf(required) > utilitiesIdx
      );
      if (laterRequired.length) {
        violation(
          "LAYER_ORDER",
          rel,
          lineNo,
          `@layer statement lists "utilities" before "${laterRequired.join('"/"')}" — this design system's reset and components live in @layer base/components and rely on a consumer's utility layer coming AFTER both. Declare "@layer base, components, utilities;" instead. See CONSUMING.md.`
        );
      }
    }

    // Raw oklch inside a reserved hue band: the half of the reserved-hue
    // rule that a token-name grep cannot see. Only oklch is checked, because
    // only oklch states its hue directly; a hex in the same band will still
    // be caught as a raw value below, just with a less specific message.
    // This is a known, deliberate limit, not an oversight.
    OKLCH_LITERAL.lastIndex = 0;
    let m;
    while ((m = OKLCH_LITERAL.exec(line))) {
      const hue = parseFloat(m[3]);
      if (Number.isNaN(hue)) continue;
      const band = RESERVED_HUE_BANDS.find((b) => hue >= b.min && hue <= b.max);
      if (band) {
        violation(
          "RESERVED_HUE",
          rel,
          lineNo,
          `raw oklch hue ${hue} falls in the reserved "${band.name}" band (${band.min}–${band.max}), which means market direction only — never decoration or brand`
        );
      }
    }

    /* --- Check 3: no raw values (FR-006) --- */
    const hexMatch = matchHexValue(line);
    const funcMatch = line.match(FUNCTIONAL_COLOR);
    const rawFound = hexMatch || (funcMatch ? funcMatch[0] : null);
    if (rawFound) {
      if (allowed) {
        allowances.push({ rel, lineNo, value: rawFound });
      } else {
        violation(
          "RAW_VALUE",
          rel,
          lineNo,
          `raw color value "${rawFound}" — every color must resolve through a named token from the design system's contract`
        );
      }
    }
  }
}

/**
 * Hex colors are only reported in a value position. A bare `#abc {` is an
 * ID selector, and `href="#abc"` is a fragment link; flagging either would
 * make the tool cry wolf, and a tool that cries wolf gets switched off.
 */
function matchHexValue(line) {
  if (/\b(?:href|xlink:href|url)\s*[=(]/.test(line)) return null;
  const m = line.match(HEX);
  if (!m) return null;
  const before = line.slice(0, m.index);
  // A value position: after a CSS `prop:`, a JS assignment, or inside a string.
  if (!/[:=]|["'`]/.test(before)) return null;
  return m[0];
}

/* ------------------------------------------------------------------ */
/* Check 1: exactly one dialect (FR-003, FR-007)                       */
/* ------------------------------------------------------------------ */

const usesMarketing = dependsOnMarketing || referencedInSource.marketing.length > 0;
const usesProduct = dependsOnProduct || referencedInSource.product.length > 0;

if (usesMarketing && usesProduct) {
  const where = [...referencedInSource.marketing.slice(0, 3), ...referencedInSource.product.slice(0, 3)];
  violation(
    "MIXED_DIALECT",
    where[0] ? where[0].split(":")[0] : "package.json",
    0,
    `both ${MARKETING_PKG} and ${PRODUCT_PKG} are present — they are two dialects of one language and must never be combined in one bundle` +
      (where.length ? ` (seen at ${where.join(", ")})` : "")
  );
} else if (!usesMarketing && !usesProduct) {
  violation(
    "NO_DIALECT",
    "package.json",
    0,
    `neither ${MARKETING_PKG} nor ${PRODUCT_PKG} is present — nothing to verify. Add exactly one as an exact-version dependency.`
  );
}

// A marketing consumer may not touch the reserved tokens at all; a product
// consumer may use them, for market direction, which is what they're for.
for (const use of RESERVED_TOKEN_USES) {
  if (usesMarketing && !usesProduct) {
    violation(
      "RESERVED_TOKEN",
      use.rel,
      use.lineNo,
      `uses ${use.token}, which belongs to ${PRODUCT_PKG} only — the marketing dialect must never reference market-direction color`
    );
  }
}

/* ------------------------------------------------------------------ */
/* Report                                                             */
/* ------------------------------------------------------------------ */

const dialect = usesMarketing && !usesProduct ? "marketing" : usesProduct && !usesMarketing ? "product" : "indeterminate";

if (!quiet) {
  console.log(`tfrc-verify — ${path.relative(process.cwd(), ROOT) || "."}`);
  console.log(`  dialect: ${dialect}`);
  console.log(`  files scanned: ${files.length}`);
  const pinned = Object.entries(declaredDeps).filter(([n]) => n.startsWith("@tfrc/"));
  if (pinned.length) {
    console.log(`  design system: ${pinned.map(([n, v]) => `${n}@${v}`).join(", ")}`);
  }
  console.log("");
}

if (allowances.length) {
  console.log(`! ${allowances.length} explicitly-allowed raw value${allowances.length === 1 ? "" : "s"} (tfrc-allow-raw):`);
  for (const a of allowances) console.log(`    ${a.rel}:${a.lineNo}  ${a.value}`);
  console.log("  Allowed, but counted. Each one is a value the shared language does not cover.");
  console.log("");
}

if (warnings.length) {
  console.warn(`! ${warnings.length} warning${warnings.length === 1 ? "" : "s"} (exit code unchanged — becomes an error in @tfrc/foundation 2.0.0):\n`);
  for (const w of warnings) {
    const loc = w.line ? `${w.file}:${w.line}` : w.file;
    console.warn(`  [${w.code}] ${loc}`);
    console.warn(`      ${w.message}`);
  }
  console.warn("");
}

if (violations.length) {
  console.error(`✗ ${violations.length} violation${violations.length === 1 ? "" : "s"} found:\n`);
  for (const v of violations) {
    const loc = v.line ? `${v.file}:${v.line}` : v.file;
    console.error(`  [${v.code}] ${loc}`);
    console.error(`      ${v.message}`);
  }
  console.error("\nSee https://github.com/the-full-remote-company/design-system — CONSUMING.md");
  process.exit(1);
}

console.log("✓ Consumer is compliant: one dialect, pinned version, no raw values, reserved colors respected, layer order correct.");
