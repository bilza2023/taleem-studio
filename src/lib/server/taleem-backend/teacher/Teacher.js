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