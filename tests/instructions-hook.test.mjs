import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const PLUGIN_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HOOK = join(PLUGIN_ROOT, "hooks", "instructions", "main.mjs");
// Claude Code swaps larger hook output for a file preview.
const CONTEXT_CAP = 10_000;

function runHook(root) {
  const env = { ...process.env, CLAUDE_PLUGIN_ROOT: root };
  const input = JSON.stringify({ hook_event_name: "SessionStart", source: "startup" });
  const r = spawnSync(process.execPath, [HOOK], { input, env, encoding: "utf8" });
  assert.equal(r.status, 0, `hook exited ${r.status}: ${r.stderr}`);
  return r.stdout.trim() === "" ? null : JSON.parse(r.stdout);
}

function pluginWith(files) {
  const root = mkdtempSync(join(tmpdir(), "instructions-"));
  const dir = join(root, "instructions");
  mkdirSync(dir);
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return root;
}

test("joins the .md files in name order as SessionStart context", () => {
  const root = pluginWith({ "b.md": "Second.\n", "a.md": "First.\n", "notes.txt": "Ignored." });
  assert.deepEqual(runHook(root), {
    hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: "First.\n\nSecond." },
  });
});

test("prints nothing when there are no instructions", () => {
  assert.equal(runHook(pluginWith({ ".gitkeep": "", "empty.md": "  \n" })), null);
});

test("fails open when the instructions folder is missing", () => {
  assert.equal(runHook(mkdtempSync(join(tmpdir(), "instructions-"))), null);
});

test("the plugin's own instructions fit the context cap and never change between runs", () => {
  const first = runHook(PLUGIN_ROOT);
  assert.deepEqual(runHook(PLUGIN_ROOT), first);
  assert.ok((first?.hookSpecificOutput.additionalContext.length ?? 0) <= CONTEXT_CAP);
});
