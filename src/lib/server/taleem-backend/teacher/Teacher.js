import { AssignedDecks } from "./assignedDecks/AssignedDecks.js";
import { AssignedAudios } from "./assignedAudios/AssignedAudios.js";
import { AssignedRetimings } from "./assignedRetimings/AssignedRetimings.js";
import { Versions } from "./versions/Versions.js";
import { TeacherAccount } from "./teacherAccount/TeacherAccount.js";
import { TeacherMedia } from "./teacherMedia/TeacherMedia.js";

export const Teacher = {
  ...TeacherAccount,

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

  Media: TeacherMedia
};