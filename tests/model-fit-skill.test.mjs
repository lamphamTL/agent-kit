import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const dir = new URL("../skills/model-fit/", import.meta.url);
const skill = readFileSync(new URL("SKILL.md", dir), "utf8");
const sidecar = readFileSync(new URL("agents/openai.yaml", dir), "utf8");
const frontmatter = skill.match(/^---\n([\s\S]*?)\n---\n/)[1];

const PURPOSES = ["Grilling", "Planning", "Review", "Verification", "Simple task", "Unclassified"];

test("skill is explicit-invocation only on Claude Code and Codex", () => {
  assert.match(frontmatter, /^name: model-fit$/m);
  assert.match(frontmatter, /^description: .+/m);
  assert.match(frontmatter, /^disable-model-invocation: true$/m);
  assert.match(sidecar, /policy:\s*\n\s+allow_implicit_invocation: false/);
});

test("skill defines exactly the six session purposes as headings", () => {
  const headings = [...skill.matchAll(/^### (.+)$/gm)].map((m) => m[1]);
  assert.deepEqual(headings, PURPOSES);
});

test("skill states the demand ladder and output contract", () => {
  assert.ok(skill.includes("Grilling = Planning = Review > Verification > Simple task > Unclassified"));
  assert.ok(skill.includes('{"purpose": "<session purpose>", "reason": "<one sentence>"}'));
  assert.ok(skill.includes("#model-ok"));
});

test("skill is provider-neutral", () => {
  assert.doesNotMatch(skill, /\b(opus|sonnet|haiku|fable|gpt|gemini|astra|luna|light|average|strong|frontier)\b/i);
});

test("skill names the markers the judge prompt puts around the user's prompt", () => {
  assert.ok(skill.includes("`<<<PROMPT`"));
  assert.ok(skill.includes("`PROMPT>>>`"));
});
