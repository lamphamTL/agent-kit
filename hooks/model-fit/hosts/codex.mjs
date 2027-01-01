import { run } from "../run.mjs";

// With stdout piped, `codex exec` prints only the final message there.
export async function judge(judgePrompt, config) {
  const model = config.judge?.codex?.model;
  if (!model) return null;
  const args = [
    "exec",
    "-m", model,
    "--ephemeral",
    "--ignore-user-config",
    "--ignore-rules",
    "--sandbox", "read-only",
    "--skip-git-repo-check",
    "-",
  ];
  return run("codex", args, judgePrompt);
}
