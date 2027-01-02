import { AbilityBuilder, createMongoAbility } from "@casl/ability";
import { AdminRole } from "@prisma/client";
import { Roles, Actions as A, Subjects as S } from "./permissions.js";

export function defineAbilitiesFor(ctx, role = Roles.PUBLIC) {
  const { can, build } = new AbilityBuilder(createMongoAbility);

  switch (role) {
    case Roles.PUBLIC:
      can(A.READ, S.WORKSPACE);
      can([A.LOGIN, A.REGISTER], S.AUTH);

      // Temporary local production-pipeline experiment.
      if (process.env.NODE_ENV === "development" &&
          process.env.DATABASE_URL === "file:./production-test.db")
        can(A.MANAGE, S.WORKSPACE);

      break;

    case Roles.STUDENT:
      if (ctx.user) can(A.READ, S.ACCOUNT);
      break;

    case Roles.TEACHER:
      if (ctx.admin?.isActive) can(A.READ, S.ACCOUNT);
      break;

    case Roles.SUPER:
      if (ctx.admin?.isActive && ctx.admin.role === AdminRole.SUPER_ADMIN)
        can(A.READ, S.ACCOUNT);
      break;
  }

  return build();
}