// Codex host. See hosts/index.mjs for the interface.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { run } from "../run.mjs";
import { modelId } from "../model-id.mjs";

export class CodexHost {
  name = "codex";

  // Codex's UserPromptSubmit always carries `model` and `turn_id`.
  detect(event) {
    return "model" in event && "turn_id" in event;
  }

  // The model comes with every event. A `checked` marker is written once the
  // check is done, so only the first prompt counts; a misfit writes none.
  // Subagent prompts (`agent_id` set) are not the user's: left alone.
  startCheck(event, store) {
    if (event.agent_id) return null;
    if (store.read(event.session_id)?.checked) return null;
    return { model: modelId(event.model), done: () => store.write(event.session_id, { checked: true }) };
  }

  // `codex exec` on the judge model. The judge prompt goes on stdin (`-`);
  // the reply is read from the `-o` file.
  async judge(judgePrompt, config) {
    const model = config.judge?.codex?.model;
    if (!model) return null;
    const dir = mkdtempSync(join(tmpdir(), "agent-kit-model-fit-"));
    const lastMessage = join(dir, "last-message.txt");
    try {
      const args = [
        "exec",
        "-m", model,
        "--ephemeral",
        "--ignore-user-config",
        "--ignore-rules",
        "--sandbox", "read-only",
        "--skip-git-repo-check",
        "-o", lastMessage,
        "-",
      ];
      const stdout = await run("codex", args, judgePrompt);
      if (stdout === null) return null;
      return readFileSync(lastMessage, "utf8");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}
