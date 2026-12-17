#!/usr/bin/env node
/**
 * check-release.js
 * Checks that a release of this repository would reach its consumers
 * (specs/007, decisions/0012).
 *
 * Always, without using the network:
 *   1. Each dialect names exactly the foundation version in this repository.
 *      A consumer only receives the foundation through a dialect.
 *   2. Each dialect ships the tfrc-verify command. Strict package managers
 *      give a consumer only the commands of what they installed themselves.
 *   3. No guide names an outdated @tfrc/* version. The tables in CONSUMERS.md
 *      are exempt: they record what each consumer uses.
 *   4. No guide, and not the tool's own help, runs tfrc-verify through npx,
 *      npm exec or dlx. When the tool is not installed, those download
 *      whatever package has that name on the public registry.
 *
 * With --published, before a release:
 *   5. No package changed under a version number that npm already has.
 *      publish.yml skips those, so the change would silently never ship.
 *
 * ADRs, specs and the changelog are history and are not checked.
 *
 * Usage: node scripts/check-release.js [--published]
 * Exit 0 = fine. Exit 1 = something is wrong, or cannot be checked.
 */

"use strict";

const { execFileSync, spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DIALECTS = ["marketing", "product"];
const PACKAGES = ["foundation", ...DIALECTS];
const COMMAND = "tfrc-verify";
const TOOL = "packages/foundation/bin/tfrc-verify.js";

const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");
const manifests = Object.fromEntries(
  PACKAGES.map((p) => [p, JSON.parse(read(`packages/${p}/package.json`))])
);

const problems = [];
const add = (what, fix) => problems.push(`${what}\n    ${fix}`);

// 1 and 2: what each dialect brings along.
for (const name of DIALECTS) {
  const m = manifests[name];
  const file = `packages/${name}/package.json`;
  const want = manifests.foundation.version;
  const has = (m.dependencies || {})["@tfrc/foundation"];
  if (has !== want) {
    add(
      `@tfrc/${name} names foundation ${has || "nothing"}, but this repository has ${want}`,
      `Set "@tfrc/foundation": "${want}" in ${file}, and raise its version.`
    );
  }

  const bin = (m.bin || {})[COMMAND];
  if (!bin) {
    add(`@tfrc/${name} has no ${COMMAND} command`, `Add it under "bin" in ${file}.`);
    continue;
  }
  if (!fs.existsSync(path.join(ROOT, "packages", name, bin))) {
    add(`@tfrc/${name}: the command file ${bin} does not exist`, `Add it, or correct "bin" in ${file}.`);
  }
  const shipped = (m.files || []).some((f) => bin === f || bin.startsWith(f.replace(/\/?$/, "/")));
  if (!shipped) {
    add(`@tfrc/${name}: ${bin} is not covered by "files", so it is not published`, `Add it to "files" in ${file}.`);
  }
}

// 3 and 4: what we tell consumers.
function markdownIn(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    if (e.name === "node_modules") return [];
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) return markdownIn(p);
    return e.name.endsWith(".md") ? [p] : [];
  });
}
const guides = ["README.md", "CONSUMING.md", "CONSUMERS.md", "ARCHITECTURE.md", ...markdownIn("packages")];

const VERSION = /@tfrc\/(foundation|marketing|product)@(\d+\.\d+\.\d+[\w.-]*)/g;
const TABLE_ROW = /^\|\s*`@tfrc\/(foundation|marketing|product)`\s*\|.*\|\s*(\d+\.\d+\.\d+[\w.-]*)\s*\|\s*$/g;
const DOWNLOADS = /\b(?:npx|pnpx|npm (?:exec|x)|pnpm dlx|yarn dlx)(?:\s+-\S*(?:\s+\S+){0,5}?)?\s+tfrc-verify\b/;

for (const file of [...guides, TOOL]) {
  read(file).split("\n").forEach((line, i) => {
    const where = `${file}:${i + 1}`;
    // The tables in CONSUMERS.md record what each consumer uses, which may
    // rightly be older.
    const isRecord = file === "CONSUMERS.md" && line.startsWith("|");
    for (const pattern of isRecord ? [] : [VERSION, TABLE_ROW]) {
      for (const [, name, version] of line.matchAll(pattern)) {
        const current = manifests[name].version;
        if (version !== current) {
          add(`${where} names @tfrc/${name} ${version}, but this repository has ${current}`, "Correct it, or leave the number out.");
        }
      }
    }
    const command = DOWNLOADS.exec(line);
    if (command) {
      add(
        `${where} says "${command[0]}", which can download and run a stranger's package`,
        'Use the package script instead: "verify:design": "tfrc-verify"'
      );
    }
  });
}

// 5: changed contents under a version that npm already has.
function onNpm(name, version) {
  const r = spawnSync("npm", ["view", `@tfrc/${name}@${version}`, "version", "gitHead", "--json"], { cwd: ROOT, encoding: "utf8" });
  let answer;
  try { answer = JSON.parse(r.stdout); } catch { return { problem: "npm gave no usable answer" }; }
  if (answer && answer.error) {
    return answer.error.code === "E404" ? { isNew: true } : { problem: `npm answered ${answer.error.code}` };
  }
  if (r.status !== 0) return { problem: "npm failed" };
  if (!answer || !answer.gitHead) return { problem: "npm does not say which commit it was published from" };
  return { commit: answer.gitHead };
}

function changedSince(commit, dir) {
  const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  return [
    ...git("diff", "--name-only", "--no-renames", "-z", commit, "--", dir).split("\0"),
    ...git("ls-files", "--others", "--exclude-standard", "-z", "--", dir).split("\0"),
  ].filter(Boolean);
}

if (process.argv.includes("--published")) {
  for (const name of PACKAGES) {
    const { version } = manifests[name];
    const label = `@tfrc/${name} ${version}`;
    const { isNew, commit, problem } = onNpm(name, version);
    if (problem) {
      add(`${label} cannot be checked: ${problem}`, "Try again. Do not publish until this works.");
    } else if (isNew) {
      console.log(`· ${label} is new and will be published.`);
    } else {
      let files;
      try {
        files = changedSince(commit, `packages/${name}`);
      } catch {
        add(`${label} cannot be checked: commit ${commit.slice(0, 7)} is not in this clone`, "Fetch the full history first.");
        continue;
      }
      if (files.length) {
        add(
          `${label} is already on npm, but these files changed since:\n      ${files.join("\n      ")}`,
          `Raise the version in packages/${name}/package.json. Otherwise the change is skipped and never ships.`
        );
      } else {
        console.log(`· ${label} is already on npm, unchanged, and will be skipped.`);
      }
    }
  }
}

if (problems.length) {
  for (const p of problems) console.error(`✗ ${p}`);
  console.error(`\n${problems.length} problem(s). See decisions/0012.`);
  process.exit(1);
}
console.log("✓ A release would reach its consumers: versions, commands and guides agree.");
