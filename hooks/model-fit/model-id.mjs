export function modelId(model) {
  if (typeof model === "string") return model || null;
  if (model && typeof model === "object") return model.id || null;
  return null;
}
