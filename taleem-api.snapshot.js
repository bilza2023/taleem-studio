]633;E;printf '// TALEEM API SNAPSHOT\\n// Generated: %s\\n\\n' "$(date -Iseconds)";64244347-dfaa-4f0e-a1f4-afbcf4666978]633;C// TALEEM API SNAPSHOT
// Generated: 2026-12-29T04:13:30+05:00


// ========================================
// FILE: prisma/schema.prisma
// ========================================

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

/// ////////////////////////////////////////////////////////
/// ////////////////////////////////////////////////////////
/// ////////////////////////////////////////////////////////
/// ////////////////////////////////////////////////////////
/// ////////////////////////////////////////////////////////
model Course {
  slug          String         @id
  title         String
  description   String?
  sortOrder     Int            @default(0)
  thumbnail     String?
  access        CourseAccess   @default(OPEN)
  isActive      Boolean        @default(true)
  price         Int            @default(0)
  groups        Group[]
  subscriptions Subscription[]
}

model Group {
  id          Int       @id @default(autoincrement())
  courseSlug  String
  slug        String
  title       String
  sortOrder   Int       @default(0)
  thumbnail   String?
  description String?
  course      Course    @relation(fields: [courseSlug], references: [slug])
  library     Library[]

  @@unique([courseSlug, slug])
  @@index([courseSlug])
}

model Library {
  slug               String        @id
  title              String
  description        String?
  narration          String?
  thumbnail          String?
  type               ContentType
  status             LibraryStatus @default(DRAFT)
  body               String?
  courseSlug         String
  groupSlug          String
  sortOrder          Int           @default(0)
  allowCommunication Boolean       @default(true)
  meta               String?
  tags               String        @default("[]")
  createdAt          DateTime      @default(now())
  updatedAt          DateTime      @updatedAt
  group              Group         @relation(fields: [courseSlug, groupSlug], references: [courseSlug, slug])
  feedbacks          Feedback[]

  deckAssignedToId Int?
  frozenAt         DateTime?
  deckAssignedTo   Admin?    @relation("DeckAssignments", fields: [deckAssignedToId], references: [id], onDelete: Restrict)

  submittedAt          DateTime?
  audioAssignedToId    Int?
  showExistingVersions Boolean   @default(false)
  primaryAudioSlug     String?   @unique

  audioAssignedTo Admin?  @relation("AudioAssignments", fields: [audioAssignedToId], references: [id], onDelete: Restrict)
  primaryAudio    Audio?  @relation("PrimaryVersion", fields: [primaryAudioSlug], references: [slug], onDelete: Restrict)
  Versions        Audio[] @relation("DeckVersions")

  @@index([courseSlug])
  @@index([groupSlug])
  @@index([deckAssignedToId])
  @@index([audioAssignedToId])
}

model User {
  id            Int            @id @default(autoincrement())
  email         String         @unique
  password      String
  name          String?
  createdAt     DateTime       @default(now())
  inquiries     Inquiry[]
  feedbacks     Feedback[]
  subscriptions Subscription[]
}

model Admin {
  id          Int       @id @default(autoincrement())
  email       String    @unique
  password    String
  courseSlugs String    @default("[]")
  role        AdminRole @default(ADMIN)
  isActive    Boolean   @default(true)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  AssignedDecks Library[] @relation("DeckAssignments")

  AssignedAudios    Library[] @relation("AudioAssignments")
  AssignedRetimings Audio[]   @relation("RetimingAssignments")
  Versions          Audio[]   @relation("VersionUploads")
  RetimedVersions   Audio[]   @relation("VersionRetiming")
}

model Events {
  id        Int      @id @default(autoincrement())
  type      String
  name      String
  metadata  String?
  createdAt DateTime @default(now())

  @@index([type, createdAt])
  @@index([name, createdAt])
}

model Subscription {
  id          Int       @id @default(autoincrement())
  userId      Int
  courseSlug  String
  startsAt    DateTime  @default(now())
  endsAt      DateTime?
  amount      Int?
  cancelledAt DateTime?
  course      Course    @relation(fields: [courseSlug], references: [slug])
  user        User      @relation(fields: [userId], references: [id])

  @@index([userId])
  @@index([courseSlug])
}

model Svg {
  slug      String   @id
  title     String
  body      String
  tags      String   @default("[]")
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Image {
  slug      String   @id
  title     String
  tags      String   @default("[]")
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Audio {
  slug      String   @id
  title     String
  tags      String   @default("[]")
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  librarySlug          String?
  fileName             String?   @unique
  timings              String?
  uploadedById         Int?
  viewedAt             DateTime?
  remarks              String?
  publishedAt          DateTime?
  retimingAssignedToId Int?
  retimedById          Int?
  retimedAt            DateTime?

  library            Library? @relation("DeckVersions", fields: [librarySlug], references: [slug], onDelete: Restrict)
  uploadedBy         Admin?   @relation("VersionUploads", fields: [uploadedById], references: [id], onDelete: Restrict)
  retimingAssignedTo Admin?   @relation("RetimingAssignments", fields: [retimingAssignedToId], references: [id], onDelete: Restrict)
  retimedBy          Admin?   @relation("VersionRetiming", fields: [retimedById], references: [id], onDelete: Restrict)
  primaryFor         Library? @relation("PrimaryVersion")

  @@index([librarySlug])
  @@index([uploadedById, createdAt])
  @@index([retimingAssignedToId])
  @@index([retimedById])
}

model AnalyticsEvent {
  id         Int      @id @default(autoincrement())
  name       String
  userId     Int?
  role       String?
  slug       String?
  courseSlug String?
  meta       String?
  createdAt  DateTime @default(now())

  @@index([name, createdAt])
  @@index([userId, role, createdAt])
  @@index([slug])
  @@index([courseSlug, createdAt])
}

model Inquiry {
  id          Int           @id @default(autoincrement())
  userId      Int
  courseSlug  String?
  message     String
  reply       String?
  repliedBy   String?
  repliedAt   DateTime?
  replyReadAt DateTime?
  status      InquiryStatus @default(OPEN)
  tags        String        @default("[]")
  isPublic    Boolean       @default(false)
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt
  user        User          @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, createdAt])
  @@index([status, createdAt])
}

model Notification {
  id         Int                  @id @default(autoincrement())
  audience   NotificationAudience
  courseSlug String?
  userId     Int?
  title      String
  body       String?
  link       String?
  createdBy  String?
  publishAt  DateTime             @default(now())
  expiresAt  DateTime?
  createdAt  DateTime             @default(now())

  @@index([audience, publishAt])
  @@index([courseSlug, publishAt])
  @@index([userId, publishAt])
}

model Feedback {
  id                    Int      @id @default(autoincrement())
  userId                Int
  librarySlug           String
  courseSlug            String
  overallRating         Int
  understanding         Int
  visualPresentation    Int
  teachingAudio         Int
  contentDemand         String   @default("[]")
  improvementComment    String?
  missingContentComment String?
  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt

  Library Library @relation(fields: [librarySlug], references: [slug], onDelete: Cascade)
  User    User    @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, librarySlug])
  @@index([librarySlug])
  @@index([courseSlug, createdAt])
}

enum ContentType {
  ARTICLE
  PLAYER
  MCQ
}

enum LibraryStatus {
  DRAFT
  DECK_ASSIGNED
  DECK_SUBMITTED
  AUDIO_ASSIGNED
  AUDIO_SUBMITTED
  PUBLISHED
  ARCHIVED
}

enum CourseAccess {
  OPEN
  MEMBERS
  SUBSCRIPTION
}

enum AdminRole {
  ADMIN
  SUPER_ADMIN
}

enum InquiryStatus {
  OPEN
  ANSWERED
  CLOSED
}

enum NotificationAudience {
  APP
  COURSE
  USER
}


// ========================================
// FILE: src/lib/server/abilities.js
// ========================================


import { AbilityBuilder, createMongoAbility } from "@casl/ability";
import { Actions, Subjects } from "./permissions.js";

export function defineAbilitiesFor(ctx) {
  const { can, build } = new AbilityBuilder(createMongoAbility);

  // Public
  can(Actions.READ, Subjects.CONTENT);

  // Student
  if (ctx.user) {
    can(Actions.READ, Subjects.ACCOUNT);
  }

  // Teacher
  if (ctx.admin && !ctx.isSuper) {
    can(Actions.READ, Subjects.DECK);
    can(Actions.CREATE, Subjects.DECK);
    can(Actions.UPDATE, Subjects.DECK);
    can(Actions.ARCHIVE, Subjects.DECK);
  }

  // Super Admin
  if (ctx.isSuper) {
    can(Actions.MANAGE, Subjects.ACCOUNT);
    can(Actions.MANAGE, Subjects.CONTENT);
    can(Actions.MANAGE, Subjects.COURSE);
    can(Actions.MANAGE, Subjects.GROUP);
    can(Actions.MANAGE, Subjects.DECK);
    can(Actions.MANAGE, Subjects.LIBRARY);
    can(Actions.MANAGE, Subjects.AUDIO);
    can(Actions.MANAGE, Subjects.SVG);
  }

  return build();
}


// ========================================
// FILE: src/lib/server/access.js
// ========================================

// src/lib/server/access.js
// The ONLY place that knows about tokens and roles.

import { db } from "./db.js";
import { verifyToken } from "./auth.js";

export function fail(status, message) {
	const err = new Error(message);
	err.status = status;
	throw err;
}

function strip(row) {
	if (!row) return null;
	const { password, ...safe } = row;
	return safe;
}

function parseList(s) {
	try {
		const v = JSON.parse(s ?? "[]");
		return Array.isArray(v) ? v : [];
	} catch {
		return [];
	}
}

// token → student row. A token of the wrong type is rejected.
async function loadUser(token) {
	const payload = verifyToken(token);
	if (payload.type !== "user") throw new Error("not a user token");
	const user = await db.user.findUnique({ where: { id: payload.id } });
	if (!user) throw new Error("user not found");
	return user;
}

// token → active admin row.
async function loadAdmin(token) {
	const payload = verifyToken(token);
	if (payload.type !== "admin") throw new Error("not an admin token");
	const admin = await db.admin.findUnique({ where: { email: payload.email } });
	if (!admin || !admin.isActive) throw new Error("admin missing or inactive");
	return admin;
}

// Build ctx once per request. A bad token on a public method is treated as "anonymous".
export async function buildContext({ userToken, adminToken }) {
	const ctx = {
		user: null,
		admin: null,
		isSuper: false,
		adminCourses: [],
		badUserToken: false,
		badAdminToken: false
	};

	if (userToken) {
		try {
			ctx.user = strip(await loadUser(userToken));
		} catch {
			ctx.badUserToken = true;
		}
	}

	if (adminToken) {
		try {
			const admin = await loadAdmin(adminToken);
			ctx.admin = strip(admin);
			ctx.isSuper = admin.role === "SUPER_ADMIN";
			ctx.adminCourses = parseList(admin.courseSlugs);
		} catch {
			ctx.badAdminToken = true;
		}
	}

	return ctx;
}

// For handlers that need it (e.g. library.get showing drafts).
export function canTeach(ctx, courseSlug) {
	if (!ctx.admin) return false;
	if (ctx.isSuper) return true;
	return ctx.adminCourses.includes(courseSlug);
}

// Course resolvers for "teacher" methods.
export const from = {
	input: async (input) => {
		if (!input.courseSlug) fail(400, "courseSlug is required.");
		return input.courseSlug;
	},
	library: async (input) => {
		const item = await db.library.findUnique({
			where: { slug: String(input.slug ?? "") },
			select: { courseSlug: true }
		});
		if (!item) fail(404, "Item not found.");
		return item.courseSlug;
	},
	inquiry: async (input) => {
		const item = await db.inquiry.findUnique({
			where: { id: Number(input.id) || 0 },
			select: { courseSlug: true }
		});
		if (!item) fail(404, "Inquiry not found.");
		return item.courseSlug; // may be null → only super passes
	}
};

function requireStudent(ctx) {
	if (!ctx.user) fail(401, ctx.badUserToken ? "Invalid or expired login." : "Student login required.");
}

function requireAdmin(ctx) {
	if (!ctx.admin) fail(401, ctx.badAdminToken ? "Invalid or expired admin login." : "Admin login required.");
}

export async function checkAccess(entry, input, ctx) {
	switch (entry.access) {
		case "public":
			return;

		case "student":
			return requireStudent(ctx);

		case "admin":
			return requireAdmin(ctx);

		case "super":
			requireAdmin(ctx);
			if (!ctx.isSuper) fail(403, "Super admin access required.");
			return;

		case "teacher": {
			requireAdmin(ctx);
			if (ctx.isSuper) return; // decided: super passes every teacher check
			if (!entry.course) throw new Error("Contract error: teacher method has no course resolver.");
			const courseSlug = await entry.course(input);
			if (!courseSlug || !ctx.adminCourses.includes(courseSlug)) {
				fail(403, `Not authorized for course "${courseSlug ?? "none"}".`);
			}
			return;
		}

		default:
			throw new Error(`Contract error: unknown access level "${entry.access}".`);
	}
}

// ========================================
// FILE: src/lib/server/api-fake.js
// ========================================

// THE API
// Central registry of every operation exposed by Taleem.
// Each entry declares its permission requirement and handler.
// Authorization is enforced centrally by dispatcher.
// Business logic lives in modules/handlers.

import { Actions as A, Subjects as S } from "../permissions.js";

import * as user from "./modules/user.js";
import * as admin from "./modules/admin.js";
import * as course from "./modules/course.js";
import * as group from "./modules/group.js";
import * as library from "./modules/library.js";
import * as image from "./modules/image.js";
import * as audio from "./modules/audio.js";
import * as svg from "./modules/svg.js";
import * as inquiry from "./modules/inquiry.js";
import * as feedback from "./modules/feedback.js";
import * as notification from "./modules/notification.js";
import * as rating from "./modules/rating.js";
import * as hub from "./modules/hub.js";
import * as analytics from "./modules/analytics.js";
import * as subscription from "./modules/subscription.js";

export const api = {

  // ── Identity ──────────────────────────────────────
  user: {
    register:       { public: true, run: user.register },
    login:          { public: true, run: user.login },
    me:             { action: A.READ, subject: S.USER, run: user.me }
  },

  admin: {
    login:          { public: true, run: admin.login },
    me:             { action: A.READ, subject: S.ADMIN, run: admin.me },
    list:           { action: A.READ, subject: S.ADMIN, run: admin.list },
    get:            { action: A.READ, subject: S.ADMIN, run: admin.get },
    create:         { action: A.CREATE, subject: S.ADMIN, run: admin.create },
    update:         { action: A.UPDATE, subject: S.ADMIN, run: admin.update },
    delete:         { action: A.DELETE, subject: S.ADMIN, run: admin.remove },

    assignCourse:   { action: A.ASSIGN, subject: S.TEACHER_COURSE, run: admin.assignCourse },
    unassignCourse: { action: A.UNASSIGN, subject: S.TEACHER_COURSE, run: admin.unassignCourse }
  },

  // ── Academic Structure ────────────────────────────
  course: {
    list:           { public: true, run: course.list },
    get:            { public: true, run: course.get },
    create:         { action: A.CREATE, subject: S.COURSE, run: course.create },
    update:         { action: A.UPDATE, subject: S.COURSE, run: course.update },
    delete:         { action: A.DELETE, subject: S.COURSE, run: course.remove }
  },

  group: {
    list:           { public: true, run: group.list },
    get:            { public: true, run: group.get },
    create:         { action: A.CREATE, subject: S.GROUP, run: group.create },
    update:         { action: A.UPDATE, subject: S.GROUP, run: group.update },
    delete:         { action: A.DELETE, subject: S.GROUP, run: group.remove },
    reorder:        { action: A.REORDER, subject: S.GROUP, run: group.reorder }
  },

  // ── Learning Content ──────────────────────────────
  library: {
    get:            { action: A.READ, subject: S.LIBRARY, run: library.get },
    list:           { action: A.READ, subject: S.LIBRARY, run: library.list },
    studentList:    { public: true, run: library.studentList },

    create:         { action: A.CREATE, subject: S.LIBRARY, run: library.create },
    update:         { action: A.UPDATE, subject: S.LIBRARY, run: library.update },
    archive:        { action: A.ARCHIVE, subject: S.LIBRARY, run: library.archive },
    publish:        { action: A.PUBLISH, subject: S.LIBRARY, run: library.publish },
    delete:         { action: A.DELETE, subject: S.LIBRARY, run: library.remove }
  },

  // ── Global Assets ─────────────────────────────────
  image: {
    get:            { public: true, run: image.get },
    list:           { action: A.READ, subject: S.IMAGE, run: image.list },
    upload:         { action: A.CREATE, subject: S.IMAGE, run: image.upload },
    delete:         { action: A.DELETE, subject: S.IMAGE, run: image.remove }
  },

  audio: {
    get:            { public: true, run: audio.get },
    list:           { action: A.READ, subject: S.AUDIO, run: audio.list },
    upload:         { action: A.CREATE, subject: S.AUDIO, run: audio.upload },
    rename:         { action: A.RENAME, subject: S.AUDIO, run: audio.rename },
    setPrimary:     { action: A.SET_PRIMARY, subject: S.AUDIO, run: audio.setPrimary },
    archive:        { action: A.ARCHIVE, subject: S.AUDIO, run: audio.archive },
    deleteFile:     { action: A.DELETE_FILE, subject: S.AUDIO_FILE, run: audio.deleteFile },
    copyFile:       { action: A.COPY_FILE, subject: S.AUDIO_FILE, run: audio.copyFile }
  },

  svg: {
    get:            { public: true, run: svg.get },
    list:           { action: A.READ, subject: S.SVG, run: svg.list },
    create:         { action: A.CREATE, subject: S.SVG, run: svg.create },
    update:         { action: A.UPDATE, subject: S.SVG, run: svg.update },
    archive:        { action: A.ARCHIVE, subject: S.SVG, run: svg.archive },
    bulkCreate:     { action: A.BULK_CREATE, subject: S.SVG, run: svg.bulkCreate }
  },

  // ── Teacher Workflows ─────────────────────────────
  teacher: {
    assignedCourses: { action: A.READ, subject: S.TEACHER_ASSIGNMENT, run: admin.assignedCourses },
    workQueue:       { action: A.READ, subject: S.TEACHER_WORK, run: admin.workQueue }
  },

  deck: {
    assign:          { action: A.ASSIGN, subject: S.DECK, run: library.assignDeck },
    complete:        { action: A.COMPLETE, subject: S.DECK, run: library.completeDeck },
    sendBack:        { action: A.SEND_BACK, subject: S.DECK, run: library.sendBackDeck }
  },

  audioWorkflow: {
    assign:          { action: A.ASSIGN, subject: S.AUDIO_WORK, run: audio.assign },
    complete:        { action: A.COMPLETE, subject: S.AUDIO_WORK, run: audio.complete },
    sendBack:        { action: A.SEND_BACK, subject: S.AUDIO_WORK, run: audio.sendBack }
  },

  // ── Feedback & Communication ──────────────────────
  feedback: {
    create:          { action: A.CREATE, subject: S.FEEDBACK, run: feedback.create },
    mine:            { action: A.READ, subject: S.OWN_FEEDBACK, run: feedback.mine },
    list:            { action: A.READ, subject: S.FEEDBACK, run: feedback.list },
    get:             { action: A.READ, subject: S.FEEDBACK, run: feedback.get },
    reply:           { action: A.REPLY, subject: S.FEEDBACK, run: feedback.reply },
    setStatus:       { action: A.UPDATE_STATUS, subject: S.FEEDBACK, run: feedback.setStatus }
  },

  inquiry: {
    create:          { action: A.CREATE, subject: S.INQUIRY, run: inquiry.create },
    mine:            { action: A.READ, subject: S.OWN_INQUIRY, run: inquiry.mine },
    list:            { action: A.READ, subject: S.INQUIRY, run: inquiry.list },
    reply:           { action: A.REPLY, subject: S.INQUIRY, run: inquiry.reply },
    setStatus:       { action: A.UPDATE_STATUS, subject: S.INQUIRY, run: inquiry.setStatus }
  },

  notification: {
    list:            { action: A.READ, subject: S.NOTIFICATION, run: notification.list },
    create:          { action: A.CREATE, subject: S.NOTIFICATION, run: notification.create },
    delete:          { action: A.DELETE, subject: S.NOTIFICATION, run: notification.remove }
  },

  // ── Student Experience ────────────────────────────
  rating: {
    options:         { public: true, run: rating.options },
    save:            { action: A.CREATE, subject: S.RATING, run: rating.save },
    mine:            { action: A.READ, subject: S.OWN_RATING, run: rating.mine },
    summary:         { action: A.READ, subject: S.COURSE_RATING, run: rating.summary },
    list:            { action: A.READ, subject: S.COURSE_RATING, run: rating.list }
  },

  hub: {
    get:             { action: A.READ, subject: S.STUDENT_HUB, run: hub.get }
  },

  subscription: {
    mine:            { action: A.READ, subject: S.OWN_SUBSCRIPTION, run: subscription.mine },
    list:            { action: A.READ, subject: S.SUBSCRIPTION, run: subscription.list },
    grant:           { action: A.GRANT, subject: S.SUBSCRIPTION, run: subscription.grant },
    revoke:          { action: A.REVOKE, subject: S.SUBSCRIPTION, run: subscription.revoke }
  },

  // ── Analytics ─────────────────────────────────────
  analytics: {
    track:           { public: true, run: analytics.track },
    summary:         { action: A.READ, subject: S.ANALYTICS, run: analytics.summary }
  }
};

// ========================================
// FILE: src/lib/server/api.js
// ========================================

import * as content from "./models/public/content.js";
import * as account from "./models/student/account.js";
import * as player from "./models/actions/player.js";
import { Actions, Subjects } from "./permissions.js";

export const api = {
  public: { content: {
    getPinned: { action: Actions.READ, subject: Subjects.CONTENT, run: content.getPinned }
  }},
  student: { account: {
    me: { action: Actions.READ, subject: Subjects.ACCOUNT, run: account.me }
  }},
  teacher: {},
  super: {},
  actions: { player: {
    play: { action: Actions.READ, subject: Subjects.CONTENT, run: player.play }
  }}
};

// ========================================
// FILE: src/lib/server/api-old.js
// ========================================

// src/lib/server/backend/index.js
// THE API. One line per method: access level (+ course resolver) and handler.
// No logic here. Handlers live in ./handlers/*.js and have the signature run(input, ctx).

import { from } from "./access.js";

import * as user from "./modules/user.js";
import * as admin from "./modules/admin.js";
import * as course from "./modules/course.js";
import * as group from "./modules/group.js";
import * as library from "./modules/library.js";
import * as image from "./modules/image.js";
import * as audio from "./modules/audio.js";
import * as svg from "./modules/svg.js";
import * as assets from "./modules/assets.js";
import * as inquiry from "./modules/inquiry.js";
import * as notification from "./modules/notification.js";
import * as rating from "./modules/rating.js";
import * as hub from "./modules/hub.js";
import * as analytics from "./modules/analytics.js";
import * as mcqResult from "./modules/mcqResult.js";
import * as subscription from "./modules/subscription.js";

