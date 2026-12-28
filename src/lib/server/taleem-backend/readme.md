# Taleem Enterprise Design — Production Processes

Version: 0
Scope: Super and Teacher production relationship
Status: First design iteration

The following four processes describe the core production activities
of Taleem. Database field names are proposed unless already agreed.

Teacher and Super identities are stored in the existing Admin table.

---

## 1. Assignment of Deck

### Process

Super assigns an unfrozen Deck to a Teacher for content preparation.

One Deck can have only one assigned Teacher at any given time.
A Teacher can have any number of assigned Decks.

This relationship is maintained directly in the Library table.
No separate DeckAssignment table is required.

### Steps

| Step | Actor | Operation | Database table | Field / change |
|---|---|---|---|---|
| 1 | Super | Select Teacher | Admin | Read Teacher |
| 2 | Super | Open Deck assignment workspace | Library | List unfrozen Decks |
| 3 | Super | Select one or more unassigned Decks | Library | No change |
| 4 | Super | Assign selected Decks | Library | Set deckAssignedToId |
| 5 | System | Record assignment | Events | Create Event |
| 6 | Teacher | Open AssignedDecks | Library | Read Decks assigned to Teacher |

### Additional operations

| Operation | Database table | Field / change |
|---|---|---|
| Unassign Deck | Library | Clear deckAssignedToId |
| Reassign Deck explicitly | Library | Replace deckAssignedToId |
| Record assignment changes | Events | Create Event |

If a Deck is unassigned or reassigned while awaiting review,
clear submittedAt as well. This reset is a proposed rule.

### Business rules

- Frozen Decks cannot be assigned for editing.
- The assignment workspace separates assigned and unassigned Decks.
- Frozen Decks appear in neither section.
- Bulk assignment is supported.
- Unassignment does not delete the existing Deck content.
- Events preserve assignment history and assignment times.
- No separate progress tracking is required.
- Daily production targets are verbal agreements.

### Related API methods

- Super.Teacher.assignDeck()
- Super.Teacher.unassignDeck()
- Super.Teacher.getAssignedDecks()

---

## 2. Deck Submission and Acceptance

### Process

Once a Deck has been assigned, Teacher prepares it using Editor.

Teacher and Super communicate through the submittedAt field
in the Library record.

An empty submittedAt means the Deck is with Teacher.
A populated submittedAt means the Deck is with Super for review.

Super either returns the Deck for correction or accepts it.
Acceptance immediately freezes the Deck and completes the assignment.

### Steps

| Step | Actor | Operation | Database table | Field / change |
|---|---|---|---|---|
| 1 | Teacher | Open assigned Deck | Library | Read body |
| 2 | Teacher | Edit and save Deck | Library | Update body |
| 3 | Teacher | Mark Deck ready | Library | Set submittedAt to current time |
| 4 | Super | View submitted Decks | Library | Read Decks with submittedAt |
| 5 | Super | Review Deck | Library | No change |
| 6A | Super | Send Deck back | Library | Clear submittedAt |
| 6B | Super | Accept Deck | Library | Set frozenAt to current time |
| 7 | System | Complete accepted assignment | Library | Clear deckAssignedToId and submittedAt |
| 8 | System | Record each business action | Events | Create Event |

Steps 6A and 6B are alternative decisions.

If Super sends the Deck back, Teacher can edit it and submit it again.
The procedure can repeat until Super accepts the Deck.

### Core Library fields

| Field | Responsibility |
|---|---|
| deckAssignedToId | Identifies the Teacher currently responsible |
| submittedAt | Indicates that the Deck is awaiting Super's review |
| frozenAt | Indicates permanent Deck finalization until explicitly unfrozen |

### Communication between Super and Teacher

| deckAssignedToId | submittedAt | frozenAt | Meaning |
|---|---|---|---|
| Empty | Empty | Empty | Unassigned Deck |
| Teacher ID | Empty | Empty | Teacher must act |
| Teacher ID | Timestamp | Empty | Super must review |
| Empty | Empty | Timestamp | Deck finalized |

### Business rules

- No generic status field is required for this communication.
- Acceptance and freezing happen together.
- Frozen Deck content cannot be edited normally.
- Frozen Decks become eligible for Audio production.
- Events preserve submission, return, acceptance and authorship history.
- Feedback and correction instructions may be communicated verbally or
  through WhatsApp.

### Related API methods

- Teacher.AssignedDecks.saveDeck()
- Teacher.AssignedDecks.markDeckReady()
- Super.Teacher.reviewDeck()
- Super.Teacher.sendBackDeck()
- Super.Teacher.acceptDeck()
- Super.Deck.freeze()
- Super.Deck.unfreeze()

Unfreezing is a separate operation involving dependent artifact checks.
It does not reopen the previous assignment.

---

## 3. Assignment of Audio

### Process

Super assigns a frozen Deck to a Teacher for Audio production.

One Deck can have only one active Audio assignee at any given time.
A Teacher can have any number of Audio assignments.

Different Teachers can produce Versions for the same Deck over time.

The current Audio assignment is maintained directly in Library.
No separate AudioAssignment table is required.

### Steps

| Step | Actor | Operation | Database table | Field / change |
|---|---|---|---|---|
| 1 | Super | Select Teacher | Admin | Read Teacher |
| 2 | Super | Open Audio assignment workspace | Library | List frozen Decks |
| 3 | Super | Select one or more available Decks | Library | No change |
| 4 | Super | Assign Audio production | Library | Set audioAssignedToId |
| 5 | Super | Choose existing Version visibility | Library | Set showExistingVersions |
| 6 | System | Record assignment | Events | Create Event |
| 7 | Teacher | Open AssignedAudios | Library | Read Audio assignments |

