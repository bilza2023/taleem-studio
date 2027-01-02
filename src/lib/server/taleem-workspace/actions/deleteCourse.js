
export async function deleteCourse(prisma, data = {}) {
  const { courseId } = data;

  if (!Number.isInteger(courseId) || courseId < 1) throw new Error('Invalid courseId');

  return prisma.$transaction(async tx => {
    const course = await tx.course.findUnique({
      where: { id: courseId },
      include: {
        _count: { select: { groups: true, roleAssignments: true } }
      }
    });

    if (!course) throw new Error('Course not found');
    if (course._count.groups > 0) throw new Error('Course contains groups');
    if (course._count.roleAssignments > 0) throw new Error('Course has Role assignments');

    return tx.course.delete({
      where: { id: courseId }
    });
  });
}