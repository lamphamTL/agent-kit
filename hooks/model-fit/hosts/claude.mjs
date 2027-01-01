import { run } from "../run.mjs";

export class ClaudeCodeHost {
  name = "claude";

  detect(event) {
    return !("model" in event && "turn_id" in event);
  }

  // No state means a headless session or one already checked.
  startCheck(event, store) {
    const state = store.read(event.session_id);
    if (!state) return null;
    return { model: state.model, done: () => store.remove(event.session_id) };
  }

  // The prompt goes on stdin: the variadic `--tools` would swallow a positional one.
  async judge(judgePrompt, config) {
    const model = config.judge?.claude?.model;
    if (!model) return null;
    const args = [
      "-p",
      "--model", model,
      "--output-format", "json",
      "--strict-mcp-config",
      "--settings", '{"disableAllHooks":true}',
      "--setting-sources", "",
      "--tools", "",
      "--no-session-persistence",
    ];
    const stdout = await run("claude", args, judgePrompt);
    if (stdout === null) return null;
    const envelope = JSON.parse(stdout);
    if (envelope.is_error || typeof envelope.result !== "string") return null;
    return envelope.result;
  }
}
