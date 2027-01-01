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
