import { judgeSessionPurpose } from "./judge.mjs";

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

// Matches `/name`, `plugin:name`, `/plugin:name` or Codex `$name`. A hyphenated
// name (`grill-me`) also matches bare, since it can't be ordinary prose; a
// one-word name (`grilling`) can, so it doesn't. Always the whole name:
// `grill-meeting` is not `grill-me`.
function namesSkill(prompt, keyword) {
  const name = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const invoked = `(?<![\\w./:$-])(?:[/$]|[/$]?[\\w.-]+:)${name}(?![\\w-])`;
  const bare = `(?<![\\w-])${name}(?![\\w-])`;
  const pattern = keyword.includes("-") ? `${invoked}|${bare}` : invoked;
  return new RegExp(pattern, "i").test(prompt);
}
