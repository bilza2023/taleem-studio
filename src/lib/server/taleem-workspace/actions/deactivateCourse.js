export async function deactivateCourse(prisma, data = {}) {
  const { courseId } = data;

  if (!Number.isInteger(courseId) || courseId < 1) throw new Error('Invalid courseId');

  const course = await prisma.course.findUnique({
    where: { id: courseId }
  });

  if (!course) throw new Error('Course not found');
  if (!course.isActive) return course;

  // Deactivation preserves all content, publications and Role assignments.
  return prisma.course.update({
    where: { id: courseId },
    data: { isActive: false }
  });
}