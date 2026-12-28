import { ContentType } from "@prisma/client";
import { StudentAccount } from "../studentAccount/StudentAccount.js";
import { PublicLibrary } from "../../public/publicLibrary/PublicLibrary.js";

async function getContent(studentId, libraryId, type) {
  await StudentAccount.getProfile(studentId);
  return PublicLibrary.getLesson(libraryId, studentId, type);
}

export const StudentLibrary = {
  async getDeck(studentId, deckId) {
    return getContent(studentId, deckId, ContentType.PLAYER);
  },

  async getArticle(studentId, articleId) {
    return getContent(studentId, articleId, ContentType.ARTICLE);
  },

  async getMCQ(studentId, mcqId) {
    return getContent(studentId, mcqId, ContentType.MCQ);
  }
};