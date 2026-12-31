// Session-purpose classifier: a deterministic match on skill names from the
// keyword list first (highest demand level wins); only if nothing matches is
// the host's judge asked.
import { judgeSessionPurpose } from "./judge.mjs";

// Returns { purpose, reason } or null when the purpose can't be decided.
export async function classifySessionPurpose(prompt, config, host) {
  return matchKeywords(prompt, config) ?? (await judgeSessionPurpose(prompt, config, host));
}

function matchKeywords(prompt, config) {
  let best = null;
  for (const [purpose, keywords] of Object.entries(config.keywords ?? {})) {
    const demand = config.purposes[purpose]?.demand;
    if (demand === undefined) continue;
    for (const keyword of keywords) {
      if (!namesSkill(prompt, keyword)) continue;
      if (!best || demand > best.demand) best = { purpose, demand, keyword };
    }
  }
  return best && { purpose: best.purpose, reason: `Matched skill: ${best.keyword}.` };
}

// A skill name counts only as a whole name: `/grill-me`, `plugin:grill-me`
// or a bare `grill-me`, but not `grill-meeting`.
function namesSkill(prompt, keyword) {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`, "i").test(prompt);
}
