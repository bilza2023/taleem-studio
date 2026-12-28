import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

let db, Super, Teacher, teacher1, teacher2, inactiveTeacher, tempDir;
const originalDatabaseUrl = process.env.DATABASE_URL;

const body = {
  deck: [
    {
      type: "titleAndText", start: 0, end: 10,
      data: [{ name: "title", content: "Mathematics", showAt: 0 }]
    }
  ]
};

async function getVersion(slug = "version-001") {
  return db.audio.findUnique({ where: { slug } });
}

async function createVersion(slug, data = {}) {
  return db.audio.create({
    data: {
      slug,
      title: slug,
      librarySlug: "deck-001",
      fileName: `${slug}.opus`,
      uploadedById: teacher1.id,
      ...data
    }
  });
}

beforeAll(async () => {
  tempDir = mkdtempSync(join(tmpdir(), "taleem-retiming-assignment-"));
  const databasePath = join(tempDir, "test.db");
  process.env.DATABASE_URL = `file:${databasePath}`;

  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env },
    stdio: "pipe"
  });

  ({ default: db } = await import("../../../src/lib/server/db.js"));
  ({ Super } = await import("../../../src/lib/server/taleem-backend/super/Super.js"));
  ({ Teacher } = await import("../../../src/lib/server/taleem-backend/teacher/Teacher.js"));

  const databases = await db.$queryRaw`PRAGMA database_list`;

  if (!databases.some(d => d.file === databasePath))
    throw new Error("Unsafe test database");

  teacher1 = await db.admin.create({
    data: { email: "teacher1@test.com", password: "test" }
  });

  teacher2 = await db.admin.create({
    data: { email: "teacher2@test.com", password: "test" }
  });

  inactiveTeacher = await db.admin.create({
    data: {
      email: "inactive@test.com",
      password: "test",
      isActive: false
    }
  });

  await db.course.create({
    data: { slug: "math", title: "Mathematics" }
  });

  await db.group.create({
    data: { courseSlug: "math", slug: "chapter-1", title: "Chapter 1" }
  });
}, 30000);

beforeEach(async () => {
  await db.events.deleteMany();
  await db.library.updateMany({ data: { primaryAudioSlug: null } });
  await db.audio.deleteMany();
  await db.library.deleteMany();

  await db.library.create({
    data: {
      slug: "deck-001",
      title: "Test Deck",
      type: "PLAYER",
      status: "DRAFT",
      courseSlug: "math",
      groupSlug: "chapter-1",
      body: JSON.stringify(body),
      frozenAt: new Date()
    }
  });

  await createVersion("version-001");
  await createVersion("version-002");
});

afterAll(async () => {
  if (db) await db.$disconnect();

  if (originalDatabaseUrl === undefined)
    delete process.env.DATABASE_URL;
  else
    process.env.DATABASE_URL = originalDatabaseUrl;

  if (tempDir) rmSync(tempDir, { recursive: true, force: true });
});