export const api = {
	// ── Identity ─────────────────────────────────────────
	user: {
		register:       { access: "public",  run: user.register },
		login:          { access: "public",  run: user.login },
		me:             { access: "student", run: user.me }
	},
	admin: {
		login:          { access: "public",  run: admin.login },
		me:             { access: "admin",   run: admin.me },
		list:           { access: "super",   run: admin.list },
		get:            { access: "super",   run: admin.get },
		create:         { access: "super",   run: admin.create },
		update:         { access: "super",   run: admin.update },
		delete:         { access: "super",   run: admin.remove },
		assignCourse:   { access: "super",   run: admin.assignCourse },
		unassignCourse: { access: "super",   run: admin.unassignCourse }
	},

	// ── Structure ────────────────────────────────────────
	course: {
		list:           { access: "public",  run: course.list },
		get:            { access: "public",  run: course.get },
		create:         { access: "super",   run: course.create },
		update:         { access: "super",   run: course.update },
		delete:         { access: "super",   run: course.remove }
	},
	group: {
		list:           { access: "public",  run: group.list },
		get:            { access: "public",  run: group.get },
		create:         { access: "super",   run: group.create },
		update:         { access: "super",   run: group.update },
		delete:         { access: "super",   run: group.remove },
		reorder:        { access: "super",   run: group.reorder }
	},

	// ── Content ──────────────────────────────────────────
	library: {
		get:            { access: "public",  run: library.get },          // drafts only if canTeach; paid rule inside
		list:           { access: "public",  run: library.list },         // filters; statuses depend on ctx
		studentList:    { access: "public",  run: library.studentList },  // published + drafts(dimmed), no archived
		create:         { access: "teacher", course: from.input,   run: library.create },
		update:         { access: "teacher", course: from.library, run: library.update },
		archive:        { access: "teacher", course: from.library, run: library.archive },
		delete:         { access: "super",   run: library.remove }
	},

	// ── Assets (global) ──────────────────────────────────
	image: {
		get:            { access: "public",  run: image.get },
		list:           { access: "public",  run: image.list },
		create:         { access: "admin",   run: image.create },
		update:         { access: "admin",   run: image.update },
		delete:         { access: "super",   run: image.remove }
	},
	audio: {
		get:            { access: "public",  run: audio.get },
		list:           { access: "public",  run: audio.list },
		create:         { access: "admin",   run: audio.create },
		update:         { access: "admin",   run: audio.update },
		delete:         { access: "super",   run: audio.remove }
	},
	svg: {
		get:            { access: "public",  run: svg.get },
		list:           { access: "public",  run: svg.list },
		create:         { access: "admin",   run: svg.create },
		update:         { access: "admin",   run: svg.update },
		delete:         { access: "super",   run: svg.remove },
		bulkCreate:     { access: "admin",   run: svg.bulkCreate }
	},
	assets: {
		list:           { access: "admin",   run: assets.list }
	},

	// ── Communication ────────────────────────────────────
	inquiry: {
		create:         { access: "student", run: inquiry.create },
		mine:           { access: "student", run: inquiry.mine },
		markRead:       { access: "student", run: inquiry.markRead },
		list:           { access: "teacher", course: from.input,   run: inquiry.list },
		get:            { access: "teacher", course: from.inquiry, run: inquiry.get },
		reply:          { access: "teacher", course: from.inquiry, run: inquiry.reply },
		setStatus:      { access: "teacher", course: from.inquiry, run: inquiry.setStatus },
		setTags:        { access: "teacher", course: from.inquiry, run: inquiry.setTags }
	},
	notification: {
		list:           { access: "super",   run: notification.list },
		create:         { access: "super",   run: notification.create },
		delete:         { access: "super",   run: notification.remove }
	},
	rating: {
		options:        { access: "public",  run: rating.options },
		save:           { access: "student", run: rating.save },
		mine:           { access: "student", run: rating.mine },
		summary:        { access: "teacher", course: from.input, run: rating.summary },
		list:           { access: "teacher", course: from.input, run: rating.list }
	},
	hub: {
		get:            { access: "student", run: hub.get }
	},

	// ── Analytics ────────────────────────────────────────
	analytics: {
		track:          { access: "public",  run: analytics.track },
		summary:        { access: "super",   run: analytics.summary }
	},
	mcqResult: {
		save:           { access: "public",  run: mcqResult.save },  // anonymous → { saved:false, reason:"login" }
		mine:           { access: "public",  run: mcqResult.mine }   // 401 inside if nobody is logged in
	},

	// ── Subscription (rules pending: canonical model) ────
	subscription: {
		mine:           { access: "student", run: subscription.mine },
		list:           { access: "super",   run: subscription.list },
		grant:          { access: "super",   run: subscription.grant },
		revoke:         { access: "super",   run: subscription.revoke }
	}
};

// ========================================
// FILE: src/lib/server/api-rolebased.js
// ========================================


// src/lib/server/backend/dummy-api.js
// TALEEM BUSINESS API
// Four user-facing interfaces.
// Methods describe business capabilities, not database tables.
// Authorization is centralized in dispatcher + CASL.

import * as user from "./modules/user.js";
import * as admin from "./modules/admin.js";
import * as course from "./modules/course.js";
import * as group from "./modules/group.js";
import * as library from "./modules/library.js";
import * as image from "./modules/image.js";
import * as audio from "./modules/audio.js";
import * as svg from "./modules/svg.js";
import * as assets from "./modules/assets.js";
import * as inquiry from "./modules/inquiry.js";
import * as notification from "./modules/notification.js";
import * as rating from "./modules/rating.js";
import * as hub from "./modules/hub.js";
import * as analytics from "./modules/analytics.js";
import * as mcqResult from "./modules/mcqResult.js";
import * as subscription from "./modules/subscription.js";

export const api = {

  // ═══════════════════════════════════════════════
  // PUBLIC — Visitors and anonymous access
  // ═══════════════════════════════════════════════
  public: {
    auth: {
      register: user.register,
      login: user.login,
      adminLogin: admin.login
    },
    courses: {
      list: course.list,
      get: course.get
    },
    groups: {
      list: group.list,
      get: group.get
    },
    content: {
      getLesson: library.get,
      getLessons: library.list,
      getStudentLessons: library.studentList
    },
    assets: {
      getImage: image.get,
      listImages: image.list,
      getAudio: audio.get,
      listAudio: audio.list,
      getSvg: svg.get,
      listSvg: svg.list
    },
    ratings: {
      options: rating.options
    },
    analytics: {
      track: analytics.track
    },
    mcqResults: {
      save: mcqResult.save,
      mine: mcqResult.mine
    }
  },

  // ═══════════════════════════════════════════════
  // STUDENT — Learning experience
  // ═══════════════════════════════════════════════
  student: {
    account: {
      me: user.me
    },
    inquiries: {
      create: inquiry.create,
      mine: inquiry.mine,
      markRead: inquiry.markRead
    },
    ratings: {
      save: rating.save,
      mine: rating.mine
    },
    hub: {
      get: hub.get
    },
    subscriptions: {
      mine: subscription.mine
    }
  },

  // ═══════════════════════════════════════════════
  // TEACHER — Teaching and production
  // ═══════════════════════════════════════════════
  teacher: {
    account: {
      me: admin.me
    },
    content: {
      createLesson: library.create,
      updateLesson: library.update
    },
    actions: {
      archiveDeck: library.archive
    },
    inquiries: {
      list: inquiry.list,
      get: inquiry.get,
      reply: inquiry.reply,
      setStatus: inquiry.setStatus,
      setTags: inquiry.setTags
    },
    ratings: {
      summary: rating.summary,
      list: rating.list
    }
  },

  // ═══════════════════════════════════════════════
  // SUPER — Administration and control
  // ═══════════════════════════════════════════════
  super: {
    teachers: {
      list: admin.list,
      get: admin.get,
      create: admin.create,
      update: admin.update,
      delete: admin.remove,
      assignCourse: admin.assignCourse,
      unassignCourse: admin.unassignCourse
    },
    courses: {
      create: course.create,
      update: course.update,
      delete: course.remove
    },
    groups: {
      create: group.create,
      update: group.update,
      delete: group.remove,
      reorder: group.reorder
    },
    actions: {
      deleteDeck: library.remove
    },
    notifications: {
      list: notification.list,
      create: notification.create,
      delete: notification.remove
    },
    analytics: {
      summary: analytics.summary
    },
    subscriptions: {
      list: subscription.list,
      grant: subscription.grant,
      revoke: subscription.revoke
    }
  },

  // ═══════════════════════════════════════════════
  // LOST AND FOUND — Legacy methods needing a decision
  // ═══════════════════════════════════════════════
  lostAndFound: {

    // Old access level was "admin".
    // We have not yet decided whether these belong to
    // Super or Teacher in the new model.
    adminAssets: {
      createImage: image.create,
      updateImage: image.update,
      createAudio: audio.create,
      updateAudio: audio.update,
      createSvg: svg.create,
      updateSvg: svg.update,
      bulkCreateSvg: svg.bulkCreate,
      listAssets: assets.list
    }
  }
};


// ========================================
// FILE: src/lib/server/auth.js
// ========================================

// src/lib/server/auth.js
// Passwords + login tokens. Payload shapes and secret match the old kernel exactly,
// so tokens already in localStorage stay valid.

import "dotenv/config"; // loads .env into process.env (same as the old Config.js did)
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

const secret = process.env.JWT_SECRET;
if (!secret) throw new Error("auth.js: JWT_SECRET is not set (check .env).");

// ── tokens ───────────────────────────────────────────────
export const signToken = (payload) => jwt.sign(payload, secret, { expiresIn: "180d" });
export const verifyToken = (token) => jwt.verify(token, secret); // throws if invalid

export const makeAdminToken = (admin) => signToken({ email: admin.email, type: "admin" });
export const makeUserToken = (user) => signToken({ id: user.id, type: "user" });

// ── passwords ────────────────────────────────────────────
export const hashPassword = (plain) => bcrypt.hash(plain, 10);
export const checkPassword = (plain, hash) => bcrypt.compare(plain, hash);

// ========================================
// FILE: src/lib/server/db.js
// ========================================


import "dotenv/config";
import { PrismaClient } from "@prisma/client";

// Reuse Prisma client during Vite hot reload.
const g = globalThis;
export const db = g.__taleemDb ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") g.__taleemDb = db;
export default db;


// ========================================
// FILE: src/lib/server/dispatcher.js
// ========================================


import { api } from "./api.js";
import { buildContext, fail } from "./access.js";
import { defineAbilitiesFor } from "./abilities.js";

export async function request({ module, method, data, userToken = null, adminToken = null }) {
  if (typeof module !== "string" || typeof method !== "string") {
    fail(400, "Module and method are required.");
  }

  const parts = module.split(".");
  if (parts.length !== 2) fail(400, "Module must be role.group.");

  const [role, group] = parts;
  const feature = api[role]?.[group];

  if (!feature) fail(404, `Unknown API: ${module}`);
  const entry = feature[method];

  if (!entry) fail(404, `Method not implemented: ${module}.${method}`);

  const input = data ?? {};
  if (typeof input !== "object" || Array.isArray(input)) {
    fail(400, "Input must be an object.");
  }

  const ctx = await buildContext({ userToken, adminToken });
  const ability = defineAbilitiesFor(ctx);

  if (!ability.can(entry.action, entry.subject)) {
    fail(403, "Permission denied.");
  }

  return entry.run(input, ctx);
}


// ========================================
// FILE: src/lib/server/files/assetFiles.js
// ========================================

// src/lib/server/files/assetFiles.js
// Files on disk for images / audio, and serving svg rows as files.

import { mkdir, writeFile, access, unlink, readFile } from "node:fs/promises";
import path from "node:path";
import { config } from "$lib/config.js";
import { db } from "../db.js";
import { fail } from "../access.js";

export const IMAGE_DIR = config.imageDir;
export const AUDIO_DIR = path.join(config.contentDir, "audio");

const MIME = {
	".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
	".gif": "image/gif", ".svg": "image/svg+xml",
	".mp3": "audio/mpeg", ".wav": "audio/wav", ".opus": "audio/ogg", ".ogg": "audio/ogg"
};

const UPLOAD = {
	image: { dir: IMAGE_DIR, ok: (t) => ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(t) },
	audio: { dir: AUDIO_DIR, ok: (t) => t.startsWith("audio/") }
};

// save an uploaded File; returns the filename (= the asset slug). 400 bad type, 409 exists.
export async function saveUpload(type, file) {
	const cfg = UPLOAD[type];
	if (!cfg) fail(400, `Unknown upload type: ${type}`);
	if (!(file instanceof File)) fail(400, `${type} file is required.`);
	if (!cfg.ok(file.type)) fail(400, `Unsupported ${type} type: ${file.type || "unknown"}`);

	const filename = path.basename(file.name || "");
	if (!filename) fail(400, "Invalid filename.");

	const filePath = path.join(cfg.dir, filename);
	try {
		await access(filePath);
		fail(409, `File already exists: ${filename}`);
	} catch (err) {
		if (err.status) throw err;          // our 409
		if (err.code !== "ENOENT") throw err; // real disk error
	}

	await mkdir(cfg.dir, { recursive: true });
	await writeFile(filePath, Buffer.from(await file.arrayBuffer()));
	return filename;
}

// delete a file; a missing file is not an error
async function removeFile(dir, slug) {
	try {
		await unlink(path.join(dir, path.basename(slug)));
	} catch (err) {
		if (err.code !== "ENOENT") throw err;
	}
}
export const deleteImageFile = (slug) => removeFile(IMAGE_DIR, slug);
export const deleteAudioFile = (slug) => removeFile(AUDIO_DIR, slug);
export const deleteUploaded = (type, slug) => removeFile(UPLOAD[type].dir, slug);

// serve /content/<path> → { data, contentType }. 403 on ../ escapes, 404 when missing.
export async function serveAsset(relativePath) {
	if (!relativePath) fail(404, "Asset path required.");
	const ext = path.extname(relativePath).toLowerCase();

	if (ext === ".svg") {
		const file = path.basename(relativePath);         // keeps .svg — the slug rule
		const row =
			(await db.svg.findUnique({ where: { slug: file } })) ??
			(await db.svg.findUnique({ where: { slug: file.replace(/\.svg$/i, "") } })); // old rows saved without .svg
		if (!row) fail(404, `SVG not found: ${file}`);
		return { data: row.body, contentType: "image/svg+xml" };
	}

	const root = path.resolve(config.contentDir);
	const filePath = path.resolve(root, relativePath);
	if (!filePath.startsWith(root + path.sep)) fail(403, "Forbidden.");

	try {
		return { data: await readFile(filePath), contentType: MIME[ext] || "application/octet-stream" };
	} catch (err) {
		if (err.code === "ENOENT") fail(404, "Asset not found.");
		throw err;
	}
}

// ========================================
// FILE: src/lib/server/files/audioFiles.js
// ========================================

// src/lib/server/audioFiles.js
// Plain Node helpers for publishing audio (no DB, no $lib imports).
// Filters are read from scripts/process.sh — the one place they live.

import { execFileSync } from "child_process";
import {
	readFileSync, existsSync, mkdirSync, renameSync,
	copyFileSync, unlinkSync, statSync
} from "fs";
import { join } from "path";
import { homedir } from "os";

export const ROOT = process.cwd(); // project root (dev and node build)
export const AUDIO_DIR = join(ROOT, "content", "audio");
export const ARCHIVE_DIR = join(homedir(), "00--TALEEM", "audio", "archieve");
const PROCESS_SH = join(ROOT, "scripts", "process.sh");

export function readFilters() {
	const text = readFileSync(PROCESS_SH, "utf-8");
	const m = text.match(/^FILTERS="([^"]+)"/m);
	if (!m) throw new Error(`No FILTERS="…" line found in ${PROCESS_SH}`);
	return m[1];
}

// src (any audio) → out (.opus). Temp file first: a failed run never leaves a broken .opus
export function encodeOpus(src, out, filters = readFilters()) {
	mkdirSync(AUDIO_DIR, { recursive: true });
	const tmp = `${out}.tmp`;
	try {
		execFileSync("ffmpeg", [
			"-loglevel", "error", "-y",
			"-i", src,
			"-af", filters,
			"-ar", "48000", "-ac", "1",
			"-c:a", "libopus", "-b:a", "32k",
			"-f", "opus", tmp
		], { stdio: ["ignore", "ignore", "pipe"] });
	} catch (err) {
		if (existsSync(tmp)) unlinkSync(tmp);
		const msg = err.stderr?.toString().trim() || err.message;
		throw new Error(`ffmpeg failed: ${msg}`);
	}
	renameSync(tmp, out);
}

function moveFile(from, to) {
	try {
		renameSync(from, to);
	} catch (err) {
		if (err.code !== "EXDEV") throw err; // different disk → copy + delete
		copyFileSync(from, to);
		unlinkSync(from);
	}
}

// Keep the raw recording: ARCHIVE_DIR/<slug>.webm (timestamped if taken)
export function archiveRaw(file, slug, ext = "webm") {
	mkdirSync(ARCHIVE_DIR, { recursive: true });
	let dest = join(ARCHIVE_DIR, `${slug}.${ext}`);
	if (existsSync(dest)) {
		const stamp = new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
		dest = join(ARCHIVE_DIR, `${slug}_${stamp}.${ext}`);
	}
	moveFile(file, dest);
	return dest;
}

export function fileSizeMb(file) {
	return Number((statSync(file).size / 1024 / 1024).toFixed(2));
}
// Keep a copy of a file before it is replaced: ARCHIVE_DIR/<slug>_<stamp>.<ext>
export function archiveCopy(file, slug, ext = "opus") {
	mkdirSync(ARCHIVE_DIR, { recursive: true });
	const stamp = new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
	const dest = join(ARCHIVE_DIR, `${slug}_${stamp}.${ext}`);
	copyFileSync(file, dest);
	return dest;
}

// ========================================
// FILE: src/lib/server/http.js
// ========================================

// /home/bilal-tariq/00--TALEEM/taleem/src/lib/server/http.js
// For SvelteKit routes that can't go through the dispatcher (file uploads, file serving).
// Same tokens, same access rules, same error shape as the dispatcher.

import { json } from "@sveltejs/kit";
import { buildContext, checkAccess } from "./access.js";

// both header styles: new (send) and old Bearer (pages using their own fetch)
export function tokensFrom(request) {
	const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || null;
	return {
		userToken: request.headers.get("x-user-token"),
		adminToken: request.headers.get("x-admin-token") ?? bearer
	};
}

// throws with err.status if not allowed; returns ctx
export async function guard(request, rule, input = {}) {
	const ctx = await buildContext(tokensFrom(request));
	await checkAccess(rule, input, ctx);
	return ctx;
}

// expected errors keep their status; anything else is a logged 500 with no internals leaked
export function errorResponse(err) {
	if (err?.status) return json({ error: err.message }, { status: err.status });
	console.error("[server]", err);
	return json({ error: "Server error." }, { status: 500 });
}

// ========================================
// FILE: src/lib/server/models/actions/player.js
// ========================================

import { db } from "../../db.js";
import { fail, canTeach } from "../../access.js";
import { shape } from "../../system/index.js";
import { hasActiveSubscription } from "../../modules/subscription.js";
import { trackEvent } from "../../modules/analytics.js";

const SAMPLE_TAG = "pinned";

function str(v) {
  return typeof v === "string" ? v.trim() : "";
}

