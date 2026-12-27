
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
