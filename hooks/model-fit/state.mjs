// Per-session state: one small file per session in the plugin's data folder,
// named by the sanitised session ID.
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

export function stateStore(dataDir) {
  const dir = join(dataDir, "model-fit", "sessions");
  const file = (sessionId) => join(dir, `${String(sessionId).replace(/[^A-Za-z0-9_-]/g, "_")}.json`);
  return {
    read(sessionId) {
      try {
        return JSON.parse(readFileSync(file(sessionId), "utf8"));
      } catch {
        return null;
      }
    },
    write(sessionId, state) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(file(sessionId), JSON.stringify(state));
    },
    remove(sessionId) {
      rmSync(file(sessionId), { force: true });
    },
  };
}