function parseList(value) {
  try {
    const parsed = JSON.parse(value ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function canOpen(userId, courseSlug) {
  const course = await db.course.findUnique({
    where: { slug: courseSlug },
    select: { access: true }
  });

  if (!course) return false;
  if (course.access === "OPEN") return true;
  if (!userId) return false;
  if (course.access === "MEMBERS") return true;
  if (course.access === "SUBSCRIPTION") {
    return hasActiveSubscription(userId, courseSlug);
  }

  return false;
}

// Application action: open a lesson in the universal player.
export async function play(input, ctx) {
  const slug = str(input.slug);
  if (!slug) fail(400, "slug is required.");

  const item = await db.library.findUnique({ where: { slug } });
  if (!item) fail(404, "Item not found.");

  const isTeacher = canTeach(ctx, item.courseSlug);

  if (!isTeacher) {
    if (item.status !== "PUBLISHED") fail(404, "Item not found.");

    const isSample = parseList(item.tags).includes(SAMPLE_TAG);

    if (!isSample && !(await canOpen(ctx.user?.id ?? null, item.courseSlug))) {
      if (!ctx.user) fail(401, "Please log in to open this lesson.");
      fail(403, "A subscription is required for this course.");
    }
  }

  // Internal analytics: only successful lesson openings are recorded.
  try {
    await trackEvent("lesson.open", {
      slug,
      courseSlug: item.courseSlug,
      role: ctx.admin ? "admin" : "user",
      userId: ctx.admin?.id ?? ctx.user?.id ?? null
    });
  } catch (error) {
    console.error("[player] Analytics failed:", error);
  }

  return shape(item);
}

// ========================================
// FILE: src/lib/server/models/public/analytics.js
// ========================================



// ========================================
// FILE: src/lib/server/models/public/assets.js
// ========================================



// ========================================
// FILE: src/lib/server/models/public/content.js
// ========================================

import { db } from "../../db.js";
import { shape } from "../../system";


const LIST_SELECT = {
  slug: true, title: true, description: true, thumbnail: true,
  type: true, status: true, courseSlug: true, groupSlug: true,
  sortOrder: true, allowCommunication: true, createdAt: true,
  updatedAt: true, tags: true
};


// Public: pinned lessons from the public blog course only.
export async function getPinned() {
  const items = await db.library.findMany({
    where: {
      status: "PUBLISHED",
      courseSlug: "blog",
      tags: { contains: '"pinned"' }
    },
    select: LIST_SELECT,
    orderBy: { sortOrder: "asc" }
  });

  return items.map(shape);
}

// ========================================
// FILE: src/lib/server/models/public/courses.js
// ========================================



// ========================================
// FILE: src/lib/server/models/public/groups.js
// ========================================



// ========================================
// FILE: src/lib/server/models/public/index.js
// ========================================



// ========================================
// FILE: src/lib/server/models/public/mcqResults.js
// ========================================



// ========================================
// FILE: src/lib/server/models/student/account.js
// ========================================



// src/lib/server/models/student/account.js
// Student account and identity operations.

import { db } from "../../db.js";
import { fail,hashPassword, checkPassword, makeUserToken } from "../../system";


function clean(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}

function str(v) {
  return typeof v === "string" ? v.trim() : "";
}

// Register student
export async function register(input) {
  const email = str(input.email);
  const password = typeof input.password === "string" ? input.password : "";
  const name = str(input.name) || null;

  if (!email || !email.includes("@")) fail(400, "A valid email is required.");
  if (password.length < 6) fail(400, "Password must be at least 6 characters.");

  try {
    const user = await db.user.create({
      data: { email, password: await hashPassword(password), name }
    });
    return clean(user);
  } catch (err) {
    if (err.code === "P2002") fail(409, "This email is already registered.");
    throw err;
  }
}

// Student login
export async function login(input) {
  const email = str(input.email);
  const password = typeof input.password === "string" ? input.password : "";

  if (!email || !password) fail(400, "Email and password are required.");

  const user = await db.user.findUnique({ where: { email } });
  const ok = user ? await checkPassword(password, user.password) : false;

  if (!ok) fail(401, "Invalid email or password.");

  return makeUserToken(user);
}

// Current student account
export async function me(input, ctx) {
  return ctx.user;
}


// ========================================
// FILE: src/lib/server/models/student/feedback.js
// ========================================



// ========================================
// FILE: src/lib/server/models/student/hub.js
// ========================================



// ========================================
// FILE: src/lib/server/models/student/index.js
// ========================================

import * as account from "./account.js";
import * as inquiries from "./inquiries.js";
import * as feedback from "./feedback.js";
import * as hub from "./hub.js";
import * as subscriptions from "./subscriptions.js";

export const student = {
  account,
  inquiries,
  feedback,
  hub,
  subscriptions
};

// ========================================
// FILE: src/lib/server/models/student/inquiries.js
// ========================================



// ========================================
// FILE: src/lib/server/models/student/subscriptions.js
// ========================================



// ========================================
// FILE: src/lib/server/modules/admin.js
// ========================================


// src/lib/server/modules/admin.js
// Admin identity + admin management (super access enforced in api.js).
// SUPER_ADMIN is provisioned and removed manually only.

import { db } from "../db.js";
import { fail } from "../access.js";
import { hashPassword, checkPassword, makeAdminToken } from "../auth.js";

function str(v) {
	return typeof v === "string" ? v.trim() : "";
}

function parseList(s) {
	try {
		const v = JSON.parse(s ?? "[]");
		return Array.isArray(v) ? v : [];
	} catch {
		return [];
	}
}

// DB row → API shape: no password, courseSlugs as a real array
function shape(admin) {
	if (!admin) return null;
	const { password, ...safe } = admin;
	return { ...safe, courseSlugs: parseList(safe.courseSlugs) };
}

function slugList(v) {
	if (v === undefined) return undefined;
	if (!Array.isArray(v) || !v.every((s) => typeof s === "string" && s.trim())) {
		fail(400, "courseSlugs must be an array of course slugs.");
	}
	return JSON.stringify([...new Set(v.map((s) => s.trim()))]);
}

async function mustExist(email) {
	const admin = await db.admin.findUnique({ where: { email } });
	if (!admin) fail(404, `Admin "${email}" not found.`);
	return admin;
}

// ── Identity ──────────────────────────────────────────────

// public — { email, password } → token
export async function login(input) {
	const email = str(input.email);
	const password = typeof input.password === "string" ? input.password : "";
	if (!email || !password) fail(400, "Email and password are required.");

	const admin = await db.admin.findUnique({ where: { email } });
	const ok = admin && admin.isActive ? await checkPassword(password, admin.password) : false;

	if (!ok) fail(401, "Invalid email or password.");

	return makeAdminToken(admin);
}

// admin — {} → { email, courseSlugs[], role, isSuper, ... }
export async function me(input, ctx) {
	return { ...shape(ctx.admin), isSuper: ctx.isSuper };
}

// ── Admin management (super access enforced by API) ───────

// { isActive? } → admins
export async function list(input) {
	const where = {};
	if (typeof input.isActive === "boolean") where.isActive = input.isActive;
	return (await db.admin.findMany({ where })).map(shape);
}

// { email } → admin
export async function get(input) {
	return shape(await mustExist(str(input.email)));
}

// { email, password, courseSlugs? } → ADMIN
export async function create(input) {
	const email = str(input.email);
	const password = typeof input.password === "string" ? input.password : "";

	if (!email || !email.includes("@")) fail(400, "A valid email is required.");
	if (password.length < 6) fail(400, "Password must be at least 6 characters.");

	if (input.role === "SUPER_ADMIN") {
		fail(403, "SUPER_ADMIN accounts must be provisioned manually.");
	}
	if (input.role !== undefined && input.role !== "ADMIN") {
		fail(400, "role must be ADMIN.");
	}

	try {
		return shape(await db.admin.create({
			data: {
				email,
				password: await hashPassword(password),
				role: "ADMIN",
				courseSlugs: slugList(input.courseSlugs) ?? "[]"
			}
		}));
	} catch (err) {
		if (err.code === "P2002") fail(409, "This email is already an admin.");
		throw err;
	}
}

// { email, changes: { password?, courseSlugs?, role?, isActive? } } → admin
export async function update(input, ctx) {
	const email = str(input.email);
	const changes = input.changes ?? {};
	const existing = await mustExist(email);

	const data = {};

	if (changes.password !== undefined) {
		if (typeof changes.password !== "string" || changes.password.length < 6) {
			fail(400, "Password must be at least 6 characters.");
		}
		data.password = await hashPassword(changes.password);
	}

	if (changes.courseSlugs !== undefined) {
		data.courseSlugs = slugList(changes.courseSlugs);
	}

	if (changes.role !== undefined) {
		if (changes.role === "SUPER_ADMIN") {
			fail(403, "SUPER_ADMIN accounts must be provisioned manually.");
		}
		if (changes.role !== "ADMIN") {
			fail(400, "role must be ADMIN.");
		}
		if (existing.role === "SUPER_ADMIN") {
			fail(403, "SUPER_ADMIN accounts cannot be modified through admin management.");
		}
		data.role = "ADMIN";
	}

	if (changes.isActive !== undefined) data.isActive = !!changes.isActive;

	if (!Object.keys(data).length) fail(400, "Nothing to update.");

	// A super admin cannot deactivate their own account.
	if (email === ctx.admin.email && data.isActive === false) {
		fail(400, "You cannot deactivate your own account.");
	}

	return shape(await db.admin.update({ where: { email }, data }));
}

// { email } → ok
export async function remove(input, ctx) {
	const email = str(input.email);

	if (email === ctx.admin.email) {
		fail(400, "You cannot delete your own account.");
	}

	const existing = await mustExist(email);

	if (existing.role === "SUPER_ADMIN") {
		fail(403, "SUPER_ADMIN accounts must be removed manually.");
	}

	await db.admin.delete({ where: { email } });
	return { ok: true };
}

// { email, courseSlug } → admin
export async function assignCourse(input) {
	const email = str(input.email);
	const courseSlug = str(input.courseSlug);
	if (!courseSlug) fail(400, "courseSlug is required.");

	const admin = await mustExist(email);

	if (!(await db.course.findUnique({ where: { slug: courseSlug } }))) {
		fail(404, `Course "${courseSlug}" not found.`);
	}

	const list = parseList(admin.courseSlugs);
	if (!list.includes(courseSlug)) list.push(courseSlug);

	return shape(await db.admin.update({
		where: { email },
		data: { courseSlugs: JSON.stringify(list) }
	}));
}

// { email, courseSlug } → admin
export async function unassignCourse(input) {
	const email = str(input.email);
	const courseSlug = str(input.courseSlug);
	if (!courseSlug) fail(400, "courseSlug is required.");

	const admin = await mustExist(email);
	const list = parseList(admin.courseSlugs).filter((s) => s !== courseSlug);

	return shape(await db.admin.update({
		where: { email },
		data: { courseSlugs: JSON.stringify(list) }
	}));
}


// ========================================
// FILE: src/lib/server/modules/analytics.js
// ========================================

// src/lib/server/modules/analytics.js

import { db } from "../db.js";
import { fail } from "../access.js";

// only these names may come from the browser
const CLIENT_EVENTS = ["lesson.open", "lesson.complete"];

// ── data: event writers (used by library, hub, mcqResult) ──

// awaited, throws — when the caller must know it was saved
export async function recordEvent(name, { userId = null, role = null, slug = null, courseSlug = null, meta = null } = {}) {
	if (!name) throw new Error("recordEvent: name is required");
	return db.analyticsEvent.create({
		data: { name, userId, role, slug, courseSlug, meta: meta ? JSON.stringify(meta) : null }
	});
}

// fire-and-forget — never throws, callers don't await
export function trackEvent(name, opts = {}) {
	return recordEvent(name, opts).catch((err) => {
		console.error(`trackEvent: '${name}' failed —`, err.message);
		return null;
	});
}

// who is acting — from ctx, never the body.
// admin wins when both are logged in, so admin browsing never inflates student numbers.
export function actor(ctx) {
	if (ctx.admin) return { userId: ctx.admin.id, role: "admin" };
	if (ctx.user) return { userId: ctx.user.id, role: "student" };
	return { userId: null, role: null };
}

// ── api ───────────────────────────────────────────────────

// public — { name, slug, meta? } → { ok: true }
export async function track(input, ctx) {
	const { name, slug, meta = null } = input;
	if (!CLIENT_EVENTS.includes(name)) fail(400, `Invalid analytics event: ${name}`);

	const lesson = await db.library.findUnique({
		where: { slug: String(slug ?? "") },
		select: { slug: true, courseSlug: true }
	});
	if (!lesson) fail(404, `Library item "${slug}" not found.`);

	trackEvent(name, { ...actor(ctx), slug: lesson.slug, courseSlug: lesson.courseSlug, meta }); // not awaited
	return { ok: true };
}

// super — { days? } (0 / missing = all time) → report; every course listed, even with no activity
export async function summary(input) {
	const days = Number(input.days) || 0;
	const since = days ? new Date(Date.now() - days * 86400000) : null;

	const where = { name: "lesson.open", ...(since ? { createdAt: { gte: since } } : {}) };

	const [rows, courses, items] = await Promise.all([
		db.analyticsEvent.groupBy({ by: ["courseSlug", "slug", "role", "userId"], where, _count: { _all: true } }),
		db.course.findMany({ orderBy: [{ sortOrder: "asc" }, { slug: "asc" }] }),
		db.library.findMany({ select: { slug: true, title: true } })
	]);

	const blank = () => ({ total: 0, student: 0, admin: 0, anonymous: 0 });
	const add = (opens, role, n) => {
		opens[role ?? "anonymous"] += n;
		opens.total += n;
	};

	const totals = { opens: blank(), students: new Set() };
	const stats = new Map();

	for (const r of rows) {
		const n = r._count._all;
		if (!stats.has(r.courseSlug)) {
			stats.set(r.courseSlug, { opens: blank(), students: new Set(), lessons: new Map() });
		}
		const c = stats.get(r.courseSlug);
		if (!c.lessons.has(r.slug)) c.lessons.set(r.slug, { slug: r.slug, opens: blank(), students: new Set() });
		const l = c.lessons.get(r.slug);

		add(totals.opens, r.role, n);
		add(c.opens, r.role, n);
		add(l.opens, r.role, n);

		if (r.role === "student" && r.userId != null) {
			totals.students.add(r.userId);
			c.students.add(r.userId);
			l.students.add(r.userId);
		}
	}

	const lessonTitle = new Map(items.map((i) => [i.slug, i.title]));

	// every course appears, even with zero activity
	const out = courses.map((course) => {
		const c = stats.get(course.slug);
		return {
			courseSlug: course.slug,
			title: course.title ?? course.slug,
			opens: c ? c.opens : blank(),
			uniqueStudents: c ? c.students.size : 0,
			lessons: c
				? [...c.lessons.values()]
						.map((l) => ({ slug: l.slug, title: lessonTitle.get(l.slug) ?? l.slug, opens: l.opens, uniqueStudents: l.students.size }))
						.sort((a, b) => b.opens.total - a.opens.total)
				: []
		};
	});

	return { totals: { opens: totals.opens, uniqueStudents: totals.students.size }, courses: out };
}

// ========================================
// FILE: src/lib/server/modules/_asset.js
// ========================================

// src/lib/server/modules/_asset.js
// One implementation for the three global asset tables (image / audio / svg).
// Read public, create/update any admin, delete super (api.js).

import { db } from "../db.js";
import { fail } from "../access.js";

export function str(v) {
	return typeof v === "string" ? v.trim() : "";
}

function parseList(s) {
	try {
		const v = JSON.parse(s ?? "[]");
		return Array.isArray(v) ? v : [];
	} catch {
		return [];
	}
}

function tagList(v) {
	if (!Array.isArray(v) || !v.every((t) => typeof t === "string" && t.trim())) {
		fail(400, "tags must be an array of strings.");
	}
	return JSON.stringify([...new Set(v.map((t) => t.trim()))]);
}

export const shape = (row) => (row ? { ...row, tags: parseList(row.tags) } : null);

// model: "image" | "audio" | "svg"
// hasBody: svg stores markup in `body`; slugRule validates the slug on create; onRemove deletes the file on disk
export function makeAssetHandlers(model, { hasBody = false, slugRule = null, onRemove = null } = {}) {
	const table = db[model];

	async function mustExist(slug) {
		const row = await table.findUnique({ where: { slug } });
		if (!row) fail(404, `${model} "${slug}" not found.`);
		return row;
	}

	function fields(src) {
		const data = {};
		if (src.title !== undefined) {
			if (!str(src.title)) fail(400, "title cannot be empty.");
			data.title = str(src.title);
		}
		if (src.tags !== undefined) data.tags = tagList(src.tags);
		if (hasBody && src.body !== undefined) {
			if (typeof src.body !== "string") fail(400, "body must be text.");
			data.body = src.body;
		}
		return data;
	}

	return {
		// public — { slug } → asset
		async get(input) {
			return shape(await mustExist(str(input.slug)));
		},

		// public — { search?, page?, pageSize?, full? } → { items, total, page, pageSize, pages }
		// svg body is left out unless full: true (lists can be large)
		async list(input) {
			const search = str(input.search);
			const where = search
				? { OR: [{ slug: { contains: search } }, { title: { contains: search } }] }
				: {};
			const size = Math.min(Math.max(Number(input.pageSize) || 50, 1), 200);
			const page = Math.max(Number(input.page) || 1, 1);

			const LIGHT = { slug: true, title: true, tags: true, createdAt: true, updatedAt: true };
			const select = hasBody && !input.full ? { select: LIGHT } : {};

			const [rows, total] = await Promise.all([
				table.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * size, take: size, ...select }),
				table.count({ where })
			]);

			return { items: rows.map(shape), total, page, pageSize: size, pages: Math.max(1, Math.ceil(total / size)) };
		},

		// admin — { slug, title?, tags?, body? } → asset
		async create(input) {
			const slug = str(input.slug);
			if (!slug) fail(400, "slug is required.");
			if (slugRule) slugRule(slug);

			const data = { slug, title: str(input.title) || slug, ...fields(input) };
			if (hasBody && data.body === undefined) data.body = ""; // svg.body is required in the schema

			try {
				return shape(await table.create({ data }));
			} catch (err) {
				if (err.code === "P2002") fail(409, `${model} "${slug}" already exists.`);
				throw err;
			}
		},

		// admin — { slug, changes } → asset
		async update(input) {
			const slug = str(input.slug);
			await mustExist(slug);
			const data = fields(input.changes ?? {});
			if (!Object.keys(data).length) fail(400, "Nothing to update.");
			return shape(await table.update({ where: { slug }, data }));
		},

		// super — { slug } → ok. Row first: a failed file delete leaves only a harmless orphan file.
		async remove(input) {
			const slug = str(input.slug);
			await mustExist(slug);
			await table.delete({ where: { slug } });
			if (onRemove) await onRemove(slug);
			return { ok: true };
		}
	};
}

// ========================================
// FILE: src/lib/server/modules/assets.js
// ========================================

// src/lib/server/modules/assets.js

import { db } from "../db.js";
import { str, shape } from "./_asset.js";

// admin — { search? } → [{ type, slug, title, tags }] across image / audio / svg (no svg body)
export async function list(input) {
	const search = str(input.search);
	const where = search ? { OR: [{ slug: { contains: search } }, { title: { contains: search } }] } : {};
	const select = { slug: true, title: true, tags: true, createdAt: true };

	const [images, audio, svgs] = await Promise.all([
		db.image.findMany({ where, select, orderBy: { createdAt: "desc" } }),
		db.audio.findMany({ where, select, orderBy: { createdAt: "desc" } }),
		db.svg.findMany({ where, select, orderBy: { createdAt: "desc" } })
	]);

	return [
		...images.map((r) => ({ type: "image", ...shape(r) })),
		...audio.map((r) => ({ type: "audio", ...shape(r) })),
		...svgs.map((r) => ({ type: "svg", ...shape(r) }))
	];
}

// ========================================
// FILE: src/lib/server/modules/audio.js
// ========================================

// src/lib/server/modules/audio.js
import { makeAssetHandlers } from "./_asset.js";
import { deleteAudioFile } from "../files/assetFiles.js";

export const { get, list, create, update, remove } = makeAssetHandlers("audio", { onRemove: deleteAudioFile });

// ========================================
// FILE: src/lib/server/modules/course.js
// ========================================

// src/lib/server/modules/course.js
// Structure: courses. Reading is public; writing is super only (api.js).

import { db } from "../db.js";
import { fail } from "../access.js";

const ACCESS = ["OPEN", "MEMBERS", "SUBSCRIPTION"];
const ORDER = [{ sortOrder: "asc" }, { slug: "asc" }];

function str(v) {
	return typeof v === "string" ? v.trim() : "";
}

function parseList(s) {
	try {
		const v = JSON.parse(s ?? "[]");
		return Array.isArray(v) ? v : [];
	} catch {
		return [];
	}
}

// pick + validate the editable fields (shared by create and update)
function fields(src) {
	const data = {};
	if (src.title !== undefined) {
		if (!str(src.title)) fail(400, "title cannot be empty.");
		data.title = str(src.title);
	}
	if (src.description !== undefined) data.description = src.description;
	if (src.thumbnail !== undefined) data.thumbnail = src.thumbnail;
	if (src.access !== undefined) {
		if (!ACCESS.includes(src.access)) fail(400, `access must be ${ACCESS.join("/")}.`);
		data.access = src.access;
	}
	if (src.price !== undefined) {
		const n = Number(src.price);
		if (!Number.isInteger(n) || n < 0) fail(400, "price must be a whole number ≥ 0.");
		data.price = n;
	}
	if (src.sortOrder !== undefined) data.sortOrder = Number(src.sortOrder) || 0;
	if (src.isActive !== undefined) data.isActive = !!src.isActive;
	return data;
}

async function mustExist(slug) {
	const course = await db.course.findUnique({ where: { slug } });
	if (!course) fail(404, `Course "${slug}" not found.`);
	return course;
}

// public — { access? } → courses
// students see active courses only; any admin also sees inactive ones
export async function list(input, ctx) {
	const where = {};
	if (input.access) where.access = input.access;
	if (!ctx.admin) where.isActive = true;
	return db.course.findMany({ where, orderBy: ORDER });
}

// public — { slug } → course
export async function get(input, ctx) {
	const course = await mustExist(str(input.slug));
	if (!course.isActive && !ctx.admin) fail(404, `Course "${course.slug}" not found.`);
	return course;
}

// super — { slug, title, access?, price?, ... } → course
export async function create(input) {
	const slug = str(input.slug);
	if (!slug) fail(400, "slug is required.");
	if (!str(input.title)) fail(400, "title is required.");

	try {
		return await db.course.create({ data: { slug, ...fields(input) } });
	} catch (err) {
		if (err.code === "P2002") fail(409, `Course "${slug}" already exists.`);
		throw err;
	}
}

// super — { slug, changes } → course
export async function update(input) {
	const slug = str(input.slug);
	await mustExist(slug);
	const data = fields(input.changes ?? {});
	if (!Object.keys(data).length) fail(400, "Nothing to update.");
	return db.course.update({ where: { slug }, data });
}

// super — { slug } → ok
// blocked while groups or subscriptions exist; on success, removed from every admin's course list
export async function remove(input) {
	const slug = str(input.slug);
	await mustExist(slug);

	try {
		await db.course.delete({ where: { slug } });
	} catch (err) {
		if (err.code === "P2003" || err.code === "P2014") {
			fail(409, "Course still has groups or subscriptions — remove those first.");
		}
		throw err;
	}

	const admins = await db.admin.findMany({ select: { email: true, courseSlugs: true } });
	for (const a of admins) {
		const list = parseList(a.courseSlugs);
		if (list.includes(slug)) {
			await db.admin.update({
				where: { email: a.email },
				data: { courseSlugs: JSON.stringify(list.filter((s) => s !== slug)) }
			});
		}
	}

	return { ok: true };
}

// ========================================
// FILE: src/lib/server/modules/group.js
// ========================================

// src/lib/server/modules/group.js
// Structure: groups (chapters) inside a course. Read public, write super (api.js).

import { db } from "../db.js";
import { fail } from "../access.js";

const ORDER = [{ sortOrder: "asc" }, { id: "asc" }];
const key = (courseSlug, slug) => ({ courseSlug_slug: { courseSlug, slug } });

function str(v) {
	return typeof v === "string" ? v.trim() : "";
}

function fields(src) {
	const data = {};
	if (src.title !== undefined) {
		if (!str(src.title)) fail(400, "title cannot be empty.");
		data.title = str(src.title);
	}
	if (src.description !== undefined) data.description = src.description;
	if (src.thumbnail !== undefined) data.thumbnail = src.thumbnail;
	return data;
}

async function mustExist(courseSlug, groupSlug) {
	const group = await db.group.findUnique({ where: key(courseSlug, groupSlug) });
	if (!group) fail(404, `Group "${groupSlug}" not found in course "${courseSlug}".`);
	return group;
}

// public — { courseSlug } → groups in sortOrder
export async function list(input) {
	const courseSlug = str(input.courseSlug);
	if (!courseSlug) fail(400, "courseSlug is required.");
	return db.group.findMany({ where: { courseSlug }, orderBy: ORDER });
}

// public — { courseSlug, groupSlug } → group
export async function get(input) {
	return mustExist(str(input.courseSlug), str(input.groupSlug));
}

// super — { courseSlug, slug, title, description?, thumbnail? } → group (appended at the end)
export async function create(input) {
	const courseSlug = str(input.courseSlug);
	const slug = str(input.slug);
	if (!courseSlug) fail(400, "courseSlug is required.");
	if (!slug) fail(400, "slug is required.");
	if (!str(input.title)) fail(400, "title is required.");
	if (!(await db.course.findUnique({ where: { slug: courseSlug } }))) fail(404, `Course "${courseSlug}" not found.`);

	const last = await db.group.findFirst({
		where: { courseSlug },
		orderBy: { sortOrder: "desc" },
		select: { sortOrder: true }
	});

	try {
		return await db.group.create({
			data: { courseSlug, slug, ...fields(input), sortOrder: (last?.sortOrder ?? -1) + 1 }
		});
	} catch (err) {
		if (err.code === "P2002") fail(409, `Group "${slug}" already exists in "${courseSlug}".`);
		throw err;
	}
}

// super — { courseSlug, groupSlug, changes: { title?, description?, thumbnail? } } → group
// slug is not editable: library items point at it.
export async function update(input) {
	const courseSlug = str(input.courseSlug);
	const groupSlug = str(input.groupSlug);
	await mustExist(courseSlug, groupSlug);

	const data = fields(input.changes ?? {});
	if (!Object.keys(data).length) fail(400, "Nothing to update.");
	return db.group.update({ where: key(courseSlug, groupSlug), data });
}

// super — { courseSlug, groupSlug } → ok (blocked while it still has items)
export async function remove(input) {
	const courseSlug = str(input.courseSlug);
	const groupSlug = str(input.groupSlug);
	await mustExist(courseSlug, groupSlug);

	try {
		await db.group.delete({ where: key(courseSlug, groupSlug) });
	} catch (err) {
		if (err.code === "P2003" || err.code === "P2014") {
			fail(409, "Group still has items — move or delete them first.");
		}
		throw err;
	}
	return { ok: true };
}

// super — { courseSlug, slugs: [every group slug, new order] } → groups
export async function reorder(input) {
	const courseSlug = str(input.courseSlug);
	if (!courseSlug) fail(400, "courseSlug is required.");

	const slugs = input.slugs;
	const existing = await db.group.findMany({ where: { courseSlug }, select: { slug: true } });
	const known = new Set(existing.map((g) => g.slug));

	const valid =
		Array.isArray(slugs) &&
		slugs.length === known.size &&
		new Set(slugs).size === slugs.length &&
		slugs.every((s) => known.has(s));

	if (!valid) fail(400, "Reorder list must contain every group in the course exactly once.");

	await db.$transaction(
		slugs.map((slug, i) => db.group.update({ where: key(courseSlug, slug), data: { sortOrder: i } }))
	);

	return db.group.findMany({ where: { courseSlug }, orderBy: ORDER });
}

// ========================================
// FILE: src/lib/server/modules/hub.js
// ========================================

// src/lib/server/modules/hub.js
// The student's home: courses, continue/start, new items, messages, announcements.

import { db } from "../db.js";
import { activeCourses } from "./subscription.js";
import { cardsBySlugs, nextInGroup, firstInCourse } from "./library.js";
import { starsForSlugs } from "./rating.js";
import { listForUser, unreadReplies } from "./inquiry.js";
import { forStudent } from "./notification.js";
import { trackEvent } from "./analytics.js";

const RECENT_LIMIT = 10;
const LIST_LIMIT = 5;
const NEW_LIMIT = 20;
const FIRST_VISIT_DAYS = 14; // no last visit yet → show the last 2 weeks

// last distinct lessons a student opened, newest first
async function recentLessons(userId, limit) {
	const rows = await db.analyticsEvent.groupBy({
		by: ["slug", "courseSlug"],
		where: { name: "lesson.open", role: "student", userId, slug: { not: null } },
		_max: { createdAt: true },
		orderBy: { _max: { createdAt: "desc" } },
		take: limit
	});
	return rows.map((r) => ({ slug: r.slug, courseSlug: r.courseSlug, lastOpenedAt: r._max.createdAt }));
}

async function lastVisit(userId) {
	const e = await db.analyticsEvent.findFirst({
		where: { name: "hub.open", userId, role: "student" },
		orderBy: { createdAt: "desc" }
	});
	return e?.createdAt ?? null;
}

async function recentPublishes(courseSlugs, since, limit) {
	if (!courseSlugs.length) return [];
	return db.analyticsEvent.findMany({
		where: { name: "lesson.publish", courseSlug: { in: courseSlugs }, createdAt: { gt: since } },
		orderBy: { createdAt: "desc" },
		take: limit
	});
}

// student — {} → hub
export async function get(input, ctx) {
	const user = ctx.user;

	const [subscribed, recent, lastVisitAt] = await Promise.all([
		activeCourses(user.id),
		recentLessons(user.id, RECENT_LIMIT),
		lastVisit(user.id)
	]);

	// your courses = active subscriptions + courses with watch history
	const courseSlugs = [...new Set([...subscribed, ...recent.map((r) => r.courseSlug).filter(Boolean)])];
	const found = await db.course.findMany({ where: { slug: { in: courseSlugs } }, select: { slug: true, title: true } });
	const bySlug = new Map(found.map((c) => [c.slug, c]));
	const courses = courseSlugs.map((s) => bySlug.get(s)).filter(Boolean);
	const liveSlugs = courses.map((c) => c.slug);

	// recently watched — published only, with last-opened time and own stars
	const cards = await cardsBySlugs(recent.map((r) => r.slug));
	const openedAt = new Map(recent.map((r) => [r.slug, r.lastOpenedAt]));
	const stars = await starsForSlugs(user.id, cards.map((c) => c.slug));
	const recentlyWatched = cards.map((c) => ({ ...c, lastOpenedAt: openedAt.get(c.slug), myStars: stars[c.slug] ?? null }));

	// continue, or first-day start
	let continueCard = null;
	let startHere = [];
	if (recentlyWatched.length) {
		const last = recentlyWatched[0];
		continueCard = { last, next: await nextInGroup(last.slug) };
	} else {
		startHere = (await Promise.all(liveSlugs.map((s) => firstInCourse(s)))).filter(Boolean);
	}

	// new in your courses — since last visit (first visit: last 2 weeks)
	const since = lastVisitAt ?? new Date(Date.now() - FIRST_VISIT_DAYS * 86400000);
	const publishEvents = await recentPublishes(liveSlugs, since, NEW_LIMIT);
	const newSlugs = [...new Set(publishEvents.map((e) => e.slug))];
	const publishedAt = new Map();
	for (const e of publishEvents) if (!publishedAt.has(e.slug)) publishedAt.set(e.slug, e.createdAt);
	const newItems = (await cardsBySlugs(newSlugs)).map((c) => ({ ...c, publishedAt: publishedAt.get(c.slug) }));

	// messages + announcements
	const [messages, unread, announcements] = await Promise.all([
		listForUser(user.id, { limit: LIST_LIMIT }),
		unreadReplies(user.id),
		forStudent(user.id, liveSlugs, { limit: LIST_LIMIT })
	]);

	// record this visit AFTER reading the previous one
	trackEvent("hub.open", { userId: user.id, role: "student" });

	return {
		user: { name: user.name, email: user.email },
		lastVisitAt,
		courses,
		continue: continueCard,
		startHere,
		newItems,
		messages,
		unreadReplies: unread,
		announcements,
		recentlyWatched
	};
}

// ========================================
// FILE: src/lib/server/modules/image.js
// ========================================

// src/lib/server/modules/image.js
import { makeAssetHandlers } from "./_asset.js";
import { deleteImageFile } from "../files/assetFiles.js";

export const { get, list, create, update, remove } = makeAssetHandlers("image", { onRemove: deleteImageFile });

// ========================================
// FILE: src/lib/server/modules/inquiry.js
// ========================================

// src/lib/server/modules/inquiry.js
// Student questions. Course access for team methods is checked in api.js (from.input / from.inquiry).

import { db } from "../db.js";
import { fail } from "../access.js";

const WEEKLY_LIMIT = 2;
const MESSAGE_MAX = 1000;
const STATUSES = ["OPEN", "ANSWERED", "CLOSED"];
const USER_SELECT = { id: true, email: true, name: true };

const parse = (s) => { try { return JSON.parse(s ?? "[]"); } catch { return []; } };
const shape = (r) => (r ? { ...r, tags: parse(r.tags) } : null);

const id = (input) => {
	const n = Number(input.id);
	if (!Number.isInteger(n) || n < 1) fail(400, "id is required.");
	return n;
};

// ── data (used by hub) ────────────────────────────────────

// student's own inquiries — no tags / repliedBy
export async function listForUser(userId, { limit = 20 } = {}) {
	return db.inquiry.findMany({
		where: { userId },
		orderBy: { createdAt: "desc" },
		take: limit,
		select: {
			id: true, message: true, courseSlug: true, status: true,
			reply: true, repliedAt: true, replyReadAt: true, createdAt: true
		}
	});
}

// replies not opened yet — "1 reply" badge
export async function unreadReplies(userId) {
	return db.inquiry.count({ where: { userId, status: "ANSWERED", replyReadAt: null } });
}

// ── student ──────────────────────────────────────────────

// student — { message, courseSlug? } → inquiry
export async function create(input, ctx) {
	const message = String(input.message ?? "").trim().slice(0, MESSAGE_MAX);
	if (!message) fail(400, "Write a message first.");

	const weekAgo = new Date(Date.now() - 7 * 86400000);
	const sent = await db.inquiry.count({ where: { userId: ctx.user.id, createdAt: { gte: weekAgo } } });
	if (sent >= WEEKLY_LIMIT) {
		fail(429, `You can send ${WEEKLY_LIMIT} messages a week. Please try again in a few days.`);
	}

	// optional course context — kept only if it is a real course
	let courseSlug = null;
	if (input.courseSlug) {
		const course = await db.course.findUnique({ where: { slug: String(input.courseSlug) } });
		if (course) courseSlug = course.slug;
	}

	return shape(await db.inquiry.create({ data: { userId: ctx.user.id, message, courseSlug } }));
}

// student — { limit? } → my inquiries with replies
export async function mine(input, ctx) {
	const limit = Math.min(Math.max(Number(input.limit) || 20, 1), 100);
	return listForUser(ctx.user.id, { limit });
}

// student — {} → ok
export async function markRead(input, ctx) {
	await db.inquiry.updateMany({
		where: { userId: ctx.user.id, status: "ANSWERED", replyReadAt: null },
		data: { replyReadAt: new Date() }
	});
	return { ok: true };
}

// ── team ─────────────────────────────────────────────────

// { courseSlug?, status?, tag?, page?, pageSize? } → page of inquiries
export async function list(input) {
	if (input.status && !STATUSES.includes(input.status)) fail(400, "Invalid status.");

	const where = {};
	if (input.status) where.status = input.status;
	if (input.courseSlug) where.courseSlug = String(input.courseSlug);
	if (input.tag) where.tags = { contains: JSON.stringify(input.tag) };

	const size = Math.min(Math.max(Number(input.pageSize) || 20, 1), 100);
	const page = Math.max(Number(input.page) || 1, 1);

	const [items, total] = await Promise.all([
		db.inquiry.findMany({
			where,
			orderBy: { createdAt: "desc" },
			skip: (page - 1) * size,
			take: size,
			include: { user: { select: USER_SELECT } }
		}),
		db.inquiry.count({ where })
	]);

	return { items: items.map(shape), total, page, pageSize: size, pages: Math.max(1, Math.ceil(total / size)) };
}

// { id } → inquiry
export async function get(input) {
	const row = await db.inquiry.findUnique({ where: { id: id(input) }, include: { user: { select: USER_SELECT } } });
	if (!row) fail(404, "Inquiry not found.");
	return shape(row);
}

// { id, reply } → inquiry (status → ANSWERED)
export async function reply(input, ctx) {
	const text = String(input.reply ?? "").trim();
	if (!text) fail(400, "Write a reply first.");
	return shape(await db.inquiry.update({
		where: { id: id(input) },
		data: { reply: text, repliedBy: ctx.admin.email, repliedAt: new Date(), replyReadAt: null, status: "ANSWERED" }
	}));
}

// { id, status } → inquiry
export async function setStatus(input) {
	if (!STATUSES.includes(input.status)) fail(400, "Invalid status.");
	return shape(await db.inquiry.update({ where: { id: id(input) }, data: { status: input.status } }));
}

// { id, tags: [] } → inquiry
export async function setTags(input) {
	if (!Array.isArray(input.tags) || !input.tags.every((t) => typeof t === "string")) {
		fail(400, "tags must be an array of strings.");
	}
	return shape(await db.inquiry.update({ where: { id: id(input) }, data: { tags: JSON.stringify(input.tags) } }));
}

// ========================================
// FILE: src/lib/server/modules/library.js
// ========================================

// src/lib/server/modules/library.js
// Content: ARTICLE / PLAYER / MCQ. One module for students and admins —
// visibility is decided from ctx, never by a separate admin route.

import { db } from "../db.js";
import { fail, canTeach } from "../access.js";
import { hasActiveSubscription } from "./subscription.js";
import { trackEvent } from "./analytics.js";

const TYPES = ["ARTICLE", "PLAYER", "MCQ"];
const EDIT_STATUSES = ["DRAFT", "PUBLISHED"]; // ARCHIVED only via archive()
const SAMPLE_TAG = "pinned";                  // pinned = free sample
const PLACEHOLDER_AUDIO = ["music.mp3", "music.opus"];

const LIST_SELECT = {
	slug: true, title: true, description: true, thumbnail: true, type: true, status: true,
	courseSlug: true, groupSlug: true, sortOrder: true, allowCommunication: true,
	createdAt: true, updatedAt: true, tags: true
};
const CARD_SELECT = {
	slug: true, title: true, thumbnail: true, type: true, status: true,
	courseSlug: true, groupSlug: true, sortOrder: true
};

function str(v) {
	return typeof v === "string" ? v.trim() : "";
}

function parseList(s) {
	try {
		const v = JSON.parse(s ?? "[]");
		return Array.isArray(v) ? v : [];
	} catch {
		return [];
	}
}

function tagList(v) {
	if (!Array.isArray(v) || !v.every((t) => typeof t === "string" && t.trim())) {
		fail(400, "tags must be an array of strings.");
	}
	return JSON.stringify([...new Set(v.map((t) => t.trim()))]);
}

function jsonText(v, field) {
	if (v === null) return null;
	if (typeof v === "string") return v;
	if (typeof v === "object") return JSON.stringify(v);
	fail(400, `${field} must be an object or JSON text.`);
}

function shape(item) {
	if (!item) return null;
	return { ...item, tags: parseList(item.tags) };
}

// admin lists: status flags instead of heavy body/narration
function withFlags(item) {
	const { body, narration, ...rest } = item;
	let hasDeck = false;
	let hasAudio = false;
	if (body?.trim()) {
		try {
			const p = JSON.parse(body);
			hasDeck = Array.isArray(p?.deck) && p.deck.length > 0;
			hasAudio = !!p?.audio && !PLACEHOLDER_AUDIO.includes(p.audio);
		} catch {}
	}
	return { ...shape(rest), hasDeck, hasAudio, hasNarration: !!narration?.trim() };
}

// ── data (used by hub) ────────────────────────────────────

// published cards for a list of slugs, in the same order as the slugs
export async function cardsBySlugs(slugs = []) {
	if (!slugs.length) return [];
	const rows = await db.library.findMany({ where: { slug: { in: slugs }, status: "PUBLISHED" }, select: CARD_SELECT });
	const bySlug = new Map(rows.map((r) => [r.slug, r]));
	return slugs.map((s) => bySlug.get(s)).filter(Boolean);
}

// "Up next": the next published item in the same group
export async function nextInGroup(slug) {
	const current = await db.library.findUnique({ where: { slug }, select: { courseSlug: true, groupSlug: true } });
	if (!current) return null;
	const items = await db.library.findMany({
		where: { courseSlug: current.courseSlug, groupSlug: current.groupSlug, status: "PUBLISHED" },
		select: CARD_SELECT,
		orderBy: [{ sortOrder: "asc" }, { slug: "asc" }]
	});
	const i = items.findIndex((x) => x.slug === slug);
	return i >= 0 ? (items[i + 1] ?? null) : null;
}

// "Start here": first published item of a course, in book order
export async function firstInCourse(courseSlug) {
	return db.library.findFirst({
		where: { courseSlug, status: "PUBLISHED" },
		select: CARD_SELECT,
		orderBy: [{ group: { sortOrder: "asc" } }, { sortOrder: "asc" }, { slug: "asc" }]
	});
}

// OPEN → anyone; MEMBERS → any logged-in student; SUBSCRIPTION → active subscription
async function canOpen(userId, courseSlug) {
	const course = await db.course.findUnique({ where: { slug: courseSlug }, select: { access: true } });
	if (!course) return false;
	if (course.access === "OPEN") return true;
	if (!userId) return false;
	if (course.access === "MEMBERS") return true;
	return hasActiveSubscription(userId, courseSlug);
}

function trackPublish(slug, courseSlug, ctx) {
	trackEvent("lesson.publish", { slug, courseSlug, role: "admin", userId: ctx.admin?.id ?? null });
}

function listWhere(filters) {
	const where = {};
	if (filters.type) where.type = filters.type;
	if (filters.courseSlug) where.courseSlug = filters.courseSlug;
	if (filters.groupSlug) where.groupSlug = filters.groupSlug;
	if (filters.tag) where.tags = { contains: JSON.stringify(filters.tag) }; // "pinned" won't match "pinnedOld"
	return where;
}

async function mustExist(slug) {
	const item = await db.library.findUnique({ where: { slug } });
	if (!item) fail(404, "Item not found.");
	return item;
}

async function groupMustExist(courseSlug, groupSlug) {
	if (!(await db.group.findUnique({ where: { courseSlug_slug: { courseSlug, slug: groupSlug } } }))) {
		fail(400, `Group "${groupSlug}" does not exist in course "${courseSlug}".`);
	}
}

// ── reading ───────────────────────────────────────────────

// public — { slug } → full item
export async function get(input, ctx) {
	const slug = str(input.slug);
	if (!slug) fail(400, "slug is required.");

	const item = await db.library.findUnique({ where: { slug } });
	if (!item) fail(404, "Item not found.");

	if (canTeach(ctx, item.courseSlug)) return shape(item);

	if (item.status !== "PUBLISHED") fail(404, "Item not found.");

	const isSample = parseList(item.tags).includes(SAMPLE_TAG);
	if (!isSample && !(await canOpen(ctx.user?.id ?? null, item.courseSlug))) {
		if (!ctx.user) fail(401, "Please log in to open this lesson.");
		fail(403, "A subscription is required for this course.");
	}

	return shape(item);
}

// public — { courseSlug?, groupSlug?, tag?, type?, status? } → cards
// teacher of courseSlug: all statuses + flags. Everyone else: published only.
export async function list(input, ctx) {
	const filters = {};
	if (input.courseSlug) filters.courseSlug = str(input.courseSlug);
	if (input.groupSlug) filters.groupSlug = str(input.groupSlug);
	if (input.tag) filters.tag = str(input.tag);
	if (input.type) {
		if (!TYPES.includes(input.type)) fail(400, `type must be ${TYPES.join("/")}.`);
		filters.type = input.type;
	}
	const where = listWhere(filters);
	const orderBy = { sortOrder: "asc" };

	if (canTeach(ctx, filters.courseSlug)) {
		if (input.status) where.status = Array.isArray(input.status) ? { in: input.status } : input.status;
		const items = await db.library.findMany({
			where,
			select: { ...LIST_SELECT, body: true, narration: true },
			orderBy
		});
		return items.map(withFlags);
	}

	where.status = "PUBLISHED";
	return (await db.library.findMany({ where, select: LIST_SELECT, orderBy })).map(shape);
}

// public — { courseSlug, groupSlug? } → published + drafts, never archived
export async function studentList(input) {
	const courseSlug = str(input.courseSlug);
	if (!courseSlug) fail(400, "courseSlug is required.");

	const where = listWhere({ courseSlug, groupSlug: str(input.groupSlug) || undefined });
	where.status = { in: ["PUBLISHED", "DRAFT"] }; // drafts shown as "coming soon"

	return (await db.library.findMany({ where, select: LIST_SELECT, orderBy: { sortOrder: "asc" } })).map(shape);
}

// ── writing ───────────────────────────────────────────────

// teacher — { slug, courseSlug, groupSlug, type, title?, status?, ...optional } → item
export async function create(input, ctx) {
	const slug = str(input.slug);
	const courseSlug = str(input.courseSlug);
	const groupSlug = str(input.groupSlug);
	const title = str(input.title) || slug;
	const type = input.type;
	const status = input.status ?? "DRAFT";

	if (!slug) fail(400, "slug is required.");
	if (!groupSlug) fail(400, "groupSlug is required.");
	if (!TYPES.includes(type)) fail(400, `type must be ${TYPES.join("/")}.`);
	if (!EDIT_STATUSES.includes(status)) fail(400, `status must be ${EDIT_STATUSES.join("/")}.`);
	await groupMustExist(courseSlug, groupSlug);

	const data = { slug, courseSlug, groupSlug, type, title, status };
	if (input.description !== undefined) data.description = input.description;
	if (input.thumbnail !== undefined) data.thumbnail = input.thumbnail;
	if (input.narration !== undefined) data.narration = input.narration;
	if (input.body !== undefined) data.body = jsonText(input.body, "body");
	if (input.meta !== undefined) data.meta = jsonText(input.meta, "meta");
	if (input.tags !== undefined) data.tags = tagList(input.tags);
	if (input.sortOrder !== undefined) data.sortOrder = Number(input.sortOrder) || 0;

	try {
		const created = await db.library.create({ data });
		if (created.status === "PUBLISHED") trackPublish(slug, courseSlug, ctx);
		return shape(created);
	} catch (err) {
		if (err.code === "P2002") fail(409, `Slug "${slug}" already exists.`);
		throw err;
	}
}

// teacher — { slug, changes } → item
export async function update(input, ctx) {
	const slug = str(input.slug);
	const changes = input.changes ?? {};
	const item = await mustExist(slug);

	const data = {};
	for (const key of ["title", "description", "narration", "thumbnail"]) {
		if (changes[key] !== undefined) data[key] = changes[key];
	}
	if (changes.body !== undefined) data.body = jsonText(changes.body, "body");
	if (changes.meta !== undefined) data.meta = jsonText(changes.meta, "meta");
	if (changes.tags !== undefined) data.tags = tagList(changes.tags);
	if (changes.sortOrder !== undefined) data.sortOrder = Number(changes.sortOrder) || 0;
	if (changes.allowCommunication !== undefined) data.allowCommunication = !!changes.allowCommunication;
	if (changes.status !== undefined) {
		if (!EDIT_STATUSES.includes(changes.status)) {
			fail(400, `status must be ${EDIT_STATUSES.join("/")} (use archive to archive).`);
		}
		data.status = changes.status;
	}

	if (changes.courseSlug !== undefined || changes.groupSlug !== undefined) {
		const courseSlug = str(changes.courseSlug) || item.courseSlug;
		const groupSlug = str(changes.groupSlug) || item.groupSlug;
		if (!canTeach(ctx, courseSlug)) fail(403, `Not authorized for course "${courseSlug}".`);
		await groupMustExist(courseSlug, groupSlug);
		data.courseSlug = courseSlug;
		data.groupSlug = groupSlug;
	}

	if (!Object.keys(data).length) fail(400, "Nothing to update.");

	const updated = await db.library.update({ where: { slug }, data });
	if (data.status === "PUBLISHED" && item.status !== "PUBLISHED") {
		trackPublish(slug, updated.courseSlug, ctx);
	}
	return shape(updated);
}

// teacher — { slug } → item (ARCHIVED)
export async function archive(input) {
	const slug = str(input.slug);
	await mustExist(slug);
	return shape(await db.library.update({ where: { slug }, data: { status: "ARCHIVED" } }));
}

// super — { slug } → ok (ratings cascade)
export async function remove(input) {
	const slug = str(input.slug);
	await mustExist(slug);
	await db.library.delete({ where: { slug } });
	return { ok: true };
}

// ========================================
// FILE: src/lib/server/modules/mcqResult.js
// ========================================

// src/lib/server/modules/mcqResult.js
// MCQ results are stored as "mcq.result" analytics events (meta = full report).

import { db } from "../db.js";
import { fail } from "../access.js";
import { actor, recordEvent } from "./analytics.js";

const MAX_REPORT = 100_000;

const parse = (txt) => {
	try { return txt ? JSON.parse(txt) : null; } catch { return null; }
};

// public — { slug, meta } → { saved: true, id } | { saved: false, reason: "login" }
export async function save(input, ctx) {
	const { slug, meta = null } = input;
	if (meta && JSON.stringify(meta).length > MAX_REPORT) fail(413, "MCQ result too large.");

	const who = actor(ctx);
	if (!who.role) return { saved: false, reason: "login" }; // anonymous: show, don't save

	const item = await db.library.findUnique({
		where: { slug: String(slug ?? "") },
		select: { slug: true, courseSlug: true, type: true }
	});
	if (!item || item.type !== "MCQ") fail(404, `MCQ "${slug}" not found.`);

	const row = await recordEvent("mcq.result", { ...who, slug: item.slug, courseSlug: item.courseSlug, meta });
	return { saved: true, id: row.id };
}

// public (401 inside) — { page?, pageSize? } → my results, each with its full report
export async function mine(input, ctx) {
	const who = actor(ctx);
	if (!who.role) fail(401, "Log in to see your results.");

	const where = { name: "mcq.result", userId: who.userId, role: who.role };
	const size = Math.min(Math.max(Number(input.pageSize) || 20, 1), 100);
	const page = Math.max(Number(input.page) || 1, 1);

	const [rows, total] = await Promise.all([
		db.analyticsEvent.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * size, take: size }),
		db.analyticsEvent.count({ where })
	]);

	const slugs = [...new Set(rows.map((r) => r.slug).filter(Boolean))];
	const libs = await db.library.findMany({ where: { slug: { in: slugs } }, select: { slug: true, title: true } });
	const titles = new Map(libs.map((l) => [l.slug, l.title]));

	return {
		items: rows.map((r) => ({
			id: r.id,
			slug: r.slug,
			title: titles.get(r.slug) ?? r.slug,
			createdAt: r.createdAt,
			report: parse(r.meta)
		})),
		total,
		page,
		pageSize: size,
		pages: Math.max(1, Math.ceil(total / size))
	};
}