describe("Super.Teacher Retiming assignment", () => {

  it("assigns a specific Version for Retiming", async () => {
    await Super.Teacher.assignRetiming(teacher2.id, "version-001");

    const version = await getVersion();

    expect(version.retimingAssignedToId).toBe(teacher2.id);
    expect(version.uploadedById).toBe(teacher1.id);
  });

  it("assigns a Version that has no timings yet", async () => {
    await Super.Teacher.assignRetiming(teacher2.id, "version-001");

    const version = await getVersion();

    expect(version.timings).toBeNull();
    expect(version.retimingAssignedToId).toBe(teacher2.id);
  });

  it("assigns multiple Versions to the same Teacher", async () => {
    const result = await Super.Teacher.assignRetiming(
      teacher2.id, ["version-001", "version-002"]
    );

    expect(result.count).toBe(2);
    expect((await getVersion("version-002")).retimingAssignedToId)
      .toBe(teacher2.id);
  });

  it("allows different Teachers to retime different Versions of one Deck", async () => {
    await Super.Teacher.assignRetiming(teacher1.id, "version-001");
    await Super.Teacher.assignRetiming(teacher2.id, "version-002");

    expect((await getVersion("version-001")).retimingAssignedToId)
      .toBe(teacher1.id);

    expect((await getVersion("version-002")).retimingAssignedToId)
      .toBe(teacher2.id);
  });

  it("establishes the inverse AssignedRetimings relationship", async () => {
    await Super.Teacher.assignRetiming(teacher2.id, "version-001");

    const teacher = await db.admin.findUnique({
      where: { id: teacher2.id },
      include: { AssignedRetimings: true }
    });

    expect(teacher.AssignedRetimings).toHaveLength(1);
    expect(teacher.AssignedRetimings[0].slug).toBe("version-001");
  });

  it("records a RetimingAssigned Event", async () => {
    await Super.Teacher.assignRetiming(teacher2.id, "version-001");

    const event = await db.events.findFirst({
      where: { name: "RetimingAssigned" }
    });

    expect(event).not.toBeNull();
    expect(JSON.parse(event.metadata).teacherId).toBe(teacher2.id);
    expect(JSON.parse(event.metadata).audioSlug).toBe("version-001");
  });

  it("rejects a Version already assigned for Retiming", async () => {
    await Super.Teacher.assignRetiming(teacher1.id, "version-001");

    await expect(
      Super.Teacher.assignRetiming(teacher2.id, "version-001")
    ).rejects.toThrow();

    expect((await getVersion()).retimingAssignedToId).toBe(teacher1.id);
  });

  it("rejects a previously published Version", async () => {
    await db.audio.update({
      where: { slug: "version-001" },
      data: { publishedAt: new Date() }
    });

    await expect(
      Super.Teacher.assignRetiming(teacher2.id, "version-001")
    ).rejects.toThrow();
  });

  it("rejects the primary Version even without a publishedAt marker", async () => {
    await db.library.update({
      where: { slug: "deck-001" },
      data: { primaryAudioSlug: "version-001" }
    });

    await expect(
      Super.Teacher.assignRetiming(teacher2.id, "version-001")
    ).rejects.toThrow();
  });

  it("rejects a Version belonging to an unfrozen Deck", async () => {
    await db.library.update({
      where: { slug: "deck-001" },
      data: { frozenAt: null }
    });

    await expect(
      Super.Teacher.assignRetiming(teacher2.id, "version-001")
    ).rejects.toThrow();
  });

  it("rejects an Audio record without a related Deck", async () => {
    await createVersion("orphan-audio", { librarySlug: null });

    await expect(
      Super.Teacher.assignRetiming(teacher2.id, "orphan-audio")
    ).rejects.toThrow();
  });

  it("rejects a nonexistent Version", async () => {
    await expect(
      Super.Teacher.assignRetiming(teacher1.id, "missing-version")
    ).rejects.toThrow();
  });

  it("rejects an inactive Teacher", async () => {
    await expect(
      Super.Teacher.assignRetiming(inactiveTeacher.id, "version-001")
    ).rejects.toThrow();
  });

  it("rejects an empty Version selection", async () => {
    await expect(
      Super.Teacher.assignRetiming(teacher1.id, [])
    ).rejects.toThrow();
  });

  it("rolls back bulk assignment if one Version is invalid", async () => {
    await expect(
      Super.Teacher.assignRetiming(teacher2.id, ["version-001", "missing"])
    ).rejects.toThrow();

    expect((await getVersion()).retimingAssignedToId).toBeNull();
    expect(await db.events.count()).toBe(0);
  });

  it("returns only the selected Teacher's AssignedRetimings", async () => {
    await Super.Teacher.assignRetiming(teacher1.id, "version-001");
    await Super.Teacher.assignRetiming(teacher2.id, "version-002");

    const versions = await Super.Teacher.getAssignedRetimings(teacher2.id);

    expect(versions.map(v => v.slug)).toEqual(["version-002"]);
    expect(versions[0].library.slug).toBe("deck-001");
  });

  it("unassigns Retiming without modifying the Version", async () => {
    await db.audio.update({
      where: { slug: "version-001" },
      data: { timings: JSON.stringify({ test: "timings" }) }
    });

    await Super.Teacher.assignRetiming(teacher2.id, "version-001");

    const before = await getVersion();

    await Super.Teacher.unassignRetiming(teacher2.id, "version-001");

    const after = await getVersion();

    expect(after.retimingAssignedToId).toBeNull();
    expect(after.uploadedById).toBe(before.uploadedById);
    expect(after.fileName).toBe(before.fileName);
    expect(after.timings).toBe(before.timings);

    expect(await db.events.count({
      where: { name: "RetimingUnassigned" }
    })).toBe(1);
  });

  it("rejects unassignment from the wrong Teacher", async () => {
    await Super.Teacher.assignRetiming(teacher2.id, "version-001");

    await expect(
      Super.Teacher.unassignRetiming(teacher1.id, "version-001")
    ).rejects.toThrow();
  });

  it("allows reassignment after removing a Retiming assignment", async () => {
    await Super.Teacher.assignRetiming(teacher1.id, "version-001");
    await Super.Teacher.unassignRetiming(teacher1.id, "version-001");
    await Super.Teacher.assignRetiming(teacher2.id, "version-001");

    expect((await getVersion()).retimingAssignedToId).toBe(teacher2.id);
  });

});

describe("Teacher.AssignedRetimings", () => {

  it("lists only the Teacher's Retiming assignments", async () => {
    await Super.Teacher.assignRetiming(teacher1.id, "version-001");
    await Super.Teacher.assignRetiming(teacher2.id, "version-002");

    const versions = await Teacher.AssignedRetimings.list(teacher2.id);

    expect(versions.map(v => v.slug)).toEqual(["version-002"]);
  });

  it("allows Teacher to open an assigned Version", async () => {
    await Super.Teacher.assignRetiming(teacher2.id, "version-001");

    const version = await Teacher.AssignedRetimings.get(
      teacher2.id, "version-001"
    );

    expect(version.slug).toBe("version-001");
    expect(version.library.slug).toBe("deck-001");
    expect(version.fileName).toBe("version-001.opus");
  });

  it("prevents access to another Teacher's Retiming assignment", async () => {
    await Super.Teacher.assignRetiming(teacher2.id, "version-001");

    expect(
      await Teacher.AssignedRetimings.get(teacher1.id, "version-001")
    ).toBeNull();
  });

  it("removes the Deck's primary Audio reference from the Retiming workspace", async () => {
    await db.library.update({
      where: { slug: "deck-001" },
      data: {
        primaryAudioSlug: "version-002",
        body: JSON.stringify({ ...body, audio: "version-002.opus" })
      }
    });

    await Super.Teacher.assignRetiming(teacher2.id, "version-001");

    const version = await Teacher.AssignedRetimings.get(
      teacher2.id, "version-001"
    );

    expect(version.library.primaryAudioSlug).toBeNull();
    expect(JSON.parse(version.library.body).audio).toBeUndefined();
    expect(version.fileName).toBe("version-001.opus");
  });

});