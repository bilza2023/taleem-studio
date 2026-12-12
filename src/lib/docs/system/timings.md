# Timings Page — Architecture and Workflow

## 1. Purpose

The Timings page is responsible for creating and updating presentation timings.

It supports two workflows:

1. Synchronize timings against existing audio.
2. Record new audio while marking timings simultaneously.

The page does not assign audio to a deck or manage existing audio files.

Recording and marking are intentionally performed together. The teacher marks each slide or item at the exact moment it is narrated. Recording first and marking later requires listening again, consumes additional time, and can produce inaccurate timings, especially around pauses.

## 2. Audio Ownership

Audio responsibilities are divided between three areas.

### Editor

The Editor manages the optional `deck.audio` reference:

- Assign an audio file from the server audio library.
- Change the assigned audio.
- Clear the assignment.

The Editor only manages the reference in the deck. It does not manage the physical audio file.

### Audio Manager

The Audio Manager manages physical audio files, including deck-specific narration files:

- Rename existing audio.
- Remove existing audio.
- Replace existing audio.

It does not assign audio to a deck.

### Timings Page

The Timings page:

- Checks for available audio sources.
- Resolves the audio source according to the defined priority.
- Synchronizes timings against existing audio.
- Records new audio when no existing audio is available.

It does not provide audio assignment, removal, or replacement controls.

## 3. Audio Resolution

When the Timings page loads, it checks for audio in the following order:

1. `${slug}.opus` — deck-specific narration.
2. `deck.audio` — shared audio reference assigned through the Editor.
3. No audio — recording mode.

The first available audio source takes priority.

If `${slug}.opus` exists, it is used even when `deck.audio` is also assigned.

If `${slug}.opus` does not exist, the page checks and loads `deck.audio`.

If neither source is available, the page offers the Record New workflow.

**Important:** The Timings page does not decide which audio should be assigned to the deck. It only resolves which available audio source to use.

## 4. Workflow A — Existing Audio

When either audio source is available:

1. Resolve the audio source using the priority defined above.
2. Load the audio automatically.
3. Open the deck's timing targets.
4. Allow the teacher to play, mark, and adjust timings.
5. Save the deck with its updated timings.

There is no Record New option in this mode.

The existing audio file is never modified by this workflow.

If the teacher wants to use `deck.audio` instead of an existing `${slug}.opus` file, the teacher must remove the deck-specific file through the Audio Manager.

The Timings page will then automatically fall back to `deck.audio`.

If the teacher wants to change the shared audio reference, that assignment must be changed through the Editor.

## 5. Workflow B — No Existing Audio

When neither `${slug}.opus` nor a valid `deck.audio` source is available:

1. Offer the Record New workflow.
2. Start recording and marking timings simultaneously.
3. Allow the teacher to review the recording and timing marks.
4. Publish the new recording as `${slug}.opus`.
5. Save the deck with its updated timings.

The recording and timing marks share the same recording clock. This preserves the accuracy of simultaneous narration and marking.

After publishing, `${slug}.opus` becomes the preferred audio source because it has the highest resolution priority.

## 6. Save and Publish

The page has one completion action:

**Save and Publish**

Its behavior depends on the active workflow.

### Existing Audio

- Save the deck with updated timings.
- Do not upload, replace, rename, or modify the existing audio file.

### New Recording

- Publish the new recording as `${slug}.opus`.
- Save the deck with the resulting timings.

Publishing must succeed before the operation is considered complete. If audio publishing fails, report the failure clearly and do not report the entire operation as successful.

The teacher does not need separate Save Timings and Publish Audio buttons. The single action completes the active workflow.

## 7. Protection Against Accidental Overwriting

The Timings page cannot overwrite an existing `${slug}.opus` file.

Recording is offered only when neither an available deck-specific audio file nor a valid shared audio reference exists.

Replacing or removing existing narration requires an explicit operation through the Audio Manager.

This protects existing audio from accidental replacement.

## 8. Timing Model

The timing model remains a single global linear timeline.

- `slide.start` and `slide.end` define slide timing.
- `item.showAt` defines the appearance time of timed items within a slide.
- All timestamps are absolute seconds on the same global clock.
- The first timed item on a slide must appear at exactly `slide.start`.
- A slide with no timed object items receives one slide-only timing target.
- Arrays, such as table rows, are not timed items.

The Timings page must preserve this contract.

## 9. Alternatives Considered

### Record first, mark later

Rejected because the teacher must listen to the recording again to establish timings. This takes additional time and can introduce inaccuracies around pauses.

### Record and publish from the existing-audio workflow

Rejected because it mixes synchronization with audio replacement and creates a risk of accidentally overwriting existing narration.

### Assign audio through the Timings page

Rejected because audio assignment belongs to the Editor. The Timings page should not manage deck configuration.

### Manage audio files through the Timings page

Rejected because physical audio-file management belongs to the Audio Manager.

### Use `deck.audio` before `${slug}.opus`

Rejected because deck-specific narration must take priority over a shared audio reference.

### Separate Save Timings and Publish Audio buttons

Rejected in favor of one **Save and Publish** action, whose internal behavior depends on the active workflow.

## 10. Final Architecture Decision

| Area | Responsibility |
|---|---|
| Editor | Assign, change, and clear `deck.audio` |
| Audio Manager | Manage physical audio files, including `${slug}.opus` |
| Timings page | Resolve audio by priority, synchronize timings, or record new audio |
| Save and Publish | Complete the active timing workflow |

**Core principle:** The Editor assigns audio references. The Audio Manager manages physical audio files. The Timings page only resolves available audio and manages presentation timings or new recording.