# **Super Workspace — Production**

## **1. Overview**

Provides a consolidated view of production activity and pending decisions. Assignments and reviews can be performed directly from the Overview without visiting individual sections. No production data is stored specifically for the Overview.

| Review Queue           | Purpose                              |
| ---------------------- | ------------------------------------ |
| Deck Submitted         | Awaiting acceptance or corrections.  |
| Audio Version Uploaded | Awaiting review of a recording.      |
| Publication Candidate  | Awaiting final publication decision. |

## **2. Decks**

Manages the preparation and finalization of Deck content. Teachers develop assigned Decks and submit them for review. Super either returns them for corrections or accepts and freezes them for audio production.

**Worklists:** Available, Assigned, Submitted, Frozen.

| Action           | Effect                                                   | Library DB changes                                      |
| ---------------- | -------------------------------------------------------- | ------------------------------------------------------- |
| Assign           | Allocate Deck to teacher                                 | Set `deckAssignedToId`; clear `submittedAt`             |
| Reassign         | Transfer responsibility                                  | Change `deckAssignedToId`; clear `submittedAt`          |
| Unassign         | Withdraw assignment                                      | Clear `deckAssignedToId`, `submittedAt`                 |
| Submit (Teacher) | Request review                                           | Set `submittedAt`                                       |
| Send Back        | Return for corrections                                   | Clear `submittedAt`                                     |
| Accept & Freeze  | Finalize content                                         | Set `frozenAt`; clear `deckAssignedToId`, `submittedAt` |
| Freeze           | Finalize content directly                                | Set `frozenAt`                                          |
| Unfreeze         | Reopen content development, subject to dependency checks | Clear `frozenAt`                                        |

## **3. Audio**

Manages the recording of audio Versions for frozen Decks. Teachers can create multiple Versions, with or without complete timings. Audio production does not modify the original Deck.

**Worklists:** Available, Assigned, All Versions, Unreviewed.

| Action                          | Effect                                            | DB changes                                                            |
| ------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------- |
| Assign Audio                    | Allocate recording responsibility                 | Set `Library.audioAssignedToId`, `showExistingVersions`               |
| Unassign Audio                  | Withdraw recording responsibility                 | Clear `Library.audioAssignedToId`; set `showExistingVersions = false` |
| Upload Version (Teacher)        | Save recording and complete timings, if available | Create `Audio` record and audio file                                  |
| Prepare for Review              | Generate playable Deck preview                    | None                                                                  |
| Mark as Viewed / Update Remarks | Record review                                     | Set `Audio.viewedAt`, `remarks`                                       |
| Delete Version                  | Remove eligible recording                         | Delete `Audio` record and audio file                                  |

## **4. Retiming**

Manages timing corrections for existing Versions. Teachers synchronize existing recordings with frozen Deck content without changing the audio file or the original Deck.

**Worklists:** Available, Assigned.

| Action                 | Effect                                  | Audio DB changes                                                                       |
| ---------------------- | --------------------------------------- | -------------------------------------------------------------------------------------- |
| Assign Retiming        | Allocate timing responsibility          | Set `retimingAssignedToId`                                                             |
| Unassign Retiming      | Withdraw assignment                     | Clear `retimingAssignedToId`                                                           |
| Save Timings (Teacher) | Replace timings and complete assignment | Update `timings`, `retimedAt`, `retimedById`; clear `retimingAssignedToId`, `viewedAt` |

## **5. Publication**

Converts a selected Version into the final playable Deck. The system validates structural compatibility and audio availability, injects presentation timings, sets `deck.audio` and saves the published Deck. Previously published Decks can be republished using another Version.

**Worklists:** Candidates, Published Decks.

| Action             | Effect                                     | DB changes                                                                                                  |
| ------------------ | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Prepare for Review | Generate temporary playable Deck           | None                                                                                                        |
| Publish            | Finalize or replace published presentation | Update `Library.body`, `primaryAudioSlug`, `status = PUBLISHED`; set `Audio.publishedAt` if not already set |

**Note:** `primaryAudioSlug` is retained for administrative tracking and protections. `deck.audio` is the sole source of the audio filename for playback. Successful production mutations are recorded in the `Events` table.