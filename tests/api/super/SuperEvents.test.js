import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import db from "../../../src/lib/server/db.js";
import { Super } from "../../../src/lib/server/taleem-backend/super/Super.js";

const API = Super.Events;
const PREFIX = `test-events-${randomUUID()}`;
const testDatabase = /^file:.*[/:]test\.db(?:\?|$)/.test(process.env.DATABASE_URL ?? "");

async function record(name, metadata, createdAt = new Date()) {
  return db.events.create({
    data: {
      type: PREFIX,
      name,
      metadata: JSON.stringify(metadata),
      createdAt
    }
  });
}

beforeAll(() => {
  if (!testDatabase) throw new Error("Tests must use test.db.");
});

afterAll(async () => {
  if (!testDatabase) return;

  await db.events.deleteMany({
    where: { type: PREFIX }
  });
});

describe("Super.Events", () => {

  it("lists recorded Events", async () => {
    const event = await record("DeckAssigned", {
      deckSlug: `${PREFIX}-deck`,
      teacherId: 101
    });

    const events = await API.list({ type: PREFIX });

    expect(events.some(e => e.id === event.id)).toBe(true);
  });

  it("parses Event metadata", async () => {
    const metadata = {
      teacherId: 102,
      deckSlug: `${PREFIX}-deck`
    };

    const event = await record("DeckSubmitted", metadata);

    const events = await API.list({ type: PREFIX });
    const result = events.find(e => e.id === event.id);

    expect(result.metadata).toEqual(metadata);
  });

  it("filters Events by name", async () => {
    const event = await record("DeckAccepted", {
      deckSlug: `${PREFIX}-accepted`
    });

    const events = await API.list({
      type: PREFIX,
      name: "DeckAccepted"
    });

    expect(events.some(e => e.id === event.id)).toBe(true);
    expect(events.every(e => e.name === "DeckAccepted")).toBe(true);
  });

  it("filters Events by multiple names", async () => {
    await record("VersionUploaded", { audioSlug: `${PREFIX}-audio` });
    await record("VersionRetimed", { audioSlug: `${PREFIX}-audio` });

    const names = ["VersionUploaded", "VersionRetimed"];

    const events = await API.list({
      type: PREFIX,
      name: names
    });

    expect(events.some(e => e.name === "VersionUploaded")).toBe(true);
    expect(events.some(e => e.name === "VersionRetimed")).toBe(true);
    expect(events.every(e => names.includes(e.name))).toBe(true);
  });

  it("returns newest Events first", async () => {
    const name = `${PREFIX}-order`;

    const old = await record(name, {}, new Date("2020-01-01"));
    const recent = await record(name, {}, new Date("2021-01-01"));

    const events = await API.list({ type: PREFIX, name });

    expect(events.map(e => e.id)).toEqual([recent.id, old.id]);
  });

  it("supports limit and offset", async () => {
    const name = `${PREFIX}-pagination`;

    for (let i = 0; i < 3; i++)
      await record(name, { index: i });

    const first = await API.list({ type: PREFIX, name, limit: 2 });
    const second = await API.list({ type: PREFIX, name, limit: 2, offset: 2 });

    expect(first).toHaveLength(2);
    expect(second).toHaveLength(1);
    expect(first.map(e => e.id)).not.toContain(second[0].id);
  });

  it("filters Events by date range", async () => {
    const name = `${PREFIX}-date`;

    await record(name, {}, new Date("2020-01-01"));
    const wanted = await record(name, {}, new Date("2021-06-01"));
    await record(name, {}, new Date("2022-01-01"));

    const events = await API.list({
      type: PREFIX,
      name,
      from: "2021-01-01",
      to: "2021-12-31"
    });

    expect(events.map(e => e.id)).toEqual([wanted.id]);
  });

  it("rejects an invalid date", async () => {
    await expect(API.list({ from: "not-a-date" }))
      .rejects.toMatchObject({ status: 400 });
  });

  it("handles malformed historical metadata", async () => {
    const event = await db.events.create({
      data: {
        type: PREFIX,
        name: "MalformedEvent",
        metadata: "invalid-json"
      }
    });

    const events = await API.list({
      type: PREFIX,
      name: "MalformedEvent"
    });

    expect(events.find(e => e.id === event.id).metadata).toBeNull();
  });

  it("retrieves Events belonging to a Teacher", async () => {
    const own = await record("DeckAssigned", {
      teacherId: 201,
      deckSlug: `${PREFIX}-a`
    });

    const other = await record("DeckAssigned", {
      teacherId: 202,
      deckSlug: `${PREFIX}-b`
    });

    const events = await API.getTeacherEvents(201, { type: PREFIX });

    expect(events.map(e => e.id)).toContain(own.id);
    expect(events.map(e => e.id)).not.toContain(other.id);
  });

  it("includes reassignment Events for both Teachers", async () => {
    const event = await record("DeckReassigned", {
      fromTeacherId: 301,
      toTeacherId: 302,
      deckSlug: `${PREFIX}-reassigned`
    });

    const from = await API.getTeacherEvents(301, { type: PREFIX });
    const to = await API.getTeacherEvents(302, { type: PREFIX });

    expect(from.map(e => e.id)).toContain(event.id);
    expect(to.map(e => e.id)).toContain(event.id);
  });

  it("retrieves Events belonging to a Deck", async () => {
    const deckSlug = `${PREFIX}-direct-deck`;

    const event = await record("DeckFrozen", { deckSlug });

    const events = await API.getDeckEvents(deckSlug, { type: PREFIX });

    expect(events.map(e => e.id)).toContain(event.id);
  });

  it("includes Retiming Events associated through historical Versions", async () => {
    const deckSlug = `${PREFIX}-historical-deck`;
    const audioSlug = `${deckSlug}-1`;

    const upload = await record("VersionUploaded", {
      deckSlug, audioSlug, teacherId: 401
    });

    const retiming = await record("RetimingAssigned", {
      audioSlug, teacherId: 402
    });

    const events = await API.getDeckEvents(deckSlug, { type: PREFIX });

    expect(events.map(e => e.id)).toContain(upload.id);
    expect(events.map(e => e.id)).toContain(retiming.id);
  });

  it("includes Deck derivation Events for the source Deck", async () => {
    const sourceDeckSlug = `${PREFIX}-source-deck`;

    const event = await record("DeckCreatedFromVersion", {
      sourceDeckSlug,
      sourceAudioSlug: `${sourceDeckSlug}-1`,
      deckSlug: `${PREFIX}-derived-deck`,
      audioSlug: `${PREFIX}-derived-deck-1`
    });

    const events = await API.getDeckEvents(sourceDeckSlug, { type: PREFIX });

    expect(events.map(e => e.id)).toContain(event.id);
  });

  it("retrieves a Version's production history", async () => {
    const audioSlug = `${PREFIX}-version`;

    const uploaded = await record("VersionUploaded", { audioSlug });
    const viewed = await record("VersionViewed", { audioSlug });
    const published = await record("VersionPublished", { audioSlug });

    const events = await API.getVersionEvents(audioSlug, { type: PREFIX });
    const ids = events.map(e => e.id);

    expect(ids).toContain(uploaded.id);
    expect(ids).toContain(viewed.id);
    expect(ids).toContain(published.id);
  });

  it("includes replacement of a previous primary Version", async () => {
    const audioSlug = `${PREFIX}-previous-primary`;

    const event = await record("VersionPublished", {
      audioSlug: `${PREFIX}-new-primary`,
      previousPrimary: audioSlug
    });

    const events = await API.getVersionEvents(audioSlug, { type: PREFIX });

    expect(events.map(e => e.id)).toContain(event.id);
  });

  it("rejects invalid identifiers", async () => {
    await expect(API.getTeacherEvents(0))
      .rejects.toMatchObject({ status: 400 });

    await expect(API.getDeckEvents(""))
      .rejects.toMatchObject({ status: 400 });

    await expect(API.getVersionEvents(""))
      .rejects.toMatchObject({ status: 400 });
  });

});