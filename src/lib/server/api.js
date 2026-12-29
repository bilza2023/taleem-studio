import { TaleemAPI } from "./taleem-backend/TaleemAPI.js";
import { Actions as A, Subjects as S } from "./permissions.js";

const { Public, Student, Teacher, Super } = TaleemAPI;

// Explicit argument mapping. Never accept the current actor's ID from the client.
const input = data => data;
const filters = data => data.filters ?? data;
const studentId = (_, ctx) => ctx.user.id;
const adminId = (_, ctx) => ctx.admin.id;
const optionalStudentId = (_, ctx) => ctx.user?.id ?? null;
const libraryId = data => data.libraryId ?? data.slug;

function r(action, subject, fn, ...args) {
  return Object.freeze({
    action, subject,
    run: (data, ctx) => fn(...args.map(arg =>
      typeof arg === "function" ? arg(data, ctx) : data[arg]
    ))
  });
}

const publicLibrary = {
  getPinned: r(A.READ, S.CONTENT, Public.Library.getPinned),
  getLesson: r(A.READ, S.LIBRARY, Public.Library.getLesson, libraryId, optionalStudentId),
  play: r(A.READ, S.CONTENT, Public.Library.play, libraryId, optionalStudentId)
};

export const api = {
  public: {
    auth: {
      register: r(A.REGISTER, S.AUTH, Public.Auth.register, input),
      login: r(A.LOGIN, S.AUTH, Public.Auth.login, input),
      adminLogin: r(A.LOGIN, S.AUTH, Public.Auth.adminLogin, input)
    },
    syllabus: {
      getCourses: r(A.READ, S.COURSE, Public.Syllabus.getCourses, filters),
      getCourse: r(A.READ, S.COURSE, Public.Syllabus.getCourse, "courseId"),
      getGroups: r(A.READ, S.GROUP, Public.Syllabus.getGroups, "courseId"),
      getGroup: r(A.READ, S.GROUP, Public.Syllabus.getGroup, "groupId"),
      getDecks: r(A.READ, S.LIBRARY, Public.Syllabus.getDecks, "groupId"),
      getPublishedDecks: r(A.READ, S.LIBRARY, Public.Syllabus.getPublishedDecks, filters)
    },
    library: publicLibrary,
    content: {
      getPinned: publicLibrary.getPinned
    },
    media: {
      getImages: r(A.READ, S.IMAGE, Public.Media.getImages, filters),
      getImage: r(A.READ, S.IMAGE, Public.Media.getImage, "imageId"),
      getSVGs: r(A.READ, S.SVG, Public.Media.getSVGs, filters),
      getSVG: r(A.READ, S.SVG, Public.Media.getSVG, "svgId"),
      getAudios: r(A.READ, S.AUDIO, Public.Media.getAudios, filters),
      getAudio: r(A.READ, S.AUDIO, Public.Media.getAudio, "audioId")
    }
  },

  student: {
    account: {
      getProfile: r(A.READ, S.ACCOUNT, Student.getProfile, studentId),
      me: r(A.READ, S.ACCOUNT, Student.getProfile, studentId)
    },
    courses: {
      list: r(A.READ, S.COURSE, Student.Courses.list, studentId),
      get: r(A.READ, S.COURSE, Student.Courses.get, studentId, "courseId"),
      getGroups: r(A.READ, S.GROUP, Student.Courses.getGroups, studentId, "courseId"),
      getDecks: r(A.READ, S.LIBRARY, Student.Courses.getDecks, studentId, "groupId")
    },
    library: {
      getDeck: r(A.READ, S.LIBRARY, Student.Library.getDeck, studentId, "deckId"),
      getArticle: r(A.READ, S.LIBRARY, Student.Library.getArticle, studentId, "articleId"),
      getMCQ: r(A.READ, S.LIBRARY, Student.Library.getMCQ, studentId, "mcqId")
    },
    subscriptions: {
      list: r(A.READ, S.SUBSCRIPTION, Student.Subscriptions.list, studentId),
      get: r(A.READ, S.SUBSCRIPTION, Student.Subscriptions.get, studentId, "subscriptionId")
    },
    inquiries: {
      create: r(A.CREATE, S.INQUIRY, Student.Inquiries.create, studentId, input),
      list: r(A.READ, S.INQUIRY, Student.Inquiries.list, studentId, filters),
      get: r(A.READ, S.INQUIRY, Student.Inquiries.get, studentId, "inquiryId"),
      markRead: r(A.UPDATE, S.INQUIRY, Student.Inquiries.markRead, studentId, "inquiryId")
    }
  },

  teacher: {
    account: {
      getProfile: r(A.READ, S.ACCOUNT, Teacher.getProfile, adminId),
      getDashboard: r(A.READ, S.DASHBOARD, Teacher.getDashboard, adminId)
    },
    assignedDecks: {
      list: r(A.READ, S.ASSIGNED_DECKS, Teacher.AssignedDecks.list, adminId),
      get: r(A.READ, S.ASSIGNED_DECKS, Teacher.AssignedDecks.get, adminId, "deckId"),
      saveDeck: r(A.UPDATE, S.ASSIGNED_DECKS, Teacher.AssignedDecks.saveDeck, adminId, "deckId", "body"),
      markDeckReady: r(A.COMPLETE, S.ASSIGNED_DECKS, Teacher.AssignedDecks.markDeckReady, adminId, "deckId")
    },
    assignedAudios: {
      list: r(A.READ, S.ASSIGNED_AUDIOS, Teacher.AssignedAudios.list, adminId),
      get: r(A.READ, S.ASSIGNED_AUDIOS, Teacher.AssignedAudios.get, adminId, "deckId"),
      getVersions: r(A.READ, S.VERSION, Teacher.AssignedAudios.getVersions, adminId, "deckId"),
      createVersion: r(A.CREATE, S.VERSION, Teacher.AssignedAudios.createVersion, adminId, "deckId", "audio", "timings")
    },
    assignedRetimings: {
      list: r(A.READ, S.ASSIGNED_RETIMINGS, Teacher.AssignedRetimings.list, adminId),
      get: r(A.READ, S.ASSIGNED_RETIMINGS, Teacher.AssignedRetimings.get, adminId, "audioId"),
      saveTimings: r(A.UPDATE, S.ASSIGNED_RETIMINGS, Teacher.AssignedRetimings.saveTimings, adminId, "audioId", "timings")
    },
    versions: {
      list: r(A.READ, S.VERSION, Teacher.Versions.list, adminId, "deckId"),
      get: r(A.READ, S.VERSION, Teacher.Versions.get, adminId, "audioId"),
      getTimingShell: r(A.READ, S.VERSION, Teacher.Versions.getTimingShell, adminId, "deckId"),
      previewVersion: r(A.PREVIEW, S.VERSION, Teacher.Versions.previewVersion, adminId, "audioId"),
      preview: r(A.PREVIEW, S.VERSION, Teacher.Versions.preview, adminId, "audioId"),
      uploadVersion: r(A.UPLOAD, S.VERSION, Teacher.Versions.uploadVersion, adminId, "deckId", input),
      prepareForReview: r(A.PREVIEW, S.VERSION, Teacher.Versions.prepareForReview, adminId, "deckId", "audioId")
    },
    media: {
      getImages: r(A.READ, S.IMAGE, Teacher.Media.getImages, filters),
      getImage: r(A.READ, S.IMAGE, Teacher.Media.getImage, "imageId"),
      getSVGs: r(A.READ, S.SVG, Teacher.Media.getSVGs, filters),
      getSVG: r(A.READ, S.SVG, Teacher.Media.getSVG, "svgId"),
      getAssets: r(A.READ, S.MEDIA, Teacher.Media.getAssets, filters)
    }
  },

  super: {
    account: {
      getProfile: r(A.READ, S.ACCOUNT, Super.getProfile, adminId),
      getDashboard: r(A.READ, S.DASHBOARD, Super.getDashboard)
    },
    teacher: {
      getTeachers: r(A.READ, S.TEACHER, Super.getTeachers, filters),
      getTeacher: r(A.READ, S.TEACHER, Super.getTeacher, "teacherId"),
      makeTeacher: r(A.CREATE, S.TEACHER, Super.makeTeacher, input),
      updateTeacher: r(A.UPDATE, S.TEACHER, Super.updateTeacher, "teacherId", "changes"),

      getDashboard: r(A.READ, S.DASHBOARD, Super.Teacher.getDashboard, "teacherId"),
      getAssignedDecks: r(A.READ, S.ASSIGNED_DECKS, Super.Teacher.getAssignedDecks, "teacherId"),
      getAssignedAudios: r(A.READ, S.ASSIGNED_AUDIOS, Super.Teacher.getAssignedAudios, "teacherId"),
      getAssignedRetimings: r(A.READ, S.ASSIGNED_RETIMINGS, Super.Teacher.getAssignedRetimings, "teacherId"),
      getVersions: r(A.READ, S.VERSION, Super.Teacher.getVersions, "teacherId", filters),
      getRecentlyCompleted: r(A.READ, S.EVENT, Super.Teacher.getRecentlyCompleted, "teacherId", filters),

      assignDeck: r(A.ASSIGN, S.ASSIGNED_DECKS, Super.Teacher.assignDeck, "teacherId", "deckId"),
      unassignDeck: r(A.UNASSIGN, S.ASSIGNED_DECKS, Super.Teacher.unassignDeck, "teacherId", "deckId"),
      reassignDeck: r(A.REASSIGN, S.ASSIGNED_DECKS, Super.Teacher.reassignDeck, "fromTeacherId", "toTeacherId", "deckId"),

      reviewDeck: r(A.REVIEW, S.DECK, Super.Teacher.reviewDeck, "deckId"),
      acceptDeck: r(A.COMPLETE, S.DECK, Super.Teacher.acceptDeck, "deckId"),
      sendBackDeck: r(A.UPDATE, S.DECK, Super.Teacher.sendBackDeck, "deckId"),

      assignAudio: r(A.ASSIGN, S.ASSIGNED_AUDIOS, Super.Teacher.assignAudio, "teacherId", "deckId", "showExistingVersions"),
      unassignAudio: r(A.UNASSIGN, S.ASSIGNED_AUDIOS, Super.Teacher.unassignAudio, "teacherId", "deckId"),

      assignRetiming: r(A.ASSIGN, S.ASSIGNED_RETIMINGS, Super.Teacher.assignRetiming, "teacherId", "audioId"),
      unassignRetiming: r(A.UNASSIGN, S.ASSIGNED_RETIMINGS, Super.Teacher.unassignRetiming, "teacherId", "audioId")
    },
    student: {
      getStudents: r(A.READ, S.STUDENT, Super.getStudents, filters),
      getStudent: r(A.READ, S.STUDENT, Super.getStudent, "studentId")
    },
    deck: {
      freeze: r(A.FREEZE, S.DECK, Super.Deck.freeze, "deckId"),
      unfreeze: r(A.UNFREEZE, S.DECK, Super.Deck.unfreeze, "deckId")
    },
    versions: {
      getVersions: r(A.READ, S.VERSION, Super.Versions.getVersions, "deckId"),
      getVersion: r(A.READ, S.VERSION, Super.Versions.getVersion, "audioId"),
      previewVersion: r(A.PREVIEW, S.VERSION, Super.Versions.previewVersion, "audioId"),
      markVersionViewed: r(A.REVIEW, S.VERSION, Super.Versions.markVersionViewed, "audioId", "remarks"),
      publishVersion: r(A.PUBLISH, S.VERSION, Super.Versions.publishVersion, "audioId"),
      deleteVersion: r(A.DELETE, S.VERSION, Super.Versions.deleteVersion, "audioId"),
      createDeckFromVersion: r(A.CREATE, S.DECK, Super.Versions.createDeckFromVersion, "audioId", "slug"),
      prepareForReview: r(A.PREVIEW, S.VERSION, Super.Versions.prepareForReview, "deckId", "audioId"),
      publish: r(A.PUBLISH, S.VERSION, Super.Versions.publish, "deckId", "audioId")
    },
    syllabus: {
      getCourses: r(A.READ, S.COURSE, Super.Syllabus.getCourses, filters),
      getCourse: r(A.READ, S.COURSE, Super.Syllabus.getCourse, "courseId"),
      createCourse: r(A.CREATE, S.COURSE, Super.Syllabus.createCourse, input),
      updateCourse: r(A.UPDATE, S.COURSE, Super.Syllabus.updateCourse, "courseId", "changes"),
      deleteCourse: r(A.DELETE, S.COURSE, Super.Syllabus.deleteCourse, "courseId"),

      getGroups: r(A.READ, S.GROUP, Super.Syllabus.getGroups, "courseId"),
      getGroup: r(A.READ, S.GROUP, Super.Syllabus.getGroup, "groupId"),
      createGroup: r(A.CREATE, S.GROUP, Super.Syllabus.createGroup, input),
      updateGroup: r(A.UPDATE, S.GROUP, Super.Syllabus.updateGroup, "groupId", "changes"),
      deleteGroup: r(A.DELETE, S.GROUP, Super.Syllabus.deleteGroup, "groupId"),
      reorderGroups: r(A.REORDER, S.GROUP, Super.Syllabus.reorderGroups, "courseId", "slugs"),

      getDecks: r(A.READ, S.LIBRARY, Super.Syllabus.getDecks, filters),
      getDeck: r(A.READ, S.LIBRARY, Super.Syllabus.getDeck, "deckId"),
      createDeck: r(A.CREATE, S.LIBRARY, Super.Syllabus.createDeck, input),
      updateDeck: r(A.UPDATE, S.LIBRARY, Super.Syllabus.updateDeck, "deckId", "changes"),
      archiveDeck: r(A.ARCHIVE, S.LIBRARY, Super.Syllabus.archiveDeck, "deckId"),
      deleteDeck: r(A.DELETE, S.LIBRARY, Super.Syllabus.deleteDeck, "deckId")
    },
    media: {
      getImages: r(A.READ, S.IMAGE, Super.Media.getImages, filters),
      getImage: r(A.READ, S.IMAGE, Super.Media.getImage, "imageId"),
      createImage: r(A.CREATE, S.IMAGE, Super.Media.createImage, input),
      uploadImage: r(A.UPLOAD, S.IMAGE, Super.Media.uploadImage, input),
      updateImage: r(A.UPDATE, S.IMAGE, Super.Media.updateImage, "imageId", "changes"),
      deleteImage: r(A.DELETE, S.IMAGE, Super.Media.deleteImage, "imageId"),

      getSVGs: r(A.READ, S.SVG, Super.Media.getSVGs, filters),
      getSVG: r(A.READ, S.SVG, Super.Media.getSVG, "svgId"),
      createSVG: r(A.CREATE, S.SVG, Super.Media.createSVG, input),
      updateSVG: r(A.UPDATE, S.SVG, Super.Media.updateSVG, "svgId", "changes"),
      bulkCreateSVGs: r(A.CREATE, S.SVG, Super.Media.bulkCreateSVGs, "slugs"),
      deleteSVG: r(A.DELETE, S.SVG, Super.Media.deleteSVG, "svgId"),
      getAssets: r(A.READ, S.MEDIA, Super.Media.getAssets, filters)
    },
    subscriptions: {
      list: r(A.READ, S.SUBSCRIPTION, Super.Subscriptions.list, filters),
      grant: r(A.GRANT, S.SUBSCRIPTION, Super.Subscriptions.grant, input),
      revoke: r(A.REVOKE, S.SUBSCRIPTION, Super.Subscriptions.revoke, "subscriptionId")
    },
    inquiries: {
      list: r(A.READ, S.INQUIRY, Super.Inquiries.list, filters),
      get: r(A.READ, S.INQUIRY, Super.Inquiries.get, "inquiryId"),
      reply: r(A.REPLY, S.INQUIRY, Super.Inquiries.reply, "inquiryId", "text", adminId),
      setStatus: r(A.UPDATE, S.INQUIRY, Super.Inquiries.setStatus, "inquiryId", "status"),
      setTags: r(A.UPDATE, S.INQUIRY, Super.Inquiries.setTags, "inquiryId", "tags")
    },
    events: {
      list: r(A.READ, S.EVENT, Super.Events.list, filters),
      getTeacherEvents: r(A.READ, S.EVENT, Super.Events.getTeacherEvents, "teacherId", filters),
      getDeckEvents: r(A.READ, S.EVENT, Super.Events.getDeckEvents, "deckId", filters),
      getVersionEvents: r(A.READ, S.EVENT, Super.Events.getVersionEvents, "audioId", filters)
    }
  },

  // Existing Player route retained as an explicit public alias.
  actions: {
    player: { play: publicLibrary.play }
  }
};