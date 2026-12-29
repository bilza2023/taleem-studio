import { json } from "@sveltejs/kit";
import { buildContext, checkAccess } from "./access.js";

export function tokensFrom(request) {
  const authorization = request.headers.get("authorization");
  const bearer = authorization?.match(/^Bearer\s+(.+)$/i)?.[1] ?? null;

  return {
    userToken: request.headers.get("x-user-token"),
    adminToken: request.headers.get("x-admin-token") ?? bearer
  };
}

// Compatibility for existing file routes until they are migrated.
export async function guard(request, rule, input = {}) {
  const ctx = await buildContext(tokensFrom(request));
  await checkAccess(rule, input, ctx);
  return ctx;
}

export function errorResponse(err) {
  const status = err?.status;

  if (Number.isInteger(status) && status >= 400 && status < 500)
    return json({ error: err.message }, { status });

  console.error("[server]", err);
  return json({ error: "Server error." }, { status: 500 });
}