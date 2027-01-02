import { getCourses } from './getCourses.js';

const stagePermissions = {
  EDITING: ['editDeck', 'submitDeck'],
  EXPERT_REVIEW: ['expertReview'],
  FREEZE_REVIEW: ['freezeDeck', 'rejectFreeze']
};

const versionSelect = {
  id: true,
  librarySlug: true,
  number: true,
  status: true,
  body: true,
  authorId: true,
  createdAt: true,
  updatedAt: true,
  submittedAt: true,
  expertDecision: true,
  expertOpinion: true,
  productionRejectedAt: true,
  productionOpinion: true,
  frozenAt: true
};

export async function getProduction(prisma, account, { courseId, status } = {}) {
  if (!Number.isInteger(courseId) || courseId <= 0)
    throw Object.assign(new Error('Invalid course ID'), { status: 400 });

  if (!Object.hasOwn(stagePermissions, status))
    throw Object.assign(new Error('Invalid production status'), { status: 400 });

  const courses = await getCourses(prisma, account);
  const course = courses.find(c => c.id === courseId);

  if (!course)
    throw Object.assign(new Error('Course access denied'), { status: 403 });

  const allowed = stagePermissions[status].some(
    permission => course.permissions.includes(permission)
  );

  if (!allowed) return { course, groups: [] };

  const activeVersionWhere = { status };

  if (status === 'EXPERT_REVIEW')
    activeVersionWhere.authorId = { not: account.id };

  if (status === 'FREEZE_REVIEW')
    activeVersionWhere.expertDecision = 'PASS';

  const groups = await prisma.group.findMany({
    where: { courseId },
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      slug: true,
      title: true,
      sortOrder: true,
      decks: {
        where: {
          activeVersion: { is: activeVersionWhere }
        },
        orderBy: { sortOrder: 'asc' },
        select: {
          slug: true,
          title: true,
          groupId: true,
          sortOrder: true,
          activeVersionId: true,
          activeVersion: { select: versionSelect },
          versions: status === 'EDITING'
            ? {
                orderBy: { number: 'desc' },
                select: versionSelect
              }
            : false
        }
      }
    }
  });

  return { course, groups };
}