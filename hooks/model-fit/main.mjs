#!/usr/bin/env node
// Model-fit check hook entrypoint for Claude Code.
// Usage: main.mjs <session-start|model-switch|prompt>, event JSON on stdin,
// hook JSON (or nothing) on stdout. Any internal error fails open.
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

function sessionStart(event, store) {
  if (!["startup", "clear"].includes(event.source)) return;
  const model = modelId(event.model);
  if (!model) return; // headless `claude -p` carries no model: never checked
  store.write(event.session_id, { model, pending: true });
}

// PostModelSwitch: `to_model` arrives with the alias already resolved.
function modelSwitch(event, store) {
  const state = store.read(event.session_id);
  const model = modelId(event.to_model);
  if (!state || !model) return;
  store.write(event.session_id, { ...state, model });
}

async function prompt(event, store) {
  const state = store.read(event.session_id);
  if (!state) return;
  const text = String(event.prompt ?? "");
  if (text.includes(OVERRIDE)) return store.remove(event.session_id);

  const config = loadConfig(process.env.CLAUDE_PLUGIN_DATA);
  const entry = config.models[state.model];
  if (!entry) return skipped(store, event, `${state.model} is not in the model file.`);

  const verdict = await classifySessionPurpose(text, config, "claude");
  const rule = verdict && config.purposes[verdict.purpose];
  if (!rule) return skipped(store, event, "the session purpose could not be decided.");

  if (hasModelFit(rule, entry)) return store.remove(event.session_id);
  return { decision: "block", reason: warning(verdict, rule, state.model) };
}

function skipped(store, event, why) {
  store.remove(event.session_id);
  return { systemMessage: `Model check skipped: ${why}` };
}

function warning(verdict, rule, model) {
  return (
    `Model check: this looks like a **${verdict.purpose}** session, which needs ${describeAllowed(rule)}. ` +
    `You're on ${model}. Switch with \`/model\`, then resend, or start your prompt with \`${OVERRIDE}\` ` +
    `to proceed anyway. ${verdict.reason}`
  );
}

const MODES = { "session-start": sessionStart, "model-switch": modelSwitch, prompt };

async function main() {
  // Recursion guard: the judge's own `claude -p` run must never be checked.
  if (process.env.AGENT_KIT_MODEL_CHECK_NESTED === "1") return;
  const handler = MODES[process.argv[2]];
  if (!handler) return;
  const event = JSON.parse(readFileSync(0, "utf8"));
  if (!event.session_id) return;
  const store = stateStore(process.env.CLAUDE_PLUGIN_DATA);
  const output = await handler(event, store);
  if (output) process.stdout.write(JSON.stringify(output));
}

main().catch(() => {
  // fail open: never block on an internal error
});
