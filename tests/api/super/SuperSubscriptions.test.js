import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import db from "../../../src/lib/server/db.js";
import { Super } from "../../../src/lib/server/taleem-backend/super/Super.js";

const API = Super.Subscriptions;
const PREFIX = `test-subscription-${randomUUID()}`;
const filter = { startsWith: PREFIX };
const testDatabase = /^file:.*[/:]test\.db(?:\?|$)/.test(process.env.DATABASE_URL ?? "");
let sequence = 0;

async function fixture() {
  const slug = `${PREFIX}-${++sequence}`;

  const course = await Super.Syllabus.createCourse({
    slug,
    title: "Test Course"
  });

  const user = await db.user.create({
    data: {
      email: `${slug}@example.com`,
      password: "test-password"
    }
  });

  return { userEmail: user.email, courseSlug: course.slug, userId: user.id };
}

beforeAll(() => {
  if (!testDatabase) throw new Error("Tests must use test.db.");
});

afterAll(async () => {
  if (!testDatabase) return;

  await db.$transaction([
    db.subscription.deleteMany({ where: { courseSlug: filter } }),
    db.course.deleteMany({ where: { slug: filter } }),
    db.user.deleteMany({ where: { email: filter } })
  ]);
});

describe("Super.Subscriptions", () => {

  it("grants a paid Subscription", async () => {
    const input = await fixture();

    const subscription = await API.grant({
      ...input, months: 12, amount: 2500
    });

    expect(subscription.userId).toBe(input.userId);
    expect(subscription.courseSlug).toBe(input.courseSlug);
    expect(subscription.amount).toBe(2500);
    expect(subscription.cancelledAt).toBeNull();
  });

  it("calculates the Subscription expiry date", async () => {
    const subscription = await API.grant({
      ...await fixture(), months: 12
    });

    const expected = new Date(subscription.startsAt);
    expected.setMonth(expected.getMonth() + 12);

    expect(subscription.endsAt).toEqual(expected);
  });

  it("allows a Subscription without a recorded amount", async () => {
    const subscription = await API.grant({
      ...await fixture(), months: 1
    });

    expect(subscription.amount).toBeNull();
  });

  it("stacks renewals after the existing expiry date", async () => {
    const input = await fixture();

    const first = await API.grant({ ...input, months: 12 });
    const second = await API.grant({ ...input, months: 12 });
    const third = await API.grant({ ...input, months: 12 });

    expect(second.startsAt).toEqual(first.endsAt);
    expect(third.startsAt).toEqual(second.endsAt);
  });

  it("grants lifetime access", async () => {
    const subscription = await API.grant({
      ...await fixture(), lifetime: true
    });

    expect(subscription.endsAt).toBeNull();
  });

  it("rejects further grants after lifetime access", async () => {
    const input = await fixture();
    await API.grant({ ...input, lifetime: true });

    await expect(API.grant({ ...input, months: 12 }))
      .rejects.toMatchObject({ status: 409 });
  });

  it("lists Subscriptions by Student email", async () => {
    const input = await fixture();
    const subscription = await API.grant({ ...input, months: 12 });

    const results = await API.list({ userEmail: input.userEmail });

    expect(results).toHaveLength(1);
    expect(results[0].id).toBe(subscription.id);
    expect(results[0].user.email).toBe(input.userEmail);
    expect(results[0].user.password).toBeUndefined();
  });

  it("lists Subscriptions by Course", async () => {
    const input = await fixture();
    await API.grant({ ...input, months: 12 });

    const results = await API.list({ courseSlug: input.courseSlug });

    expect(results).toHaveLength(1);
    expect(results[0].courseSlug).toBe(input.courseSlug);
  });

  it("identifies active and future Subscriptions", async () => {
    const input = await fixture();

    const first = await API.grant({ ...input, months: 12 });
    const second = await API.grant({ ...input, months: 12 });

    const active = await API.list({
      courseSlug: input.courseSlug,
      active: true
    });

    const inactive = await API.list({
      courseSlug: input.courseSlug,
      active: false
    });

    expect(active.map(s => s.id)).toEqual([first.id]);
    expect(inactive.map(s => s.id)).toEqual([second.id]);
  });

  it("recognizes expired Subscriptions as inactive", async () => {
    const input = await fixture();

    const subscription = await db.subscription.create({
      data: {
        userId: input.userId,
        courseSlug: input.courseSlug,
        startsAt: new Date("2020-01-01"),
        endsAt: new Date("2020-12-31")
      }
    });

    const results = await API.list({ courseSlug: input.courseSlug });

    expect(results[0].id).toBe(subscription.id);
    expect(results[0].active).toBe(false);
  });

  it("revokes access without deleting payment history", async () => {
    const input = await fixture();

    const subscription = await API.grant({
      ...input, months: 12, amount: 2500
    });

    const revoked = await API.revoke(subscription.id);

    expect(revoked.cancelledAt).toBeInstanceOf(Date);
    expect(revoked.amount).toBe(2500);

    const results = await API.list({ courseSlug: input.courseSlug });

    expect(results).toHaveLength(1);
    expect(results[0].active).toBe(false);
  });

  it("rejects duplicate revocation", async () => {
    const subscription = await API.grant({
      ...await fixture(), months: 12
    });

    await API.revoke(subscription.id);

    await expect(API.revoke(subscription.id))
      .rejects.toMatchObject({ status: 409 });
  });

  it("allows a new grant after lifetime access is revoked", async () => {
    const input = await fixture();
    const lifetime = await API.grant({ ...input, lifetime: true });

    await API.revoke(lifetime.id);

    const renewed = await API.grant({ ...input, months: 12 });

    expect(renewed.endsAt).toBeInstanceOf(Date);
    expect(renewed.cancelledAt).toBeNull();
  });

  it("rejects invalid Subscription duration", async () => {
    await expect(API.grant({
      ...await fixture(), months: 0
    })).rejects.toMatchObject({ status: 400 });
  });

  it("rejects a negative payment amount", async () => {
    await expect(API.grant({
      ...await fixture(), months: 12, amount: -100
    })).rejects.toMatchObject({ status: 400 });
  });

  it("rejects grants to nonexistent Students", async () => {
    const input = await fixture();

    await expect(API.grant({
      ...input,
      userEmail: `${PREFIX}-missing@example.com`,
      months: 12
    })).rejects.toMatchObject({ status: 404 });
  });

  it("rejects grants for nonexistent Courses", async () => {
    const input = await fixture();

    await expect(API.grant({
      ...input,
      courseSlug: `${PREFIX}-missing`,
      months: 12
    })).rejects.toMatchObject({ status: 404 });
  });

});