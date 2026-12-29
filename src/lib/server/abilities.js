import { AbilityBuilder, createMongoAbility } from "@casl/ability";
import { AdminRole } from "@prisma/client";
import { Roles, Actions as A, Subjects as S } from "./permissions.js";

export function defineAbilitiesFor(ctx, role = Roles.PUBLIC) {
  const { can, build } = new AbilityBuilder(createMongoAbility);

  switch (role) {
    case Roles.PUBLIC:
      can([A.LOGIN, A.REGISTER], S.AUTH);
      can(A.READ, [
        S.CONTENT, S.COURSE, S.GROUP, S.LIBRARY,
        S.IMAGE, S.SVG, S.AUDIO, S.MEDIA
      ]);
      break;

    case Roles.STUDENT:
      if (!ctx.user) break;

      can(A.READ, [
        S.ACCOUNT, S.COURSE, S.GROUP, S.LIBRARY,
        S.CONTENT, S.SUBSCRIPTION, S.INQUIRY
      ]);
      can([A.CREATE, A.UPDATE], S.INQUIRY);
      break;

    case Roles.TEACHER:
      if (!ctx.admin?.isActive || ctx.admin.role !== AdminRole.ADMIN) break;

      can(A.READ, [
        S.ACCOUNT, S.DASHBOARD, S.MEDIA, S.IMAGE, S.SVG,
        S.ASSIGNED_DECKS, S.ASSIGNED_AUDIOS, S.ASSIGNED_RETIMINGS, S.VERSION
      ]);

      can([A.UPDATE, A.COMPLETE], S.ASSIGNED_DECKS);
      can([A.UPDATE, A.COMPLETE], S.ASSIGNED_RETIMINGS);
      can([A.CREATE, A.UPLOAD, A.PREVIEW], S.VERSION);
      break;

    case Roles.SUPER:
      if (!ctx.admin?.isActive || ctx.admin.role !== AdminRole.SUPER_ADMIN) break;

      can(A.MANAGE, [
        S.ACCOUNT, S.STUDENT, S.TEACHER, S.CONTENT,
        S.COURSE, S.GROUP, S.DECK, S.LIBRARY,
        S.AUDIO, S.IMAGE, S.SVG, S.MEDIA, S.VERSION,
        S.ASSIGNED_DECKS, S.ASSIGNED_AUDIOS, S.ASSIGNED_RETIMINGS,
        S.SUBSCRIPTION, S.INQUIRY
      ]);

      can(A.READ, [S.DASHBOARD, S.EVENT]);
      break;
  }

  return build();
}