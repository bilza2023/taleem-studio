
import { AbilityBuilder, createMongoAbility } from "@casl/ability";
import { Actions, Subjects } from "./permissions.js";

export function defineAbilitiesFor(ctx) {
  const { can, build } = new AbilityBuilder(createMongoAbility);

  // Public
  can(Actions.READ, Subjects.CONTENT);

  // Student
  if (ctx.user) {
    can(Actions.READ, Subjects.ACCOUNT);
  }

  // Teacher
  if (ctx.admin && !ctx.isSuper) {
    can(Actions.READ, Subjects.DECK);
    can(Actions.CREATE, Subjects.DECK);
    can(Actions.UPDATE, Subjects.DECK);
    can(Actions.ARCHIVE, Subjects.DECK);
  }

  // Super Admin
  if (ctx.isSuper) {
    can(Actions.MANAGE, Subjects.ACCOUNT);
    can(Actions.MANAGE, Subjects.CONTENT);
    can(Actions.MANAGE, Subjects.COURSE);
    can(Actions.MANAGE, Subjects.GROUP);
    can(Actions.MANAGE, Subjects.DECK);
    can(Actions.MANAGE, Subjects.LIBRARY);
    can(Actions.MANAGE, Subjects.AUDIO);
    can(Actions.MANAGE, Subjects.SVG);
  }

  return build();
}
