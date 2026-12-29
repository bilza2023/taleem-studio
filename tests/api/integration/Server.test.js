import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { AdminRole, ContentType, LibraryStatus } from "@prisma/client";
import { config } from "../../../src/lib/config.js";
import db from "../../../src/lib/server/db.js";
import { makeUserToken, makeAdminToken } from "../../../src/lib/server/system/auth.js";
import { POST } from "../../../src/lib/server/server.js";

const prefix = `test-http-${randomUUID()}`;
const deckId = `${prefix}-deck`;
const publishedId = `${prefix}-published`;
const imageSlug = `${prefix}.png`;
const deniedImage = `${prefix}-denied.png`;

let student, teacher, superAdmin;
let userToken, teacherToken, superToken;

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2foAAAAASUVORK5CYII=",
  "base64"
);

const image = new Blob([png], { type: "image/png" });
const wav = Buffer.alloc(46);
wav.write("RIFF", 0);
wav.writeUInt32LE(38, 4);
wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(8000, 24);
wav.writeUInt32LE(16000, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write("data", 36);
wav.writeUInt32LE(2, 40);

const audio = new Blob([wav], { type: "audio/wav" });

function send(module, method, data = {}, headers = {}) {
  return POST({
    request: new Request("http://localhost/api", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify({ module, method, data })
    })
  });
}

function upload(module, method, data, files = [], headers = {}) {
  const form = new FormData();
  form.set("module", module);
  form.set("method", method);
  form.set("data", JSON.stringify(data));

  for (const [blob, filename] of files) form.append("file", blob, filename);

  return POST({
    request: new Request("http://localhost/api", {
      method: "POST", headers, body: form
    })
  });
}

beforeAll(async () => {
  student = await db.user.create({
    data: { email: `${prefix}-student@test.com`, password: "test-password" }
  });

  teacher = await db.admin.create({
    data: {
      email: `${prefix}-teacher@test.com`, password: "test-password",
      role: AdminRole.ADMIN, isActive: true
    }
  });

  superAdmin = await db.admin.create({
    data: {
      email: `${prefix}-super@test.com`, password: "test-password",
      role: AdminRole.SUPER_ADMIN, isActive: true
    }
  });

  userToken = makeUserToken(student);
  teacherToken = makeAdminToken(teacher);
  superToken = makeAdminToken(superAdmin);

  await db.course.create({ data: { slug: prefix, title: "Test Course" } });

  await db.group.create({
    data: { courseSlug: prefix, slug: "chapter", title: "Chapter" }
  });

  await db.library.createMany({
    data: [
      {
        slug: deckId, title: "Assigned Audio", type: ContentType.PLAYER,
        courseSlug: prefix, groupSlug: "chapter", body: '{"deck":[]}',
        frozenAt: new Date(), audioAssignedToId: teacher.id
      },
      {
        slug: publishedId, title: "Published", type: ContentType.PLAYER,
        courseSlug: prefix, groupSlug: "chapter", body: '{"deck":[]}',
        status: LibraryStatus.PUBLISHED
      }
    ]
  });
});

afterAll(async () => {
  const versions = await db.audio.findMany({ where: { librarySlug: deckId } });

  await db.audio.deleteMany({ where: { librarySlug: deckId } });

  for (const version of versions) {
    if (version.fileName?.startsWith(prefix))
      await rm(join(config.contentDir, "audio", version.fileName), { force: true });
  }

  await db.image.deleteMany({ where: { slug: { in: [imageSlug, deniedImage] } } });

  for (const filename of [imageSlug, deniedImage])
    await rm(join(config.imageDir, filename), { force: true });

  await db.events.deleteMany({ where: { metadata: { contains: prefix } } });
  await db.library.deleteMany({ where: { courseSlug: prefix } });
  await db.group.deleteMany({ where: { courseSlug: prefix } });
  await db.course.deleteMany({ where: { slug: prefix } });
  await db.user.deleteMany({ where: { email: { startsWith: prefix } } });
  await db.admin.deleteMany({ where: { email: { startsWith: prefix } } });
});

