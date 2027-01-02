import * as Actions from './taleem-workspace/actions/index.js';

const query = run => ({ type: 'query', run });

const workspace = Object.freeze(
  Object.fromEntries(
    Object.entries(Actions).map(([name, run]) => [
      name, { type: 'action', run }
    ])
  )
);

export const api = {
  public: {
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