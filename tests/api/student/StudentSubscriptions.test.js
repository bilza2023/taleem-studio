import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import db from "../../../src/lib/server/db.js";
import {
  StudentSubscriptions, hasActiveSubscription
} from "../../../src/lib/server/taleem-backend/student/studentSubscriptions/StudentSubscriptions.js";

const prefix = `test-subscriptions-${randomUUID()}`;
const day = 86400000;
const now = Date.now();
const date = offset => new Date(now + offset * day);
let student, otherStudent, active, expired, future, cancelled, lifetime, other;

beforeAll(async () => {
  student = await db.user.create({
    data: { email: `${prefix}-one@test.com`, password: "test-password" }
  });

  otherStudent = await db.user.create({
    data: { email: `${prefix}-two@test.com`, password: "test-password" }
  });

  await db.course.create({ data: { slug: prefix, title: "Test Course" } });

  const create = data => db.subscription.create({
    data: { userId: student.id, courseSlug: prefix, amount: 2500, ...data }
  });

  active = await create({ startsAt: date(-1), endsAt: date(10) });
  expired = await create({ startsAt: date(-30), endsAt: date(-10) });
  future = await create({ startsAt: date(10), endsAt: date(40) });
  cancelled = await create({
    startsAt: date(-2), endsAt: date(20), cancelledAt: date(-1)
  });
  lifetime = await create({ startsAt: date(-5), endsAt: null });

  other = await create({
    userId: otherStudent.id, startsAt: date(-20), endsAt: date(-1)
  });
});

afterAll(async () => {
  await db.subscription.deleteMany({ where: { courseSlug: prefix } });
  await db.course.deleteMany({ where: { slug: prefix } });
  await db.user.deleteMany({ where: { email: { startsWith: prefix } } });
});

describe("StudentSubscriptions", () => {
  it("lists only the Student's own subscriptions", async () => {
    const result = await StudentSubscriptions.list(student.id);
    expect(result).toHaveLength(5);
    expect(result.every(item => item.userId === student.id)).toBe(true);
  });

  it("orders subscriptions by starting date", async () => {
    const result = await StudentSubscriptions.list(student.id);
    expect(result.map(item => item.id))
      .toEqual([future.id, active.id, cancelled.id, lifetime.id, expired.id]);
  });

  it("gets a specific subscription", async () => {
    const result = await StudentSubscriptions.get(student.id, active.id);
    expect(result.id).toBe(active.id);
    expect(result.course.title).toBe("Test Course");
  });

  it("does not expose payment amounts", async () => {
    const result = await StudentSubscriptions.get(student.id, active.id);
    expect(result).not.toHaveProperty("amount");
  });

  it("identifies active subscriptions", async () => {
    expect((await StudentSubscriptions.get(student.id, active.id)).active).toBe(true);
  });

  it("identifies expired subscriptions", async () => {
    expect((await StudentSubscriptions.get(student.id, expired.id)).active).toBe(false);
  });

  it("identifies future subscriptions", async () => {
    expect((await StudentSubscriptions.get(student.id, future.id)).active).toBe(false);
  });

  it("identifies cancelled subscriptions", async () => {
    expect((await StudentSubscriptions.get(student.id, cancelled.id)).active).toBe(false);
  });

  it("identifies lifetime subscriptions", async () => {
    expect((await StudentSubscriptions.get(student.id, lifetime.id)).active).toBe(true);
  });

  it("blocks access to another Student's subscription", async () => {
    await expect(StudentSubscriptions.get(student.id, other.id))
      .rejects.toMatchObject({ status: 404 });
  });

  it("rejects invalid subscription IDs", async () => {
    await expect(StudentSubscriptions.get(student.id, 0))
      .rejects.toMatchObject({ status: 400 });
  });

  it("rejects invalid Students", async () => {
    await expect(StudentSubscriptions.list(0))
      .rejects.toMatchObject({ status: 400 });
  });

  it("confirms active Course access", async () => {
    expect(await hasActiveSubscription(student.id, prefix)).toBe(true);
  });

  it("denies Course access when subscriptions have expired", async () => {
    expect(await hasActiveSubscription(otherStudent.id, prefix)).toBe(false);
  });

  it("denies access to an unsubscribed Course", async () => {
    expect(await hasActiveSubscription(student.id, `${prefix}-missing`)).toBe(false);
  });
});