import { send } from "$lib/send";
import { ContentType } from "./productionViews.js";

const syllabus = (action, data = {}) => send("super.syllabus", action, data);
const teacher = (action, data = {}) => send("super.teacher", action, data);
const versions = (action, data = {}) => send("super.versions", action, data);
const deck = (action, data = {}) => send("super.deck", action, data);

export const ProductionApi = {

	getCourses: () => syllabus("getCourses"),
	getGroups: courseId => syllabus("getGroups", { courseId }),
	getDecks: () => syllabus("getDecks", { type: ContentType.PLAYER }),
	getDeck: deckId => syllabus("getDeck", { deckId }),

	getTeachers: () => teacher("getTeachers"),
	getTeacherVersions: teacherId => teacher("getVersions", { teacherId }),
	getAssignedRetimings: teacherId => teacher("getAssignedRetimings", { teacherId }),

	// Assignments
	assignDeck: (teacherId, deckId) =>
		teacher("assignDeck", { teacherId, deckId }),

	unassignDeck: (teacherId, deckId) =>
		teacher("unassignDeck", { teacherId, deckId }),

	reassignDeck: (fromTeacherId, toTeacherId, deckId) =>
		teacher("reassignDeck", { fromTeacherId, toTeacherId, deckId }),

	assignAudio: (teacherId, deckId, showExistingVersions = false) =>
		teacher("assignAudio", { teacherId, deckId, showExistingVersions }),

	unassignAudio: (teacherId, deckId) =>
		teacher("unassignAudio", { teacherId, deckId }),

	assignRetiming: (teacherId, audioId) =>
		teacher("assignRetiming", { teacherId, audioId }),

	unassignRetiming: (teacherId, audioId) =>
		teacher("unassignRetiming", { teacherId, audioId }),

	// Deck review
	reviewDeck: deckId => teacher("reviewDeck", { deckId }),
	acceptDeck: deckId => teacher("acceptDeck", { deckId }),
	sendBackDeck: deckId => teacher("sendBackDeck", { deckId }),

	freeze: deckId => deck("freeze", { deckId }),
	unfreeze: deckId => deck("unfreeze", { deckId }),

	// Version operations
	getVersions: deckId => versions("getVersions", { deckId }),
	getVersion: audioId => versions("getVersion", { audioId }),
	previewVersion: audioId => versions("previewVersion", { audioId }),

	markVersionViewed: (audioId, remarks) =>
		versions("markVersionViewed", { audioId, remarks }),

	publishVersion: audioId => versions("publishVersion", { audioId }),
	deleteVersion: audioId => versions("deleteVersion", { audioId }),
	prepareForReview: (deckId, audioId) =>
  send("super.versions", "prepareForReview", { deckId, audioId }),

publish: (deckId, audioId) =>
  send("super.versions", "publish", { deckId, audioId }),
};

export async function loadProduction() {
	const [courses, teachers, decks] = await Promise.all([
		ProductionApi.getCourses(),
		ProductionApi.getTeachers(),
		ProductionApi.getDecks()
	]);

	const [groupLists, versionLists, retimingLists] = await Promise.all([
		Promise.all(courses.map(c => ProductionApi.getGroups(c.slug))),
		Promise.all(teachers.map(t => ProductionApi.getTeacherVersions(t.id))),
		Promise.all(teachers.map(t => ProductionApi.getAssignedRetimings(t.id)))
	]);

	// A Version may appear in both lists. Its slug is its identity.
	const versionMap = new Map(
		[...retimingLists.flat(), ...versionLists.flat()].map(v => [v.slug, v])
	);

	return {
		courses,
		teachers,
		groups: groupLists.flat(),
		decks,
		versions: [...versionMap.values()]
	};
}