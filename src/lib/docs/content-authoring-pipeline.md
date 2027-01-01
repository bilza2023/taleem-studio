# Taleem — Content Authoring Pipeline and Content Health

**Date:** 1 January 2027
**Scope:** Business rules from Syllabus to Publish and correction.

> The work moves forward through stations. People operate the stations.

A submitted Deck Version never goes back to Editing. When its content needs correction, a new Deck Version takes its place. Audio and timings can be corrected independently, with one current set of timings per AudioVersion.

**Content Health clears approvals from the affected phase onward. The decision to reuse existing work belongs at the station that checks it.**

## 1. Who operates each station?

Teachers operate stations according to their capabilities for the course.

Authoring, Expert Review and supervision describe responsibilities. A Teacher can have several capabilities, but cannot provide Expert Pass for a Deck Version they authored.

Normally one Teacher handles authoring. If several Teachers share a course, they agree verbally on their groups. Taleem needs no assignment workflow for that arrangement.

Super initially handles authoring and may perform final production review. A course can also run with an independent Subject Expert and a Deck Author who has Freeze capability.

Both arrangements follow the same stations.

## 2. Four Stations Through Deck Freeze

### Station 1 — Syllabus UI

A single `deck.create` operation creates the Deck against its Syllabus Hook and creates Version 001.

The new draft immediately appears in Production / Editing.

The Deck keeps its identity through every revision. While authoring is underway, it has one active Deck Version. Earlier versions remain available as read-only history.

### Station 2 — Production / Editing UI

An authorized Teacher builds the draft using **Editor Studio** or **JSON Insert**.

Both write to the same deck content field.

Super may prepare JSON manually in an external AI application. Taleem has no AI mode, AI field or automatic generation step.

Saving keeps the draft in Editing.

**Submit** declares that the author has finished and the content is ready for independent review.

On Submit, Taleem validates the deck, sets `submittedAt` once and locks the deck JSON permanently.

The version leaves Editing and appears in Expert Review.

Each version records its own single submission, so no separate submissions table is needed.

### Station 3 — Expert UI

Only submitted versions awaiting an academic decision appear here.

The Subject Expert assesses the subject matter, including mathematical correctness, the sequence of steps and the explanations.

Expert Mode provides no editing or production approval controls.

The expert records a written `expertOpinion` and gives a Pass or Fail.

An opinion alone does not move the version. There is no numerical grade.

#### Expert Pass

- Sends the exact submitted version directly to the Freeze UI.
- Preserves the Expert Opinion and academic decision.
- No second submission or handoff to a named supervisor is required.

#### Expert Fail

- Closes the version.
- Preserves its content, submission, opinion and decision.
- Automatically creates the next draft in Editing.

### Station 4 — Freeze UI

Every passed version enters this queue.

Any Teacher with Freeze capability for the course may take the decision, including the Deck Author when authorized.

#### Freeze

- Approves a valid, submitted, independently passed Deck Version for recording.
- The deck leaves authoring and appears in Recording Studio.
- Only one Deck Version can be current and frozen for that deck.

#### Reject

- Closes the version while preserving its Expert Pass and production rejection.
- Automatically creates the next draft in Editing.

These are the two rejection points during authoring.

In either case, the successor can start with a copy of the previous JSON. The author can consult the earlier feedback.

The new version needs its own Submit, Expert Pass and Deck Freeze.

Inactivity never creates a replacement.

## 3. Three Production Freezes

| Approval | What the Teacher checks | What it permits |
|---|---|---|
| Deck Freeze | The submitted deck is valid, independently passed and ready to record. | Recording and audio review |
| Audio Freeze | The AudioFile is usable and its narration matches this frozen Deck Version. | Final timing review or retiming |
| Timings Freeze | The timings fit this exact deck and recording, and playback is synchronized. | Publish, subject to the final compatibility check |

Recording Studio can capture audio and timings together.

The approvals remain separate and ordered.

**Audio Freeze can stand while timings are missing or under correction.**

Neither freeze automatically publishes a lesson.

### 3.1 What belongs together

- **Deck Version** holds the deck JSON, submission and academic decision. Deck Freeze identifies the approved content for recording.
- **AudioFile** is the recording itself. Reusing it does not require duplicating the file.
- **AudioVersion** links one exact Deck Version to an AudioFile. It holds the current timings, the Deck Shell used for compatibility checks, and separate Audio Freeze and Timings Freeze decisions.

### 3.2 Timings Storage

One AudioVersion has one current set of timings.

After Timings Freeze is cleared, retiming overwrites those timings in the same record.

No separate timings table or new AudioVersion is needed for a timing-only correction.

A timing edit does not rewrite any previously published copy.

## 4. Production Flow

```mermaid
flowchart TD
    S["Syllabus · deck.create creates Deck and Version 001"] --> E["Editing · Editor Studio or JSON Insert"]
    E -->|Submit once| X{"Expert Review"}
    X -->|Pass| F{"Freeze UI"}
    X -->|Fail| H["Preserve reviewed version as history"]
    F -->|Reject| H
    H --> N["Create successor draft"]
    N -->|New version only| E
    F -->|Deck Freeze| A["Record or check existing audio"]
    A -->|Audio Freeze| T["Create, correct or check timings"]
    T -->|Timings Freeze| P["Ready to Publish"]
    P -->|Publish| L["Public Library"]
```

## 5. Content Health — Corrections Before Publish

