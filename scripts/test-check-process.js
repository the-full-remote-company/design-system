#!/usr/bin/env node
/**
 * test-check-process.js
 * Proves that check-process.js fails for every reason it documents, and
 * passes when the process was followed (specs/006 FR-010, Article II).
 *
 * The check reads Git history, so each case builds a small temporary
 * repository: one commit on a base branch, then one on a feature branch.
 *
 * Usage: node scripts/test-check-process.js
 * Exit 0 = every case behaves. Exit 1 = at least one does not.
 */

"use strict";

const { execFileSync, spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const CHECK = path.join(__dirname, "check-process.js");
const CSS = "packages/product/src/components.css";
const NEW = "specs/006-new-thing/";
const OLD = "specs/004-old-thing/";
const env = {
  ...process.env,
  GIT_CONFIG_GLOBAL: os.devNull,
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.invalid",
  GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.invalid",
};
for (const k of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) delete env[k];

const spec = (status, body = "") =>
  `# Spec\n\n**Branch:** \`x\` | **Date:** 2026-12-17 | **Status:** ${status}\n**Input:** y\n\n${body}\n`;
const APPROVED = "Approved 2026-12-17 by the owner";
const DONE = `${APPROVED}, implemented 2026-12-18`;
const PLAN = `# Plan\n\n**Status:** ${APPROVED}\n\ntext\n`;
const TASKS = "# Tasks\n\n- [x] **T001** one\n- [X] T002 two\n";
const LIST = "# Checklist\n\n- [x] fine\n";
const full = (over = {}) => ({
  [CSS]: ".a{}\n",
  [NEW + "spec.md"]: spec(DONE),
  [NEW + "plan.md"]: PLAN,
  [NEW + "tasks.md"]: TASKS,
  [NEW + "checklists/requirements.md"]: LIST,
  ...over,
});
const AMENDMENT = {
  spec: `\n## Amendment 1 — more\n\n**Status:** ${APPROVED}\n\n### Amendment review checklist\n\n- [x] fine\n`,
  plan: `\n# Amendment 1 — more\n\n**Status:** ${APPROVED}\n`,
  tasks: "\n# Amendment 1 — more\n\n- [x] **T101** one\n",
};
const oldBase = {
  [OLD + "spec.md"]: spec("Original scope implemented"),
  [OLD + "plan.md"]: "# Plan\n",
  [OLD + "tasks.md"]: "# Tasks\n\n- [ ] **T001** one\n",
};
const amended = (over = {}) => {
  const a = { ...AMENDMENT, ...over };
  return {
    [CSS]: ".a{}\n",
    [OLD + "spec.md"]: oldBase[OLD + "spec.md"] + a.spec,
    [OLD + "plan.md"]: oldBase[OLD + "plan.md"] + a.plan,
    [OLD + "tasks.md"]: oldBase[OLD + "tasks.md"] + a.tasks,
  };
};

// files: written on the feature branch (null deletes or leaves out).
// fails: text the output must contain. Absent = the check must pass.
const cases = [
  // --- passes ---
  { name: "complete specification", files: full() },
  { name: "checklist.md in the old place", files: full({ [NEW + "checklists/requirements.md"]: null, [NEW + "checklist.md"]: LIST }) },
  { name: "documentation only", files: { "README.md": "x\n", "packages/product/README.md": "x\n" } },
  { name: "draft specification alone", files: { [NEW + "spec.md"]: spec("Draft", "[NEEDS CLARIFICATION: what?]") } },
  { name: "approved specification, no plan yet", files: { [NEW + "spec.md"]: spec(APPROVED), [NEW + "checklists/requirements.md"]: LIST } },
  { name: "unfinished task with a reason", files: full({ [NEW + "tasks.md"]: TASKS + "- [ ] **T003** three\n  **Open:** waits for the owner\n" }) },
  { name: "the marker is only mentioned in code", files: full({ [NEW + "spec.md"]: spec(DONE, "No `[NEEDS CLARIFICATION]` left.\n\n```\n- [ ] [NEEDS CLARIFICATION: x]\n```") }) },
  { name: "old original scope, documents only", base: oldBase, files: { [OLD + "tasks.md"]: "# Tasks\n\n- [ ] **T001** still\n" } },
  { name: "complete amendment", base: oldBase, files: amended() },
  { name: "original checklist after the amendment", base: oldBase, files: amended({ spec: AMENDMENT.spec + "\n## Review Checklist (original scope)\n\n- [ ] old\n" }) },
  { name: "exempt fix", files: { [CSS]: ".a{}\n" }, message: "fix: typo\n\nSpec-Exempt: typo in a comment", prints: "typo in a comment" },
  { name: "uncommitted complete specification", files: full(), uncommitted: true },
  { name: "nothing changed", files: {} },

  // --- one failure per reason in FR-006 ---
  { name: "no specification", files: { [CSS]: ".a{}\n" }, fails: "no specification" },
  { name: "no specification, uncommitted", files: { [CSS]: ".a{}\n" }, uncommitted: true, fails: "no specification" },
  { name: "shipped file deleted", base: { [CSS]: ".a{}\n" }, files: { [CSS]: null }, fails: "no specification" },
  { name: "shipped file moved out", base: { [CSS]: ".a{}\n" }, files: { [CSS]: null, "docs/components.css": ".a{}\n" }, fails: "no specification" },
  { name: "token contract changed", files: { "packages/foundation/CONTRACT.md": "x\n" }, fails: "no specification" },
  { name: "only an old original scope changed", base: oldBase, files: { [CSS]: ".a{}\n", [OLD + "tasks.md"]: "# Tasks\n" }, fails: "no specification" },
  { name: "spec.md missing", files: full({ [NEW + "spec.md"]: null }), fails: "spec.md is missing" },
  { name: "plan.md missing", files: full({ [NEW + "plan.md"]: null }), fails: "plan.md is missing" },
  { name: "tasks.md missing", files: full({ [NEW + "tasks.md"]: null }), fails: "tasks.md is missing" },
  { name: "checklist missing", files: full({ [NEW + "checklists/requirements.md"]: null }), fails: "checklist is missing" },
  { name: "checklist has open items", files: full({ [NEW + "checklists/requirements.md"]: "- [ ] no\n" }), fails: "checklist has 1 open" },
  { name: "open question", files: full({ [NEW + "spec.md"]: spec(DONE, "[NEEDS CLARIFICATION: what?]") }), fails: "open question" },
  { name: "specification not approved", files: full({ [NEW + "spec.md"]: spec("Draft") }), fails: "spec.md has no recorded approval" },
  { name: "approval negated", files: full({ [NEW + "spec.md"]: spec("Not approved 2026-12-17") }), fails: "spec.md has no recorded approval" },
  { name: "approval without a date", files: full({ [NEW + "spec.md"]: spec("Approved by the owner") }), fails: "spec.md has no recorded approval" },
  { name: "template status help is not an approval", files: full({ [NEW + "spec.md"]: spec("Draft", "<!-- **Status:** Approved 2026-12-17 by x -->") }), fails: "spec.md has no recorded approval" },
  { name: "plan not approved", files: full({ [NEW + "plan.md"]: "# Plan\n\n**Status:** Draft\n" }), fails: "plan.md has no recorded approval" },
  { name: "unfinished task", files: full({ [NEW + "tasks.md"]: TASKS + "- [ ] **T003** three\n" }), fails: "1 unfinished task" },
  { name: "reason belongs to another task", files: full({ [NEW + "tasks.md"]: "- [ ] T001 one\n- [ ] T002 two **Open:** waits\n" }), fails: "1 unfinished task" },
  { name: "reason is empty", files: full({ [NEW + "tasks.md"]: "- [ ] T001 one **Open:**\n\n## Next\n\ntext\n" }), fails: "1 unfinished task" },
  { name: "implemented without a shipped change", files: full({ [CSS]: null, [NEW + "plan.md"]: null }), fails: "plan.md is missing" },
  { name: "exempt without a reason", files: { [CSS]: ".a{}\n" }, message: "fix: x\n\nSpec-Exempt:", fails: "needs a reason" },
  { name: "exempt does not excuse a changed specification", files: full({ [NEW + "tasks.md"]: null }), message: "x\n\nSpec-Exempt: small", fails: "tasks.md is missing" },
  { name: "second specification incomplete", files: full({ "specs/007-other/spec.md": spec("Draft") }), fails: "007-other" },
  { name: "amendment not approved", base: oldBase, files: amended({ spec: AMENDMENT.spec.replace(APPROVED, "Draft") }), fails: "Amendment 1: spec.md has no recorded approval" },
  { name: "amendment without a plan", base: oldBase, files: amended({ plan: "" }), fails: "Amendment 1: plan.md is missing" },
  { name: "amendment without a checklist", base: oldBase, files: amended({ spec: AMENDMENT.spec.split("###")[0] }), fails: "checklist is missing" },
  { name: "heading inside code does not end an amendment", base: oldBase, files: amended({ tasks: AMENDMENT.tasks + "\n```bash\n# a comment\n```\n\n- [ ] **T102** two\n" }), fails: "1 unfinished task" },
  { name: "base cannot be found", files: {}, baseArg: "nowhere", fails: "Cannot compare" },
];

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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tfrc-process-"));
  const git = (...a) => execFileSync("git", a, { cwd: dir, env, stdio: "pipe" });
  let r;
  try {
    git("init", "-q", "-b", "base");
    write(dir, { "start.txt": "x\n", ...c.base });
    git("add", "-A"); git("commit", "-q", "-m", "start");
    git("checkout", "-q", "-b", "feature");
    write(dir, c.files);
    if (!c.uncommitted) { git("add", "-A"); git("commit", "-q", "--allow-empty", "-m", c.message || "change"); }
    r = spawnSync(process.execPath, [CHECK, "--base", c.baseArg || "base"], { cwd: dir, env, encoding: "utf8" });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  const out = r.stdout + r.stderr;
  const want = c.fails ? 1 : 0;
  const text = c.fails || c.prints;
  const ok = r.status === want && (!text || out.includes(text)) && !/\n\s+at /.test(out);
  if (!ok) failed++;
  console.log(`${ok ? "✓" : "✗"} ${c.fails ? "fails" : "passes"}: ${c.name}`);
  if (!ok) console.log(out.trim().split("\n").slice(0, 6).map((l) => "    " + l).join("\n"));
}

if (failed) {
  console.error(`\n✗ ${failed} of ${cases.length} cases did not behave.`);
  process.exit(1);
}
console.log(`\n✓ check-process enforces every rule it documents (${cases.length} cases).`);
