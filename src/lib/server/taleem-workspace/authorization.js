import { Roles } from './Roles.js';
import * as Actions from './actions/index.js';

const SuperOnly = new Set([
  'createCourse', 'updateCourse', 'activateCourse', 'deactivateCourse', 'deleteCourse',
  'grantRole', 'revokeRole',
  'deleteSvg', 'uploadImage', 'updateImage', 'deleteImage'
]);

// These fields must always come from authenticated identity, never client input.
const ActorFields = {
  editDeck: 'authorId',
  submitDeck: 'submittedById',
  expertReview: 'expertReviewedById',
  freezeDeck: 'productionReviewedById',
  rejectFreeze: 'productionReviewedById',
  unfreezeDeck: 'unfrozenById',
  uploadAudio: 'createdById',
  submitForPublish: 'publishSubmittedById',
  publish: 'publishedById',
  rejectPublish: 'publishRejectedById',
  unpublish: 'withdrawnById'
};

function isRegisteredAction(action) {
  return typeof action === 'string' && Object.hasOwn(Actions, action)
    && typeof Actions[action] === 'function';
}

export function canPerform(roles, action) {
  if (!isRegisteredAction(action) || SuperOnly.has(action)) return false;

  return Array.isArray(roles) && roles.some(role =>
    Object.hasOwn(Roles, role) && Roles[role].includes(action)
  );
}

export async function authorizeAction(prisma, authenticatedAccount, action, data = {}) {
  if (!isRegisteredAction(action)) throw new Error('Unknown Action');

  // authenticatedAccount must originate from trusted server authentication.
  if (!authenticatedAccount || !['SUPER', 'TEACHER'].includes(authenticatedAccount.accountType)) {
    throw new Error('Access denied');
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid Action data');

  const account = await prisma.admin.findUnique({
    where: { id: authenticatedAccount.id },
    select: { id: true, accountType: true, isActive: true }
  });

  if (!account?.isActive || !['SUPER', 'TEACHER'].includes(account.accountType)) {
    throw new Error('Access denied');
  }

  const input = { ...data };

  if (Object.hasOwn(ActorFields, action)) {
    input[ActorFields[action]] = account.id;
  }

  if (SuperOnly.has(action)) {
    if (account.accountType !== 'SUPER') throw new Error('Super access required');
    return { account, data: input };
  }

  const courseIds = [...new Set(
    ['copyDeck', 'moveDeck'].includes(action)
      ? [input.sourceCourseId, input.targetCourseId]
      : [input.courseId]
  )];

  if (!courseIds.every(id => Number.isInteger(id) && id > 0)) {
    throw new Error('Invalid course scope');
  }

  if (account.accountType === 'SUPER') return { account, data: input };

  const assignments = await prisma.roleAssignment.findMany({
    where: { teacherId: account.id, courseId: { in: courseIds } },
    select: { courseId: true, role: true }
  });

  for (const courseId of courseIds) {
    const roles = assignments.filter(a => a.courseId === courseId).map(a => a.role);

    if (!canPerform(roles, action)) {
      throw new Error(`Permission denied: ${action} in course ${courseId}`);
    }
  }

  return { account, data: input };
}