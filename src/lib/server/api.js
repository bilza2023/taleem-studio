import { WorkspaceAPI } from "./taleem-workspace/WorkspaceAPI.js";
import { DeckWorkflow as D } from "./taleem-workspace/DeckWorkflow.js";
import { Actions as A, Subjects as S } from "./permissions.js";

const admin = (_, ctx) => ctx.admin;
const user = (_, ctx) => ctx.user;
const input = data => data;

const lab = process.env.NODE_ENV === "development" &&
  process.env.DATABASE_URL === "file:./production-test.db";

function r(action, subject, fn, ...args) {
  return Object.freeze({
    action, subject,
    run: (data, ctx) => fn(...args.map(arg =>
      typeof arg === "function" ? arg(data, ctx) : data[arg]
    ))
  });
}

export const api = {
  public: {
    workspace: {
      ping: r(A.READ, S.WORKSPACE, WorkspaceAPI.ping),
      ...(lab ? {
        createDeck:   r(A.CREATE, S.WORKSPACE, D.createDeck, input),
        getDeck:      r(A.READ, S.WORKSPACE, D.getDeck, input),
        saveDeck:     r(A.UPDATE, S.WORKSPACE, D.saveDeck, input),
        submitDeck:   r(A.UPDATE, S.WORKSPACE, D.submitDeck, input),
        expertReview: r(A.REVIEW, S.WORKSPACE, D.expertReview, input),
        freezeDeck:   r(A.FREEZE, S.WORKSPACE, D.freezeDeck, input),
        rejectDeck:   r(A.UPDATE, S.WORKSPACE, D.rejectDeck, input)
      } : {})
    }
  },
  student: {
    account: {
      getProfile: r(A.READ, S.ACCOUNT, WorkspaceAPI.getProfile, user)
    }
  },
  teacher: {
    account: {
      getProfile: r(A.READ, S.ACCOUNT, WorkspaceAPI.getProfile, admin)
    }
  },
  super: {
    account: {
      getProfile: r(A.READ, S.ACCOUNT, WorkspaceAPI.getProfile, admin)
    }
  }
};