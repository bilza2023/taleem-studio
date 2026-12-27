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