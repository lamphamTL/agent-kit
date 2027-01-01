import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

export const COMMITTED_MODEL_FILE = join(import.meta.dirname, "model-fit.json");

export function userModelFile(dataDir) {
  return join(dataDir, "model-fit.json");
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

export function hasModelFit(purposeRule, modelEntry) {
  if (purposeRule.allow === "any") return true;
  return modelEntry.latest === true && purposeRule.allow.includes(modelEntry.tier);
}

export function describeAllowed(purposeRule) {
  if (purposeRule.allow === "any") return "any model";
  const tiers = purposeRule.allow;
  const list = tiers.length > 1 ? `${tiers.slice(0, -1).join(", ")} or ${tiers.at(-1)}` : tiers[0];
  return `a latest ${list} tier model`;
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
