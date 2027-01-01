// Each host's hook file passes its own `--host <name>`. A host module exports
// `judge(judgePrompt, config)`: it runs that host's headless judge (through
// run.mjs, for the timeout and recursion guard) and resolves to the reply
// text, or null. To support a new host, add its module here and its hook file.
import * as claude from "./claude.mjs";
import * as codex from "./codex.mjs";

const HOSTS = { claude, codex };

export function selectHost(name) {
  return Object.hasOwn(HOSTS, name) ? HOSTS[name] : null;
}
