
import { api } from "./api.js";
import { buildContext, fail } from "./access.js";
import { defineAbilitiesFor } from "./abilities.js";

export async function request({ module, method, data, userToken = null, adminToken = null }) {
  if (typeof module !== "string" || typeof method !== "string") {
    fail(400, "Module and method are required.");
  }

  const parts = module.split(".");
  if (parts.length !== 2) fail(400, "Module must be role.group.");

  const [role, group] = parts;
  const feature = api[role]?.[group];

  if (!feature) fail(404, `Unknown API: ${module}`);
  const entry = feature[method];

  if (!entry) fail(404, `Method not implemented: ${module}.${method}`);

  const input = data ?? {};
  if (typeof input !== "object" || Array.isArray(input)) {
    fail(400, "Input must be an object.");
  }

  const ctx = await buildContext({ userToken, adminToken });
  const ability = defineAbilitiesFor(ctx);

  if (!ability.can(entry.action, entry.subject)) {
    fail(403, "Permission denied.");
  }

  return entry.run(input, ctx);
}
