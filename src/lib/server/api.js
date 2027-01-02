
import * as Actions from './taleem-workspace/actions/index.js';
import { adminLogin } from './auth.js';
import { db } from './db.js';
import { getCourses } from './taleem-workspace/pages/getCourses.js';

const query = run => ({ type: 'query', run });

const workspace = Object.freeze({
  ...Object.fromEntries(
    Object.entries(Actions).map(([name, run]) => [
      name, { type: 'action', run }
    ])
  ),
  getCourses: query((data, ctx) => getCourses(db, ctx.admin))
});

export const api = {
  public: {
    auth: {
      adminLogin: query(adminLogin)
    },
    workspace: {
      ping: query(() => ({ ok: true }))
    }
  },

  student: {
    account: {
      getProfile: query((data, ctx) => ctx.user)
    }
  },

  teacher: {
    account: {
      getProfile: query((data, ctx) => ctx.admin)
    },
    workspace
  },

  super: {
    account: {
      getProfile: query((data, ctx) => ctx.admin)
    },
    workspace
  }
};