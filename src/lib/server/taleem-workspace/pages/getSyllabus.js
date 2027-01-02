import { getCourses } from './getCourses.js';

export async function getSyllabus(prisma, account, { courseId } = {}) {
  if (!Number.isInteger(courseId) || courseId <= 0)
    throw Object.assign(new Error('Invalid course ID'), { status: 400 });

  const courses = await getCourses(prisma, account);
  const course = courses.find(c => c.id === courseId);

  if (!course)
    throw Object.assign(new Error('Course access denied'), { status: 403 });

  const groups = await prisma.group.findMany({
    where: { courseId },
    orderBy: { sortOrder: 'asc' }
  });

  const decks = await prisma.deckLibrary.findMany({
    where: { groupId: { in: groups.map(g => g.id) } },
  select: {
  slug: true,
  title: true,
  groupId: true,
  sortOrder: true,
  activeVersionId: true
},
    orderBy: { sortOrder: 'asc' }
  });

  return {
    course,
    groups: groups.map(group => ({
      ...group,
      decks: decks.filter(deck => deck.groupId === group.id)
    }))
  };
}