### Additional operations

| Operation | Database table | Field / change |
|---|---|---|
| Unassign Audio | Library | Clear audioAssignedToId |
| Reassign Audio explicitly | Library | Replace audioAssignedToId |
| Change Version visibility | Library | Update showExistingVersions |
| Record assignment changes | Events | Create Event |

### Business rules

- Only frozen Decks can be assigned for Audio production.
- One Teacher can produce as many Versions as required.
- Existing Versions remain associated with the Deck after reassignment.
- Super decides whether Teacher can see Versions produced by others.
- Teacher can use visible existing Versions as references.
- Teacher cannot modify another Version's recording.
- A Deck may receive additional Versions after publication.
- Audio unassignment does not delete existing Versions.

### Related API methods

- Super.Teacher.assignAudio()
- Super.Teacher.unassignAudio()
- Super.Teacher.getAssignedAudios()
- Teacher.AssignedAudios.list()

---

## 4. Version Upload and Visibility to Super

### Process

Teacher records Audio against an assigned frozen Deck.

Each uploaded Audio recording creates a new Version in the Audio table.
The Audio table is therefore the Version repository of Taleem.

Every Version becomes immediately available to Super upon successful
upload. No separate submission operation is required.

### Steps

| Step | Actor | Operation | Database table | Field / change |
|---|---|---|---|---|
| 1 | Teacher | Open assigned frozen Deck | Library | Read body |
| 2 | Teacher | Record Audio and capture Timings | None | Local production activity |
| 3 | Teacher | Upload Version | Audio | Create new record |
| 4 | System | Associate Version with Deck | Audio | Set librarySlug |
| 5 | System | Record contributor | Audio | Set uploadedById |
| 6 | System | Save Version Timings | Audio | Set timings |
| 7 | System | Record upload | Events | Create Event |
| 8 | Super | Open individual Teacher dashboard | Audio | Read Versions by uploadedById |
| 9 | Super | Review an uploaded Version | Audio | Preview without changing Library |
| 10 | Super | Mark Version as viewed | Audio | Set viewedAt |

Steps 3–6 represent the creation of one complete Audio record.

### Proposed Audio fields

| Field | Purpose |
|---|---|
| slug | Unique Version identity |
| title | Human-readable Version name |
| librarySlug | Identifies the associated Library Deck |
| uploadedById | Identifies the original contributing Teacher |
| timings | Timing shell belonging to this Version |
| createdAt | Upload timestamp |
| viewedAt | Super's review timestamp |
| remarks | Optional observations by Super |
| isPrimary | Indicates the selected primary Version |

The exact storage of the Audio filename and primary reference
will be confirmed during schema design.

### Super.Teacher Dashboard

| Section | Data source | Selection |
|---|---|---|
| Latest Versions | Audio | uploadedById, newest createdAt first |
| Unviewed Versions | Audio | uploadedById and viewedAt is empty |
| Viewed Versions | Audio | uploadedById and viewedAt is populated |

The uploadedById field remains unchanged even after the Teacher's
Audio assignment is removed or transferred.

### Business rules

- Saving a Version automatically makes it visible to Super.
- No submittedAt field is required for Version submission.
- Viewing a Version and publishing it are independent operations.
- Super can verbally request additional Versions.
- Super can keep multiple Versions of the same Deck.
- An uploaded recording is immutable.
- A different recording requires a new Version.
- An unpublished Version can be retimed through a separate operation.
- Only one Version can be primary for a Deck at any given time.
- Publishing does not automatically delete other Versions.
- Deleting a Version from Taleem API is independent of the wider
  Taleem backup ecosystem.

### Related API methods

- Teacher.AssignedAudios.createVersion()
- Teacher.AssignedAudios.getVersions()
- Super.Teacher.getVersions()
- Super.Versions.previewVersion()
- Super.Versions.publishVersion()
- Super.Versions.deleteVersion()

A method for marking a Version as viewed must also be introduced.
Its exact name is pending.

---

## Database Summary

| Table | Responsibility |
|---|---|
| Admin | Super and Teacher identities |
| Library | Syllabus Hooks, Decks, current assignments and finalization |
| Audio | Versions, Audio references, Timings and contributors |
| Events | Historical record of internal business activities |

### Proposed additions to Library

| Field | Purpose |
|---|---|
| deckAssignedToId | Current Deck editor |
| submittedAt | Deck review communication |
| frozenAt | Deck finalization |
| audioAssignedToId | Current Audio producer |
| showExistingVersions | Visibility of existing Versions |

### Proposed additions to Audio

| Field | Purpose |
|---|---|
| librarySlug | Relationship with Library |
| uploadedById | Permanent contributor attribution |
| timings | Version timing shell |
| viewedAt | Super review tracking |
| remarks | Optional Super observations |
| isPrimary | Primary Version selection |

### Events

Every meaningful business operation records an Event containing
its name, timestamp and relevant metadata.

Current business relationships are obtained directly from Library
and Audio. Historical relationships can be reconstructed from Events.

---

## Pending Production Processes

5. Assignment of Retiming
6. Retiming of Version
7. Publication of Version
8. Creation of Deck from Version
9. Freezing and Unfreezing of Deck

These will be documented separately.

## Implementation Status

This document describes Version 0 of the business design.

The additional fields are not yet implemented in schema.prisma.
No JavaScript implementation or database migration has been performed.