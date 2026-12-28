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