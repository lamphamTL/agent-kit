import { run } from "../run.mjs";

// The prompt goes on stdin: the variadic `--tools` would swallow a positional one.
export async function judge(judgePrompt, config) {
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