// ========================================
// FILE: src/lib/server/modules/notification.js
// ========================================

// src/lib/server/modules/notification.js
// Announcements. Decided: super only for now (all three methods are "super" in api.js).

import { db } from "../db.js";
import { fail } from "../access.js";

const AUDIENCES = ["APP", "COURSE", "USER"];
const str = (v) => (typeof v === "string" ? v.trim() : "");

// live = published and not expired
function liveWhere(now = new Date()) {
	return { publishAt: { lte: now }, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] };
}

// ── data (used by hub) ────────────────────────────────────

// everything addressed to this student: app-wide + their courses + them personally
export async function forStudent(userId, courseSlugs = [], { limit = 20 } = {}) {
	return db.notification.findMany({
		where: {
			AND: [
				liveWhere(),
				{ OR: [{ audience: "APP" }, { audience: "COURSE", courseSlug: { in: courseSlugs } }, { audience: "USER", userId }] }
			]
		},
		orderBy: { publishAt: "desc" },
		take: limit
	});
}

// ── api ───────────────────────────────────────────────────

// super — { audience?, courseSlug?, page?, pageSize? } → page of notifications
export async function list(input) {
	if (input.audience && !AUDIENCES.includes(input.audience)) fail(400, "Invalid audience.");

	const where = {};
	if (input.audience) where.audience = input.audience;
	if (str(input.courseSlug)) where.courseSlug = str(input.courseSlug);

	const size = Math.min(Math.max(Number(input.pageSize) || 20, 1), 100);
	const page = Math.max(Number(input.page) || 1, 1);

	const [items, total] = await Promise.all([
		db.notification.findMany({ where, orderBy: { publishAt: "desc" }, skip: (page - 1) * size, take: size }),
		db.notification.count({ where })
	]);

	return { items, total, page, pageSize: size, pages: Math.max(1, Math.ceil(total / size)) };
}

// super — { audience, courseSlug?, userId?, title, body?, link?, publishAt?, expiresAt? } → notification
export async function create(input, ctx) {
	const audience = input.audience;
	if (!AUDIENCES.includes(audience)) fail(400, `audience must be ${AUDIENCES.join("/")}.`);
	if (!str(input.title)) fail(400, "title is required.");

	const courseSlug = str(input.courseSlug) || null;
	const userId = input.userId ? Number(input.userId) : null;

	if (audience === "COURSE") {
		if (!courseSlug) fail(400, "COURSE notifications need a courseSlug.");
		if (!(await db.course.findUnique({ where: { slug: courseSlug } }))) fail(404, `Course "${courseSlug}" not found.`);
	}
	if (audience === "USER") {
		if (!userId) fail(400, "USER notifications need a userId.");
		if (!(await db.user.findUnique({ where: { id: userId } }))) fail(404, "Student not found.");
	}

	return db.notification.create({
		data: {
			audience,
			courseSlug: audience === "COURSE" ? courseSlug : null,
			userId: audience === "USER" ? userId : null,
			title: str(input.title),
			body: str(input.body) || null,
			link: input.link ?? null,
			createdBy: ctx.admin.email,
			...(input.publishAt ? { publishAt: new Date(input.publishAt) } : {}),
			expiresAt: input.expiresAt ? new Date(input.expiresAt) : null
		}
	});
}

// super — { id } → ok
export async function remove(input) {
	const id = Number(input.id);
	if (!Number.isInteger(id) || id < 1) fail(400, "id is required.");
	const row = await db.notification.findUnique({ where: { id } });
	if (!row) fail(404, "Notification not found.");
	await db.notification.delete({ where: { id } });
	return { ok: true };
}

// ========================================
// FILE: src/lib/server/modules/rating.js
// ========================================

// src/lib/server/modules/rating.js
// Deck grades: one rating per student per deck; re-rating updates the row.

import { db } from "../db.js";
import { fail } from "../access.js";

// the option vocabulary — edit here, nowhere else
export const RATING_OPTIONS = [
	{ key: "wasClear", label: "Was clear" },
	{ key: "hasErrors", label: "Has errors" },
	{ key: "moreDetails", label: "More details required" }
];
const OPTION_KEYS = new Set(RATING_OPTIONS.map((o) => o.key));
const COMMENT_MAX = 300;

const str = (v) => (typeof v === "string" ? v.trim() : "");
const parse = (s) => { try { return JSON.parse(s ?? "[]"); } catch { return []; } };
const shape = (r) => (r ? { ...r, options: parse(r.options) } : null);

// ── data (used by hub) ────────────────────────────────────

// { slug: stars } for a list of decks
export async function starsForSlugs(userId, slugs = []) {
	if (!slugs.length) return {};
	const rows = await db.rating.findMany({
		where: { userId, librarySlug: { in: slugs } },
		select: { librarySlug: true, stars: true }
	});
	return Object.fromEntries(rows.map((r) => [r.librarySlug, r.stars]));
}

// ── api ───────────────────────────────────────────────────

// public — {} → option list
export async function options() {
	return RATING_OPTIONS;
}

// student — { librarySlug, stars, options?, comment? } → rating
export async function save(input, ctx) {
	const stars = Number(input.stars);
	if (!Number.isInteger(stars) || stars < 1 || stars > 5) fail(400, "stars must be 1–5.");

	// course comes from the deck, never from the client; published decks only
	const deck = await db.library.findUnique({ where: { slug: str(input.librarySlug) } });
	if (!deck || deck.status !== "PUBLISHED") fail(404, "Lesson not found.");
	if (deck.allowCommunication === false) fail(403, "Rating is turned off for this lesson.");

	const options = (Array.isArray(input.options) ? input.options : []).filter((k) => OPTION_KEYS.has(k));
	const comment = String(input.comment ?? "").slice(0, COMMENT_MAX).trim() || null;

	const data = { stars, options: JSON.stringify(options), comment };
	const row = await db.rating.upsert({
		where: { userId_librarySlug: { userId: ctx.user.id, librarySlug: deck.slug } },
		create: { userId: ctx.user.id, librarySlug: deck.slug, courseSlug: deck.courseSlug, ...data },
		update: data
	});
	return shape(row);
}

// student — { librarySlug } → my rating or null
export async function mine(input, ctx) {
	return shape(await db.rating.findUnique({
		where: { userId_librarySlug: { userId: ctx.user.id, librarySlug: str(input.librarySlug) } }
	}));
}

