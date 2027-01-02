// Initial Role bundles — review before production deployment.

export const Roles = Object.freeze({
  SyllabusManager: Object.freeze([
    'createGroup', 'updateGroup', 'reorderGroups', 'deleteGroup',
    'createDeck', 'updateDeck', 'copyDeck', 'moveDeck', 'reorderDecks', 'deleteDeck'
  ]),

  Editor: Object.freeze([
    'editDeck', 'submitDeck', 'uploadSvg', 'updateSvg'
  ]),

  SubjectExpert: Object.freeze([
    'expertReview'
  ]),

  Supervisor: Object.freeze([
    'freezeDeck', 'rejectFreeze', 'unfreezeDeck'
  ]),

  RecordingTeacher: Object.freeze([
    'uploadAudio', 'selectAudio', 'saveTimings', 'submitForPublish'
  ]),

  Publisher: Object.freeze([
    'publish', 'rejectPublish', 'unpublish'
  ]),

  Improver: Object.freeze([
    'Improve'
  ])
});