Choose the earliest component known to be wrong.

Clear its approval and all dependent approvals that exist.

Keep the work available for inspection.

The person reporting a deck error does not have to predict whether narration or timings will still fit.

| Error | Clear | Keep approved | Resume at |
|---|---|---|---|
| Deck content | Deck, Audio and Timings freezes | Earlier decisions remain in history only | Production / Editing with a successor |
| Audio | Audio and Timings freezes for the affected recording | Deck Freeze | Recording Studio |
| Timings | Timings Freeze for the affected AudioVersion | Deck Freeze and Audio Freeze | Timings Mode |

### 5.1 Deck Error Before Any Recording

Remove the incorrect version from the recording queue.

Preserve the submitted original and its Expert Pass as history.

Create a successor from its content, correct it and put it through Submit, Expert Review and Deck Freeze again.

#### Accidental Deck Freeze

An accidental Freeze with **no AudioVersion and no content change** is a narrower case.

Undoing that approval can return the unchanged version to the Freeze UI with its Expert Pass intact.

Its submitted JSON stays locked.

Any actual content correction requires a successor.

### 5.2 Deck Error After Recordings or Timings Exist

Clear the deck's current approval and all dependent audio and timing approvals.

Preserve the recordings, timing data and their original version links.

Start the successor in Editing.

After the successor earns Deck Freeze, work through the remaining stations in order.

#### Audio Review

Listen to the existing recording against the corrected deck.

If it still fits, reuse the AudioFile through an AudioVersion linked to the successor.

Otherwise record again.

Obtain fresh Audio Freeze.

#### Timing Review

Check the old timings against the new Deck Shell and the selected audio.

If compatible, use them as a starting point and verify actual playback.

Otherwise retime.

Obtain fresh Timings Freeze.

A matching Deck Shell confirms structural compatibility. A Teacher still needs to check that the spoken explanation agrees with what students see.

### 5.3 Audio Error After Audio Freeze

Keep the frozen deck.

Clear Audio Freeze and any Timings Freeze for the affected recording.

Correct or replace the recording and review it against the same deck.

After Audio Freeze, check synchronization again and retime as needed.

The previous timing approval cannot carry over to changed audio.

### 5.4 Timing Error After Timings Freeze

Keep the frozen deck and frozen audio.

Open the existing AudioVersion in Timings Mode, clear Timings Freeze, correct the timing data and verify playback.

Freeze the corrected timings.

This path requires no recording, deck editing or academic review.

If a problem is found before the affected approval has been granted, correct it at that station. There is no approval to clear yet.

## 6. Publish and Errors After Publish

Publish checks that all three approvals apply to the same combination.

The selected AudioVersion must:

- Belong to the current frozen Deck Version.
- Reference an available approved AudioFile.
- Contain compatible frozen timings.

Publish creates a student-facing copy under the existing educational identity.

That copy must keep its own deck content and timings, and its referenced audio must remain available and unchanged.

Replacing a production recording must never silently replace the sound students hear.

### 6.1 The Immediate Decision Is Visibility

When a published lesson has an error, an authorized Teacher decides whether to keep it available during correction or withdraw it immediately.

A minor synchronization issue may allow continued access.

A wrong solution may justify immediate withdrawal.

Unpublish changes the publication's availability.

Record the action in **Events** with:

- Publication identity.
- Acting Teacher.
- Time.
- Reason.

Preserve the published content itself.

### 6.2 Corrections Stay in Production

Use the same Content Health rules regardless of publication status.

#### Published Deck Error

- Begin with a successor Deck Version.
- Obtain fresh Expert Pass and Deck Freeze.
- Recheck narration and timings after Deck Freeze.

#### Published Audio Error

- Keep Deck Freeze.
- Repeat audio and timing approval.

#### Published Timing Error

- Keep Deck Freeze and Audio Freeze.
- Correct only the timings.
- Obtain Timings Freeze again.

Once all three approvals are valid, republish under the same Syllabus Hook.

Students receive the corrected publication without a renamed deck, duplicate syllabus entry or changed lesson identity.

## 7. Worked Example — Exercise 4.1, Question 1(iii)

### Initial Production

Version 001 fails Expert Review.

Its opinion stays in history.

Version 002 starts from the previous JSON, passes review, receives all three freezes and is published.

### Timing Correction

A Teacher discovers that line 3 appears two seconds early.

Only Timings Freeze is cleared.

The Teacher corrects the existing AudioVersion, checks playback, freezes timings and republishes.

Version 002 and its recording remain approved.

### Deck Correction

Later, the expert finds a wrong sign in the equation.

The team withdraws the lesson and starts Version 003.

Nobody has to decide yet whether the recording is usable.

After Version 003 passes and freezes, the Teacher listens again.

The narration already says the correct sign, so the AudioFile can be reused.

The Teacher verifies timings against Version 003, completes both downstream approvals and republishes at the same lesson identity.

## 8. Final Business Principles

- One persistent Deck identity.
- One active Deck Version during authoring.
- Read-only Deck Version history.
- Four authoring stations.
- Two authoring rejection points.
- Three independent, ordered freezes.
- Three corresponding correction points.
- One current set of timings per AudioVersion.
- Production and publication remain independent.
- Existing work is preserved wherever possible.
- Downstream approvals must be obtained again after demotion.

**A correction determines where production resumes. Each later station decides which existing work can be reused.**

**The work moves forward through stations. People operate the stations.**