import { db } from './db.js';
import { verifyToken } from './auth.js';

export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function decode(token, type) {
  try {
    const payload = verifyToken(token);
    return payload.type === type ? payload : null;
  } catch {
    return null;
  }
}

export async function buildContext({ userToken, adminToken } = {}) {
  const ctx = {
    user: null,
    admin: null,
    isSuper: false,
    badUserToken: false,
    badAdminToken: false
  };

  if (userToken) {
    const payload = decode(userToken, 'user');

    if (Number.isInteger(payload?.id)) {
      ctx.user = await db.user.findUnique({
        where: { id: payload.id },
        select: { id: true, email: true, name: true, createdAt: true }
      });
    }

    ctx.badUserToken = !ctx.user;
  }

  if (adminToken) {
    const payload = decode(adminToken, 'admin');

    if (typeof payload?.email === 'string') {
      ctx.admin = await db.admin.findUnique({
        where: { email: payload.email },
        select: { id: true, email: true, accountType: true, isActive: true }
      });
    }

    if (!ctx.admin?.isActive) ctx.admin = null;

    ctx.badAdminToken = !ctx.admin;
    ctx.isSuper = ctx.admin?.accountType === 'SUPER';
  }

  return ctx;
}

// Temporary compatibility for existing HTTP guards.
export async function checkAccess(entry, input, ctx) {
  if (entry.access === 'public') return;

  if (entry.access === 'student') {
    if (!ctx.user) fail(401, 'Student login required');
    return;
  }

  if (!ctx.admin) fail(401, 'Admin login required');

  if (entry.access === 'admin') return;
  if (entry.access === 'super' && ctx.isSuper) return;
  if (entry.access === 'teacher' && ctx.isSuper) return;

  fail(403, 'Permission denied');
}