// teacher of courseSlug — { courseSlug, librarySlug? }
//   with librarySlug → one deck: average, count, star spread, option counts
//   without        → every deck in the course: average + count
export async function summary(input) {
	const courseSlug = str(input.courseSlug);
	const librarySlug = str(input.librarySlug);

	if (!librarySlug) {
		const rows = await db.rating.groupBy({
			by: ["librarySlug"],
			where: { courseSlug },
			_avg: { stars: true },
			_count: { _all: true }
		});
		return rows.map((r) => ({
			librarySlug: r.librarySlug,
			average: Math.round((r._avg.stars ?? 0) * 10) / 10,
			count: r._count._all
		}));
	}

	const deck = await db.library.findUnique({ where: { slug: librarySlug }, select: { slug: true, courseSlug: true } });
	if (!deck || deck.courseSlug !== courseSlug) fail(404, "Lesson not found in this course.");

	const rows = await db.rating.findMany({ where: { librarySlug }, select: { stars: true, options: true } });
	const stars = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
	const options = {};
	let total = 0;
	for (const r of rows) {
		stars[r.stars] += 1;
		total += r.stars;
		for (const o of parse(r.options)) options[o] = (options[o] ?? 0) + 1;
	}
	return {
		librarySlug,
		count: rows.length,
		average: rows.length ? Math.round((total / rows.length) * 10) / 10 : null,
		stars,
		options
	};
}

// teacher of courseSlug — { courseSlug, librarySlug?, withComment?, page?, pageSize? } → page of ratings
export async function list(input) {
	const where = { courseSlug: str(input.courseSlug) };
	if (str(input.librarySlug)) where.librarySlug = str(input.librarySlug);
	if (input.withComment) where.comment = { not: null };

	const size = Math.min(Math.max(Number(input.pageSize) || 20, 1), 100);
	const page = Math.max(Number(input.page) || 1, 1);

	const [items, total] = await Promise.all([
		db.rating.findMany({
			where,
			orderBy: { updatedAt: "desc" },
			skip: (page - 1) * size,
			take: size,
			include: { user: { select: { id: true, email: true, name: true } } }
		}),
		db.rating.count({ where })
	]);

	return { items: items.map(shape), total, page, pageSize: size, pages: Math.max(1, Math.ceil(total / size)) };
}

// ========================================
// FILE: src/lib/server/modules/subscription.js
// ========================================

// src/lib/server/modules/subscription.js
// Paid access. "Active" = started, not cancelled, endsAt empty (lifetime) or in the future.

import { db } from "../db.js";
import { fail } from "../access.js";

const str = (v) => (typeof v === "string" ? v.trim() : "");

// ── data (used by library + hub) ──────────────────────────

function activeWhere(now = new Date()) {
	return { startsAt: { lte: now }, cancelledAt: null, OR: [{ endsAt: null }, { endsAt: { gte: now } }] };
}

export async function hasActiveSubscription(userId, courseSlug) {
	return !!(await db.subscription.findFirst({ where: { userId, courseSlug, ...activeWhere() } }));
}

// course slugs this student can currently use
export async function activeCourses(userId) {
	const rows = await db.subscription.findMany({ where: { userId, ...activeWhere() }, select: { courseSlug: true } });
	return [...new Set(rows.map((r) => r.courseSlug))];
}

function isActive(s, now = new Date()) {
	return s.startsAt <= now && !s.cancelledAt && (s.endsAt === null || s.endsAt >= now);
}

function addMonths(date, months) {
	const d = new Date(date);
	d.setMonth(d.getMonth() + months);
	return d;
}

// ── api ───────────────────────────────────────────────────

// student — {} → my subscriptions, newest first, each with course title + active flag
export async function mine(input, ctx) {
	const rows = await db.subscription.findMany({
		where: { userId: ctx.user.id },
		include: { course: { select: { slug: true, title: true } } },
		orderBy: { startsAt: "desc" }
	});
	const now = new Date();
	return rows.map(({ amount, ...s }) => ({ ...s, active: isActive(s, now) })); // students don't see amounts
}

// super — { courseSlug?, userEmail?, active? } → subscriptions with student email/name
export async function list(input) {
	const where = {};
	if (input.courseSlug) where.courseSlug = str(input.courseSlug);
	if (input.userEmail) {
		const user = await db.user.findUnique({ where: { email: str(input.userEmail) } });
		if (!user) return [];
		where.userId = user.id;
	}

	const rows = await db.subscription.findMany({
		where,
		include: { user: { select: { id: true, email: true, name: true } } },
		orderBy: { startsAt: "desc" }
	});

	const now = new Date();
	const out = rows.map((s) => ({ ...s, active: isActive(s, now) }));
	if (typeof input.active === "boolean") return out.filter((s) => s.active === input.active);
	return out;
}

// super — { userEmail, courseSlug, months | lifetime: true, amount? } → new subscription row
// renewal stacks: a new period starts when the student's current active period ends
export async function grant(input) {
	const userEmail = str(input.userEmail);
	const courseSlug = str(input.courseSlug);
	const lifetime = input.lifetime === true;
	const months = Number(input.months);

	if (!userEmail) fail(400, "userEmail is required.");
	if (!courseSlug) fail(400, "courseSlug is required.");
	if (!lifetime && (!Number.isInteger(months) || months < 1 || months > 36)) {
		fail(400, "months must be a whole number 1–36 (or set lifetime: true).");
	}

	const user = await db.user.findUnique({ where: { email: userEmail } });
	if (!user) fail(404, `No student with email "${userEmail}".`);
	if (!(await db.course.findUnique({ where: { slug: courseSlug } }))) fail(404, `Course "${courseSlug}" not found.`);

	const amount = input.amount === undefined || input.amount === null ? null : Number(input.amount);
	if (amount !== null && (!Number.isInteger(amount) || amount < 0)) fail(400, "amount must be a whole number ≥ 0.");

	const now = new Date();
	const current = await db.subscription.findMany({
		where: { userId: user.id, courseSlug, cancelledAt: null },
		orderBy: { startsAt: "desc" }
	});
	const active = current.filter((s) => isActive(s, now) || s.startsAt > now);
	if (active.some((s) => s.endsAt === null)) fail(409, "Student already has lifetime access to this course.");

	const lastEnd = active.reduce((max, s) => (s.endsAt > max ? s.endsAt : max), now);
	const startsAt = lastEnd > now ? lastEnd : now;
	const endsAt = lifetime ? null : addMonths(startsAt, months);

	return db.subscription.create({ data: { userId: user.id, courseSlug, startsAt, endsAt, amount } });
}

// super — { id } → subscription (cancelled, row kept as the payment record)
export async function revoke(input) {
	const id = Number(input.id);
	if (!Number.isInteger(id) || id < 1) fail(400, "id is required.");
	const row = await db.subscription.findUnique({ where: { id } });
	if (!row) fail(404, "Subscription not found.");
	if (row.cancelledAt) fail(409, "Already cancelled.");
	return db.subscription.update({ where: { id }, data: { cancelledAt: new Date() } });
}

// ========================================
// FILE: src/lib/server/modules/svg.js
// ========================================

// src/lib/server/modules/svg.js
import { db } from "../db.js";
import { fail } from "../access.js";
import { makeAssetHandlers, str, shape } from "./_asset.js";

// decided rule: svg slugs ARE filenames and always end in .svg
function svgSlug(slug) {
	if (!/^[a-z0-9][a-z0-9._-]*\.svg$/i.test(slug)) fail(400, `"${slug}" is not a valid svg slug (must end in .svg).`);
}

export const { get, list, create, update, remove } = makeAssetHandlers("svg", { hasBody: true, slugRule: svgSlug });

// admin — { slugs: [...] } → created rows. All or nothing.
export async function bulkCreate(input) {
	const slugs = Array.isArray(input.slugs) ? input.slugs.map(str) : null;
	if (!slugs || !slugs.length) fail(400, "slugs must be a non-empty array.");
	if (new Set(slugs).size !== slugs.length) fail(400, "slugs contains duplicates.");
	slugs.forEach(svgSlug); // 400 before anything is written

	const existing = await db.svg.findMany({ where: { slug: { in: slugs } }, select: { slug: true } });
	if (existing.length) fail(409, `Already exist: ${existing.map((e) => e.slug).join(", ")}`);

	const rows = await db.$transaction(
		slugs.map((slug) =>
			db.svg.create({ data: { slug, title: slug.replace(/\.svg$/i, "").replace(/-/g, " "), body: "", tags: "[]" } })
		)
	);
	return rows.map(shape);
}

// ========================================
// FILE: src/lib/server/modules/user.js
// ========================================

// src/lib/server/modules/user.js
// Student identity. Handlers never see tokens — ctx comes from access.js.

import { db } from "../db.js";
import { fail } from "../access.js";
import { hashPassword, checkPassword, makeUserToken } from "../auth.js";

function clean(user) {
	if (!user) return null;
	const { password, ...safe } = user;
	return safe;
}

function str(v) {
	return typeof v === "string" ? v.trim() : "";
}

// public — { email, password, name? } → user (no password)
export async function register(input) {
	const email = str(input.email);
	const password = typeof input.password === "string" ? input.password : "";
	const name = str(input.name) || null;

	if (!email || !email.includes("@")) fail(400, "A valid email is required.");
	if (password.length < 6) fail(400, "Password must be at least 6 characters.");

	try {
		const user = await db.user.create({
			data: { email, password: await hashPassword(password), name } // only known fields
		});
		return clean(user);
	} catch (err) {
		if (err.code === "P2002") fail(409, "This email is already registered.");
		throw err;
	}
}

// public — { email, password } → token
export async function login(input) {
	const email = str(input.email);
	const password = typeof input.password === "string" ? input.password : "";

	if (!email || !password) fail(400, "Email and password are required.");

	const user = await db.user.findUnique({ where: { email } });
	const ok = user ? await checkPassword(password, user.password) : false;

	// same message for "no such user" and "wrong password" — don't reveal which emails exist
	if (!ok) fail(401, "Invalid email or password.");

	return makeUserToken(user);
}

// student — {} → current user
export async function me(input, ctx) {
	return ctx.user; // already loaded and password-stripped by access.js
}

// ========================================
// FILE: src/lib/server/permissions.js
// ========================================


export const Actions = {
  MANAGE: "manage",
  CREATE: "create",
  READ: "read",
  UPDATE: "update",
  DELETE: "delete",
  ARCHIVE: "archive",
  PUBLISH: "publish",
  ASSIGN: "assign",
  COMPLETE: "complete"
};

export const Subjects = {
  ACCOUNT: "Account",
  CONTENT: "Content",
  COURSE: "Course",
  GROUP: "Group",
  DECK: "Deck",
  LIBRARY: "Library",
  AUDIO: "Audio",
  SVG: "Svg"
};


// ========================================
// FILE: src/lib/server/server.js
// ========================================


import { json } from "@sveltejs/kit";
import { request as dispatch } from "$lib/server/dispatcher.js";
import { tokensFrom, errorResponse } from "$lib/server/http.js";

export async function POST({ request }) {
  try {
    const { module, method, data } = await request.json();
    const result = await dispatch({
      module,
      method,
      data,
      ...tokensFrom(request)
    });
    return json(result ?? null);
  } catch (err) {
    return errorResponse(err);
  }
}


// ========================================
// FILE: src/lib/server/system/auth.js
// ========================================

// src/lib/server/auth.js
// Passwords + login tokens. Payload shapes and secret match the old kernel exactly,
// so tokens already in localStorage stay valid.
///home/bilal-tariq/00--TALEEM/taleem/src/lib/server/system/auth.js
import "dotenv/config"; // loads .env into process.env (same as the old Config.js did)
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

const secret = process.env.JWT_SECRET;
if (!secret) throw new Error("auth.js: JWT_SECRET is not set (check .env).");

// ── tokens ───────────────────────────────────────────────
export const signToken = (payload) => jwt.sign(payload, secret, { expiresIn: "180d" });
export const verifyToken = (token) => jwt.verify(token, secret); // throws if invalid

export const makeAdminToken = (admin) => signToken({ email: admin.email, type: "admin" });
export const makeUserToken = (user) => signToken({ id: user.id, type: "user" });

// ── passwords ────────────────────────────────────────────
export const hashPassword = (plain) => bcrypt.hash(plain, 10);
export const checkPassword = (plain, hash) => bcrypt.compare(plain, hash);

// ========================================
// FILE: src/lib/server/system/fail.js
// ========================================


export function fail(status, message) {
	const err = new Error(message);
	err.status = status;
	throw err;
}

// ========================================
// FILE: src/lib/server/system/index.js
// ========================================

///home/bilal-tariq/00--TALEEM/taleem/src/lib/server/system/index.js

export { fail } from "./fail.js";
export { parseList,shape } from "./utils.js";

export {
  signToken,
  verifyToken,
  makeAdminToken,
  makeUserToken,
  hashPassword,
  checkPassword
} from "./auth.js";


// ========================================
// FILE: src/lib/server/system/utils.js
// ========================================



export  function parseList(value) {
  try {
    const parsed = JSON.parse(value ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function shape(item) {
  return { ...item, tags: parseList(item.tags) };
}

// ========================================
// FILE: src/lib/server/taleem-backend/Student.js
// ========================================

export const Student = {

  // Student workspace
  async getDashboard(studentId) {},
  async getProfile(studentId) {},

  Courses: {
    async list(studentId) {},
    async get(studentId, courseId) {},
    async getGroups(studentId, courseId) {},
    async getDecks(studentId, groupId) {}
  },

  Library: {
    async getDeck(studentId, deckId) {},
    async getArticle(studentId, articleId) {},
    async getMCQ(studentId, mcqId) {}
  },

  Subscriptions: {
    async list(studentId) {},
    async get(studentId, subscriptionId) {}
  },

  Feedback: {
    async create(studentId, libraryId, data) {},
    async list(studentId) {}
  },

  Inquiries: {
    async create(studentId, data) {},
    async list(studentId) {},
    async get(studentId, inquiryId) {}
  },

  Notifications: {
    async list(studentId) {},
    async markRead(studentId, notificationId) {}
  }

};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superAnalytics/SuperAnalytics.js
// ========================================

import db from "../../../db.js";
import { fail } from "../../../system/fail.js";

const blank = () => ({
  total: 0,
  student: 0,
  admin: 0,
  anonymous: 0
});

function actor(row) {
  if (row.role === "admin") return "admin";

  if (row.userId != null && ["student", "user"].includes(row.role))
    return "student";

  return "anonymous";
}

function add(opens, role, count) {
  opens[role] += count;
  opens.total += count;
}

export const SuperAnalytics = {

  async summary(filters = {}) {
    const days = Number(filters.days ?? 0);

    if (!Number.isInteger(days) || days < 0)
      fail(400, "Invalid number of days.");

    const where = { name: "lesson.open" };

    if (days) {
      where.createdAt = {
        gte: new Date(Date.now() - days * 86400000)
      };
    }

    const [rows, courses, items] = await Promise.all([
      db.analyticsEvent.groupBy({
        by: ["courseSlug", "slug", "role", "userId"],
        where,
        _count: { _all: true }
      }),
      db.course.findMany({
        orderBy: [{ sortOrder: "asc" }, { slug: "asc" }]
      }),
      db.library.findMany({
        select: { slug: true, title: true }
      })
    ]);

    const totals = { opens: blank(), students: new Set() };
    const stats = new Map();

    for (const row of rows) {
      const count = row._count._all;
      const role = actor(row);

      if (!stats.has(row.courseSlug)) {
        stats.set(row.courseSlug, {
          opens: blank(),
          students: new Set(),
          lessons: new Map()
        });
      }

      const course = stats.get(row.courseSlug);

      if (!course.lessons.has(row.slug)) {
        course.lessons.set(row.slug, {
          slug: row.slug,
          opens: blank(),
          students: new Set()
        });
      }

      const lesson = course.lessons.get(row.slug);

      add(totals.opens, role, count);
      add(course.opens, role, count);
      add(lesson.opens, role, count);

      if (role === "student") {
        totals.students.add(row.userId);
        course.students.add(row.userId);
        lesson.students.add(row.userId);
      }
    }

    const titles = new Map(items.map(item => [item.slug, item.title]));

    return {
      totals: {
        opens: totals.opens,
        uniqueStudents: totals.students.size
      },

      courses: courses.map(course => {
        const data = stats.get(course.slug);

        return {
          courseSlug: course.slug,
          title: course.title,
          opens: data?.opens ?? blank(),
          uniqueStudents: data?.students.size ?? 0,

          lessons: data
            ? [...data.lessons.values()].map(lesson => ({
                slug: lesson.slug,
                title: titles.get(lesson.slug) ?? lesson.slug,
                opens: lesson.opens,
                uniqueStudents: lesson.students.size
              })).sort((a, b) => b.opens.total - a.opens.total)
            : []
        };
      })
    };
  }
};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superDashboard/SuperDashboard.js
// ========================================

import db from "../../../db.js";
import {
  AdminRole, ContentType, LibraryStatus, InquiryStatus
} from "@prisma/client";
import { SuperEvents } from "../superEvents/SuperEvents.js";

export const SuperDashboard = {

  async getDashboard() {
    const now = new Date();
    const player = { type: ContentType.PLAYER };

    const queries = {
      Courses: db.course.count(),
      Groups: db.group.count(),
      Students: db.user.count(),

      Teachers: db.admin.count({
        where: { role: AdminRole.ADMIN }
      }),

      ActiveTeachers: db.admin.count({
        where: { role: AdminRole.ADMIN, isActive: true }
      }),

      Decks: db.library.count({ where: player }),

      UnassignedDraftDecks: db.library.count({
        where: {
          ...player,
          status: LibraryStatus.DRAFT,
          deckAssignedToId: null,
          frozenAt: null,
          submittedAt: null
        }
      }),

      AssignedDecks: db.library.count({
        where: {
          ...player,
          deckAssignedToId: { not: null },
          frozenAt: null
        }
      }),

      SubmittedDecks: db.library.count({
        where: {
          ...player,
          deckAssignedToId: { not: null },
          submittedAt: { not: null },
          frozenAt: null
        }
      }),

      FrozenDecks: db.library.count({
        where: {
          ...player,
          frozenAt: { not: null }
        }
      }),

      AssignedAudios: db.library.count({
        where: {
          ...player,
          audioAssignedToId: { not: null },
          frozenAt: { not: null }
        }
      }),

      AssignedRetimings: db.audio.count({
        where: {
          retimingAssignedToId: { not: null },
          publishedAt: null,
          primaryFor: { is: null },
          library: {
            is: { ...player, frozenAt: { not: null } }
          }
        }
      }),

      Versions: db.audio.count({
        where: { librarySlug: { not: null } }
      }),

      UnreviewedVersions: db.audio.count({
        where: {
          librarySlug: { not: null },
          viewedAt: null
        }
      }),

      PublishedDecks: db.library.count({
        where: {
          ...player,
          status: LibraryStatus.PUBLISHED
        }
      }),

      ActiveSubscriptions: db.subscription.count({
        where: {
          startsAt: { lte: now },
          cancelledAt: null,
          OR: [{ endsAt: null }, { endsAt: { gte: now } }]
        }
      }),

      OpenInquiries: db.inquiry.count({
        where: { status: InquiryStatus.OPEN }
      }),

      Images: db.image.count(),
      SVGs: db.svg.count()
    };

    const entries = Object.entries(queries);

    const [values, recentEvents] = await Promise.all([
      Promise.all(entries.map(([, query]) => query)),
      SuperEvents.list({ limit: 10 })
    ]);

    return {
      counts: Object.fromEntries(
        entries.map(([name], i) => [name, values[i]])
      ),
      recentEvents
    };
  }
};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superDeck/SuperDeck.js
// ========================================

import db from "../../../db.js";
import { ContentType, LibraryStatus } from "@prisma/client";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  DECK_FROZEN: "DeckFrozen",
  DECK_UNFROZEN: "DeckUnfrozen"
});

function validateDeckId(deckId) {
  if (typeof deckId !== "string" || !deckId.trim())
    throw new Error("Invalid Deck ID");
}

function parseDeckBody(body) {
  const deck = JSON.parse(body);

  if (!deck || !Array.isArray(deck.deck) || !deck.deck.length)
    throw new Error("Invalid or empty Deck");

  return deck;
}

async function recordEvent(tx, name, deckSlug) {
  await tx.events.create({
    data: {
      type: EventType.PRODUCTION,
      name,
      metadata: JSON.stringify({ deckSlug })
    }
  });
}

export const SuperDeck = {

  async freeze(deckId) {
    validateDeckId(deckId);

    return db.$transaction(async tx => {
      const deck = await tx.library.findFirst({
        where: {
          slug: deckId,
          type: ContentType.PLAYER,
          status: LibraryStatus.DRAFT,
          frozenAt: null,
          deckAssignedToId: null,
          submittedAt: null
        }
      });

      if (!deck) throw new Error("Deck cannot be frozen directly");

      parseDeckBody(deck.body);

      const frozenDeck = await tx.library.update({
        where: { slug: deckId },
        data: { frozenAt: new Date() }
      });

      await recordEvent(tx, EventName.DECK_FROZEN, deckId);

      return frozenDeck;
    });
  },

  async unfreeze(deckId) {
    validateDeckId(deckId);

    return db.$transaction(async tx => {
      const deck = await tx.library.findFirst({
        where: {
          slug: deckId,
          type: ContentType.PLAYER,
          frozenAt: { not: null }
        },
        include: { Versions: true }
      });

      if (!deck) throw new Error("Frozen Deck not found");

      const body = parseDeckBody(deck.body);

      if (
        deck.Versions.length ||
        deck.primaryAudioSlug ||
        deck.audioAssignedToId !== null ||
        body.audio ||
        deck.status !== LibraryStatus.DRAFT
      ) {
        return {
          unfrozen: false,
          deckSlug: deckId,
          Versions: deck.Versions,
          primaryAudioSlug: deck.primaryAudioSlug,
          audioAssignedToId: deck.audioAssignedToId,
          bodyAudio: body.audio ?? null,
          status: deck.status
        };
      }

      const unfrozenDeck = await tx.library.update({
        where: { slug: deckId },
        data: { frozenAt: null }
      });

      await recordEvent(tx, EventName.DECK_UNFROZEN, deckId);

      return { unfrozen: true, deck: unfrozenDeck };
    });
  }

};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superEvents/SuperEvents.js
// ========================================

import db from "../../../db.js";
import { fail } from "../../../system/fail.js";

function shape(event) {
  let metadata = null;

  try {
    metadata = JSON.parse(event.metadata);
  } catch {}

  return { ...event, metadata };
}

function date(value) {
  const result = new Date(value);
  if (Number.isNaN(result.getTime())) fail(400, "Invalid date.");
  return result;
}

function paginate(items, filters) {
  const limit = Math.min(500, Math.max(1, Math.floor(Number(filters.limit) || 100)));
  const offset = Math.max(0, Math.floor(Number(filters.offset) || 0));

  return items.slice(offset, offset + limit);
}

async function readEvents(filters = {}) {
  const where = {};

  if (filters.type) where.type = filters.type;

  if (filters.name) {
    where.name = Array.isArray(filters.name)
      ? { in: filters.name }
      : filters.name;
  }

  if (filters.from || filters.to) {
    where.createdAt = {};

    if (filters.from) where.createdAt.gte = date(filters.from);
    if (filters.to) where.createdAt.lte = date(filters.to);
  }

  const events = await db.events.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }]
  });

  return events.map(shape);
}

export const SuperEvents = {

  async list(filters = {}) {
    return paginate(await readEvents(filters), filters);
  },

  async getTeacherEvents(teacherId, filters = {}) {
    if (!Number.isInteger(teacherId) || teacherId < 1)
      fail(400, "Invalid Teacher ID.");

    const events = await readEvents(filters);

    return paginate(events.filter(({ metadata: m }) =>
      m && (
        m.teacherId === teacherId ||
        m.fromTeacherId === teacherId ||
        m.toTeacherId === teacherId
      )
    ), filters);
  },

  async getDeckEvents(deckId, filters = {}) {
    if (typeof deckId !== "string" || !deckId.trim())
      fail(400, "Invalid Deck ID.");

    const [versions, history, events] = await Promise.all([
      db.audio.findMany({
        where: { librarySlug: deckId },
        select: { slug: true }
      }),
      db.events.findMany({
        where: { metadata: { contains: JSON.stringify(deckId) } }
      }),
      readEvents(filters)
    ]);

    const audioSlugs = new Set(versions.map(v => v.slug));

    // Include historical Versions that may have been deleted.
    for (const event of history.map(shape)) {
      const m = event.metadata;

      if (m?.deckSlug === deckId && m.audioSlug)
        audioSlugs.add(m.audioSlug);

      if (m?.sourceDeckSlug === deckId && m.sourceAudioSlug)
        audioSlugs.add(m.sourceAudioSlug);
    }

    return paginate(events.filter(({ metadata: m }) =>
      m && (
        m.deckSlug === deckId ||
        m.sourceDeckSlug === deckId ||
        audioSlugs.has(m.audioSlug) ||
        audioSlugs.has(m.sourceAudioSlug)
      )
    ), filters);
  },

  async getVersionEvents(audioId, filters = {}) {
    if (typeof audioId !== "string" || !audioId.trim())
      fail(400, "Invalid Version ID.");

    const events = await readEvents(filters);

    return paginate(events.filter(({ metadata: m }) =>
      m && (
        m.audioSlug === audioId ||
        m.sourceAudioSlug === audioId ||
        m.previousPrimary === audioId
      )
    ), filters);
  }
};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superInquiries/SuperInquiries.js
// ========================================

