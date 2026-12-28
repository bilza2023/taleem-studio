import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { ContentType } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { Super } from "../../../src/lib/server/taleem-backend/super/Super.js";

const API = Super.Teacher;
const PREFIX = `test-teacher-queries-${randomUUID()}`;
const filter = { startsWith: PREFIX };
const testDatabase = /^file:.*[/:]test\.db(?:\?|$)/.test(process.env.DATABASE_URL ?? "");

let teacher, otherTeacher, course, group;
let assignedDeck, submittedDeck, audioDeck, retimingDeck;
let unreviewed, reviewed, retimingVersion;
let sequence = 0;

async function makeDeck(data = {}) {
  return db.library.create({
    data: {
      slug: `${PREFIX}-deck-${++sequence}`,
      title: "Test Deck",
      type: ContentType.PLAYER,
      courseSlug: course.slug,
      groupSlug: group.slug,
      ...data
    }
  });
}

async function makeVersion(deck, data = {}) {
  return db.audio.create({
    data: {
      slug: `${PREFIX}-audio-${++sequence}`,
      title: "Test Version",
      librarySlug: deck.slug,
      ...data
    }
  });
}

async function record(name, metadata) {
  return db.events.create({
    data: {
      type: "PRODUCTION",
      name,
      metadata: JSON.stringify(metadata)
    }
  });
}

beforeAll(async () => {
  if (!testDatabase) throw new Error("Tests must use test.db.");

  teacher = await Super.makeTeacher({
    email: `${PREFIX}-teacher@example.com`,
    password: "test-password"
  });

  otherTeacher = await Super.makeTeacher({
    email: `${PREFIX}-other@example.com`,
    password: "test-password"
  });

  course = await Super.Syllabus.createCourse({
    slug: PREFIX,
    title: "Test Course"
  });

  group = await Super.Syllabus.createGroup({
    courseSlug: course.slug,
    slug: "test-group",
    title: "Test Group"
  });

  assignedDeck = await makeDeck({
    deckAssignedToId: teacher.id
  });

  submittedDeck = await makeDeck({
    deckAssignedToId: teacher.id,
    submittedAt: new Date()
  });

  audioDeck = await makeDeck({
    frozenAt: new Date(),
    audioAssignedToId: teacher.id
  });

  retimingDeck = await makeDeck({
    frozenAt: new Date()
  });

  reviewed = await makeVersion(retimingDeck, {
    uploadedById: teacher.id,
    viewedAt: new Date(),
    createdAt: new Date("2020-01-01")
  });

  unreviewed = await makeVersion(audioDeck, {
    uploadedById: teacher.id,
    createdAt: new Date("2021-01-01")
  });

  retimingVersion = await makeVersion(retimingDeck, {
    uploadedById: otherTeacher.id,
    retimingAssignedToId: teacher.id
  });

  await record("DeckAccepted", {
    teacherId: teacher.id,
    deckSlug: audioDeck.slug
  });

  await record("VersionUploaded", {
    teacherId: teacher.id,
    deckSlug: audioDeck.slug,
    audioSlug: unreviewed.slug
  });

  await record("VersionRetimed", {
    teacherId: teacher.id,
    deckSlug: retimingDeck.slug,
    audioSlug: reviewed.slug
  });

  await record("DeckAssigned", {
    teacherId: teacher.id,
    deckSlug: assignedDeck.slug
  });

  await record("VersionUploaded", {
    teacherId: otherTeacher.id,
    deckSlug: retimingDeck.slug,
    audioSlug: retimingVersion.slug
  });
});

afterAll(async () => {
  if (!testDatabase) return;

  await db.$transaction([
    db.events.deleteMany({ where: { metadata: { contains: PREFIX } } }),
    db.audio.deleteMany({ where: { slug: filter } }),
    db.library.deleteMany({ where: { slug: filter } }),
    db.group.deleteMany({ where: { courseSlug: filter } }),
    db.course.deleteMany({ where: { slug: filter } }),
    db.admin.deleteMany({ where: { email: filter } })
  ]);
});

