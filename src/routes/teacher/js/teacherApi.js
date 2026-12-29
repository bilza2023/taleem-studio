import { send } from "$lib/send";

const account = (method, data = {}) => send("teacher.account", method, data);
const decks = (method, data = {}) => send("teacher.assignedDecks", method, data);
const audios = (method, data = {}) => send("teacher.assignedAudios", method, data);
const retimings = (method, data = {}) => send("teacher.assignedRetimings", method, data);
const versions = (method, data = {}) => send("teacher.versions", method, data);

export const TeacherApi = {
  getProfile: () => account("getProfile"),

  getAssignedDecks: () => decks("list"),
  getAssignedDeck: deckId => decks("get", { deckId }),
  markDeckReady: deckId => decks("markDeckReady", { deckId }),

  getAssignedAudios: () => audios("list"),
  getAssignedAudio: deckId => audios("get", { deckId }),
  getVersions: deckId => audios("getVersions", { deckId }),

  getAssignedRetimings: () => retimings("list"),
  getAssignedRetiming: audioId => retimings("get", { audioId }),

  previewVersion: audioId => versions("previewVersion", { audioId })
};

export async function verifyTeacher() {
  const assigned = await TeacherApi.getAssignedDecks();

  if (!Array.isArray(assigned))
    throw new Error("Teacher access could not be verified.");

  try {
    return await TeacherApi.getProfile() ?? {};
  } catch {
    return {};
  }
}

export async function loadTeacherWork() {
  const [AssignedDecks, AssignedAudios, AssignedRetimings] = await Promise.all([
    TeacherApi.getAssignedDecks(),
    TeacherApi.getAssignedAudios(),
    TeacherApi.getAssignedRetimings()
  ]);

  return { AssignedDecks, AssignedAudios, AssignedRetimings };
}