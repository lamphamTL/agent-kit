// Host registry. A host is the agent tool running the hook (Claude Code,
// Codex, ...). Everything host-specific lives in one class per host; the rest
// of the check (judge prompt, verdict parsing, classification, fit, warning,
// override) is shared. To add a host, write a class implementing Host and
// register an instance in HOSTS.
//
// Selection: `--host <name>` on the hook command wins; otherwise the first
// host in HOSTS whose detect(event) is true. An unknown `--host` selects
// nothing, and the hook fails open. hooks/hooks.json passes no `--host`,
// because every host loads that one shared file, so detection is the
// default path.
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
