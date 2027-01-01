// hooks/hooks.json passes no `--host`: every host loads that one shared file,
// so detection from the event is the default path.
//
// @typedef {object} Host
// @property {string} name  The `--host` value that selects this host.
// @property {(event: object) => boolean} detect
//   True when a UserPromptSubmit event came from this host.
// @property {(event: object, store: object) => ({ model: string | null, done: () => void } | null)} startCheck
//   Begins the prompt check: the session's model and `done`, which records
//   that the check is done (called on fit, skip and override, not on misfit).
//   Null leaves the prompt alone (no check due, or not the user's prompt).
// @property {(judgePrompt: string, config: object) => Promise<string | null>} judge
//   Runs this host's headless judge on the judge prompt (via run.mjs, for the
//   timeout and recursion guard) and resolves to the reply text, or null.
import { ClaudeCodeHost } from "./claude.mjs";
import { CodexHost } from "./codex.mjs";

/** @type {Host[]} */
export const HOSTS = [new CodexHost(), new ClaudeCodeHost()];

/** @returns {Host | null} */
export function selectHost(event, name) {
  if (name !== undefined) return HOSTS.find((host) => host.name === name) ?? null;
  return HOSTS.find((host) => host.detect(event)) ?? null;
}
