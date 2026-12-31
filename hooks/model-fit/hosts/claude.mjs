// Claude Code host. See hosts/index.mjs for the interface.
import { run } from "../run.mjs";

export class ClaudeCodeHost {
  name = "claude";

  // Claude Code's UserPromptSubmit carries neither `model` nor `turn_id`.
  detect(event) {
    return !("model" in event && "turn_id" in event);
  }

  // The model comes from the state written at session start; the state is
  // removed once the check is done, and kept on misfit so the resent prompt
  // is checked again. No state (headless, or already checked): left alone.
  startCheck(event, store) {
    const state = store.read(event.session_id);
    if (!state) return null;
    return { model: state.model, done: () => store.remove(event.session_id) };
  }

  // `claude -p` on the judge model, stripped of MCP servers, hooks, settings
  // sources, plugins, tools and session persistence. The judge prompt goes on
  // stdin (`--tools` is variadic and would swallow a positional prompt).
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
