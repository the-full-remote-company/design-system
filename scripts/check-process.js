#!/usr/bin/env node
/**
 * check-process.js
 * Checks that a change went through the spec-driven process that AGENTS.md
 * describes (specs/006, decisions/0011).
 *
 * It compares the working tree with the point where this branch left its
 * base, and looks at two things:
 *
 *   1. A change to what the packages ship (anything under packages/ except
 *      README.md files) needs a specification, or an amendment to one, that
 *      changed with it and is complete.
 *   2. Every specification or amendment that changed must be complete for the
 *      stage its Status line records:
 *        Draft        nothing more
 *        Approved     a dated approval, a finished quality checklist, and no
 *                     open question
 *        Implemented  also a plan with a dated approval, and every task ticked
 *                     or marked "**Open:** <reason>"
 *      When the packages changed, all of them must meet the last stage.
 *
 * A small fix may skip rule 1 with a line in a commit message:
 *     Spec-Exempt: <reason>
 * The reason is always printed.
 *
 * It proves that an approval is recorded, not that the owner gave it. The
 * owner's review of the pull request covers that.
 *
 * Usage: node scripts/check-process.js [--base <ref>]   (default origin/master)
 * Exit 0 = the process was followed. Exit 1 = it was not, or cannot be checked.
 */

"use strict";

const { execFileSync } = require("child_process");
const fs = require("fs");

// Original scopes of specs before this one predate the check. They are
// skipped if they already exist on the base. Their amendments are not.
const FIRST_CHECKED_SPEC = "006";
const CHECKLISTS = ["checklists/requirements.md", "checklist.md"];

const git = (...args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });

function stop(message, fix) {
  console.error(`✗ ${message}\n  ${fix}`);
  process.exit(1);
}

const at = process.argv.indexOf("--base");
const baseRef = at === -1 ? "origin/master" : process.argv[at + 1];
let base;
try {
  process.chdir(git("rev-parse", "--show-toplevel").trim());
  base = git("merge-base", baseRef || "", "HEAD").trim();
} catch {
  stop(
    `Cannot compare this branch with "${baseRef}".`,
    "Fetch the full history, or name another base with --base <ref>."
  );
}

const readNow = (file) => {
  try { return fs.readFileSync(file, "utf8"); } catch { return null; }
};
const readBase = (file) => {
  try { return git("show", `${base}:${file}`); } catch { return null; }
};

// --no-renames lists a moved file at both its old and its new path.
const changed = [
  ...git("diff", "--name-only", "--no-renames", "-z", base).split("\0"),
  ...git("ls-files", "--others", "--exclude-standard", "-z").split("\0"),
].filter(Boolean);

