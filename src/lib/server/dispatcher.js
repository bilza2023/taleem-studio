import { api } from "./api.js";
import { buildContext, fail } from "./access.js";
import { defineAbilitiesFor } from "./abilities.js";
import { Roles } from "./permissions.js";

function requireIdentity(ctx, role) {
  if (role === Roles.STUDENT && !ctx.user)
    fail(401, ctx.badUserToken ? "Invalid or expired login." : "Student login required.");

  if ([Roles.TEACHER, Roles.SUPER].includes(role) && !ctx.admin)
    fail(401, ctx.badAdminToken ? "Invalid or expired login." : "Admin login required.");
}

export async function request(payload = {}) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload))
    fail(400, "Invalid request.");

  const { module, method, data, userToken = null, adminToken = null } = payload;

  if (typeof module !== "string" || !module.trim() ||
      typeof method !== "string" || !method.trim())
    fail(400, "Module and method are required.");

  const parts = module.split(".");
  if (parts.length !== 2) fail(400, "Module must be role.group.");

  const [namespace, group] = parts;
  const playerAlias = module === "actions.player" && method === "play";
  const role = playerAlias ? Roles.PUBLIC : namespace;

  if (!Object.values(Roles).includes(role))
    fail(404, `Unknown API role: ${namespace}`);

  if (!Object.hasOwn(api, namespace) ||
      !Object.hasOwn(api[namespace], group))
    fail(404, `Unknown API: ${module}`);

  const feature = api[namespace][group];

  if (!Object.hasOwn(feature, method))
    fail(404, `Method not implemented: ${module}.${method}`);

  const entry = feature[method];
  const input = data ?? {};

  if (typeof input !== "object" || Array.isArray(input) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    fail(400, "Input must be an object.");

  const ctx = await buildContext({ userToken, adminToken });
  requireIdentity(ctx, role);

  const ability = defineAbilitiesFor(ctx, role);

  if (!ability.can(entry.action, entry.subject))
    fail(403, "Permission denied.");

  return entry.run(input, ctx);
}