describe("Super.Teacher — Queries", () => {

  it("lists Versions uploaded by the selected Teacher", async () => {
    const versions = await API.getVersions(teacher.id);

    expect(versions.map(v => v.slug)).toEqual([
      unreviewed.slug, reviewed.slug
    ]);
  });

  it("excludes Versions uploaded by another Teacher", async () => {
    const versions = await API.getVersions(teacher.id);

    expect(versions.every(v => v.uploadedById === teacher.id)).toBe(true);
    expect(versions.map(v => v.slug)).not.toContain(retimingVersion.slug);
  });

  it("includes the associated Deck information", async () => {
    const versions = await API.getVersions(teacher.id);
    const version = versions.find(v => v.slug === unreviewed.slug);

    expect(version.library.slug).toBe(audioDeck.slug);
    expect(version.library.courseSlug).toBe(course.slug);
  });

  it("filters unreviewed Versions", async () => {
    const versions = await API.getVersions(teacher.id, {
      unreviewed: true
    });

    expect(versions.map(v => v.slug)).toEqual([unreviewed.slug]);
  });

  it("filters reviewed Versions", async () => {
    const versions = await API.getVersions(teacher.id, {
      unreviewed: false
    });

    expect(versions.map(v => v.slug)).toEqual([reviewed.slug]);
  });

  it("filters Versions by Deck", async () => {
    const versions = await API.getVersions(teacher.id, {
      deckId: audioDeck.slug
    });

    expect(versions.map(v => v.slug)).toEqual([unreviewed.slug]);
  });

  it("rejects invalid review filters", async () => {
    await expect(API.getVersions(teacher.id, {
      unreviewed: "yes"
    })).rejects.toMatchObject({ status: 400 });
  });

  it("retrieves completed production activities", async () => {
    const events = await API.getRecentlyCompleted(teacher.id);
    const names = events.map(e => e.name);

    expect(names).toContain("DeckAccepted");
    expect(names).toContain("VersionUploaded");
    expect(names).toContain("VersionRetimed");
    expect(names).not.toContain("DeckAssigned");
  });

  it("excludes another Teacher's completion history", async () => {
    const events = await API.getRecentlyCompleted(teacher.id);

    expect(events.every(e => e.metadata.teacherId === teacher.id)).toBe(true);
  });

  it("supports limiting recent completion history", async () => {
    const events = await API.getRecentlyCompleted(teacher.id, {
      limit: 1
    });

    expect(events).toHaveLength(1);
  });

  it("returns the complete Teacher dashboard", async () => {
    const dashboard = await API.getDashboard(teacher.id);

    expect(dashboard.teacher.id).toBe(teacher.id);
    expect(dashboard.teacher.password).toBeUndefined();

    expect(dashboard.AssignedDecks.map(d => d.slug)).toContain(assignedDeck.slug);
    expect(dashboard.AssignedDecks.map(d => d.slug)).toContain(submittedDeck.slug);
    expect(dashboard.AssignedAudios.map(d => d.slug)).toContain(audioDeck.slug);
    expect(dashboard.AssignedRetimings.map(v => v.slug)).toContain(retimingVersion.slug);
    expect(dashboard.Versions).toHaveLength(2);
    expect(dashboard.RecentlyCompleted).toHaveLength(3);
  });

  it("calculates Teacher dashboard counts", async () => {
    const dashboard = await API.getDashboard(teacher.id);

    expect(dashboard.counts).toEqual({
      AssignedDecks: 2,
      SubmittedDecks: 1,
      AssignedAudios: 1,
      AssignedRetimings: 1,
      Versions: 2,
      UnreviewedVersions: 1
    });
  });

  it("returns an empty dashboard for a Teacher without activity", async () => {
    const fresh = await Super.makeTeacher({
      email: `${PREFIX}-fresh@example.com`,
      password: "test-password"
    });

    const dashboard = await API.getDashboard(fresh.id);

    expect(dashboard.AssignedDecks).toEqual([]);
    expect(dashboard.AssignedAudios).toEqual([]);
    expect(dashboard.AssignedRetimings).toEqual([]);
    expect(dashboard.Versions).toEqual([]);
    expect(dashboard.RecentlyCompleted).toEqual([]);
  });

  it("rejects an invalid Teacher ID", async () => {
    await expect(API.getDashboard(0))
      .rejects.toMatchObject({ status: 400 });
  });

});