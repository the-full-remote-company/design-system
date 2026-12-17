#!/usr/bin/env node
/**
 * test-check-release.js
 * Proves that check-release.js fails for every reason it documents, and
 * passes when a release would reach its consumers (specs/007 FR-009,
 * Article II).
 *
 * Each case builds a small correct repository in a temporary folder and puts
 * one fault in it. For --published, a stand-in for npm gives the answer that
 * the case needs, so no case uses the network.
 *
 * Usage: node scripts/test-check-release.js
 * Exit 0 = every case behaves. Exit 1 = at least one does not.
 */

"use strict";

const { execFileSync, spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const CHECK = path.join(__dirname, "check-release.js");
const json = (o) => JSON.stringify(o, null, 2) + "\n";
const dialect = (name, version, over = {}) =>
  json({
    name: `@tfrc/${name}`,
    version,
    bin: { "tfrc-verify": "bin/tfrc-verify.js" },
    files: ["src", "bin", "README.md"],
    dependencies: { "@tfrc/foundation": "2.3.0" },
    ...over,
  });
const SHIM = '#!/usr/bin/env node\nrequire("@tfrc/foundation/bin/tfrc-verify");\n';
const TOOL = "packages/foundation/bin/tfrc-verify.js";

const correct = {
  "packages/foundation/package.json": json({
    name: "@tfrc/foundation", version: "2.3.0",
    bin: { "tfrc-verify": "bin/tfrc-verify.js" }, files: ["src", "bin"],
  }),
  [TOOL]: '#!/usr/bin/env node\nconsole.log("Usage: tfrc-verify [--dir <path>]");\n',
  "packages/foundation/README.md": "# Foundation\n",
  "packages/marketing/package.json": dialect("marketing", "1.4.0"),
  "packages/marketing/bin/tfrc-verify.js": SHIM,
  "packages/marketing/README.md": "# Marketing\n",
  "packages/product/package.json": dialect("product", "1.5.0"),
  "packages/product/bin/tfrc-verify.js": SHIM,
  "packages/product/README.md": "# Product\n",
  "README.md": "| Package | For | Version |\n|---|---|---|\n| `@tfrc/product` | apps | 1.5.0 |\n",
  "CONSUMING.md": "npm install @tfrc/marketing --save-exact\n\nnpm run verify:design\n",
  "CONSUMERS.md": "# Consumers\n",
  "ARCHITECTURE.md": "# Architecture\n",
  "CHANGELOG.md": "Run `npx tfrc-verify`, from @tfrc/product@1.0.0.\n",
};

const NEW = { foundation: "missing", marketing: "missing", product: "missing" };
const guide = (text) => ({ "CONSUMING.md": correct["CONSUMING.md"] + text + "\n" });
const pkg = (name, version, over) => ({ [`packages/${name}/package.json`]: dialect(name, version, over) });

// change: files written over the correct repository (null deletes).
// npm:    what the stand-in answers for each package; runs with --published.
// fails:  texts the output must contain. Absent = the check must pass.
const cases = [
  // --- passes, without npm ---
  { name: "correct repository" },
  { name: "current version in a guide", change: guide("npm install @tfrc/product@1.5.0 --save-exact") },
  { name: "another package's version in a guide", change: guide("npm install @fontsource/inter@5.0.0") },
  { name: "guide explains why not npx", change: guide("Do not use `npx`: it can download a package called tfrc-verify.") },
  { name: "pnpm exec in a guide", change: guide("pnpm exec tfrc-verify") },

  // --- pin ---
  { name: "marketing on an old foundation", change: pkg("marketing", "1.4.0", { dependencies: { "@tfrc/foundation": "1.0.0" } }), fails: ["@tfrc/marketing", "1.0.0", "2.3.0"] },
  { name: "product on an old foundation", change: pkg("product", "1.5.0", { dependencies: { "@tfrc/foundation": "2.2.9" } }), fails: ["@tfrc/product", "2.2.9", "2.3.0"] },
  { name: "pin is a range", change: pkg("product", "1.5.0", { dependencies: { "@tfrc/foundation": "^2.3.0" } }), fails: ["@tfrc/product", "^2.3.0"] },
  { name: "no foundation at all", change: pkg("marketing", "1.4.0", { dependencies: {} }), fails: ["@tfrc/marketing", "nothing"] },

  // --- self-check ---
  { name: "dialect without the command", change: pkg("marketing", "1.4.0", { bin: undefined }), fails: ["@tfrc/marketing", "no tfrc-verify command"] },
  { name: "command file missing", change: { "packages/marketing/bin/tfrc-verify.js": null }, fails: ["@tfrc/marketing", "does not exist"] },
  { name: "command file not published", change: pkg("product", "1.5.0", { files: ["src"] }), fails: ["@tfrc/product", "\"files\""] },

  // --- guide versions ---
  { name: "old version in the setup guide", change: guide("npm install @tfrc/product@1.0.1 --save-exact"), fails: ["CONSUMING.md:4", "@tfrc/product 1.0.1", "1.5.0"] },
  { name: "old version in the README table", change: { "README.md": "| `@tfrc/product` | apps | 1.4.9 |\n" }, fails: ["README.md:1", "1.4.9"] },
  { name: "old version in a package README", change: { "packages/product/README.md": "@tfrc/product@1.4.9\n" }, fails: ["packages/product/README.md:1"] },

  { name: "a consumer's own older version in CONSUMERS.md", change: { "CONSUMERS.md": "| site | `@tfrc/marketing@1.0.0` |\n| `@tfrc/product` | app | 1.0.0 |\n" } },
  { name: "old version in the text of CONSUMERS.md", change: { "CONSUMERS.md": "Install @tfrc/product@1.0.1.\n" }, fails: ["CONSUMERS.md:1", "1.0.1"] },

  // --- guide commands ---
  ...["npx tfrc-verify", "npx --no tfrc-verify", "npx -y tfrc-verify", "npx -p @tfrc/foundation tfrc-verify", "pnpx tfrc-verify", "npm exec tfrc-verify", "npm exec -- tfrc-verify", "npm x tfrc-verify", "pnpm dlx tfrc-verify", "yarn dlx tfrc-verify"]
    .map((c) => ({ name: `guide says ${c}`, change: guide("- run: " + c + " --dir ."), fails: ["CONSUMING.md:4", "verify:design"] })),
  { name: "the tool's own help says npx", change: { [TOOL]: 'console.log("Usage: npx tfrc-verify");\n' }, fails: [TOOL + ":1"] },

  // --- --published passes ---
  { name: "every version is new", npm: NEW },
  { name: "published and unchanged", npm: { foundation: "base", marketing: "base", product: "base" } },
  { name: "half-finished release", npm: { ...NEW, foundation: "base" } },
  { name: "changed, with a new version", npm: { ...NEW, foundation: "base" }, later: pkg("marketing", "1.4.1") },

  // --- --published failures ---
  { name: "changed under a published version", npm: { ...NEW, marketing: "base" }, later: { "packages/marketing/src/a.css": ".a{}\n" }, fails: ["@tfrc/marketing 1.4.0", "packages/marketing/src/a.css"] },
  { name: "changed but not committed", npm: { ...NEW, marketing: "base" }, later: { "packages/marketing/README.md": "x\n", "packages/marketing/src/new.css": "x\n" }, uncommitted: true, fails: ["packages/marketing/README.md", "packages/marketing/src/new.css"] },
  { name: "npm gives no commit", npm: { ...NEW, product: "nocommit" }, fails: ["@tfrc/product 1.5.0", "cannot be checked"] },
  { name: "commit is not in this clone", npm: { ...NEW, product: "unknown" }, fails: ["@tfrc/product 1.5.0", "full history"] },
  { name: "npm cannot be reached", npm: { ...NEW, foundation: "down" }, fails: ["@tfrc/foundation 2.3.0", "cannot be checked"] },
  { name: "npm answers nonsense", npm: { ...NEW, foundation: "nonsense" }, fails: ["@tfrc/foundation 2.3.0", "cannot be checked"] },
  { name: "offline rules also run with --published", npm: NEW, change: guide("npx tfrc-verify"), fails: ["CONSUMING.md:4"] },
];

// Answers "npm view <name>@<version> version gitHead --json" as npm does.
const NPM = `#!/usr/bin/env node
const fs = require("fs");
fs.writeFileSync(process.env.NPM_CALLED, "yes");
const [, name, version] = /@tfrc\\/(\\w+)@(.+)/.exec(process.argv.slice(2).join(" ").split(" ")[1]);
const is = JSON.parse(process.env.NPM_ANSWERS)[name];
const say = (o, code) => { console.log(typeof o === "string" ? o : JSON.stringify(o)); process.exit(code); };
if (is === "missing") say({ error: { code: "E404", summary: "No match found" } }, 1);
if (is === "down") say({ error: { code: "ECONNREFUSED", summary: "connect" } }, 1);
if (is === "nonsense") say("<html>", 0);
if (is === "nocommit") say(JSON.stringify(version), 0);
if (is === "unknown") say({ version, gitHead: "0123456789012345678901234567890123456789" }, 0);
say({ version, gitHead: process.env.NPM_BASE }, 0);
`;

function write(dir, files) {
  for (const [f, text] of Object.entries(files)) {
    const p = path.join(dir, f);
    if (text === null) { fs.rmSync(p, { force: true }); continue; }
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, text);
  }
}

