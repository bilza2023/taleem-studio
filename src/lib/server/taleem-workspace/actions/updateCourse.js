export async function updateCourse(prisma, data = {}) {
  const { courseId } = data;
  const title = typeof data.title === 'string' ? data.title.trim() : '';

  if (!Number.isInteger(courseId) || courseId < 1) throw new Error('Invalid courseId');
  if (!title) throw new Error('Course title is required');

  const course = await prisma.course.findUnique({
    where: { id: courseId }
  });

  if (!course) throw new Error('Course not found');

  return prisma.course.update({
    where: { id: courseId },
    data: { title }
  });
}