const shipped = changed.filter((f) => f.startsWith("packages/") && !/\/README\.md$/.test(f));
const specs = [
  ...new Set(changed.map((f) => (/^specs\/(\d{3}-[^/]+)\//.exec(f) || [])[1]).filter(Boolean)),
].sort();

const exemptions = [
  ...git("log", "--format=%B", `${base}..HEAD`).matchAll(/^Spec-Exempt:[ \t]*(.*)$/gm),
].map((m) => m[1].trim());

// A document holds its original scope and any "Amendment N" sections. A
// section ends at the next heading of its own level or higher.
function scopes(text) {
  const out = {};
  if (text === null) return out;
  out[0] = "";
  let id = 0;
  let level = 0;
  let inCode = false;
  for (const line of text.split("\n")) {
    if (/^\s*```/.test(line)) inCode = !inCode;
    const heading = !inCode && /^(#+) (?:Amendment (\d+)\b)?/.exec(line);
    if (heading && heading[2] && heading[1].length <= 2) {
      id = heading[2];
      level = heading[1].length;
    } else if (heading && id && heading[1].length <= level) {
      id = 0;
    }
    out[id] = (out[id] || "") + line + "\n";
  }
  return out;
}

// Examples in code blocks and comments are not statements about this spec.
const prose = (text) =>
  (text || "").replace(/<!--[\s\S]*?-->/g, "").replace(/^```[\s\S]*?^```/gm, "");

const statusOf = (text) =>
  (/\*\*Status:\*\*\s*([\s\S]*?)(?:\n\s*\n|\n\*\*|$)/.exec(prose(text)) || [])[1] || "";

function isApproved(text) {
  const m = /(\b(?:not|not yet|to be)\s+)?\bapproved\b[\s\S]{0,60}?\d{4}-\d{2}-\d{2}/i.exec(statusOf(text));
  return Boolean(m && !m[1]);
}

function isImplemented(text) {
  const m = /(\b(?:not|not yet|to be)\s+)?\bimplemented\b/i.exec(statusOf(text));
  return Boolean(m && !m[1]);
}

const openBoxes = (text) => (text.match(/^\s*[-*] \[ \]/gm) || []).length;
const anyBoxes = (text) => /^\s*[-*] \[[ xX]\]/m.test(text);

function unexplainedTasks(text) {
  return prose(text)
    .split(/^(?=\s*[-*] \[[ xX]\]|#)/m) // a task ends at the next task or heading
    .filter((t) => /^\s*[-*] \[ \]/.test(t) && !/\*\*Open:\*\*\s*\S/.test(t)).length;
}

function checklistFor(dir, id, spec) {
  if (id !== "0") {
    const heading = /^#+ .*checklist.*$/im.exec(prose(spec));
    return heading ? prose(spec).slice(heading.index) : "";
  }
  return prose(CHECKLISTS.map((f) => readNow(dir + f)).find((t) => t !== null) || "");
}

const problems = [];
let complete = 0;

for (const name of specs) {
  const dir = `specs/${name}/`;
  const files = ["spec.md", "plan.md", "tasks.md"];
  const now = files.map((f) => scopes(readNow(dir + f)));
  const before = files.map((f) => scopes(readBase(dir + f)));
  const checklistChanged = CHECKLISTS.some((f) => changed.includes(dir + f));

  for (const id of new Set(now.flatMap((s) => Object.keys(s)))) {
    const same = now.every((s, i) => s[id] === before[i][id]);
    if (same && !(id === "0" && checklistChanged)) continue;
    if (id === "0" && name.slice(0, 3) < FIRST_CHECKED_SPEC && before[0][0] !== undefined) continue;

    const [spec, plan, tasks] = now.map((s) => s[id]);
    const label = id === "0" ? name : `${name} Amendment ${id}`;
    const found = [];
    const add = (what, fix) => found.push(`${label}: ${what}\n    ${fix}`);

    const mustBeDone = (shipped.length > 0 && exemptions.length === 0) || isImplemented(spec);
    const mustBeApproved = mustBeDone || isApproved(spec);

    if (spec === undefined) {
      add("spec.md is missing", "Write it with /speckit-specify, or add the amendment's section.");
    } else if (mustBeApproved) {
      if (!isApproved(spec)) {
        add("spec.md has no recorded approval", "Ask the owner, then set: **Status:** Approved YYYY-MM-DD by <name>");
      }
      const questions = (prose(spec).replace(/`[^`]*`/g, "").match(/\[NEEDS CLARIFICATION/g) || []).length;
      if (questions) {
        add(`spec.md has ${questions} open question(s)`, "Resolve them with /speckit-clarify.");
      }
      const list = checklistFor(dir, id, spec);
      if (!anyBoxes(list)) {
        add("the quality checklist is missing", id === "0"
          ? `Add ${dir}${CHECKLISTS[0]} from our checklist template.`
          : "Add a checklist heading and its items to the amendment in spec.md.");
      } else if (openBoxes(list)) {
        add(`the quality checklist has ${openBoxes(list)} open item(s)`, "Fix the specification until each one holds.");
      }
    }

    if (mustBeDone) {
      if (plan === undefined) {
        add("plan.md is missing", "Write it with /speckit-plan, or add the amendment's section.");
      } else if (!isApproved(plan)) {
        add("plan.md has no recorded approval", "Ask the owner, then set: **Status:** Approved YYYY-MM-DD by <name>");
      }
      if (tasks === undefined) {
        add("tasks.md is missing", "Write it with /speckit-tasks, or add the amendment's section.");
      } else {
        const n = unexplainedTasks(tasks);
        if (n) add(`tasks.md has ${n} unfinished task(s) without a reason`, "Finish and tick each one, or add: **Open:** <reason>");
      }
    }

    if (found.length) problems.push(...found);
    else if (mustBeDone) complete++;
  }
}

if (exemptions.some((r) => !r || /^<.*>$/.test(r))) {
  problems.push("Spec-Exempt needs a reason\n    Write: Spec-Exempt: <why this small fix needs no specification>");
}
if (shipped.length && !exemptions.length && !complete && !problems.length) {
  problems.push(
    "the packages changed, but no specification or amendment changed with them\n" +
    "    Start one with /speckit-specify. For a small fix, add a commit message line: Spec-Exempt: <reason>"
  );
}

console.log(`Compared with ${base.slice(0, 7)}: ${shipped.length} shipped file(s) and ${specs.length} specification(s) changed.`);
for (const s of specs) console.log(`  · ${s}`);
for (const r of exemptions) console.log(`! Exempt from a specification: ${r || "(no reason)"}`);

if (problems.length) {
  for (const p of problems) console.error(`✗ ${p}`);
  console.error("\nThe process is described in AGENTS.md.");
  process.exit(1);
}
console.log("✓ The spec-driven process was followed.");
