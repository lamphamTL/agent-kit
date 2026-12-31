// A model field from a hook event: a string ID, or an object with `id`.
export function modelId(model) {
  if (typeof model === "string") return model || null;
  if (model && typeof model === "object") return model.id || null;
  return null;
}
