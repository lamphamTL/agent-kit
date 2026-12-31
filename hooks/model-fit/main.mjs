#!/usr/bin/env node
// Model-fit check hook entrypoint.
// Usage: main.mjs <session-start|model-switch|prompt>, event JSON on stdin,
// hook JSON (or nothing) on stdout. One hooks file serves Claude Code and
// Codex; `prompt` tells the host from the event. Codex ignores PostModelSwitch,
// and its SessionStart is harmless (see sessionStart). Any internal error fails open.
import { readFileSync } from "node:fs";
import { stateStore } from "./state.mjs";
import { loadConfig } from "./config.mjs";
import { classifySessionPurpose } from "./classify.mjs";
import { hasModelFit, describeAllowed } from "./fit.mjs";

const OVERRIDE = "#model-ok";

function modelId(model) {
  if (typeof model === "string") return model || null;
  if (model && typeof model === "object") return model.id || null;
  return null;
}

// Codex fires this too. Its prompt flow reads only the `checked` marker, so the
// pending state is unused there; a checked Codex session is never reset.
function sessionStart(event, store) {
  if (!["startup", "clear"].includes(event.source)) return;
  const model = modelId(event.model);
  if (!model) return; // headless `claude -p` carries no model: never checked
  if (store.read(event.session_id)?.checked) return;
  store.write(event.session_id, { model, pending: true });
}

// PostModelSwitch: `to_model` arrives with the alias already resolved.
function modelSwitch(event, store) {
  const state = store.read(event.session_id);
  const model = modelId(event.to_model);
  if (!state || !model) return;
  store.write(event.session_id, { ...state, model });
}

// Codex's UserPromptSubmit always carries `model` and `turn_id`; Claude Code's neither.
function isCodex(event) {
  return "model" in event && "turn_id" in event;
}

async function prompt(event, store) {
  return isCodex(event) ? codexPrompt(event, store) : claudePrompt(event, store);
}

// Claude Code: the model comes from state; the state is removed once the
// check is done, and kept on misfit so the resent prompt is checked again.
async function claudePrompt(event, store) {
  const state = store.read(event.session_id);
  if (!state) return;
  const done = () => store.remove(event.session_id);
  return checkPrompt(event.prompt, state.model, "claude", done);
}

// Codex: the model comes with every event. A `checked` marker is written once
// the check is done, so only the first prompt counts; a misfit writes none.
async function codexPrompt(event, store) {
  if (event.agent_id) return; // a subagent thread, not the user's prompt
  if (store.read(event.session_id)?.checked) return;
  const done = () => store.write(event.session_id, { checked: true });
  return checkPrompt(event.prompt, modelId(event.model), "codex", done);
}

// Both hosts accept this output: the agent is told the override token isn't
// part of the request. (Codex rejects other Claude-only keys.)
const IGNORE_OVERRIDE_TOKEN = {
  hookSpecificOutput: {
    hookEventName: "UserPromptSubmit",
    additionalContext: `The user added ${OVERRIDE} to proceed despite the model-fit check. It is not part of the request: ignore the ${OVERRIDE} token.`,
  },
};

// Fit, skipped and override call `done`; misfit returns the block and doesn't.
async function checkPrompt(rawPrompt, model, host, done) {
  const text = String(rawPrompt ?? "");
  if (text.includes(OVERRIDE)) {
    done();
    return IGNORE_OVERRIDE_TOKEN;
  }

  let config;
  try {
    config = loadConfig(dataDir());
  } catch {
    return skipped(done, "the model file could not be loaded.");
  }
  const entry = model && config.models[model];
  if (!entry) return skipped(done, `${model} is not in the model file.`);

  const verdict = await classifySessionPurpose(text, config, host);
  const rule = verdict && config.purposes[verdict.purpose];
  if (!rule) return skipped(done, "the session purpose could not be decided.");

  if (hasModelFit(rule, entry)) return done();
  return { decision: "block", reason: warning(verdict, rule, model) };
}

function skipped(done, why) {
  done();
  return { systemMessage: `Model check skipped: ${why}` };
}

// Codex injects both PLUGIN_DATA and CLAUDE_PLUGIN_DATA; Claude Code the latter.
function dataDir() {
  return process.env.CLAUDE_PLUGIN_DATA || process.env.PLUGIN_DATA;
}

function warning(verdict, rule, model) {
  return (
    `Model check: this looks like a **${verdict.purpose}** session, which needs ${describeAllowed(rule)}. ` +
    `You're on ${model}. Switch with \`/model\`, then resend, or add \`${OVERRIDE}\` anywhere in your prompt ` +
    `to proceed anyway. ${verdict.reason}`
  );
}

const MODES = { "session-start": sessionStart, "model-switch": modelSwitch, prompt };

async function main() {
  // Recursion guard: the judge's own `claude -p` / `codex exec` run is never checked.
  if (process.env.AGENT_KIT_MODEL_CHECK_NESTED === "1") return;
  const handler = MODES[process.argv[2]];
  if (!handler) return;
  const event = JSON.parse(readFileSync(0, "utf8"));
  if (!event.session_id) return;
  const store = stateStore(dataDir());
  const output = await handler(event, store);
  if (output) process.stdout.write(JSON.stringify(output));
}

main().catch(() => {
  // fail open: never block on an internal error
});
