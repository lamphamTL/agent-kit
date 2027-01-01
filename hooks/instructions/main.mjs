// SessionStart hook: adds every instructions/*.md file to the session's context.
// Fails open: any error prints nothing, so the session still starts.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

function instructions(root) {
  const dir = join(root, "instructions");
  return readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => readFileSync(join(dir, name), "utf8").trim())
    .filter(Boolean)
    .join("\n\n");
}

try {
  const text = instructions(process.env.CLAUDE_PLUGIN_ROOT);
  if (text) {
    process.stdout.write(
      JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } }),
    );
  }
} catch {}
