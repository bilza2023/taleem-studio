import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { AdminRole, ContentType, LibraryStatus, InquiryStatus } from "@prisma/client";
import db from "../../../src/lib/server/db.js";
import { Super } from "../../../src/lib/server/taleem-backend/super/Super.js";

const PREFIX = `test-dashboard-${randomUUID()}`;
const filter = { startsWith: PREFIX };
const testDatabase = /^file:.*[/:]test\.db(?:\?|$)/.test(process.env.DATABASE_URL ?? "");

let baseline, dashboard, course, group, teacher, student, event;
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

function increase(key) {
  return dashboard.counts[key] - baseline.counts[key];
}

beforeAll(async () => {
  if (!testDatabase) throw new Error("Tests must use test.db.");

  baseline = await Super.getDashboard();

  course = await Super.Syllabus.createCourse({
    slug: PREFIX,
    title: "Test Course"
  });

  group = await Super.Syllabus.createGroup({
    courseSlug: course.slug,
    slug: "test-group",
    title: "Test Group"
  });

  teacher = await Super.makeTeacher({
    email: `${PREFIX}-teacher@example.com`,
    password: "test-password"
  });

  await db.admin.create({
    data: {
      email: `${PREFIX}-inactive@example.com`,
      password: "test-password",
      role: AdminRole.ADMIN,
      isActive: false
    }
  });

  student = await db.user.create({
    data: {
      email: `${PREFIX}-student@example.com`,
      password: "test-password"
    }
  });

  // Unassigned Draft
  await makeDeck();

  // Assigned Deck
  await makeDeck({
    deckAssignedToId: teacher.id
  });

  // Submitted Deck
  await makeDeck({
    deckAssignedToId: teacher.id,
    submittedAt: new Date()
  });

  // Frozen Deck with Audio assignment
  const audioDeck = await makeDeck({
    frozenAt: new Date(),
    audioAssignedToId: teacher.id
  });

  // Published Deck
  const publishedDeck = await makeDeck({
    frozenAt: new Date(),
    status: LibraryStatus.PUBLISHED
  });

  // Unreviewed Version assigned for Retiming
  await db.audio.create({
    data: {
      slug: `${PREFIX}-version-unreviewed`,
      title: "Unreviewed Version",
      librarySlug: audioDeck.slug,
      uploadedById: teacher.id,
      retimingAssignedToId: teacher.id
    }
  });

  // Reviewed and published primary Version
  const primary = await db.audio.create({
    data: {
      slug: `${PREFIX}-version-primary`,
      title: "Primary Version",
      librarySlug: publishedDeck.slug,
      uploadedById: teacher.id,
      viewedAt: new Date(),
      publishedAt: new Date()
    }
  });

  await db.library.update({
    where: { slug: publishedDeck.slug },
    data: { primaryAudioSlug: primary.slug }
  });

  // Active Subscription
  await Super.Subscriptions.grant({
    userEmail: student.email,
    courseSlug: course.slug,
    months: 12
  });

  // Expired Subscription
  await db.subscription.create({
    data: {
      userId: student.id,
      courseSlug: course.slug,
      startsAt: new Date("2020-01-01"),
      endsAt: new Date("2020-12-31")
    }
  });

  await db.inquiry.create({
    data: {
      userId: student.id,
      message: "Open Inquiry",
      status: InquiryStatus.OPEN
    }
  });

  await db.inquiry.create({
    data: {
      userId: student.id,
      message: "Closed Inquiry",
      status: InquiryStatus.CLOSED
    }
  });

  await db.image.create({
    data: {
      slug: `${PREFIX}.png`,
      title: "Test Image"
    }
  });

  await db.svg.create({
    data: {
      slug: `${PREFIX}.svg`,
      title: "Test SVG",
      body: "<svg></svg>"
    }
  });

  event = await db.events.create({
    data: {
      type: "PRODUCTION",
      name: "DeckAssigned",
      metadata: JSON.stringify({
        teacherId: teacher.id,
        deckSlug: audioDeck.slug
      })
    }
  });

  dashboard = await Super.getDashboard();
});

afterAll(async () => {
  if (!testDatabase) return;

  await db.$transaction([
    db.events.deleteMany({ where: { metadata: { contains: PREFIX } } }),

    db.library.updateMany({
      where: { slug: filter },
      data: { primaryAudioSlug: null }
    }),

    db.audio.deleteMany({ where: { slug: filter } }),
    db.library.deleteMany({ where: { slug: filter } }),

    db.inquiry.deleteMany({
      where: { user: { is: { email: filter } } }
    }),

    db.subscription.deleteMany({ where: { courseSlug: filter } }),
    db.group.deleteMany({ where: { courseSlug: filter } }),
    db.course.deleteMany({ where: { slug: filter } }),
    db.image.deleteMany({ where: { slug: filter } }),
    db.svg.deleteMany({ where: { slug: filter } }),
    db.admin.deleteMany({ where: { email: filter } }),
    db.user.deleteMany({ where: { email: filter } })
  ]);
});

describe("Super — Dashboard", () => {

  it("returns counts and recent Events", () => {
    expect(dashboard.counts).toBeDefined();
    expect(Array.isArray(dashboard.recentEvents)).toBe(true);
  });

  it("counts Courses, Groups and Students", () => {
    expect(increase("Courses")).toBe(1);
    expect(increase("Groups")).toBe(1);
    expect(increase("Students")).toBe(1);
  });

  it("distinguishes active Teachers from total Teachers", () => {
    expect(increase("Teachers")).toBe(2);
    expect(increase("ActiveTeachers")).toBe(1);
  });

  it("counts total and unassigned Draft Decks", () => {
    expect(increase("Decks")).toBe(5);
    expect(increase("UnassignedDraftDecks")).toBe(1);
  });

  it("counts assigned and submitted Decks", () => {
    expect(increase("AssignedDecks")).toBe(2);
    expect(increase("SubmittedDecks")).toBe(1);
  });

  it("counts frozen and published Decks", () => {
    expect(increase("FrozenDecks")).toBe(2);
    expect(increase("PublishedDecks")).toBe(1);
  });

  it("counts Audio and Retiming assignments", () => {
    expect(increase("AssignedAudios")).toBe(1);
    expect(increase("AssignedRetimings")).toBe(1);
  });

  it("counts Versions and distinguishes unreviewed Versions", () => {
    expect(increase("Versions")).toBe(2);
    expect(increase("UnreviewedVersions")).toBe(1);
  });

  it("counts only active Subscriptions", () => {
    expect(increase("ActiveSubscriptions")).toBe(1);
  });

  it("counts only open Inquiries", () => {
    expect(increase("OpenInquiries")).toBe(1);
  });

  it("counts Images and SVGs", () => {
    expect(increase("Images")).toBe(1);
    expect(increase("SVGs")).toBe(1);
  });

  it("returns recent Events with parsed metadata", () => {
    expect(dashboard.recentEvents.length).toBeLessThanOrEqual(10);

    const result = dashboard.recentEvents.find(e => e.id === event.id);

    expect(result).toBeDefined();
    expect(result.metadata.teacherId).toBe(teacher.id);
  });

});