import db from "../../../db.js";
import { AdminRole, InquiryStatus } from "@prisma/client";
import { fail } from "../../../system/fail.js";

const USER_SELECT = { id: true, email: true, name: true };
const STATUSES = Object.values(InquiryStatus);

function shape(row) {
  let tags = [];
  try {
    const parsed = JSON.parse(row.tags ?? "[]");
    if (Array.isArray(parsed)) tags = parsed;
  } catch {}

  return { ...row, tags };
}

async function mustExist(client, inquiryId) {
  if (!Number.isInteger(inquiryId) || inquiryId < 1)
    fail(400, "Invalid Inquiry ID.");

  const inquiry = await client.inquiry.findUnique({
    where: { id: inquiryId },
    include: { user: { select: USER_SELECT } }
  });

  if (!inquiry) fail(404, "Inquiry not found.");
  return inquiry;
}

export const SuperInquiries = {

  async list(filters = {}) {
    const where = {};

    if (filters.status !== undefined) {
      if (!STATUSES.includes(filters.status))
        fail(400, "Invalid Inquiry status.");

      where.status = filters.status;
    }

    if (filters.courseSlug) where.courseSlug = filters.courseSlug;
    if (filters.userId) where.userId = filters.userId;

    if (filters.tag)
      where.tags = { contains: JSON.stringify(filters.tag) };

    const page = Math.max(1, Math.floor(Number(filters.page) || 1));
    const pageSize = Math.min(100, Math.max(1, Math.floor(Number(filters.pageSize) || 20)));

    const [items, total] = await Promise.all([
      db.inquiry.findMany({
        where,
        include: { user: { select: USER_SELECT } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize
      }),
      db.inquiry.count({ where })
    ]);

    return {
      items: items.map(shape),
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize))
    };
  },

  async get(inquiryId) {
    return shape(await mustExist(db, inquiryId));
  },

  async reply(inquiryId, text, superId) {
    const reply = typeof text === "string" ? text.trim() : "";
    if (!reply) fail(400, "Write a reply first.");

    if (!Number.isInteger(superId) || superId < 1)
      fail(400, "Invalid Super ID.");

    return db.$transaction(async tx => {
      const superAdmin = await tx.admin.findFirst({
        where: {
          id: superId,
          role: AdminRole.SUPER_ADMIN,
          isActive: true
        }
      });

      if (!superAdmin) fail(403, "Super unavailable.");

      await mustExist(tx, inquiryId);

      return shape(await tx.inquiry.update({
        where: { id: inquiryId },
        data: {
          reply,
          repliedBy: superAdmin.email,
          repliedAt: new Date(),
          replyReadAt: null,
          status: InquiryStatus.ANSWERED
        }
      }));
    });
  },

  async setStatus(inquiryId, status) {
    if (!STATUSES.includes(status))
      fail(400, "Invalid Inquiry status.");

    await mustExist(db, inquiryId);

    return shape(await db.inquiry.update({
      where: { id: inquiryId },
      data: { status }
    }));
  },

  async setTags(inquiryId, tags) {
    if (!Array.isArray(tags) || !tags.every(t => typeof t === "string"))
      fail(400, "Invalid tags.");

    await mustExist(db, inquiryId);

    return shape(await db.inquiry.update({
      where: { id: inquiryId },
      data: {
        tags: JSON.stringify([...new Set(tags.map(t => t.trim()).filter(Boolean))])
      }
    }));
  }
};

// ========================================
// FILE: src/lib/server/taleem-backend/super/Super.js
// ========================================

import { SuperTeacher } from "./superTeacher/SuperTeacher.js";
import { SuperDeck } from "./superDeck/SuperDeck.js";
import { SuperVersions } from "./superVersions/SuperVersions.js";

import { SuperTeacherManagement } from "./superTeacher/SuperTeacherManagement.js";
import { SuperTeacherQueries } from "./superTeacher/SuperTeacherQueries.js";
import { SuperStudentManagement } from "./superStudent/SuperStudentManagement.js";
import { SuperCourse } from "./superSyllabus/SuperCourse.js";
import { SuperGroup } from "./superSyllabus/SuperGroup.js";
import { SuperSyllabus } from "./superSyllabus/SuperSyllabus.js";
import { SuperMedia } from "./superMedia/SuperMedia.js";
import { SuperSubscriptions } from "./superSubscriptions/SuperSubscriptions.js";
import { SuperInquiries } from "./superInquiries/SuperInquiries.js";
import { SuperEvents } from "./superEvents/SuperEvents.js";
import { SuperAnalytics } from "./superAnalytics/SuperAnalytics.js";
import { SuperDashboard } from "./superDashboard/SuperDashboard.js";

export const Super = {
  ...SuperDashboard,
  ...SuperTeacherManagement,
  ...SuperStudentManagement,

  Teacher: { ...SuperTeacher, ...SuperTeacherQueries },
  Deck: SuperDeck,
  Versions: SuperVersions,
  Syllabus: { ...SuperCourse, ...SuperGroup, ...SuperSyllabus },
  Media: SuperMedia,
  Subscriptions: SuperSubscriptions,
  Inquiries: SuperInquiries,
  Events: SuperEvents,
  Analytics: SuperAnalytics
};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superMedia/SuperMedia.js
// ========================================

import db from "../../../db.js";
import { config } from "../../../../config.js";
import { fail } from "../../../system/fail.js";
import { makeAssetHandlers, str, shape } from "../../../modules/_asset.js";
import * as svg from "../../../modules/svg.js";
import { join, basename, extname } from "node:path";
import { mkdir, open, access, unlink } from "node:fs/promises";

const images = makeAssetHandlers("image");
const IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".gif"];
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

function imagePath(slug) {
  if (!slug || basename(slug) !== slug || /[\\/]/.test(slug))
    fail(400, "Invalid Image filename.");

  if (!IMAGE_EXTENSIONS.includes(extname(slug).toLowerCase()))
    fail(400, "Unsupported Image extension.");

  return join(config.imageDir, slug);
}

async function removeFile(path) {
  try {
    await unlink(path);
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
}

function references(value, names) {
  if (typeof value === "string") {
    let decoded = value;

    try {
      decoded = decodeURIComponent(value);
    } catch {}

    return names.some(name =>
      value.toLowerCase().includes(name) ||
      decoded.toLowerCase().includes(name)
    );
  }

  if (value && typeof value === "object")
    return Object.values(value).some(v => references(v, names));

  return false;
}

async function requireUnused(client, slug, isSVG = false) {
  const names = [slug.toLowerCase()];

  if (isSVG && !slug.toLowerCase().endsWith(".svg"))
    names.push(`${slug.toLowerCase()}.svg`);

  const items = await client.library.findMany({
    select: { slug: true, body: true, thumbnail: true }
  });

  for (const item of items) {
    let body = item.body;

    try {
      body = JSON.parse(body);
    } catch {}

    if (references(body, names) || references(item.thumbnail, names))
      fail(409, `Asset is used by Library item "${item.slug}".`);
  }

  const [courses, groups] = await Promise.all([
    client.course.findMany({ select: { slug: true, thumbnail: true } }),
    client.group.findMany({ select: { slug: true, thumbnail: true } })
  ]);

  if ([...courses, ...groups].some(item => references(item.thumbnail, names)))
    fail(409, "Asset is used as a Course or Group thumbnail.");
}

export const SuperMedia = {

  // Images

  async getImages(filters = {}) {
    return images.list(filters);
  },

  async getImage(imageId) {
    return images.get({ slug: imageId });
  },

  async createImage(input) {
    const slug = str(input.slug);
    const path = imagePath(slug);

    try {
      await access(path);
    } catch (err) {
      if (err.code === "ENOENT") fail(404, "Image file not found.");
      throw err;
    }

    return images.create({ ...input, slug });
  },

  async uploadImage(input) {
    const file = input.file;

    if (!file || typeof file.arrayBuffer !== "function")
      fail(400, "Image file is required.");

    if (!IMAGE_TYPES.includes(file.type))
      fail(400, "Unsupported Image type.");

    const slug = str(file.name);
    const path = imagePath(slug);
    const buffer = Buffer.from(await file.arrayBuffer());

    if (!buffer.length) fail(400, "Empty Image file.");

    await mkdir(config.imageDir, { recursive: true });

    let created = false;

    try {
      const handle = await open(path, "wx");
      created = true;

      try {
        await handle.writeFile(buffer);
      } finally {
        await handle.close();
      }

      return await images.create({
        slug,
        title: input.title,
        tags: input.tags
      });
    } catch (err) {
      if (created) await removeFile(path);
      if (err.code === "EEXIST") fail(409, "Image already exists.");
      throw err;
    }
  },

  async updateImage(imageId, changes) {
    return images.update({ slug: imageId, changes });
  },

  async deleteImage(imageId) {
    const slug = str(imageId);
    const path = imagePath(slug);

    await db.$transaction(async tx => {
      const item = await tx.image.findUnique({ where: { slug } });
      if (!item) fail(404, "Image not found.");

      await requireUnused(tx, slug);
      await tx.image.delete({ where: { slug } });
    });

    try {
      await removeFile(path);
    } catch {
      return { deleted: true, cleanupPending: true };
    }

    return { deleted: true };
  },

  // SVGs

  async getSVGs(filters = {}) {
    return svg.list(filters);
  },

  async getSVG(svgId) {
    return svg.get({ slug: svgId });
  },

  async createSVG(input) {
    return svg.create(input);
  },

  async updateSVG(svgId, changes) {
    return svg.update({ slug: svgId, changes });
  },

  async bulkCreateSVGs(slugs) {
    return svg.bulkCreate({ slugs });
  },

  async deleteSVG(svgId) {
    const slug = str(svgId);

    return db.$transaction(async tx => {
      const item = await tx.svg.findUnique({ where: { slug } });
      if (!item) fail(404, "SVG not found.");

      await requireUnused(tx, slug, true);
      await tx.svg.delete({ where: { slug } });

      return { deleted: true };
    });
  },

  // Combined shared Media catalogue

  async getAssets(filters = {}) {
    const search = str(filters.search);
    const where = search ? {
      OR: [
        { slug: { contains: search } },
        { title: { contains: search } }
      ]
    } : {};

    const select = {
      slug: true, title: true, tags: true, createdAt: true
    };

    const [images, svgs, audios] = await Promise.all([
      db.image.findMany({ where, select }),
      db.svg.findMany({ where, select }),
      db.audio.findMany({
        where: { ...where, librarySlug: null },
        select
      })
    ]);

    return [
      ...images.map(item => ({ type: "image", ...shape(item) })),
      ...svgs.map(item => ({ type: "svg", ...shape(item) })),
      ...audios.map(item => ({ type: "audio", ...shape(item) }))
    ];
  }
};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superStudent/SuperStudentManagement.js
// ========================================

import db from "../../../db.js";
import { fail } from "../../../system/fail.js";

const SELECT = {
  id: true,
  email: true,
  name: true,
  createdAt: true
};

export const SuperStudentManagement = {

  async getStudents(filters = {}) {
    const where = {};
    const search = typeof filters.search === "string"
      ? filters.search.trim()
      : "";

    if (search) {
      where.OR = [
        { email: { contains: search } },
        { name: { contains: search } }
      ];
    }

    return db.user.findMany({
      where,
      select: SELECT,
      orderBy: { createdAt: "desc" }
    });
  },

  async getStudent(studentId) {
    if (!Number.isInteger(studentId) || studentId < 1)
      fail(400, "Invalid Student ID.");

    const student = await db.user.findUnique({
      where: { id: studentId },
      select: SELECT
    });

    if (!student) fail(404, "Student not found.");
    return student;
  }
};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superSubscriptions/SuperSubscriptions.js
// ========================================

import db from "../../../db.js";
import { fail } from "../../../system/fail.js";

const str = value => typeof value === "string" ? value.trim() : "";

function isActive(s, now = new Date()) {
  return s.startsAt <= now &&
    !s.cancelledAt &&
    (s.endsAt === null || s.endsAt >= now);
}

function addMonths(date, months) {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

export const SuperSubscriptions = {

  async list(filters = {}) {
    const where = {};

    if (filters.courseSlug)
      where.courseSlug = str(filters.courseSlug);

    if (filters.userEmail) {
      const user = await db.user.findUnique({
        where: { email: str(filters.userEmail) }
      });

      if (!user) return [];
      where.userId = user.id;
    }

    const rows = await db.subscription.findMany({
      where,
      include: {
        user: { select: { id: true, email: true, name: true } },
        course: { select: { slug: true, title: true } }
      },
      orderBy: { startsAt: "desc" }
    });

    const now = new Date();
    const result = rows.map(s => ({ ...s, active: isActive(s, now) }));

    return typeof filters.active === "boolean"
      ? result.filter(s => s.active === filters.active)
      : result;
  },

  async grant(input) {
    const userEmail = str(input.userEmail);
    const courseSlug = str(input.courseSlug);
    const lifetime = input.lifetime === true;
    const months = Number(input.months);

    if (!userEmail) fail(400, "Student email is required.");
    if (!courseSlug) fail(400, "Course slug is required.");

    if (!lifetime && (!Number.isInteger(months) || months < 1 || months > 36))
      fail(400, "Subscription duration must be between 1 and 36 months.");

    const amount = input.amount == null ? null : Number(input.amount);

    if (amount !== null && (!Number.isInteger(amount) || amount < 0))
      fail(400, "Invalid subscription amount.");

    return db.$transaction(async tx => {
      const user = await tx.user.findUnique({
        where: { email: userEmail }
      });

      if (!user) fail(404, "Student not found.");

      const course = await tx.course.findUnique({
        where: { slug: courseSlug }
      });

      if (!course) fail(404, "Course not found.");

      const now = new Date();

      const existing = await tx.subscription.findMany({
        where: {
          userId: user.id,
          courseSlug,
          cancelledAt: null
        }
      });

      const active = existing.filter(s => isActive(s, now) || s.startsAt > now);

      if (active.some(s => s.endsAt === null))
        fail(409, "Student already has lifetime access to this Course.");

      const startsAt = active.reduce(
        (latest, s) => s.endsAt > latest ? s.endsAt : latest,
        now
      );

      const endsAt = lifetime ? null : addMonths(startsAt, months);

      return tx.subscription.create({
        data: {
          userId: user.id,
          courseSlug,
          startsAt,
          endsAt,
          amount
        }
      });
    });
  },

  async revoke(subscriptionId) {
    if (!Number.isInteger(subscriptionId) || subscriptionId < 1)
      fail(400, "Invalid Subscription ID.");

    return db.$transaction(async tx => {
      const subscription = await tx.subscription.findUnique({
        where: { id: subscriptionId }
      });

      if (!subscription) fail(404, "Subscription not found.");
      if (subscription.cancelledAt) fail(409, "Subscription already cancelled.");

      return tx.subscription.update({
        where: { id: subscriptionId },
        data: { cancelledAt: new Date() }
      });
    });
  }
};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superSyllabus/SuperCourse.js
// ========================================


import db from "../../../db.js";
import { CourseAccess } from "@prisma/client";
import { fail } from "../../../system/fail.js";

const ORDER = [{ sortOrder: "asc" }, { slug: "asc" }];
const ACCESS = Object.values(CourseAccess);

function str(value) {
  return typeof value === "string" ? value.trim() : "";
}

function parseList(value) {
  try {
    const list = JSON.parse(value ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function fields(src) {
  const data = {};

  if (src.title !== undefined) {
    if (!str(src.title)) fail(400, "Title cannot be empty.");
    data.title = str(src.title);
  }

  if (src.description !== undefined) data.description = src.description;
  if (src.thumbnail !== undefined) data.thumbnail = src.thumbnail;

  if (src.access !== undefined) {
    if (!ACCESS.includes(src.access)) fail(400, "Invalid Course access.");
    data.access = src.access;
  }

  if (src.price !== undefined) {
    const price = Number(src.price);
    if (!Number.isInteger(price) || price < 0) fail(400, "Invalid price.");
    data.price = price;
  }

  if (src.sortOrder !== undefined) {
    const sortOrder = Number(src.sortOrder);
    if (!Number.isInteger(sortOrder)) fail(400, "Invalid sort order.");
    data.sortOrder = sortOrder;
  }

  if (src.isActive !== undefined) {
    if (typeof src.isActive !== "boolean") fail(400, "Invalid active state.");
    data.isActive = src.isActive;
  }

  return data;
}

async function mustExist(client, slug) {
  const course = await client.course.findUnique({ where: { slug } });
  if (!course) fail(404, `Course "${slug}" not found.`);
  return course;
}

export const SuperCourse = {

  async getCourses(filters = {}) {
    const where = {};

    if (filters.access !== undefined) {
      if (!ACCESS.includes(filters.access)) fail(400, "Invalid Course access.");
      where.access = filters.access;
    }

    if (filters.isActive !== undefined) {
      if (typeof filters.isActive !== "boolean") fail(400, "Invalid active state.");
      where.isActive = filters.isActive;
    }

    return db.course.findMany({ where, orderBy: ORDER });
  },

  async getCourse(courseId) {
    return mustExist(db, str(courseId));
  },

  async createCourse(input) {
    const slug = str(input.slug);
    if (!slug) fail(400, "Course slug is required.");
    if (!str(input.title)) fail(400, "Course title is required.");

    try {
      return await db.course.create({
        data: { slug, ...fields(input) }
      });
    } catch (err) {
      if (err.code === "P2002") fail(409, `Course "${slug}" already exists.`);
      throw err;
    }
  },

  async updateCourse(courseId, changes) {
    const slug = str(courseId);
    await mustExist(db, slug);

    const data = fields(changes ?? {});
    if (!Object.keys(data).length) fail(400, "Nothing to update.");

    return db.course.update({ where: { slug }, data });
  },

  async deleteCourse(courseId) {
    const slug = str(courseId);

    return db.$transaction(async tx => {
      await mustExist(tx, slug);

      const [groups, decks, subscriptions] = await Promise.all([
        tx.group.count({ where: { courseSlug: slug } }),
        tx.library.count({ where: { courseSlug: slug } }),
        tx.subscription.count({ where: { courseSlug: slug } })
      ]);

      if (groups || decks || subscriptions)
        fail(409, "Course contains Groups, Library items or Subscriptions.");

      await tx.course.delete({ where: { slug } });

      const admins = await tx.admin.findMany({
        select: { id: true, courseSlugs: true }
      });

      for (const admin of admins) {
        const courses = parseList(admin.courseSlugs);

        if (courses.includes(slug)) {
          await tx.admin.update({
            where: { id: admin.id },
            data: { courseSlugs: JSON.stringify(courses.filter(s => s !== slug)) }
          });
        }
      }

      return { ok: true };
    });
  }
};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superSyllabus/SuperGroup.js
// ========================================


import db from "../../../db.js";
import { fail } from "../../../system/fail.js";

const ORDER = [{ sortOrder: "asc" }, { id: "asc" }];

function str(value) {
  return typeof value === "string" ? value.trim() : "";
}

function fields(src) {
  const data = {};

  if (src.title !== undefined) {
    if (!str(src.title)) fail(400, "Title cannot be empty.");
    data.title = str(src.title);
  }

  if (src.description !== undefined) data.description = src.description;
  if (src.thumbnail !== undefined) data.thumbnail = src.thumbnail;

  return data;
}

async function mustExist(client, groupId) {
  if (!Number.isInteger(groupId) || groupId < 1)
    fail(400, "Invalid Group ID.");

  const group = await client.group.findUnique({ where: { id: groupId } });
  if (!group) fail(404, "Group not found.");
  return group;
}

export const SuperGroup = {

  async getGroups(courseId) {
    const courseSlug = str(courseId);
    if (!courseSlug) fail(400, "Course slug is required.");

    return db.group.findMany({
      where: { courseSlug },
      orderBy: ORDER
    });
  },

  async getGroup(groupId) {
    return mustExist(db, groupId);
  },

  async createGroup(input) {
    const courseSlug = str(input.courseSlug);
    const slug = str(input.slug);

    if (!courseSlug) fail(400, "Course slug is required.");
    if (!slug) fail(400, "Group slug is required.");
    if (!str(input.title)) fail(400, "Group title is required.");

    try {
      return await db.$transaction(async tx => {
        const course = await tx.course.findUnique({
          where: { slug: courseSlug }
        });

        if (!course) fail(404, "Course not found.");

        const last = await tx.group.findFirst({
          where: { courseSlug },
          orderBy: { sortOrder: "desc" },
          select: { sortOrder: true }
        });

        return tx.group.create({
          data: {
            courseSlug,
            slug,
            ...fields(input),
            sortOrder: (last?.sortOrder ?? -1) + 1
          }
        });
      });
    } catch (err) {
      if (err.code === "P2002") fail(409, "Group already exists in this Course.");
      throw err;
    }
  },

  async updateGroup(groupId, changes) {
    await mustExist(db, groupId);

    const data = fields(changes ?? {});
    if (!Object.keys(data).length) fail(400, "Nothing to update.");

    return db.group.update({
      where: { id: groupId },
      data
    });
  },

  async deleteGroup(groupId) {
    return db.$transaction(async tx => {
      const group = await mustExist(tx, groupId);

      const count = await tx.library.count({
        where: {
          courseSlug: group.courseSlug,
          groupSlug: group.slug
        }
      });

      if (count) fail(409, "Group contains Library items.");

      await tx.group.delete({ where: { id: groupId } });

      return { ok: true };
    });
  },

  async reorderGroups(courseId, slugs) {
    const courseSlug = str(courseId);
    if (!courseSlug) fail(400, "Course slug is required.");

    return db.$transaction(async tx => {
      const course = await tx.course.findUnique({
        where: { slug: courseSlug }
      });

      if (!course) fail(404, "Course not found.");

      const groups = await tx.group.findMany({
        where: { courseSlug },
        select: { id: true, slug: true }
      });

      const known = new Map(groups.map(g => [g.slug, g.id]));

      const valid =
        Array.isArray(slugs) &&
        slugs.length === known.size &&
        new Set(slugs).size === slugs.length &&
        slugs.every(slug => known.has(slug));

      if (!valid)
        fail(400, "Supply every Group slug exactly once.");

      for (const [sortOrder, slug] of slugs.entries()) {
        await tx.group.update({
          where: { id: known.get(slug) },
          data: { sortOrder }
        });
      }

      return tx.group.findMany({
        where: { courseSlug },
        orderBy: ORDER
      });
    });
  }
};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superSyllabus/SuperSyllabus.js
// ========================================


import db from "../../../db.js";
import { ContentType, LibraryStatus } from "@prisma/client";
import { fail } from "../../../system/fail.js";
import { trackEvent } from "../../../modules/analytics.js";

const TYPES = Object.values(ContentType);
const STATUSES = Object.values(LibraryStatus);
const PLACEHOLDER_AUDIO = ["music.mp3", "music.opus"];
const ORDER = [{ sortOrder: "asc" }, { slug: "asc" }];
const str = value => typeof value === "string" ? value.trim() : "";

function parseList(value) {
  try {
    const list = JSON.parse(value ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function shape(item) {
  return { ...item, tags: parseList(item.tags) };
}

function withFlags(item) {
  const { body, narration, ...rest } = item;
  let hasDeck = false;
  let hasAudio = !!item.primaryAudioSlug;

  try {
    const deck = JSON.parse(body);
    hasDeck = Array.isArray(deck?.deck) && deck.deck.length > 0;
    hasAudio ||= !!deck?.audio && !PLACEHOLDER_AUDIO.includes(deck.audio);
  } catch {}

  return { ...shape(rest), hasDeck, hasAudio, hasNarration: !!narration?.trim() };
}

function jsonText(value) {
  if (value === null || typeof value === "string") return value;
  if (typeof value === "object") return JSON.stringify(value);
  fail(400, "Invalid content.");
}

function fields(input) {
  const data = {};

  if (input.title !== undefined) {
    if (!str(input.title)) fail(400, "Title cannot be empty.");
    data.title = str(input.title);
  }

  for (const key of ["description", "thumbnail", "narration"]) {
    if (input[key] !== undefined) data[key] = input[key];
  }

  if (input.body !== undefined) data.body = jsonText(input.body);
  if (input.meta !== undefined) data.meta = jsonText(input.meta);

  if (input.tags !== undefined) {
    if (!Array.isArray(input.tags) ||
        !input.tags.every(tag => typeof tag === "string" && tag.trim()))
      fail(400, "Invalid tags.");

    data.tags = JSON.stringify([...new Set(input.tags.map(str))]);
  }

  if (input.sortOrder !== undefined) {
    const sortOrder = Number(input.sortOrder);
    if (!Number.isInteger(sortOrder)) fail(400, "Invalid sort order.");
    data.sortOrder = sortOrder;
  }

  if (input.allowCommunication !== undefined) {
    if (typeof input.allowCommunication !== "boolean")
      fail(400, "Invalid communication setting.");

    data.allowCommunication = input.allowCommunication;
  }

  return data;
}

async function mustExist(client, deckId) {
  const item = await client.library.findUnique({
    where: { slug: str(deckId) }
  });

  if (!item) fail(404, "Library item not found.");
  return item;
}

async function requireGroup(client, courseSlug, groupSlug) {
  const group = await client.group.findUnique({
    where: { courseSlug_slug: { courseSlug, slug: groupSlug } }
  });

  if (!group) fail(404, "Group not found in Course.");
}

function hasAssignment(item) {
  return item.deckAssignedToId !== null ||
    item.audioAssignedToId !== null ||
    item.submittedAt !== null;
}

async function requireNoAssignments(client, item) {
  const retimings = await client.audio.count({
    where: {
      librarySlug: item.slug,
      retimingAssignedToId: { not: null }
    }
  });

  if (hasAssignment(item) || retimings)
    fail(409, "Library item has outstanding assignments.");
}

function recordPublish(item) {
  trackEvent("lesson.publish", {
    slug: item.slug,
    courseSlug: item.courseSlug,
    role: "admin"
  });
}

export const SuperSyllabus = {

  async getDecks(filters = {}) {
    const where = {};

    if (filters.courseSlug) where.courseSlug = str(filters.courseSlug);
    if (filters.groupSlug) where.groupSlug = str(filters.groupSlug);
    if (filters.tag) where.tags = { contains: JSON.stringify(filters.tag) };

    if (filters.type) {
      if (!TYPES.includes(filters.type)) fail(400, "Invalid content type.");
      where.type = filters.type;
    }

    if (filters.status) {
      const statuses = Array.isArray(filters.status)
        ? filters.status : [filters.status];

      if (!statuses.every(s => STATUSES.includes(s)))
        fail(400, "Invalid Library status.");

      where.status = { in: statuses };
    }

    const items = await db.library.findMany({ where, orderBy: ORDER });
    return items.map(withFlags);
  },

  async getDeck(deckId) {
    return shape(await mustExist(db, deckId));
  },

  async createDeck(input) {
    const slug = str(input.slug);
    const courseSlug = str(input.courseSlug);
    const groupSlug = str(input.groupSlug);
    const type = input.type ?? ContentType.PLAYER;
    const status = input.status ?? LibraryStatus.DRAFT;

    if (!slug || !courseSlug || !groupSlug)
      fail(400, "Slug, Course and Group are required.");

    if (!TYPES.includes(type)) fail(400, "Invalid content type.");

    if (![LibraryStatus.DRAFT, LibraryStatus.PUBLISHED].includes(status))
      fail(400, "Invalid initial status.");

    if (type === ContentType.PLAYER && status !== LibraryStatus.DRAFT)
      fail(400, "A new Deck must begin as a Draft.");

    try {
      const item = await db.$transaction(async tx => {
        await requireGroup(tx, courseSlug, groupSlug);

        return tx.library.create({
          data: {
            ...fields(input),
            slug,
            courseSlug,
            groupSlug,
            type,
            status,
            title: str(input.title) || slug
          }
        });
      });

      if (item.status === LibraryStatus.PUBLISHED) recordPublish(item);
      return shape(item);
    } catch (err) {
      if (err.code === "P2002") fail(409, "Library slug already exists.");
      throw err;
    }
  },

  async updateDeck(deckId, changes = {}) {
    const result = await db.$transaction(async tx => {
      const item = await mustExist(tx, deckId);
      const data = fields(changes);

      const editingContent =
        changes.body !== undefined || changes.narration !== undefined;

      if (item.type === ContentType.PLAYER && editingContent &&
          (item.status !== LibraryStatus.DRAFT || item.frozenAt || hasAssignment(item)))
        fail(409, "Deck content is locked.");

      if (changes.status !== undefined && changes.status !== item.status) {
        if (item.type === ContentType.PLAYER)
          fail(409, "Use the Deck production workflow to change publication status.");

        if (![LibraryStatus.DRAFT, LibraryStatus.PUBLISHED].includes(changes.status))
          fail(400, "Invalid status.");

        data.status = changes.status;
      }

      if (changes.courseSlug !== undefined || changes.groupSlug !== undefined) {
        data.courseSlug = str(changes.courseSlug ?? item.courseSlug);
        data.groupSlug = str(changes.groupSlug ?? item.groupSlug);
        await requireGroup(tx, data.courseSlug, data.groupSlug);
      }

      if (!Object.keys(data).length) fail(400, "Nothing to update.");

      const updated = await tx.library.update({
        where: { slug: item.slug },
        data
      });

      return {
        item: updated,
        published: item.status !== LibraryStatus.PUBLISHED &&
          updated.status === LibraryStatus.PUBLISHED
      };
    });

    if (result.published) recordPublish(result.item);
    return shape(result.item);
  },

  async archiveDeck(deckId) {
    return db.$transaction(async tx => {
      const item = await mustExist(tx, deckId);
      await requireNoAssignments(tx, item);

      return shape(await tx.library.update({
        where: { slug: item.slug },
        data: { status: LibraryStatus.ARCHIVED }
      }));
    });
  },

  // Only unused Drafts can be permanently deleted.
  async deleteDeck(deckId) {
    return db.$transaction(async tx => {
      const item = await mustExist(tx, deckId);
      await requireNoAssignments(tx, item);

      if (item.status !== LibraryStatus.DRAFT || item.frozenAt)
        fail(409, "Only unfrozen Drafts can be deleted.");

      const [versions, feedback] = await Promise.all([
        tx.audio.count({ where: { librarySlug: item.slug } }),
        tx.feedback.count({ where: { librarySlug: item.slug } })
      ]);

      if (versions || feedback || withFlags(item).hasAudio)
        fail(409, "Library item has dependent content or history.");

      await tx.library.delete({ where: { slug: item.slug } });
      return { ok: true };
    });
  }
};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superTeacher/AudioAssignment.js
// ========================================

import db from "../../../db.js";
import { ContentType } from "@prisma/client";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  AUDIO_ASSIGNED: "AudioAssigned",
  AUDIO_UNASSIGNED: "AudioUnassigned"
});

function validateTeacherId(teacherId) {
  if (!Number.isInteger(teacherId)) throw new Error("Invalid Teacher ID");
}

function normalizeDeckSlugs(deckId) {
  const slugs = [...new Set(Array.isArray(deckId) ? deckId : [deckId])];
  if (!slugs.length || slugs.some(s => typeof s !== "string" || !s.trim()))
    throw new Error("Invalid Deck selection");
  return slugs;
}

async function recordEvents(tx, name, deckSlugs, metadata) {
  await tx.events.createMany({
    data: deckSlugs.map(deckSlug => ({
      type: EventType.PRODUCTION,
      name,
      metadata: JSON.stringify({ ...metadata, deckSlug })
    }))
  });
}

export const AudioAssignment = {

  async getAssignedAudios(teacherId) {
    validateTeacherId(teacherId);

    return db.library.findMany({
      where: {
        type: ContentType.PLAYER,
        audioAssignedToId: teacherId,
        frozenAt: { not: null }
      }
    });
  },

  async assignAudio(teacherId, deckId, showExistingVersions = false) {
    validateTeacherId(teacherId);
    const deckSlugs = normalizeDeckSlugs(deckId);

    if (typeof showExistingVersions !== "boolean")
      throw new Error("Invalid Version visibility");

    return db.$transaction(async tx => {
      const teacher = await tx.admin.findUnique({ where: { id: teacherId } });

      if (!teacher || !teacher.isActive)
        throw new Error("Teacher unavailable");

      const result = await tx.library.updateMany({
        where: {
          slug: { in: deckSlugs },
          type: ContentType.PLAYER,
          frozenAt: { not: null },
          audioAssignedToId: null
        },
        data: {
          audioAssignedToId: teacherId,
          showExistingVersions
        }
      });

      if (result.count !== deckSlugs.length)
        throw new Error("One or more Decks cannot be assigned for Audio");

      await recordEvents(tx, EventName.AUDIO_ASSIGNED, deckSlugs, {
        teacherId, showExistingVersions
      });

      return { teacherId, deckSlugs, count: result.count };
    });
  },

  async unassignAudio(teacherId, deckId) {
    validateTeacherId(teacherId);
    const deckSlugs = normalizeDeckSlugs(deckId);

    return db.$transaction(async tx => {
      const result = await tx.library.updateMany({
        where: {
          slug: { in: deckSlugs },
          type: ContentType.PLAYER,
          audioAssignedToId: teacherId
        },
        data: {
          audioAssignedToId: null,
          showExistingVersions: false
        }
      });

      if (result.count !== deckSlugs.length)
        throw new Error("One or more Audio assignments cannot be removed");

      await recordEvents(tx, EventName.AUDIO_UNASSIGNED, deckSlugs, { teacherId });

      return { teacherId, deckSlugs, count: result.count };
    });
  }

};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superTeacher/DeckSubmission.js
// ========================================

import db from "../../../db.js";
import { ContentType, LibraryStatus } from "@prisma/client";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });
const EventName = Object.freeze({
  DECK_RETURNED: "DeckReturned",
  DECK_ACCEPTED: "DeckAccepted"
});

function validateDeckId(deckId) {
  if (typeof deckId !== "string" || !deckId.trim())
    throw new Error("Invalid Deck ID");
}

function submittedWhere(deckId) {
  return {
    slug: deckId,
    type: ContentType.PLAYER,
    status: LibraryStatus.DRAFT,
    deckAssignedToId: { not: null },
    submittedAt: { not: null },
    frozenAt: null
  };
}

async function decide(deckId, accept) {
  validateDeckId(deckId);

  return db.$transaction(async tx => {
    const deck = await tx.library.findFirst({
      where: submittedWhere(deckId)
    });

    if (!deck) throw new Error("Deck is not awaiting review");

    const data = accept
      ? { frozenAt: new Date(), deckAssignedToId: null, submittedAt: null }
      : { submittedAt: null };

    const result = await tx.library.updateMany({
      where: {
        ...submittedWhere(deckId),
        deckAssignedToId: deck.deckAssignedToId,
        submittedAt: deck.submittedAt
      },
      data
    });

    if (result.count !== 1)
      throw new Error("Deck review decision failed");

    await tx.events.create({
      data: {
        type: EventType.PRODUCTION,
        name: accept ? EventName.DECK_ACCEPTED : EventName.DECK_RETURNED,
        metadata: JSON.stringify({
          teacherId: deck.deckAssignedToId,
          deckSlug: deckId
        })
      }
    });

    return tx.library.findUnique({ where: { slug: deckId } });
  });
}

export const DeckSubmission = {

  async reviewDeck(deckId) {
    validateDeckId(deckId);

    return db.library.findFirst({
      where: submittedWhere(deckId)
    });
  },

  async acceptDeck(deckId) {
    return decide(deckId, true);
  },

  async sendBackDeck(deckId) {
    return decide(deckId, false);
  }

};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superTeacher/RetimingAssignment.js
// ========================================

import db from "../../../db.js";
import { ContentType } from "@prisma/client";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  RETIMING_ASSIGNED: "RetimingAssigned",
  RETIMING_UNASSIGNED: "RetimingUnassigned"
});

function validateTeacherId(teacherId) {
  if (!Number.isInteger(teacherId)) throw new Error("Invalid Teacher ID");
}

function normalizeAudioSlugs(audioId) {
  const slugs = [...new Set(Array.isArray(audioId) ? audioId : [audioId])];
  if (!slugs.length || slugs.some(s => typeof s !== "string" || !s.trim()))
    throw new Error("Invalid Version selection");
  return slugs;
}

function retimableWhere() {
  return {
    publishedAt: null,
    primaryFor: { is: null },
    library: {
      is: {
        type: ContentType.PLAYER,
        frozenAt: { not: null }
      }
    }
  };
}

async function recordEvents(tx, name, audioSlugs, teacherId) {
  await tx.events.createMany({
    data: audioSlugs.map(audioSlug => ({
      type: EventType.PRODUCTION,
      name,
      metadata: JSON.stringify({ teacherId, audioSlug })
    }))
  });
}

export const RetimingAssignment = {

  async getAssignedRetimings(teacherId) {
    validateTeacherId(teacherId);

    return db.audio.findMany({
      where: {
        ...retimableWhere(),
        retimingAssignedToId: teacherId
      },
      include: { library: true }
    });
  },

  async assignRetiming(teacherId, audioId) {
    validateTeacherId(teacherId);
    const audioSlugs = normalizeAudioSlugs(audioId);

    return db.$transaction(async tx => {
      const teacher = await tx.admin.findUnique({ where: { id: teacherId } });

      if (!teacher || !teacher.isActive)
        throw new Error("Teacher unavailable");

      const result = await tx.audio.updateMany({
        where: {
          ...retimableWhere(),
          slug: { in: audioSlugs },
          retimingAssignedToId: null
        },
        data: {
          retimingAssignedToId: teacherId
        }
      });

      if (result.count !== audioSlugs.length)
        throw new Error("One or more Versions cannot be assigned for Retiming");

      await recordEvents(tx, EventName.RETIMING_ASSIGNED, audioSlugs, teacherId);

      return { teacherId, audioSlugs, count: result.count };
    });
  },

  async unassignRetiming(teacherId, audioId) {
    validateTeacherId(teacherId);
    const audioSlugs = normalizeAudioSlugs(audioId);

    return db.$transaction(async tx => {
      const result = await tx.audio.updateMany({
        where: {
          slug: { in: audioSlugs },
          retimingAssignedToId: teacherId
        },
        data: {
          retimingAssignedToId: null
        }
      });

      if (result.count !== audioSlugs.length)
        throw new Error("One or more Retiming assignments cannot be removed");

      await recordEvents(tx, EventName.RETIMING_UNASSIGNED, audioSlugs, teacherId);

      return { teacherId, audioSlugs, count: result.count };
    });
  }

};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superTeacher/SuperTeacher.js
// ========================================

import db from "../../../db.js";
import { ContentType, LibraryStatus } from "@prisma/client";
import { DeckSubmission } from "./DeckSubmission.js";
import { AudioAssignment } from "./AudioAssignment.js";
import { RetimingAssignment } from "./RetimingAssignment.js";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  DECK_ASSIGNED: "DeckAssigned",
  DECK_UNASSIGNED: "DeckUnassigned",
  DECK_REASSIGNED: "DeckReassigned"
});

