import { describe, it, expect, vi } from "vitest";
import { AdminRole } from "@prisma/client";
import { api } from "../../../src/lib/server/api.js";
import { TaleemAPI } from "../../../src/lib/server/taleem-backend/TaleemAPI.js";
import { Actions, Subjects, Roles } from "../../../src/lib/server/permissions.js";
import { defineAbilitiesFor } from "../../../src/lib/server/abilities.js";

// Mock only business-method execution, preserving the actual API structure.
vi.mock("../../../src/lib/server/taleem-backend/TaleemAPI.js", async importOriginal => {
  const actual = await importOriginal();

  function wrap(object, prefix = "") {
    return Object.fromEntries(Object.entries(object).map(([key, value]) => {
      const target = prefix ? `${prefix}.${key}` : key;
      return [
        key,
        typeof value === "function"
          ? vi.fn((...args) => ({ target, args }))
          : wrap(value, target)
      ];
    }));
  }

  return { TaleemAPI: wrap(actual.TaleemAPI) };
});

const student = { user: { id: 101 }, admin: null };
const teacher = {
  user: null, admin: { id: 202, role: AdminRole.ADMIN, isActive: true }
};
const superAdmin = {
  user: null, admin: { id: 303, role: AdminRole.SUPER_ADMIN, isActive: true },
  isSuper: true
};
const anonymous = { user: null, admin: null };

const contexts = {
  public: anonymous, student, teacher, super: superAdmin, actions: anonymous
};

const rootGroups = {
  Student: { getProfile: "account" },
  Teacher: { getProfile: "account", getDashboard: "account" },
  Super: {
    getProfile: "account", getDashboard: "account",
    getTeachers: "teacher", getTeacher: "teacher",
    makeTeacher: "teacher", updateTeacher: "teacher",
    getStudents: "student", getStudent: "student"
  }
};

const expected = {};

for (const [role, branch] of Object.entries(TaleemAPI)) {
  const namespace = role.toLowerCase();

  for (const [name, value] of Object.entries(branch)) {
    if (typeof value === "function") {
      const group = rootGroups[role]?.[name];
      if (!group) throw new Error(`Unmapped root method: ${role}.${name}`);

      expected[`${namespace}.${group}.${name}`] = `${role}.${name}`;
    } else {
      const group = name[0].toLowerCase() + name.slice(1);

      for (const method of Object.keys(value))
        expected[`${namespace}.${group}.${method}`] = `${role}.${name}.${method}`;
    }
  }
}

expected["public.content.getPinned"] = "Public.Library.getPinned";
expected["student.account.me"] = "Student.getProfile";
expected["actions.player.play"] = "Public.Library.play";

const actual = Object.entries(api).flatMap(([role, groups]) =>
  Object.entries(groups).flatMap(([group, methods]) =>
    Object.keys(methods).map(method => `${role}.${group}.${method}`)
  )
);

const data = {
  studentId: 999, teacherId: 998, superId: 997,
  deckId: "deck", libraryId: "lesson", articleId: "article", mcqId: "mcq",
  audioId: "audio", imageId: "image", svgId: "svg",
  courseId: "course", groupId: 1, subscriptionId: 2, inquiryId: 3,
  fromTeacherId: 5, toTeacherId: 6,
  changes: {}, body: {}, timings: [], audio: {},
  text: "Reply", slug: "slug", tags: [], slugs: [],
  filters: { limit: 10 }, showExistingVersions: true
};

function entry(route) {
  const [role, group, method] = route.split(".");
  return api[role][group][method];
}

describe("API Registry coverage", () => {
  it("registers every TaleemAPI method without unexpected routes", () => {
    expect(actual.sort()).toEqual(Object.keys(expected).sort());
  });

  it.each(Object.entries(expected))("maps %s to %s", async (route, target) => {
    const role = route.split(".")[0];
    const registered = entry(route);

    expect(Object.values(Actions)).toContain(registered.action);
    expect(Object.values(Subjects)).toContain(registered.subject);
    expect(registered.run).toBeTypeOf("function");

    const result = await registered.run(data, contexts[role]);
    expect(result.target).toBe(target);
  });

  it("grants the intended role access to every registered method", () => {
    for (const route of actual) {
      const role = route.split(".")[0];
      const registered = entry(route);
      const ability = defineAbilitiesFor(
        contexts[role],
        role === "actions" ? Roles.PUBLIC : role
      );

      expect(
        ability.can(registered.action, registered.subject),
        route
      ).toBe(true);
    }
  });
});

describe("API argument mapping", () => {
  it("injects authenticated Student identity", async () => {
    const result = await entry("student.subscriptions.get").run(data, student);
    expect(result.args).toEqual([101, 2]);
  });

  it("injects authenticated Teacher identity", async () => {
    const result = await entry("teacher.assignedDecks.saveDeck").run(data, teacher);
    expect(result.args).toEqual([202, "deck", data.body]);
  });

  it("injects authenticated Super identity", async () => {
    const result = await entry("super.inquiries.reply").run(data, superAdmin);
    expect(result.args).toEqual([3, "Reply", 303]);
  });

  it("preserves Super's target Teacher ID", async () => {
    const result = await entry("super.teacher.assignDeck").run(data, superAdmin);
    expect(result.args).toEqual([998, "deck"]);
  });

  it("passes an authenticated Student to the Player", async () => {
    const result = await entry("public.library.play").run(data, student);
    expect(result.args).toEqual(["lesson", 101]);
  });

  it("supports anonymous Player access", async () => {
    const result = await entry("actions.player.play").run(data, anonymous);
    expect(result.args).toEqual(["lesson", null]);
  });

  it("preserves upload arguments", async () => {
    const result = await entry("teacher.versions.uploadVersion").run(data, teacher);
    expect(result.args).toEqual([202, "deck", data]);
  });

  it("preserves Version creation arguments", async () => {
    const result = await entry("teacher.assignedAudios.createVersion").run(data, teacher);
    expect(result.args).toEqual([202, "deck", data.audio, data.timings]);
  });

  it("preserves filters", async () => {
    const result = await entry("super.teacher.getVersions").run(data, superAdmin);
    expect(result.args).toEqual([998, data.filters]);
  });
});