import * as content from "./models/public/content.js";
import * as account from "./models/student/account.js";
import * as player from "./models/actions/player.js";
import { Actions, Subjects } from "./permissions.js";

export const api = {
  public: { content: {
    getPinned: { action: Actions.READ, subject: Subjects.CONTENT, run: content.getPinned }
  }},
  student: { account: {
    me: { action: Actions.READ, subject: Subjects.ACCOUNT, run: account.me }
  }},
  teacher: {},
  super: {},
  actions: { player: {
    play: { action: Actions.READ, subject: Subjects.CONTENT, run: player.play }
  }}
};