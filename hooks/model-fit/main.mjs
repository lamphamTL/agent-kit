#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { stateStore } from "./state.mjs";
import { loadConfig } from "./config.mjs";
import { classifySessionPurpose } from "./classify.mjs";
import { hasModelFit, describeAllowed } from "./fit.mjs";
import { modelId } from "./model-id.mjs";
import { selectHost } from "./hosts/index.mjs";

const OVERRIDE = "#model-ok";

// Codex fires SessionStart too (one hooks file serves both hosts). Its prompt
// check reads only the `checked` marker, so the state written here is unused
// there, and a checked Codex session is never reset.
function sessionStart(event, store) {
  if (!["startup", "clear"].includes(event.source)) return;
  const model = modelId(event.model);
  if (!model) return; // headless `claude -p` carries no model: never checked
  if (store.read(event.session_id)?.checked) return;
  store.write(event.session_id, { model, pending: true });
}

function modelSwitch(event, store) {
  const state = store.read(event.session_id);
  const model = modelId(event.to_model);
  if (!state || !model) return;
  store.write(event.session_id, { ...state, model });
}

async function prompt(event, store, host) {
  const check = host.startCheck(event, store);
  if (!check) return;
  return checkPrompt(event.prompt, check.model, host, check.done);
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
  if (i === -1) return undefined;
  return args[i + 1] ?? "";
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
  const host = selectHost(event, hostArg(rest));
  if (!host) return;
  const store = stateStore(dataDir());
  const output = await handler(event, store, host);
  if (output) process.stdout.write(JSON.stringify(output));
}

main().catch(() => {}); // fail open: an internal error never blocks a prompt
