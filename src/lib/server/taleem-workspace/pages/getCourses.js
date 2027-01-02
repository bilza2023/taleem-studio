import * as Actions from '../actions/index.js';
import { canPerform } from '../authorization.js';

export async function getCourses(prisma, account) {
  if (!account?.isActive)
    throw Object.assign(new Error('Access denied'), { status: 403 });

  const select = { id: true, slug: true, title: true, isActive: true };
  const actionNames = Object.keys(Actions);
  const orderBy = { title: 'asc' };

  if (account.accountType === 'SUPER') {
    const courses = await prisma.course.findMany({ select, orderBy });

    return courses.map(course => ({
      ...course,
      permissions: actionNames
    }));
  }

  if (account.accountType !== 'TEACHER')
    throw Object.assign(new Error('Access denied'), { status: 403 });

  const assignments = await prisma.roleAssignment.findMany({
    where: { teacherId: account.id },
    select: { courseId: true, role: true }
  });

  const courses = await prisma.course.findMany({
    where: {
      id: { in: assignments.map(a => a.courseId) },
      isActive: true
    },
    select,
    orderBy
  });

  return courses.map(course => {
    const roles = assignments
      .filter(a => a.courseId === course.id)
      .map(a => a.role);

    return {
      ...course,
      permissions: actionNames.filter(action => canPerform(roles, action))
    };
  });
}