import { AssignedDecks } from "./assignedDecks/AssignedDecks.js";

export const Teacher = {

  async getDashboard(teacherId) {},
  async getProfile(teacherId) {},

  AssignedDecks,

  AssignedAudios: {
    async list(teacherId) {},
    async get(teacherId, deckId) {},
    async getVersions(teacherId, deckId) {},
    async createVersion(teacherId, deckId, audio, timings) {}
  },

  AssignedRetimings: {
    async list(teacherId) {},
    async get(teacherId, audioId) {},
    async saveTimings(teacherId, audioId, timings) {}
  },

  Versions: {
    async list(teacherId) {},
    async get(teacherId, audioId) {},
    async preview(teacherId, audioId) {}
  },

  Media: {
    async getImages() {},
    async getSVGs() {},
    async getImage(imageId) {},
    async getSVG(svgId) {}
  }

};