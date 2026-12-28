import { SuperTeacher } from "./superTeacher/SuperTeacher.js";

export const Super = {

  async getDashboard() {},

  // Teacher management
  async makeTeacher(data) {},
  async getTeacher(teacherId) {},
  async getTeachers() {},
  async deleteTeacher(teacherId) {},

  // Student management
  async makeStudent(data) {},
  async getStudent(studentId) {},
  async getStudents() {},
  async deleteStudent(studentId) {},

  // Business modules
  Teacher: SuperTeacher

};

/*

// Future independent module: SuperDeck.js

Deck: {
  async freeze(deckId) {},
  async unfreeze(deckId) {}
},

// Future independent module: SuperSyllabus.js

Syllabus: {
  async getCourses() {},
  async getCourse(courseId) {},
  async createCourse(data) {},
  async updateCourse(courseId, data) {},

  async getGroups(courseId) {},
  async getGroup(groupId) {},
  async createGroup(data) {},
  async updateGroup(groupId, data) {},

  async getDecks(filters) {},
  async getDeck(deckId) {},
  async createDeck(data) {},
  async wipeSyllabusHook(deckId) {}
},

// Future independent module: SuperVersions.js

Versions: {
  async getVersions(deckId) {},
  async getVersion(audioId) {},
  async previewVersion(audioId) {},
  async publishVersion(audioId) {},
  async deleteVersion(audioId) {},
  async createDeckFromVersion(audioId, slug) {}
},

// Future independent module: SuperMedia.js

Media: {
  async getImages() {},
  async getSVGs() {},
  async getImage(imageId) {},
  async getSVG(svgId) {},
  async uploadImage(data) {},
  async createSVG(data) {},
  async updateSVG(svgId, data) {}
},

// Future independent module: SuperEvents.js

Events: {
  async list(filters) {},
  async getTeacherEvents(teacherId) {},
  async getDeckEvents(deckId) {},
  async getVersionEvents(audioId) {}
}

*/