function validateTeacherId(teacherId) {
  if (!Number.isInteger(teacherId)) throw new Error("Invalid Teacher ID");
}

function normalizeDeckSlugs(deckId) {
  const slugs = [...new Set(Array.isArray(deckId) ? deckId : [deckId])];
  if (!slugs.length || slugs.some(s => typeof s !== "string" || !s.trim()))
    throw new Error("Invalid Deck selection");
  return slugs;
}

async function requireActiveTeacher(tx, teacherId) {
  const teacher = await tx.admin.findUnique({ where: { id: teacherId } });
  if (!teacher || !teacher.isActive) throw new Error("Teacher unavailable");
  return teacher;
}

async function recordDeckEvents(tx, name, deckSlugs, metadata) {
  await tx.events.createMany({
    data: deckSlugs.map(deckSlug => ({
      type: EventType.PRODUCTION,
      name,
      metadata: JSON.stringify({ ...metadata, deckSlug })
    }))
  });
}

export const SuperTeacher = {

  async getDashboard(teacherId) {},

  async getAssignedDecks(teacherId) {
    validateTeacherId(teacherId);

    return db.library.findMany({
      where: {
        type: ContentType.PLAYER,
        deckAssignedToId: teacherId,
        frozenAt: null
      }
    });
  },

  async getVersions(teacherId) {},
  async getRecentlyCompleted(teacherId) {},

  // Deck assignment
  async assignDeck(teacherId, deckId) {
    validateTeacherId(teacherId);
    const deckSlugs = normalizeDeckSlugs(deckId);

    return db.$transaction(async tx => {
      await requireActiveTeacher(tx, teacherId);

      const result = await tx.library.updateMany({
        where: {
          slug: { in: deckSlugs },
          type: ContentType.PLAYER,
          status: LibraryStatus.DRAFT,
          deckAssignedToId: null,
          frozenAt: null
        },
        data: { deckAssignedToId: teacherId, submittedAt: null }
      });

      if (result.count !== deckSlugs.length)
        throw new Error("One or more Decks cannot be assigned");

      await recordDeckEvents(tx, EventName.DECK_ASSIGNED, deckSlugs, {
        teacherId
      });

      return { teacherId, deckSlugs, count: result.count };
    });
  },

  // Deck unassignment
  async unassignDeck(teacherId, deckId) {
    validateTeacherId(teacherId);
    const deckSlugs = normalizeDeckSlugs(deckId);

    return db.$transaction(async tx => {
      const result = await tx.library.updateMany({
        where: {
          slug: { in: deckSlugs },
          type: ContentType.PLAYER,
          deckAssignedToId: teacherId,
          frozenAt: null
        },
        data: { deckAssignedToId: null, submittedAt: null }
      });

      if (result.count !== deckSlugs.length)
        throw new Error("One or more Decks cannot be unassigned");

      await recordDeckEvents(tx, EventName.DECK_UNASSIGNED, deckSlugs, {
        teacherId
      });

      return { teacherId, deckSlugs, count: result.count };
    });
  },

  // Deck reassignment
  async reassignDeck(fromTeacherId, toTeacherId, deckId) {
    validateTeacherId(fromTeacherId);
    validateTeacherId(toTeacherId);

    if (fromTeacherId === toTeacherId) throw new Error("Same Teacher");

    const deckSlugs = normalizeDeckSlugs(deckId);

    return db.$transaction(async tx => {
      await requireActiveTeacher(tx, toTeacherId);

      const result = await tx.library.updateMany({
        where: {
          slug: { in: deckSlugs },
          type: ContentType.PLAYER,
          status: LibraryStatus.DRAFT,
          deckAssignedToId: fromTeacherId,
          frozenAt: null
        },
        data: { deckAssignedToId: toTeacherId, submittedAt: null }
      });

      if (result.count !== deckSlugs.length)
        throw new Error("One or more Decks cannot be reassigned");

      await recordDeckEvents(tx, EventName.DECK_REASSIGNED, deckSlugs, {
        fromTeacherId, toTeacherId
      });

      return { fromTeacherId, toTeacherId, deckSlugs, count: result.count };
    });
  },

  // Production modules
  ...DeckSubmission,
  ...AudioAssignment,
  ...RetimingAssignment

};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superTeacher/SuperTeacherManagement.js
// ========================================


import db from "../../../db.js";
import { AdminRole } from "@prisma/client";
import { fail } from "../../../system/fail.js";
import { hashPassword } from "../../../system/auth.js";

