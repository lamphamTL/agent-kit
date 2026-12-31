// Config loader: the committed model file, with the user's model file (in the
// plugin's data folder) merged over it key by key inside each section.
// Whether a model is latest is derived from the merged file.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

export const COMMITTED_MODEL_FILE = join(import.meta.dirname, "models.json");

export function userModelFile(dataDir) {
  return join(dataDir, "models.json");
}

export function loadConfig(dataDir) {
  const committed = JSON.parse(readFileSync(COMMITTED_MODEL_FILE, "utf8"));
  const userPath = userModelFile(dataDir);
  const user = existsSync(userPath) ? JSON.parse(readFileSync(userPath, "utf8")) : {};
  const merged = { ...committed };
  for (const [section, entries] of Object.entries(user)) {
    const base = committed[section];
    const mergeable = isPlainObject(base) && isPlainObject(entries);
    merged[section] = mergeable ? { ...base, ...entries } : entries;
  }
  return withLatest(merged);
}

function withLatest(config) {
  const highest = {};
  for (const entry of Object.values(config.models)) {
    highest[entry.family] = Math.max(highest[entry.family] ?? -Infinity, entry.generation);
  }
  const models = {};
  for (const [id, entry] of Object.entries(config.models)) {
    models[id] = { ...entry, latest: entry.generation === highest[entry.family] };
  }
  return { ...config, models };
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
