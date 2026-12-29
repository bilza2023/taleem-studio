export const ContentType = Object.freeze({ PLAYER: "PLAYER" });

export const LibraryStatus = Object.freeze({
	DRAFT: "DRAFT",
	PUBLISHED: "PUBLISHED",
	ARCHIVED: "ARCHIVED"
});

export const WorkKind = Object.freeze({
	DECK: "deck",
	AUDIO: "audio",
	RETIMING: "retiming"
});

export const ReviewKind = Object.freeze({
	DECK: "deck",
	VERSION: "version",
	PUBLICATION: "publication"
});

export const ProductionTab = Object.freeze({
	OVERVIEW: "overview",
	DECKS: "decks",
	AUDIO: "audio",
	RETIMING: "retiming",
	PUBLICATION: "publication"
});

export function buildProductionViews({
	courses = [], groups = [], teachers = [], decks = [], versions = []
} = {}) {

	const courseMap = new Map(courses.map(c => [c.slug, c.title]));
	const teacherMap = new Map(teachers.map(t => [t.id, t.email]));
	const groupMap = new Map(groups.map(g => [
		`${g.courseSlug}/${g.slug}`, g.title
	]));

	const teacherName = id => id == null ? "—" : teacherMap.get(id) ?? `Teacher #${id}`;

	const Decks = decks.filter(d => d.type === ContentType.PLAYER).map(d => ({
		...d,
		courseTitle: courseMap.get(d.courseSlug) ?? d.courseSlug,
		groupTitle: groupMap.get(`${d.courseSlug}/${d.groupSlug}`) ?? d.groupSlug,
		deckTeacherName: teacherName(d.deckAssignedToId),
		audioTeacherName: teacherName(d.audioAssignedToId)
	}));

	const deckMap = new Map(Decks.map(d => [d.slug, d]));
	const primarySlugs = new Set(Decks.map(d => d.primaryAudioSlug).filter(Boolean));

	const Versions = versions.filter(v => deckMap.has(v.librarySlug)).map(v => {
		const deck = deckMap.get(v.librarySlug);
		const isPrimary = primarySlugs.has(v.slug);

		return {
			...v,
			deck,
			deckTitle: deck.title,
			courseSlug: deck.courseSlug,
			courseTitle: deck.courseTitle,
			groupSlug: deck.groupSlug,
			groupTitle: deck.groupTitle,
			uploaderName: teacherName(v.uploadedById),
			retimingTeacherName: teacherName(v.retimingAssignedToId),
			isPrimary
		};
	});

	// Deck development
	const AvailableDecks = Decks.filter(d =>
		d.status === LibraryStatus.DRAFT &&
		d.deckAssignedToId == null &&
		d.submittedAt == null &&
		d.frozenAt == null
	);

	const AssignedDecks = Decks.filter(d =>
		d.deckAssignedToId != null && d.frozenAt == null
	);

	const SubmittedDecks = AssignedDecks.filter(d =>
		d.status === LibraryStatus.DRAFT && d.submittedAt != null
	);

	const FrozenDecks = Decks.filter(d => d.frozenAt != null);

	// Audio development
	const AvailableAudios = FrozenDecks.filter(d => d.audioAssignedToId == null);

	const AssignedAudios = FrozenDecks.filter(d => d.audioAssignedToId != null);

	const UnreviewedVersions = Versions.filter(v => v.viewedAt == null);

	// Retiming eligibility
	const RetimableVersions = Versions.filter(v =>
		v.deck.frozenAt != null &&
		v.publishedAt == null &&
		!v.isPrimary
	);

	const AvailableRetimings = RetimableVersions.filter(v => v.retimingAssignedToId == null);

	const AssignedRetimings = RetimableVersions.filter(v => v.retimingAssignedToId != null);

	// Potential publication candidates.
	// Actual timing compatibility is validated by the backend.
	const PublicationCandidates = Versions.filter(v =>
		v.deck.frozenAt != null &&
		v.fileName &&
		v.timings &&
		v.retimingAssignedToId == null &&
		!v.isPrimary
	);

	const PublishedDecks = Decks.filter(d => d.status === LibraryStatus.PUBLISHED);

	// Review queue
	const ReviewQueue = [
		...SubmittedDecks.map(d => ({
			key: `deck:${d.slug}`,
			kind: ReviewKind.DECK,
			deckSlug: d.slug,
			title: d.title,
			courseSlug: d.courseSlug,
			courseTitle: d.courseTitle,
			groupTitle: d.groupTitle,
			teacherId: d.deckAssignedToId,
			teacherName: d.deckTeacherName,
			decision: "Deck submitted",
			action: "Review Deck",
			pendingSince: d.submittedAt,
			deck: d
		})),

		...UnreviewedVersions.map(v => ({
			key: `version:${v.slug}`,
			kind: ReviewKind.VERSION,
			deckSlug: v.librarySlug,
			title: v.deckTitle,
			courseSlug: v.courseSlug,
			courseTitle: v.courseTitle,
			groupTitle: v.groupTitle,
			teacherId: v.uploadedById,
			teacherName: v.uploaderName,
			decision: "Audio version uploaded",
			action: "Review Version",
			pendingSince: v.createdAt,
			deck: v.deck,
			version: v
		})),

		...PublicationCandidates.filter(v => v.viewedAt != null && v.publishedAt == null).map(v => ({
			key: `publication:${v.slug}`,
			kind: ReviewKind.PUBLICATION,
			deckSlug: v.librarySlug,
			title: v.deckTitle,
			courseSlug: v.courseSlug,
			courseTitle: v.courseTitle,
			groupTitle: v.groupTitle,
			teacherId: v.uploadedById,
			teacherName: v.uploaderName,
			decision: "Publication candidate",
			action: "Inspect",
			pendingSince: v.viewedAt,
			deck: v.deck,
			version: v
		}))
	].sort((a, b) => new Date(a.pendingSince ?? 0) - new Date(b.pendingSince ?? 0));

	const collections = {
		Decks, Versions, AvailableDecks, AssignedDecks, SubmittedDecks,
		FrozenDecks, AvailableAudios, AssignedAudios, UnreviewedVersions,
		AvailableRetimings, AssignedRetimings, PublicationCandidates,
		PublishedDecks, ReviewQueue
	};

	return {
		...collections,
		counts: Object.fromEntries(
			Object.entries(collections).map(([key, value]) => [key, value.length])
		)
	};
}