function parseList(value) {
  try {
    const list = JSON.parse(value ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function shape(teacher) {
  const { password, ...safe } = teacher;
  return { ...safe, courseSlugs: parseList(safe.courseSlugs) };
}

function slugList(value) {
  if (!Array.isArray(value) || !value.every(s => typeof s === "string" && s.trim()))
    fail(400, "Invalid Course slug list.");

  return JSON.stringify([...new Set(value.map(s => s.trim()))]);
}

function validatePassword(password) {
  if (typeof password !== "string" || password.length < 6)
    fail(400, "Password must be at least 6 characters.");
}

async function mustExist(client, teacherId) {
  if (!Number.isInteger(teacherId) || teacherId < 1)
    fail(400, "Invalid Teacher ID.");

  const teacher = await client.admin.findFirst({
    where: { id: teacherId, role: AdminRole.ADMIN }
  });

  if (!teacher) fail(404, "Teacher not found.");
  return teacher;
}

export const SuperTeacherManagement = {

  async getTeachers(filters = {}) {
    const where = { role: AdminRole.ADMIN };

    if (filters.isActive !== undefined) {
      if (typeof filters.isActive !== "boolean")
        fail(400, "Invalid active state.");
      where.isActive = filters.isActive;
    }

    const teachers = await db.admin.findMany({
      where,
      orderBy: { email: "asc" }
    });

    return teachers.map(shape);
  },

  async getTeacher(teacherId) {
    return shape(await mustExist(db, teacherId));
  },

  async makeTeacher(input) {
    const email = typeof input.email === "string" ? input.email.trim() : "";

    if (!email || !email.includes("@"))
      fail(400, "A valid email is required.");

    validatePassword(input.password);

    if (input.role !== undefined && input.role !== AdminRole.ADMIN)
      fail(403, "Only Teacher accounts can be created.");

    try {
      return shape(await db.admin.create({
        data: {
          email,
          password: await hashPassword(input.password),
          role: AdminRole.ADMIN,
          courseSlugs: slugList(input.courseSlugs ?? [])
        }
      }));
    } catch (err) {
      if (err.code === "P2002") fail(409, "Teacher email already exists.");
      throw err;
    }
  },

  async updateTeacher(teacherId, changes = {}) {
    const data = {};

    if (changes.password !== undefined) {
      validatePassword(changes.password);
      data.password = await hashPassword(changes.password);
    }

    if (changes.courseSlugs !== undefined)
      data.courseSlugs = slugList(changes.courseSlugs);

    if (changes.role !== undefined && changes.role !== AdminRole.ADMIN)
      fail(403, "Teacher role cannot be changed.");

    if (changes.isActive !== undefined) {
      if (typeof changes.isActive !== "boolean")
        fail(400, "Invalid active state.");

      data.isActive = changes.isActive;
    }

    if (!Object.keys(data).length) fail(400, "Nothing to update.");

    return db.$transaction(async tx => {
      await mustExist(tx, teacherId);

      if (data.isActive === false) {
        const [decks, audios, retimings] = await Promise.all([
          tx.library.count({ where: { deckAssignedToId: teacherId } }),
          tx.library.count({ where: { audioAssignedToId: teacherId } }),
          tx.audio.count({ where: { retimingAssignedToId: teacherId } })
        ]);

        if (decks || audios || retimings)
          fail(409, "Unassign all Decks, Audios and Retimings before deactivation.");
      }

      return shape(await tx.admin.update({
        where: { id: teacherId },
        data
      }));
    });
  }
};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superTeacher/SuperTeacherQueries.js
// ========================================


import db from "../../../db.js";
import { fail } from "../../../system/fail.js";
import { SuperTeacher } from "./SuperTeacher.js";
import { SuperTeacherManagement } from "./SuperTeacherManagement.js";
import { SuperEvents } from "../superEvents/SuperEvents.js";

const COMPLETION_EVENTS = Object.freeze([
  "DeckAccepted",
  "VersionUploaded",
  "VersionRetimed"
]);

export const SuperTeacherQueries = {

  async getVersions(teacherId, filters = {}) {
    await SuperTeacherManagement.getTeacher(teacherId);

    const where = {
      uploadedById: teacherId,
      librarySlug: { not: null }
    };

    if (filters.unreviewed !== undefined) {
      if (typeof filters.unreviewed !== "boolean")
        fail(400, "Invalid review filter.");

      where.viewedAt = filters.unreviewed ? null : { not: null };
    }

    if (filters.deckId)
      where.librarySlug = filters.deckId;

    return db.audio.findMany({
      where,
      include: {
        library: {
          select: {
            slug: true,
            title: true,
            courseSlug: true,
            groupSlug: true,
            primaryAudioSlug: true
          }
        }
      },
      orderBy: [{ createdAt: "desc" }, { slug: "asc" }]
    });
  },

  async getRecentlyCompleted(teacherId, filters = {}) {
    await SuperTeacherManagement.getTeacher(teacherId);

    return SuperEvents.getTeacherEvents(teacherId, {
      ...filters,
      limit: filters.limit ?? 20,
      name: COMPLETION_EVENTS
    });
  },

  async getDashboard(teacherId) {
    const teacher = await SuperTeacherManagement.getTeacher(teacherId);

    const [
      AssignedDecks,
      AssignedAudios,
      AssignedRetimings,
      Versions,
      RecentlyCompleted
    ] = await Promise.all([
      SuperTeacher.getAssignedDecks(teacherId),
      SuperTeacher.getAssignedAudios(teacherId),
      SuperTeacher.getAssignedRetimings(teacherId),
      SuperTeacherQueries.getVersions(teacherId),
      SuperTeacherQueries.getRecentlyCompleted(teacherId)
    ]);

    return {
      teacher,
      AssignedDecks,
      AssignedAudios,
      AssignedRetimings,
      Versions,
      RecentlyCompleted,

      counts: {
        AssignedDecks: AssignedDecks.length,
        SubmittedDecks: AssignedDecks.filter(d => d.submittedAt !== null).length,
        AssignedAudios: AssignedAudios.length,
        AssignedRetimings: AssignedRetimings.length,
        Versions: Versions.length,
        UnreviewedVersions: Versions.filter(v => v.viewedAt === null).length
      }
    };
  }
};

// ========================================
// FILE: src/lib/server/taleem-backend/super/superVersions/SuperVersions.js
// ========================================

import db from "../../../db.js";
import { config } from "../../../../config.js";
import { ContentType, LibraryStatus } from "@prisma/client";
import { createHash, randomUUID } from "node:crypto";
import { join, basename, extname } from "node:path";
import { constants } from "node:fs";
import { access, copyFile, rename, rm } from "node:fs/promises";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  VERSION_VIEWED: "VersionViewed",
  VERSION_PUBLISHED: "VersionPublished",
  VERSION_DELETED: "VersionDeleted",
  DECK_CREATED_FROM_VERSION: "DeckCreatedFromVersion"
});

function parseJSON(value) {
  return typeof value === "string" ? JSON.parse(value) : structuredClone(value);
}

function audioPath(fileName) {
  if (!fileName || basename(fileName) !== fileName || /[\\/]/.test(fileName))
    throw new Error("Invalid Audio filename");

  if (![".mp3", ".wav", ".opus", ".ogg"].includes(extname(fileName).toLowerCase()))
    throw new Error("Invalid Audio extension");

  return join(config.contentDir, "audio", fileName);
}

function stableJSON(value) {
  if (Array.isArray(value)) return `[${value.map(stableJSON).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.keys(value).sort().map(k =>
      `${JSON.stringify(k)}:${stableJSON(value[k])}`).join(",")}}`;

  return JSON.stringify(value);
}

function stripItemTimings(item) {
  delete item.showAt;
  item.spItems?.forEach(stripItemTimings);
}

function structureHash(body) {
  const deck = parseJSON(body);
  delete deck.audio;

  for (const slide of deck.deck) {
    delete slide.start;
    delete slide.end;
    slide.data.forEach(stripItemTimings);
  }

  return createHash("sha256").update(stableJSON(deck)).digest("hex");
}

function itemShell(item) {
  const shell = {};

  if (item.name !== undefined) shell.name = item.name;
  if (item.type !== undefined) shell.type = item.type;
  if (item.showAt !== undefined) shell.showAt = item.showAt;
  if (item.spItems) shell.spItems = item.spItems.map(itemShell);

  return shell;
}

export function createTimingShell(deckSlug, body) {
  const deck = parseJSON(body);

  if (!Array.isArray(deck.deck) || !deck.deck.length)
    throw new Error("Invalid Deck structure");

  return {
    deckSlug,
    structureHash: structureHash(deck),
    deck: deck.deck.map(slide => ({
      type: slide.type,
      name: slide.name,
      start: slide.start,
      end: slide.end,
      data: slide.data.map(itemShell)
    }))
  };
}

function validTime(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function patchItem(item, shell) {
  if (!shell || item.name !== shell.name || item.type !== shell.type)
    throw new Error("Item structure mismatch");

  if (item.showAt !== undefined || shell.showAt !== undefined) {
    if (!validTime(shell.showAt)) throw new Error("Invalid item timing");
    item.showAt = shell.showAt;
  }

  const items = item.spItems || [];
  const shells = shell.spItems || [];

  if (items.length !== shells.length)
    throw new Error("Side panel structure mismatch");

  items.forEach((child, i) => patchItem(child, shells[i]));
}

export function applyVersionTimings(deckSlug, body, timings) {
  const deck = parseJSON(body);
  const shell = parseJSON(timings);

  if (
    !shell ||
    shell.deckSlug !== deckSlug ||
    shell.structureHash !== structureHash(deck) ||
    !Array.isArray(shell.deck) ||
    shell.deck.length !== deck.deck.length
  ) throw new Error("Timing shell does not match frozen Deck");

  let previousEnd = null;

  deck.deck.forEach((slide, i) => {
    const timing = shell.deck[i];

    if (
      slide.type !== timing.type ||
      slide.name !== timing.name ||
      !Array.isArray(timing.data) ||
      slide.data.length !== timing.data.length
    ) throw new Error("Slide structure mismatch");

    if (
      !validTime(timing.start) ||
      !validTime(timing.end) ||
      timing.end <= timing.start ||
      (previousEnd !== null && timing.start !== previousEnd)
    ) throw new Error("Invalid slide timing sequence");

    slide.start = timing.start;
    slide.end = timing.end;
    previousEnd = timing.end;

    slide.data.forEach((item, j) => patchItem(item, timing.data[j]));
  });

  return deck;
}

async function requireVersion(client, audioId) {
  const version = await client.audio.findUnique({
    where: { slug: audioId },
    include: { library: true, primaryFor: true }
  });

  if (!version || !version.library)
    throw new Error("Version not found");

  return version;
}

function prepareVersionDeck(version) {
  if (!version.library.frozenAt)
    throw new Error("Deck is not frozen");

  if (!version.fileName || !version.timings)
    throw new Error("Incomplete Version");

  const deck = applyVersionTimings(
    version.librarySlug,
    version.library.body,
    version.timings
  );

  deck.audio = version.fileName;

  return deck;
}

async function recordEvent(tx, name, metadata) {
  await tx.events.create({
    data: {
      type: EventType.PRODUCTION,
      name,
      metadata: JSON.stringify(metadata)
    }
  });
}

export const SuperVersions = {

  async getVersions(deckId) {
    return db.audio.findMany({
      where: { librarySlug: deckId },
      orderBy: { createdAt: "desc" }
    });
  },

  async getVersion(audioId) {
    return requireVersion(db, audioId);
  },

  async previewVersion(audioId) {
    const version = await requireVersion(db, audioId);
    return prepareVersionDeck(version);
  },

  async markVersionViewed(audioId, remarks) {
    if (remarks !== undefined && remarks !== null && typeof remarks !== "string")
      throw new Error("Invalid remarks");

    return db.$transaction(async tx => {
      await requireVersion(tx, audioId);

      const version = await tx.audio.update({
        where: { slug: audioId },
        data: {
          viewedAt: new Date(),
          ...(remarks !== undefined ? { remarks } : {})
        }
      });

      await recordEvent(tx, EventName.VERSION_VIEWED, {
        audioSlug: audioId,
        deckSlug: version.librarySlug
      });

      return version;
    });
  },

  async publishVersion(audioId) {
    return db.$transaction(async tx => {
      const version = await requireVersion(tx, audioId);

      if (version.retimingAssignedToId !== null)
        throw new Error("Version is assigned for Retiming");

      const deckBody = prepareVersionDeck(version);
      await access(audioPath(version.fileName));

      const deck = await tx.library.update({
        where: { slug: version.librarySlug },
        data: {
          body: JSON.stringify(deckBody),
          primaryAudioSlug: version.slug,
          status: LibraryStatus.PUBLISHED
        }
      });

      await tx.audio.update({
        where: { slug: audioId },
        data: { publishedAt: version.publishedAt || new Date() }
      });

      await recordEvent(tx, EventName.VERSION_PUBLISHED, {
        audioSlug: audioId,
        deckSlug: deck.slug,
        previousPrimary: version.library.primaryAudioSlug
      });

      return deck;
    });
  },

  async deleteVersion(audioId) {
    let originalPath, stagedPath;

    try {
      await db.$transaction(async tx => {
        const version = await requireVersion(tx, audioId);

        if (version.primaryFor)
          throw new Error("Cannot delete the primary Version");

        if (version.retimingAssignedToId !== null)
          throw new Error("Version is assigned for Retiming");

        if (version.fileName) {
          originalPath = audioPath(version.fileName);
          const destination = `${originalPath}.${randomUUID()}.deleting`;

          try {
            await rename(originalPath, destination);
            stagedPath = destination;
          } catch (error) {
            if (error.code !== "ENOENT") throw error;
          }
        }

        await tx.audio.delete({ where: { slug: audioId } });

        await recordEvent(tx, EventName.VERSION_DELETED, {
          audioSlug: audioId,
          deckSlug: version.librarySlug
        });
      });
    } catch (error) {
      if (stagedPath) await rename(stagedPath, originalPath);
      throw error;
    }

    if (stagedPath) {
      try {
        await rm(stagedPath, { force: true });
      } catch {
        return { deleted: true, audioSlug: audioId, cleanupPending: true };
      }
    }

    return { deleted: true, audioSlug: audioId };
  },

  async createDeckFromVersion(audioId, slug) {
    if (typeof slug !== "string" || !/^[a-zA-Z0-9_-]+$/.test(slug))
      throw new Error("Invalid new Deck slug");

    let copiedPath;

    try {
      return await db.$transaction(async tx => {
        const source = await requireVersion(tx, audioId);
        const body = prepareVersionDeck(source);

        const audioSlug = `${slug}-1`;
        const fileName = `${audioSlug}${extname(source.fileName)}`;

        await copyFile(
          audioPath(source.fileName),
          audioPath(fileName),
          constants.COPYFILE_EXCL
        );

        copiedPath = audioPath(fileName);

        delete body.audio;
        const original = source.library;

        const deck = await tx.library.create({
          data: {
            slug,
            title: original.title,
            description: original.description,
            thumbnail: original.thumbnail,
            narration: original.narration,
            type: ContentType.PLAYER,
            courseSlug: original.courseSlug,
            groupSlug: original.groupSlug,
            sortOrder: original.sortOrder,
            allowCommunication: original.allowCommunication,
            meta: original.meta,
            tags: original.tags,
            status: LibraryStatus.DRAFT,
            frozenAt: new Date(),
            body: JSON.stringify(body)
          }
        });

        const version = await tx.audio.create({
          data: {
            slug: audioSlug,
            title: source.title,
            tags: source.tags,
            librarySlug: slug,
            fileName,
            timings: JSON.stringify(createTimingShell(slug, body)),
            uploadedById: source.uploadedById
          }
        });

        await recordEvent(tx, EventName.DECK_CREATED_FROM_VERSION, {
          sourceAudioSlug: audioId,
          sourceDeckSlug: source.librarySlug,
          deckSlug: slug,
          audioSlug
        });

        return { deck, version };
      });
    } catch (error) {
      if (copiedPath) await rm(copiedPath, { force: true });
      throw error;
    }
  }

};

// ========================================
// FILE: src/lib/server/taleem-backend/TaleemAPI.js
// ========================================

import { Super } from "./super/Super.js";
import { Teacher } from "./teacher/Teacher.js";
import { Student } from "./student.js";

export const TaleemAPI = {
  Super,
  Teacher,
  Student
};

// ========================================
// FILE: src/lib/server/taleem-backend/teacher/assignedAudios/AssignedAudios.js
// ========================================

import db from "../../../db.js";
import { ContentType } from "@prisma/client";

function validateTeacherId(teacherId) {
  if (!Number.isInteger(teacherId)) throw new Error("Invalid Teacher ID");
}

function assignedWhere(teacherId) {
  return {
    type: ContentType.PLAYER,
    audioAssignedToId: teacherId,
    frozenAt: { not: null }
  };
}

function includeVersions(teacherId) {
  return {
    Versions: {
      where: {
        OR: [
          { uploadedById: teacherId },
          { library: { is: { showExistingVersions: true } } }
        ]
      },
      orderBy: { createdAt: "desc" }
    }
  };
}

function prepareAssignment(deck) {
  if (!deck) return null;

  const primaryVisible = deck.Versions.some(
    version => version.slug === deck.primaryAudioSlug
  );

  if (!deck.showExistingVersions && !primaryVisible) {
    const body = JSON.parse(deck.body);
    delete body.audio;

    return {
      ...deck,
      primaryAudioSlug: null,
      body: JSON.stringify(body)
    };
  }

  return deck;
}

export const AssignedAudios = {

  async list(teacherId) {
    validateTeacherId(teacherId);

    const decks = await db.library.findMany({
      where: assignedWhere(teacherId),
      include: includeVersions(teacherId)
    });

    return decks.map(prepareAssignment);
  },

  async get(teacherId, deckId) {
    validateTeacherId(teacherId);

    const deck = await db.library.findFirst({
      where: {
        ...assignedWhere(teacherId),
        slug: deckId
      },
      include: includeVersions(teacherId)
    });

    return prepareAssignment(deck);
  }

};

// ========================================
// FILE: src/lib/server/taleem-backend/teacher/assignedDecks/AssignedDecks.js
// ========================================

import db from "../../../db.js";
import { ContentType, LibraryStatus } from "@prisma/client";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });
const EventName = Object.freeze({
  DECK_SAVED: "DeckSaved",
  DECK_SUBMITTED: "DeckSubmitted"
});

function validateTeacherId(teacherId) {
  if (!Number.isInteger(teacherId)) throw new Error("Invalid Teacher ID");
}

function validateDeckId(deckId) {
  if (typeof deckId !== "string" || !deckId.trim())
    throw new Error("Invalid Deck ID");
}

function normalizeBody(body) {
  const json = typeof body === "string" ? body : JSON.stringify(body);
  const parsed = JSON.parse(json);

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    throw new Error("Invalid Deck body");

  return json;
}

function assignedWhere(teacherId, deckId) {
  return {
    slug: deckId,
    type: ContentType.PLAYER,
    deckAssignedToId: teacherId,
    frozenAt: null
  };
}

function editableWhere(teacherId, deckId) {
  return {
    ...assignedWhere(teacherId, deckId),
    status: LibraryStatus.DRAFT,
    submittedAt: null
  };
}

async function recordEvent(tx, name, teacherId, deckId) {
  await tx.events.create({
    data: {
      type: EventType.PRODUCTION,
      name,
      metadata: JSON.stringify({ teacherId, deckSlug: deckId })
    }
  });
}

export const AssignedDecks = {

  async list(teacherId) {
    validateTeacherId(teacherId);

    return db.library.findMany({
      where: {
        type: ContentType.PLAYER,
        deckAssignedToId: teacherId,
        frozenAt: null
      }
    });
  },

  async get(teacherId, deckId) {
    validateTeacherId(teacherId);
    validateDeckId(deckId);

    return db.library.findFirst({
      where: assignedWhere(teacherId, deckId)
    });
  },

  async saveDeck(teacherId, deckId, body) {
    validateTeacherId(teacherId);
    validateDeckId(deckId);

    const json = normalizeBody(body);

    return db.$transaction(async tx => {
      const result = await tx.library.updateMany({
        where: editableWhere(teacherId, deckId),
        data: { body: json }
      });

      if (result.count !== 1)
        throw new Error("Deck cannot be edited");

      await recordEvent(tx, EventName.DECK_SAVED, teacherId, deckId);

      return tx.library.findUnique({ where: { slug: deckId } });
    });
  },

  async markDeckReady(teacherId, deckId) {
    validateTeacherId(teacherId);
    validateDeckId(deckId);

    return db.$transaction(async tx => {
      const deck = await tx.library.findFirst({
        where: editableWhere(teacherId, deckId)
      });

      if (!deck || !deck.body)
        throw new Error("Deck cannot be submitted");

      normalizeBody(deck.body);

      const result = await tx.library.updateMany({
        where: { ...editableWhere(teacherId, deckId), body: deck.body },
        data: { submittedAt: new Date() }
      });

      if (result.count !== 1)
        throw new Error("Deck submission failed");

      await recordEvent(tx, EventName.DECK_SUBMITTED, teacherId, deckId);

      return tx.library.findUnique({ where: { slug: deckId } });
    });
  }

};

// ========================================
// FILE: src/lib/server/taleem-backend/teacher/assignedRetimings/AssignedRetimings.js
// ========================================

import db from "../../../db.js";
import { ContentType } from "@prisma/client";
import { applyVersionTimings } from "../../super/superVersions/SuperVersions.js";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  VERSION_RETIMED: "VersionRetimed"
});

function validateTeacherId(teacherId) {
  if (!Number.isInteger(teacherId)) throw new Error("Invalid Teacher ID");
}

function assignedWhere(teacherId) {
  return {
    retimingAssignedToId: teacherId,
    publishedAt: null,
    primaryFor: { is: null },
    library: {
      is: {
        type: ContentType.PLAYER,
        frozenAt: { not: null }
      }
    }
  };
}

function prepareAssignment(version) {
  if (!version) return null;

  const body = JSON.parse(version.library.body);
  delete body.audio;

  return {
    ...version,
    library: {
      ...version.library,
      body: JSON.stringify(body),
      primaryAudioSlug: null
    }
  };
}

export const AssignedRetimings = {

  async list(teacherId) {
    validateTeacherId(teacherId);

    const versions = await db.audio.findMany({
      where: assignedWhere(teacherId),
      include: { library: true }
    });

    return versions.map(prepareAssignment);
  },

  async get(teacherId, audioId) {
    validateTeacherId(teacherId);

    const version = await db.audio.findFirst({
      where: {
        ...assignedWhere(teacherId),
        slug: audioId
      },
      include: { library: true }
    });

    return prepareAssignment(version);
  },

  async saveTimings(teacherId, audioId, timings) {
    validateTeacherId(teacherId);

    const shell = typeof timings === "string"
      ? JSON.parse(timings)
      : structuredClone(timings);

    return db.$transaction(async tx => {
      const version = await tx.audio.findFirst({
        where: {
          ...assignedWhere(teacherId),
          slug: audioId
        },
        include: { library: true }
      });

      if (!version) throw new Error("Retiming assignment unavailable");

      applyVersionTimings(
        version.librarySlug,
        version.library.body,
        shell
      );

      const retimedVersion = await tx.audio.update({
        where: { slug: audioId },
        data: {
          timings: JSON.stringify(shell),
          retimedById: teacherId,
          retimedAt: new Date(),
          retimingAssignedToId: null,
          viewedAt: null
        }
      });

      await tx.events.create({
        data: {
          type: EventType.PRODUCTION,
          name: EventName.VERSION_RETIMED,
          metadata: JSON.stringify({
            teacherId,
            audioSlug: audioId,
            deckSlug: version.librarySlug
          })
        }
      });

      return retimedVersion;
    });
  }

};

// ========================================
// FILE: src/lib/server/taleem-backend/teacher/Teacher.js
// ========================================

import { AssignedDecks } from "./assignedDecks/AssignedDecks.js";
import { AssignedAudios } from "./assignedAudios/AssignedAudios.js";
import { AssignedRetimings } from "./assignedRetimings/AssignedRetimings.js";
import { Versions } from "./versions/Versions.js";

export const Teacher = {

  async getDashboard(teacherId) {},
  async getProfile(teacherId) {},

  AssignedDecks,

  AssignedAudios: {
    ...AssignedAudios,

    async getVersions(teacherId, deckId) {
      const deck = await AssignedAudios.get(teacherId, deckId);

      if (!deck) throw new Error("Audio assignment unavailable");

      return deck.Versions;
    },

    async createVersion(teacherId, deckId, audio, timings) {
      return Versions.uploadVersion(teacherId, deckId, {
        title: audio.title,
        file: audio.file,
        timings
      });
    }
  },

  AssignedRetimings,

  Versions: {
    ...Versions,
    preview: Versions.previewVersion
  },

  Media: {
    async getImages() {},
    async getSVGs() {},
    async getImage(imageId) {},
    async getSVG(svgId) {}
  }

};

// ========================================
// FILE: src/lib/server/taleem-backend/teacher/versions/Versions.js
// ========================================

import db from "../../../db.js";
import { config } from "../../../../config.js";
import { ContentType } from "@prisma/client";
import { join, extname } from "node:path";
import { mkdir, writeFile, rm } from "node:fs/promises";
import {
  createTimingShell,
  applyVersionTimings
} from "../../super/superVersions/SuperVersions.js";

const EventType = Object.freeze({ PRODUCTION: "PRODUCTION" });

const EventName = Object.freeze({
  VERSION_UPLOADED: "VersionUploaded"
});

const AudioExtensions = Object.freeze([".mp3", ".wav", ".opus", ".ogg"]);

function validateTeacherId(teacherId) {
  if (!Number.isInteger(teacherId)) throw new Error("Invalid Teacher ID");
}

function assignedWhere(teacherId, deckId) {
  return {
    slug: deckId,
    type: ContentType.PLAYER,
    frozenAt: { not: null },
    audioAssignedToId: teacherId
  };
}

function visibleWhere(teacherId) {
  return {
    OR: [
      { uploadedById: teacherId },
      {
        library: {
          is: {
            audioAssignedToId: teacherId,
            showExistingVersions: true
          }
        }
      }
    ],
    library: {
      is: {
        type: ContentType.PLAYER,
        frozenAt: { not: null }
      }
    }
  };
}

function sameItemStructure(expected, actual) {
  if (!actual || expected.name !== actual.name || expected.type !== actual.type)
    return false;

  const expectedItems = expected.spItems || [];
  const actualItems = actual.spItems || [];

  return Array.isArray(actualItems) &&
    expectedItems.length === actualItems.length &&
    expectedItems.every((item, i) => sameItemStructure(item, actualItems[i]));
}

function normalizeTimings(deck, timings) {
  if (timings == null) return null;

  try {
    const shell = typeof timings === "string"
      ? JSON.parse(timings)
      : structuredClone(timings);

    const expected = createTimingShell(deck.slug, deck.body);

    if (
      shell.deckSlug !== expected.deckSlug ||
      shell.structureHash !== expected.structureHash ||
      !Array.isArray(shell.deck) ||
      shell.deck.length !== expected.deck.length
    ) return null;

    const matches = expected.deck.every((slide, i) => {
      const actual = shell.deck[i];

      return actual &&
        slide.name === actual.name &&
        slide.type === actual.type &&
        Array.isArray(actual.data) &&
        slide.data.length === actual.data.length &&
        slide.data.every((item, j) => sameItemStructure(item, actual.data[j]));
    });

    return matches ? JSON.stringify(shell) : null;

  } catch {
    return null;
  }
}

async function requireAssignment(client, teacherId, deckId) {
  const deck = await client.library.findFirst({
    where: assignedWhere(teacherId, deckId)
  });

  if (!deck) throw new Error("Audio assignment unavailable");

  return deck;
}

async function requireVisibleVersion(teacherId, audioId) {
  const version = await db.audio.findFirst({
    where: {
      ...visibleWhere(teacherId),
      slug: audioId
    },
    include: { library: true }
  });

  if (!version) throw new Error("Version unavailable");

  return version;
}

export const Versions = {

  async list(teacherId, deckId) {
    validateTeacherId(teacherId);

    return db.audio.findMany({
      where: {
        ...visibleWhere(teacherId),
        ...(deckId !== undefined ? { librarySlug: deckId } : {})
      },
      orderBy: { createdAt: "desc" }
    });
  },

  async get(teacherId, audioId) {
    validateTeacherId(teacherId);

    return db.audio.findFirst({
      where: {
        ...visibleWhere(teacherId),
        slug: audioId
      }
    });
  },

  async getTimingShell(teacherId, deckId) {
    validateTeacherId(teacherId);

    const deck = await requireAssignment(db, teacherId, deckId);

    return createTimingShell(deck.slug, deck.body);
  },

  async previewVersion(teacherId, audioId) {
    validateTeacherId(teacherId);

    const version = await requireVisibleVersion(teacherId, audioId);

    if (!version.fileName || !version.timings)
      throw new Error("Incomplete Version");

    const deck = applyVersionTimings(
      version.librarySlug,
      version.library.body,
      version.timings
    );

    deck.audio = version.fileName;

    return deck;
  },

  async uploadVersion(teacherId, deckId, { title, file, timings }) {
    validateTeacherId(teacherId);

    if (typeof deckId !== "string" || !/^[a-zA-Z0-9_-]+$/.test(deckId))
      throw new Error("Invalid Deck ID");

    if (typeof title !== "string" || !title.trim())
      throw new Error("Version title required");

    if (!file || typeof file.name !== "string" ||
        typeof file.arrayBuffer !== "function")
      throw new Error("Invalid Audio file");

    const extension = extname(file.name).toLowerCase();

    if (!AudioExtensions.includes(extension))
      throw new Error("Unsupported Audio format");

    const buffer = Buffer.from(await file.arrayBuffer());

    if (!buffer.length) throw new Error("Empty Audio file");

    let createdPath;

    try {
      return await db.$transaction(async tx => {
        const teacher = await tx.admin.findUnique({
          where: { id: teacherId }
        });

        if (!teacher || !teacher.isActive)
          throw new Error("Teacher unavailable");

        const deck = await requireAssignment(tx, teacherId, deckId);
        const savedTimings = normalizeTimings(deck, timings);

        const audioDir = join(config.contentDir, "audio");
        await mkdir(audioDir, { recursive: true });

        const existing = await tx.audio.findMany({
          where: { librarySlug: deckId },
          select: { slug: true }
        });

        let sequence = existing.length + 1;

        for (const version of existing) {
          if (!version.slug.startsWith(`${deckId}-`)) continue;

          const number = Number(version.slug.slice(deckId.length + 1));

          if (Number.isSafeInteger(number) && number >= sequence)
            sequence = number + 1;
        }

        let slug, fileName;

        while (true) {
          slug = `${deckId}-${sequence}`;
          fileName = `${slug}${extension}`;

          const existingVersion = await tx.audio.findUnique({
            where: { slug }
          });

          if (existingVersion) {
            sequence++;
            continue;
          }

          const filePath = join(audioDir, fileName);

          try {
            await writeFile(filePath, buffer, { flag: "wx" });
            createdPath = filePath;
            break;
          } catch (error) {
            if (error.code !== "EEXIST") throw error;
            sequence++;
          }
        }

        const version = await tx.audio.create({
          data: {
            slug,
            title: title.trim(),
            fileName,
            librarySlug: deckId,
            uploadedById: teacherId,
            timings: savedTimings
          }
        });

        await tx.events.create({
          data: {
            type: EventType.PRODUCTION,
            name: EventName.VERSION_UPLOADED,
            metadata: JSON.stringify({
              teacherId,
              deckSlug: deckId,
              audioSlug: slug,
              fileName,
              timingsAccepted: savedTimings !== null
            })
          }
        });

        return {
          ...version,
          timingsAccepted: savedTimings !== null
        };
      }, { timeout: 30000 });

    } catch (error) {
      if (createdPath) await rm(createdPath, { force: true });
      throw error;
    }
  }

};