let failed = 0;
for (const c of cases) {
  const top = fs.mkdtempSync(path.join(os.tmpdir(), "tfrc-release-"));
  const dir = path.join(top, "repo");
  const called = path.join(top, "npm-called");
  const env = {
    ...process.env,
    PATH: path.join(top, "bin") + path.delimiter + process.env.PATH,
    GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid",
    GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid",
    NPM_CALLED: called, NPM_ANSWERS: JSON.stringify(c.npm || NEW),
  };
  for (const k of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) delete env[k];
  let r;
  let npmCalled;
  try {
    write(top, { "bin/npm": NPM });
    fs.chmodSync(path.join(top, "bin/npm"), 0o755);
    write(dir, { ...correct, ...c.change });
    fs.mkdirSync(path.join(dir, "scripts"));
    if (fs.existsSync(CHECK)) fs.copyFileSync(CHECK, path.join(dir, "scripts/check-release.js"));
    const git = (...a) => execFileSync("git", a, { cwd: dir, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    git("init", "-q");
    git("add", "-A"); git("commit", "-q", "-m", "published");
    env.NPM_BASE = git("rev-parse", "HEAD").trim();
    if (c.later) {
      write(dir, c.later);
      if (!c.uncommitted) { git("add", "-A"); git("commit", "-q", "-m", "later"); }
    }
    r = spawnSync(process.execPath, ["scripts/check-release.js", ...(c.npm ? ["--published"] : [])], { cwd: dir, env, encoding: "utf8" });
    npmCalled = fs.existsSync(called);
  } finally {
    fs.rmSync(top, { recursive: true, force: true });
  }
  const out = r.stdout + r.stderr;
  const ok =
    r.status === (c.fails ? 1 : 0) &&
    (c.fails || []).every((t) => out.includes(t)) &&
    npmCalled === Boolean(c.npm) &&
    !/\n\s+at /.test(out);
  if (!ok) failed++;
  console.log(`${ok ? "✓" : "✗"} ${c.fails ? "fails" : "passes"}: ${c.name}`);
  if (!ok) console.log(out.trim().split("\n").slice(0, 6).map((l) => "    " + l).join("\n"));
}

if (failed) {
  console.error(`\n✗ ${failed} of ${cases.length} cases did not behave.`);
  process.exit(1);
}
console.log(`\n✓ check-release enforces every rule it documents (${cases.length} cases).`);