describe("HTTP JSON requests", () => {
  it("returns a public Course", async () => {
    const response = await send("public.syllabus", "getCourse", { courseId: prefix });
    expect(response.status).toBe(200);
    expect((await response.json()).slug).toBe(prefix);
  });

  it("authenticates a Student through headers", async () => {
    const response = await send("student.account", "getProfile", {}, {
      "x-user-token": userToken
    });

    expect(response.status).toBe(200);
    expect((await response.json()).id).toBe(student.id);
  });

  it("authenticates Super through a Bearer token", async () => {
    const response = await send("super.account", "getProfile", {}, {
      authorization: `Bearer ${superToken}`
    });

    expect(response.status).toBe(200);
    expect((await response.json()).id).toBe(superAdmin.id);
  });

  it("rejects unauthenticated protected requests", async () => {
    const response = await send("super.account", "getProfile");
    expect(response.status).toBe(401);
  });

  it("rejects Teacher access to Super operations", async () => {
    const response = await send("super.account", "getDashboard", {}, {
      "x-admin-token": teacherToken
    });

    expect(response.status).toBe(403);
  });

  it("does not accept authentication tokens from the JSON body", async () => {
    const response = await POST({
      request: new Request("http://localhost/api", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          module: "super.account", method: "getProfile", adminToken: superToken
        })
      })
    });

    expect(response.status).toBe(401);
  });

  it("supports existing Player requests", async () => {
    const response = await send("actions.player", "play", { slug: publishedId });
    expect(response.status).toBe(200);
    expect((await response.json()).slug).toBe(publishedId);
  });

  it("returns 404 for unknown methods", async () => {
    const response = await send("public.syllabus", "nonexistent");
    expect(response.status).toBe(404);
  });

  it("returns 400 for malformed JSON", async () => {
    const response = await POST({
      request: new Request("http://localhost/api", {
        method: "POST", headers: { "content-type": "application/json" },
        body: "{invalid"
      })
    });

    expect(response.status).toBe(400);
  });
});

describe("HTTP multipart uploads", () => {
  it("allows Super to upload an Image", async () => {
    const response = await upload(
      "super.media", "uploadImage",
      { title: "Test Image", tags: ["test"] },
      [[image, imageSlug]], { "x-admin-token": superToken }
    );

    expect(response.status).toBe(200);
    expect((await response.json()).slug).toBe(imageSlug);

    const row = await db.image.findUnique({ where: { slug: imageSlug } });
    expect(row.title).toBe("Test Image");
    expect(await readFile(join(config.imageDir, imageSlug))).toEqual(png);
  });

  it("rejects anonymous Image uploads", async () => {
    const response = await upload(
      "super.media", "uploadImage",
      { title: "Denied" }, [[image, deniedImage]]
    );

    expect(response.status).toBe(401);
    expect(await db.image.findUnique({ where: { slug: deniedImage } })).toBeNull();
  });

  it("rejects Teacher uploads through Super Media", async () => {
    const response = await upload(
      "super.media", "uploadImage",
      { title: "Denied" }, [[image, deniedImage]],
      { "x-admin-token": teacherToken }
    );

    expect(response.status).toBe(403);
    expect(await db.image.findUnique({ where: { slug: deniedImage } })).toBeNull();
  });

  it("allows Teacher upload of an assigned Audio Version", async () => {
    const response = await upload(
      "teacher.versions", "uploadVersion",
      { deckId, title: "Version One", timings: null, teacherId: superAdmin.id },
      [[audio, "recording.wav"]],
      { "x-admin-token": teacherToken }
    );

    expect(response.status).toBe(200);

    const result = await response.json();
    expect(result.librarySlug).toBe(deckId);
    expect(result.uploadedById).toBe(teacher.id);
    expect(await readFile(join(config.contentDir, "audio", result.fileName))).toEqual(wav);
  });

  it("supports AssignedAudios.createVersion uploads", async () => {
    const response = await upload(
      "teacher.assignedAudios", "createVersion",
      { deckId, audio: { title: "Version Two" }, timings: null },
      [[audio, "recording.wav"]],
      { "x-admin-token": teacherToken }
    );

    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.uploadedById).toBe(teacher.id);
    expect(result.librarySlug).toBe(deckId);
  });

  it("rejects missing files", async () => {
    const response = await upload(
      "super.media", "uploadImage", {}, [],
      { "x-admin-token": superToken }
    );

    expect(response.status).toBe(400);
  });

  it("rejects multiple files", async () => {
    const response = await upload(
      "super.media", "uploadImage", {},
      [[image, imageSlug], [image, deniedImage]],
      { "x-admin-token": superToken }
    );

    expect(response.status).toBe(400);
  });

  it("rejects multipart requests to ordinary API methods", async () => {
    const response = await upload(
      "public.syllabus", "getCourses", {}, [[image, imageSlug]]
    );

    expect(response.status).toBe(400);
  });

  it("rejects malformed upload data", async () => {
    const form = new FormData();
    form.set("module", "super.media");
    form.set("method", "uploadImage");
    form.set("data", "{invalid");
    form.set("file", image, imageSlug);

    const response = await POST({
      request: new Request("http://localhost/api", {
        method: "POST", body: form,
        headers: { "x-admin-token": superToken }
      })
    });

    expect(response.status).toBe(400);
  });
});