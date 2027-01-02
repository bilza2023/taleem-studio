import { db } from './db.js';
import { api } from './api.js';
import { buildContext, fail } from './access.js';
import { authorizeAction } from './taleem-workspace/authorization.js';

export async function request(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload))
    fail(400, 'Invalid request');

  const { module, method, data = {}, userToken, adminToken } = payload;

  if (typeof module !== 'string' || typeof method !== 'string')
    fail(400, 'Module and method are required');

  const parts = module.split('.');
  if (parts.length !== 2) fail(400, 'Module must be role.group');

  const [role, group] = parts;

  if (!Object.hasOwn(api, role) || !Object.hasOwn(api[role], group))
    fail(404, 'Unknown module');

  const feature = api[role][group];

  if (!Object.hasOwn(feature, method))
    fail(404, 'Unknown method');

  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(data)))
    fail(400, 'Invalid input');

  const entry = feature[method];
  const ctx = await buildContext({ userToken, adminToken });

  if (role === 'student' && !ctx.user)
    fail(401, 'Student login required');

  if (['teacher', 'super'].includes(role) && !ctx.admin)
    fail(401, 'Admin login required');

  if (role === 'super' && !ctx.isSuper)
    fail(403, 'Super access required');

  if (entry.type === 'query')
    return entry.run(data, ctx);

  if (entry.type === 'action') {
    let authorized;

    try {
      authorized = await authorizeAction(db, ctx.admin, method, data);
    } catch (err) {
      if (['Invalid Action data', 'Invalid course scope'].includes(err.message))
        fail(400, err.message);

      if (['Access denied', 'Super access required'].includes(err.message) ||
          err.message.startsWith('Permission denied:'))
        fail(403, err.message);

      throw err;
    }

    return entry.run(db, authorized.data);
  }

  throw new Error('Invalid API registration');
}