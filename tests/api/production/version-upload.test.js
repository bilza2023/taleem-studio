import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from "vitest";
import { mkdtempSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { File } from "node:buffer";
import { execFileSync } from "node:child_process";

const testConfig = vi.hoisted(() => ({ contentDir: null }));

vi.mock("../../../src/lib/config.js", () => ({
  config: testConfig
}));

let db, Super, Teacher, teacher1, teacher2, tempDir, audioDir;
const originalDatabaseUrl = process.env.DATABASE_URL;

const body = {
  deck: [
    {
      type: "titleAndText",
      start: 0,
      end: 10,
      data: [{ name: "title", content: "Mathematics", showAt: 0 }]
    }
  ]
};

function audioFile(name = "recording.opus", content = "test-audio-content") {
  return new File([content], name, { type: "audio/ogg" });
}

async function getDeck() {
  return db.library.findUnique({ where: { slug: "deck-001" } });
}

async function upload(teacherId = teacher1.id, title = "My Version") {
  const timings = await Teacher.Versions.getTimingShell(teacherId, "deck-001");

  return Teacher.Versions.uploadVersion(teacherId, "deck-001", {
    title,
    file: audioFile(),
    timings
  });
}

beforeAll(async () => {
  tempDir = mkdtempSync(join(tmpdir(), "taleem-version-upload-"));
  const databasePath = join(tempDir, "test.db");
  process.env.DATABASE_URL = `file:${databasePath}`;

  testConfig.contentDir = join(tempDir, "content");
  audioDir = join(testConfig.contentDir, "audio");
  mkdirSync(audioDir, { recursive: true });

  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env },
    stdio: "pipe"
  });

  ({ default: db } = await import("../../../src/lib/server/db.js"));
  ({ Super } = await import("../../../src/lib/server/taleem-backend/super/Super.js"));
  ({ Teacher } = await import("../../../src/lib/server/taleem-backend/teacher/Teacher.js"));

  const { config } = await import("../../../src/lib/config.js");

  if (config.contentDir !== testConfig.contentDir || !config.contentDir.startsWith(tempDir))
    throw new Error("Unsafe Audio storage directory");

  const databases = await db.$queryRaw`PRAGMA database_list`;

  if (!databases.some(d => d.file === databasePath))
    throw new Error("Unsafe test database");

  teacher1 = await db.admin.create({
    data: { email: "teacher1@test.com", password: "test" }
  });

  teacher2 = await db.admin.create({
    data: { email: "teacher2@test.com", password: "test" }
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

  rmSync(audioDir, { recursive: true, force: true });
  mkdirSync(audioDir, { recursive: true });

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

  await Super.Teacher.assignAudio(teacher1.id, "deck-001");
});

afterAll(async () => {
  if (db) await db.$disconnect();

  if (originalDatabaseUrl === undefined)
    delete process.env.DATABASE_URL;
  else
    process.env.DATABASE_URL = originalDatabaseUrl;

  if (tempDir) rmSync(tempDir, { recursive: true, force: true });
});

