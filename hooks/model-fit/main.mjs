#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { stateStore } from "./state.mjs";
import { loadConfig, hasModelFit, describeAllowed } from "./config.mjs";
import { classifySessionPurpose } from "./purpose.mjs";
import { selectHost } from "./hosts/index.mjs";

const OVERRIDE = "#model-ok";

// State exists from session start until the first prompt's check is done.
// Headless `claude -p` carries no model, so it is never checked.
function sessionStart(event, store) {
  if (!["startup", "clear"].includes(event.source)) return;
  const model = modelId(event.model);
  if (model) store.write(event.session_id, { model });
}

function modelSwitch(event, store) {
  const model = modelId(event.to_model);
  if (model && store.read(event.session_id)) store.write(event.session_id, { model });
}

// `agent_id` marks a subagent's prompt, not the user's. An event that carries
// the model (Codex) wins over the one recorded at session start.
async function prompt(event, store, host) {
  if (event.agent_id) return;
  const state = store.read(event.session_id);
  if (!state) return;
  const model = modelId(event.model) ?? state.model;
  return checkPrompt(event.prompt, model, host, () => store.remove(event.session_id));
}

// Codex rejects unknown output keys; this is the one shape both hosts accept.
const IGNORE_OVERRIDE_TOKEN = {
  hookSpecificOutput: {
    hookEventName: "UserPromptSubmit",
    additionalContext: `The user added ${OVERRIDE} to proceed despite the model-fit check. It is not part of the request: ignore the ${OVERRIDE} token.`,
  },
};

// Misfit is the only outcome that skips `done`, so the resent prompt is checked again.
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

function modelId(model) {
  if (typeof model === "string") return model || null;
  if (model && typeof model === "object") return model.id || null;
  return null;
}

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

function hostArg(args) {
  const i = args.indexOf("--host");
  return i === -1 ? undefined : args[i + 1];
}

const MODES = { "session-start": sessionStart, "model-switch": modelSwitch, prompt };

async function main() {
  // Set by run.mjs, so the judge's own `claude -p` / `codex exec` run is never checked.
  if (process.env.AGENT_KIT_MODEL_CHECK_NESTED === "1") return;
  const [mode, ...rest] = process.argv.slice(2);
  const handler = MODES[mode];
  if (!handler) return;
  const event = JSON.parse(readFileSync(0, "utf8"));
  if (!event.session_id) return;
  // Each host's hook file passes its own `--host`; without a known one, the prompt goes through.
  const host = selectHost(hostArg(rest));
  if (!host) {
    if (handler === prompt) process.stdout.write(JSON.stringify({ systemMessage: "Model check skipped: unknown host" }));
    return;
  }
  const output = await handler(event, stateStore(dataDir()), host);
  if (output) process.stdout.write(JSON.stringify(output));
}

main().catch(() => {}); // fail open: an internal error never blocks a prompt
