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

// A skill counts only when the prompt invokes it as a skill: `/name`,
// `plugin:name` (also `/plugin:name`) or Codex `$name`. A hyphenated name such
// as `grill-me` also counts bare, since it can't be ordinary prose; a
// one-word name such as `grilling` or `tdd` does not. Always a whole name:
// `grill-meeting` is not `grill-me`.
function namesSkill(prompt, keyword) {
  const name = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const invoked = `(?<![\\w./:$-])(?:[/$]|[/$]?[\\w.-]+:)${name}(?![\\w-])`;
  const bare = `(?<![\\w-])${name}(?![\\w-])`;
  const pattern = keyword.includes("-") ? `${invoked}|${bare}` : invoked;
  return new RegExp(pattern, "i").test(prompt);
}
