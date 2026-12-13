#!/usr/bin/env node
/**
 * Create or remove a standalone shortcut for a rigorous sub-command.
 *
 * Usage:
 *   node pin.mjs pin   <command> [alias] [--force]
 *   node pin.mjs unpin <command> [alias]
 *
 * Writes a tiny skill stub at ~/.claude/skills/<alias || command>/SKILL.md that
 * delegates to /rigorous <command>, so the user can type /<alias || command>
 * directly. Every stub carries a marker comment so pin/unpin only ever touch
 * stubs this script wrote.
 *
 * Refuses to overwrite ~/.claude/skills/<name> or shadow ~/.agents/skills/<name>
 * when that directory exists and is not a rigorous pin, unless --force.
 * Unpin never removes a directory that is not a rigorous pin.
 */
import { mkdirSync, writeFileSync, existsSync, rmSync, readFileSync, lstatSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

const VALID = new Set([
  "teach", "document", "shape", "craft", "tdd",
  "critique", "audit", "architect",
  "simplify", "harden", "refactor", "review-feedback",
  "debug", "optimize",
]);

// Claude Code built-in slash commands that a pinned skill of the same name would collide with.
const BUILTINS = new Set(["simplify", "code-review", "security-review", "init", "review"]);

const MARKER_PREFIX = "<!-- rigorous-pin:";
const LEGACY_SIGNATURE = "Shortcut for `/rigorous "; // stubs written before the marker existed

const args = process.argv.slice(2);
const force = args.includes("--force");
const [action, name, alias] = args.filter((a) => !a.startsWith("--"));

if (!action || !name) {
  console.error("usage: pin.mjs <pin|unpin> <command> [alias] [--force]");
  process.exit(2);
}

if (!VALID.has(name)) {
  console.error(`unknown rigorous sub-command: ${name}`);
  console.error(`valid: ${Array.from(VALID).join(", ")}`);
  process.exit(2);
}

if (alias !== undefined && !/^[a-z0-9][a-z0-9-]*$/.test(alias)) {
  console.error(`invalid alias: ${alias} (lowercase letters, digits and hyphens only)`);
  process.exit(2);
}

if (action !== "pin" && action !== "unpin") {
  console.error(`unknown action: ${action} (expected pin|unpin)`);
  process.exit(2);
}

const shortcut = alias ?? name;
const home = homedir();
const targetDir = join(home, ".claude", "skills", shortcut);
const targetFile = join(targetDir, "SKILL.md");
const otherDir = join(home, ".agents", "skills", shortcut);

function isRigorousPin(dir) {
  try {
    const text = readFileSync(join(dir, "SKILL.md"), "utf8");
    return text.includes(MARKER_PREFIX) || text.includes(LEGACY_SIGNATURE);
  } catch {
    return false;
  }
}

if (action === "unpin") {
  if (!existsSync(targetDir)) {
    console.log(`/${shortcut} not pinned (nothing to remove)`);
    process.exit(0);
  }
  if (!isRigorousPin(targetDir)) {
    console.error(`refusing to unpin: ${targetDir} is not a rigorous pin (no marker in SKILL.md). Remove it by hand if you really want it gone.`);
    process.exit(1);
  }
  rmSync(targetDir, { recursive: true, force: true });
  console.log(`unpinned: /${shortcut} (removed ${targetDir})`);
  process.exit(0);
}

// Collision guard.
const collisions = [targetDir, otherDir].filter((d) => existsSync(d) && !isRigorousPin(d));
if (collisions.length && !force) {
  console.error(`refusing to pin /${shortcut}: already exists and is not a rigorous pin:`);
  for (const d of collisions) console.error(`  ${d}`);
  console.error(`pick another name (e.g. \`pin.mjs pin ${name} r-${name}\`) or pass --force to overwrite SKILL.md in ${targetDir}.`);
  process.exit(1);
}

if (BUILTINS.has(shortcut)) {
  console.error(`warning: /${shortcut} collides with a Claude Code built-in command. Consider an alias: pin.mjs pin ${name} r-${shortcut}`);
}

// Resolve the metadata for description / argumentHint.
const metaPath = new URL("./command-metadata.json", import.meta.url);
const meta = JSON.parse(readFileSync(metaPath, "utf8"));
const cmd = meta[name];
if (!cmd) {
  console.error(`metadata missing for ${name}`);
  process.exit(2);
}

// A symlinked skill dir (e.g. ~/.claude/skills/x -> ~/.agents/skills/x) would make
// the write below land in the other skill's files. Replace the link, never its target.
if (existsSync(targetDir) && lstatSync(targetDir).isSymbolicLink()) unlinkSync(targetDir);

mkdirSync(targetDir, { recursive: true });

const frontmatter = [
  "---",
  `name: ${shortcut}`,
  `description: "${cmd.description}"`,
  `argument-hint: "${cmd.argumentHint || ""}"`,
  "user-invocable: true",
  "---",
  "",
  `${MARKER_PREFIX} ${name} (written by rigorous scripts/pin.mjs; safe to \`unpin\`) -->`,
  "",
  `Shortcut for \`/rigorous ${name}\`. Loads the rigorous skill and runs the \`${name}\` command with the provided argument.`,
  "",
  "## Routing",
  "",
  `Invoke the \`rigorous\` skill with command \`${name}\` and pass through the user's argument verbatim.`,
  "",
  "Setup gates from the rigorous skill apply (context loading, principles file, etc.). Do not skip them.",
  "",
].join("\n");

writeFileSync(targetFile, frontmatter, "utf8");
console.log(`pinned: /${shortcut} (delegates to /rigorous ${name})`);
console.log(`wrote: ${targetFile}`);