describe("Teacher.Versions.uploadVersion", () => {

  it("creates an Audio record for the frozen Deck", async () => {
    const version = await upload();

    expect(version.librarySlug).toBe("deck-001");
    expect(version.uploadedById).toBe(teacher1.id);
    expect(version.title).toBe("My Version");
    expect(version.createdAt).toBeInstanceOf(Date);
    expect(version.publishedAt).toBeNull();
    expect(version.viewedAt).toBeNull();
  });

  it("writes the Audio file into the configured directory", async () => {
    const version = await upload();

    expect(version.fileName).toBe("deck-001-1.opus");
    expect(existsSync(join(audioDir, version.fileName))).toBe(true);
    expect(readFileSync(join(audioDir, version.fileName), "utf8"))
      .toBe("test-audio-content");
  });

  it("allows multiple Versions with the same title", async () => {
    const first = await upload();
    const second = await upload();

    expect(first.title).toBe(second.title);
    expect(first.slug).not.toBe(second.slug);
    expect(first.fileName).not.toBe(second.fileName);
    expect(await db.audio.count()).toBe(2);
  });

  it("generates unique filenames across different Teachers", async () => {
    const first = await upload();

    await Super.Teacher.unassignAudio(teacher1.id, "deck-001");
    await Super.Teacher.assignAudio(teacher2.id, "deck-001");

    const second = await upload(teacher2.id);

    expect(first.fileName).not.toBe(second.fileName);
    expect(second.uploadedById).toBe(teacher2.id);

    expect(existsSync(join(audioDir, first.fileName))).toBe(true);
    expect(existsSync(join(audioDir, second.fileName))).toBe(true);
  });

  it("does not overwrite an existing physical Audio file", async () => {
    writeFileSync(join(audioDir, "deck-001-1.opus"), "existing-content");

    const version = await upload();

    expect(version.fileName).toBe("deck-001-2.opus");
    expect(readFileSync(join(audioDir, "deck-001-1.opus"), "utf8"))
      .toBe("existing-content");
  });

  it("makes the Version immediately available to Super", async () => {
    const version = await upload();
    const versions = await Super.Versions.getVersions("deck-001");

    expect(versions).toHaveLength(1);
    expect(versions[0].slug).toBe(version.slug);
  });

  it("records a VersionUploaded Event", async () => {
    const version = await upload();

    const event = await db.events.findFirst({
      where: { name: "VersionUploaded" }
    });

    expect(event).not.toBeNull();

    const metadata = JSON.parse(event.metadata);

    expect(metadata.teacherId).toBe(teacher1.id);
    expect(metadata.deckSlug).toBe("deck-001");
    expect(metadata.audioSlug).toBe(version.slug);
  });

  it("does not modify or publish the original Deck", async () => {
    const before = await getDeck();

    await upload();

    const after = await getDeck();

    expect(after.body).toBe(before.body);
    expect(after.frozenAt).toEqual(before.frozenAt);
    expect(after.status).toBe("DRAFT");
    expect(after.primaryAudioSlug).toBeNull();
  });

  it("prevents upload by an unassigned Teacher", async () => {
    await expect(
      Teacher.Versions.uploadVersion(teacher2.id, "deck-001", {
        title: "Unauthorized",
        file: audioFile()
      })
    ).rejects.toThrow();

    expect(await db.audio.count()).toBe(0);
  });

  it("rejects an unsupported Audio format", async () => {
    await expect(
      Teacher.Versions.uploadVersion(teacher1.id, "deck-001", {
        title: "Invalid",
        file: audioFile("recording.txt")
      })
    ).rejects.toThrow();
  });

  it("rejects an empty Audio file", async () => {
    await expect(
      Teacher.Versions.uploadVersion(teacher1.id, "deck-001", {
        title: "Empty",
        file: audioFile("recording.opus", "")
      })
    ).rejects.toThrow();
  });

  it("rejects a missing Version title", async () => {
    await expect(
      Teacher.Versions.uploadVersion(teacher1.id, "deck-001", {
        title: "",
        file: audioFile()
      })
    ).rejects.toThrow();
  });

  it("saves a compatible timing shell", async () => {
    const version = await upload();

    expect(version.timingsAccepted).toBe(true);

    const timings = JSON.parse(version.timings);

    expect(timings.deckSlug).toBe("deck-001");
    expect(timings.structureHash).toBeTruthy();
    expect(timings.deck[0].end).toBe(10);
  });

  it("preserves Audio even when no timings are supplied", async () => {
    const version = await Teacher.Versions.uploadVersion(
      teacher1.id, "deck-001", {
        title: "Audio only",
        file: audioFile()
      }
    );

    expect(version.timings).toBeNull();
    expect(version.timingsAccepted).toBe(false);
    expect(existsSync(join(audioDir, version.fileName))).toBe(true);
  });

  it("preserves Audio with an incomplete timing shell", async () => {
    const timings = await Teacher.Versions.getTimingShell(
      teacher1.id, "deck-001"
    );

    timings.deck[0].end = null;

    const version = await Teacher.Versions.uploadVersion(
      teacher1.id, "deck-001", {
        title: "Incomplete timings",
        file: audioFile(),
        timings
      }
    );

    expect(version.timingsAccepted).toBe(true);
    expect(JSON.parse(version.timings).deck[0].end).toBeNull();
    expect(existsSync(join(audioDir, version.fileName))).toBe(true);

    await expect(
      Super.Versions.previewVersion(version.slug)
    ).rejects.toThrow();
  });

  it("preserves Audio but discards an incompatible timing shell", async () => {
    const timings = await Teacher.Versions.getTimingShell(
      teacher1.id, "deck-001"
    );

    timings.structureHash = "wrong-structure";

    const version = await Teacher.Versions.uploadVersion(
      teacher1.id, "deck-001", {
        title: "Incompatible timings",
        file: audioFile(),
        timings
      }
    );

    expect(version.timingsAccepted).toBe(false);
    expect(version.timings).toBeNull();
    expect(existsSync(join(audioDir, version.fileName))).toBe(true);
  });

  it("allows Teacher to preview their own completed Version", async () => {
    const version = await upload();

    const preview = await Teacher.Versions.preview(
      teacher1.id, version.slug
    );

    expect(preview.audio).toBe(version.fileName);
    expect(preview.deck[0].end).toBe(10);
  });

  it("protects hidden Versions from another Teacher", async () => {
    const version = await upload();

    expect(await Teacher.Versions.get(teacher2.id, version.slug)).toBeNull();

    await expect(
      Teacher.Versions.preview(teacher2.id, version.slug)
    ).rejects.toThrow();
  });

  it("allows visibility of existing Versions when permitted by Super", async () => {
    const version = await upload();

    await Super.Teacher.unassignAudio(teacher1.id, "deck-001");
    await Super.Teacher.assignAudio(teacher2.id, "deck-001", true);

    const versions = await Teacher.Versions.list(teacher2.id, "deck-001");

    expect(versions.map(v => v.slug)).toContain(version.slug);
  });

  it("preserves access to own Versions after unassignment", async () => {
    const version = await upload();

    await Super.Teacher.unassignAudio(teacher1.id, "deck-001");

    const versions = await Teacher.Versions.list(teacher1.id);

    expect(versions.map(v => v.slug)).toContain(version.slug);
  });

});