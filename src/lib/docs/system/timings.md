
# Timings Page — Architecture and Workflow

## 1. Purpose

The Timings page has one responsibility: create audio or update presentation timings.

It supports two workflows:

1. Synchronize timings against existing audio.
2. Record new audio while marking timings simultaneously.

Recording and marking are intentionally performed together. The teacher marks each slide or item at the exact moment it is narrated. Recording first and marking later requires listening again, consumes additional time, and can produce inaccurate timings, especially around pauses.

## 2. Audio Ownership

Audio management is separated from timing management.

### Editor

The Editor manages the optional `deck.audio` reference:

- Assign an audio file from the server audio library.
- Change the assigned audio.
- Clear the assignment.

The Editor does not manage the deck-specific `${slug}.opus` file.

### Audio Manager

A separate Audio Manager page will manage deck-specific audio files:

- Rename existing audio.
- Remove existing audio.
- Replace existing audio.

This is deliberately outside the Timings page.

## 3. Audio Resolution

When the Timings page loads, it resolves the audio source in this order:

1. `${slug}.opus` — deck-specific narration.
2. `deck.audio` — shared audio reference.
3. No audio — recording mode.

If both sources exist, `${slug}.opus` always takes precedence. The shared audio reference is ignored for playback.

The Timings page does not provide audio assignment, removal, or replacement controls.

## 4. Workflow A — Existing Audio

When either audio source is available:

1. Load the resolved audio automatically.
2. Open the deck's timing targets.
3. Allow the teacher to play, mark, and adjust timings.
4. Save the deck with its updated timings.

There is no Record New option in this mode.

The existing audio file is never modified by this workflow.

If the teacher wants to replace the audio, they must use the separate Audio Manager to rename or remove the existing deck-specific audio, then return to the Timings page.

## 5. Workflow B — No Existing Audio

When neither `${slug}.opus` nor `deck.audio` exists:

1. Offer the Record New workflow.
2. Start recording and marking timings simultaneously.
3. Allow the teacher to review the recording and timing marks.
4. Publish the new audio as `${slug}.opus`.
5. Save the deck with its updated timings.

The recording and timing marks share the same recording clock. This preserves the accuracy of simultaneous narration and marking.

## 6. Save and Publish

The page has one completion action:

**Save and Publish**

Its behavior depends on the active workflow.

### Existing Audio

- Save the deck with updated timings.
- Do not upload, replace, rename, or modify the audio file.

### New Recording

- Publish the new recording as `${slug}.opus`.
- Save the deck with the resulting timings.

Publishing must succeed before the operation is considered complete. If audio publishing fails, report the failure clearly and do not report the entire operation as successful.

The teacher does not need separate Save Timings and Publish Audio buttons. The single action completes the workflow.

## 7. Protection Against Accidental Overwriting

The Timings page cannot overwrite an existing `${slug}.opus` file.

Recording is offered only when neither an owned audio file nor a shared audio reference is available.

Replacing existing narration requires an explicit operation in the separate Audio Manager.

This separation protects existing audio from accidental replacement.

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

### Manage audio assignment on the Timings page

Rejected because assigning or clearing shared audio belongs to the Editor.

### Manage audio replacement on the Timings page

Rejected because renaming, removing, and replacing existing audio belongs to the Audio Manager.

### Separate Save Timings and Publish Audio buttons

Rejected in favor of one **Save and Publish** action, whose internal behavior depends on the active workflow.

## 10. Final Architecture Decision

The responsibilities are:

| Area | Responsibility |
|---|---|
| Editor | Assign, change, and clear `deck.audio` |
| Audio Manager | Rename, remove, and replace `${slug}.opus` |
| Timings page | Synchronize existing audio OR record and mark new audio simultaneously |
| Save and Publish | Complete the active timing workflow |

**Core principle:** One page, one responsibility. The Timings page manages timing creation and synchronization, while audio assignment and audio-file management remain separate concerns.