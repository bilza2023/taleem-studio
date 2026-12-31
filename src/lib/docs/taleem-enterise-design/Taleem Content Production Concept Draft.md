# Taleem Content Production Concept Draft

**Date:** 31 December 2026  
**Status:** Concept draft — current design baseline for discussion and Action-by-Action implementation.  
**Scope:** Deck and presentation production, reuse, publication, reversal and history.

This document consolidates the current Taleem content-production decisions. It supersedes earlier production assumptions where they conflict, including the role-specific production pipelines, AssignedDecks, AssignedAudio, dedicated Retiming workflows, the single mutable Deck body in the old Library, and the earlier generic Versions table. It does not replace the wider Enterprise Design Register or finalize the physical database schema, API routes, UI components or implementation details.

The central goal is to complete the business architecture before coding: identify resources, their relationships, the Actions that operate on them, the two Processes that coordinate approval, and the start and end of every production journey.

## 1. Fundamental philosophy

### 1.1 Do not code what can be said

Taleem has three fixed organizational actors: Super, Teacher and Student. Super and Teacher participate in production. Student consumes published content.

Do not introduce new organizational roles, assignment records, requests or approval systems merely because human beings need to coordinate. A phone call is sufficient for deciding which Teacher should work on a chapter or requesting a capability from Super. Record meaningful business events independently of the workflow.

The objective is maximum practical flexibility with minimum organizational machinery. A capability may be delegated without introducing a new role or duplicating a business operation.

### 1.2 Four foundational definitions

| Layer | Fundamental question | Responsibility |
| --- | --- | --- |
| Authentication | Who are you? | Identify the actor. |
| Authorization | What are you allowed to do? | Determine whether that actor may perform an Action on the relevant resource and scope. |
| Action | Can it be done according to business conditions? | Validate business invariants and execute the operation. |
| Process | Let's ask and coordinate. | Coordinate communication or approval when an alternative path is necessary. |

> Authorization determines what a person may do. An Action determines whether that operation is valid. A Process coordinates the alternative paths when necessary.

For Taleem, a **Process exists when communication or approval is required**. A business operation containing an if/else does not automatically become a Process. Checking whether another DeckVersion is already frozen is ordinary business validation inside an Action. Requiring Teacher-to-Super review is a Process.

### 1.3 Actions are independent business operations

An Action is a unit of business logic, independent of who executes it. It may perform one or several database or filesystem mutations, or return information without mutation. The conceptual backend contains a collection of Actions; actual files, modules and function signatures are implementation decisions.

- An Action must produce the same business result for the same valid inputs regardless of whether Super or Teacher requested it.
- It guards business invariants, not organizational roles.
- Business validation can reject an Action even when the requesting actor is fully authorized, including Super.
- Authorization is enforced outside the Action at the application boundary. The Action may receive actor attribution as data for Events; it must not grant itself permission based on a role.
- Acceptance of a submission calls the existing underlying Action. Do not create a second implementation of Freeze or Publish for Super.
- Ordinary read/list operations are also useful business operations; validators such as `hasTimings()` are helpers, not separately delegable Actions.
- A resource need not be a table; an Action need not be a page or a separate API route.

```mermaid
flowchart TD
    S([Super]) --> UI[Shared Capability Based UI]
    T([Teacher]) --> UI
    RULES[Safe capability rules from current session] -.-> UI
    UI -->|Action request and token| AUTH[Authentication]
    AUTH --> CASL[Authorization - current capabilities and scope]
    CAP[(Teacher Course capabilities)] --> CASL
    CASL -.->|Session load or refresh| RULES
    CASL -->|Denied| DENY[Reject request]
    CASL -->|Allowed| ACT[Independent Action]
    ACT -->|Invalid business state| FAIL[Refuse operation]
    ACT -->|Valid business state| DB[(Database and Files)]
    ACT -.-> EV[(Events)]
```

### 1.4 Capability Based UI Design

Super and Teacher use one shared production workspace rather than separately implemented role dashboards. Pages and controls reflect capabilities. A Teacher can be allowed to create Decks in one Course, freeze them in another, or produce AudioVersions without permission to publish. Administrative pages, such as Teacher and capability management, remain Super-only within the same workspace.

The database is the source of truth for capability assignments. A token identifies a user; it must not preserve obsolete permissions. On every protected server request, authorization uses current grants. The frontend receives safe CASL rules on session/workspace load or refresh and uses them for visibility. A hidden button is not a security control.

The principal control points are Freeze, Version production and Publish. Version production permits audio and timing work together; there is no separate Retiming permission or request workflow. Promote, AttachAudio, ordinary CRUD, history operations, Unpublish and reporting may be independently delegable as agreed for their relevant scope. The exact final permission catalogue is a separate implementation decision.

### 1.5 Events are history, not workflow

Record meaningful production events independently of how the UI exposes the Action. The event should identify the Action, affected resource, actor, time and relevant result or decision (exact fields remain to be designed). Useful events include candidate creation, successful freeze, deliberate submission, rejection with remarks, competing-submission closure, audio upload/attachment, timing updates, promotion, publication, unpublication, and eligible deletion.

Events do not make a routine save into a submission and are not approval gates. Preserve the attribution of an uploaded recording and track who reused it without changing the original creator's identity. Record successful transitions only when the underlying business operation succeeds. Review decisions and student history must survive ordinary production cleanup; retaining Events does not require retaining every discarded payload forever.

## 2. Production and publication are different worlds

The old Library approach encouraged rewriting a single working copy until it was ready for publication. The current design separates the **content-creation target** from the **publish-target**.

Production is a creative repository of alternatives. PublicLibrary is the stable collection of selected educational products. Publishing must not destroy the other production material; editing an unpublished copy must not alter a published product.

```mermaid
flowchart TD
    subgraph PROD[Production - creative assets]
        direction LR
        DV[[DeckVersions]] --> SEL[Select compatible combination]
        AV[[AudioVersions]] --> SEL
        DV -.-> REUSE[Experiment, Promote and AttachAudio]
        AV -.-> REUSE
        REUSE -.-> DV
        REUSE -.-> AV
    end
    PROD -->|Publish selected frozen pair| PUB[(PublicLibrary)]
    PUB --> S([Student])
    PUB --- H[Student questions, feedback and progress]
```

Content creation and product creation are related but distinct. A Teacher may author a new visual explanation, record an original narration, synchronize an existing narration, or curate existing materials into an independently publishable product. The last activity is genuine production, even if no original slide or recording is created that day.

## 3. Resources and relationships

### 3.1 Core resources

The following names are the current conceptual names. They are not a finalized Prisma schema.

| Resource | Meaning | Nature |
| --- | --- | --- |
| Course | A course containing educational Groups. | Production structure |
| Group | A subdivision of a Course, containing syllabus identities. | Production structure |
| DeckSyllabus | The stable educational identity of a Deck, associated with a Group; holds identity/metadata rather than the single mutable Deck body. | Production identity |
| DeckVersions | The authored Deck JSON copies belonging to a DeckSyllabus identity. | Production records |
| Frozen DeckVersion | The selected, immutable authored copy of a DeckSyllabus identity. | State of a DeckVersion; not another table |
| AudioVersions | Audio reference plus its own current Timings JSON for a particular frozen DeckVersion. | Production records |
| Physical Audio Files | Stored recordings that can be referenced by many AudioVersions. | Filesystem assets; not necessarily a separate table |
| PublicLibrary | Published student-ready educational content. Also retains archived publications where student history exists. | Delivery boundary |
| Events | Attribution and historical business events. | Non-blocking history |
| Deck History / Audio History | Course- or Group-scoped views of unfrozen production records. | Derived logical resources; no new tables |
| Submission | The deliberate handoff of a specific DeckVersion or AudioVersion for review. | Process record; storage schema still to be finalized |

A DeckVersion contains the authored presentation payload, not the audio-timing combinations of every alternative. An AudioVersion belongs to the particular frozen DeckVersion it synchronizes with, not merely an unrelated Course or a slug string.

### 3.2 Resource diagram

```mermaid
flowchart TD
    C[Course] -->|1:N| G[Group]
    G -->|Deck identities| PROD
    subgraph PROD[Production Resources]
        direction LR
        D[DeckSyllabus] -->|1:N| DV
        DV -->|Frozen copy only - 1:N| AV
        AF[(Physical Audio Files)] -->|Shared 1:N| AV
        DV@{ shape: st-rect, label: "DeckVersions" }
        AV@{ shape: st-rect, label: "AudioVersions<br/>Audio reference + Timings" }
    end
    PROD -->|Selected frozen pair| P[(PublicLibrary)]
    P -->|Available products| S([Student])
    P --- H[Student History]
```

| Relationship | Cardinality / constraint |
| --- | --- |
| Course → Group | 1:N |
| Group → DeckSyllabus | 1:N |
| DeckSyllabus → DeckVersions | 1:N; an identity can be created before a working payload is ready |
| DeckSyllabus → selected frozen DeckVersion | 1:0..1 |
| Frozen DeckVersion → AudioVersions | 1:N |
| Frozen DeckVersion → selected frozen AudioVersion | 1:0..1 |
| Physical audio file → AudioVersions | 1:N; a recording can be referenced across multiple Deck identities |
| AudioVersion → current Timings | 1:0..1; no separate Timings table |
| DeckSyllabus → active PublicLibrary publication | 1:0..1; archived publications are retained as necessary for history |

The active PublicLibrary relationship is one-to-one when a Deck is published, not a requirement that every syllabus identity already have a publication. Preserving archived publications must not introduce two simultaneously active published products under one identity. To publish another independent product, Promote to a new identity.

### 3.3 Opaque payload boundary

The enterprise core does not understand how the slides, layouts, equations, images or other objects in Deck JSON are constructed. It is responsible for identity, relationships, state, persistence and business invariants.

The timing/authoring/player-specific functionality supplies validation and assembly operations through a clear boundary. The business Action asks whether a timing object is complete and compatible with the frozen Deck and audio, and whether a published payload can be assembled. It does not reimplement slide-format-specific interpretation.

Two helpers discussed:

| Helper | Meaning |
| --- | --- |
| `hasTimings()` | A timing object exists. |
| `hasCompleteTimings()` | Timing data is complete, valid and compatible with this specific frozen Deck and audio. |

Neither must be a separately stored Boolean; both can be calculated. Exact completeness criteria and the fate of the earlier Deck Shell approach require their own technical discussion.

## 4. End-to-end Deck production lifecycle

### 4.1 Master production diagram

```mermaid
flowchart TD
    D[DeckSyllabus identity] --> DV
    DV@{ shape: st-rect, label: "Draft DeckVersions" }
    DV --> FC{Freeze permitted?}
    FC -->|Yes| FREEZE[MakeFrozen]
    FC -->|No| DS[SubmitForFreeze - lock submitted copy]
    DS --> DR{Super Review}
    DR -->|Accept| FREEZE
    DR -->|Reject with remarks| DV
    FREEZE --> FD[Frozen DeckVersion]

    DV -.-> PROMOTE[Promote to independent Draft Deck]
    FD -.-> PROMOTE

    FD --> VC{Version production permitted?}
    VC -->|No| WAIT[Wait until Super grants capability]
    WAIT -.-> VC
    VC -->|Yes| NEW[UploadAudio or AttachAudio]
    NEW --> AV
    AV@{ shape: st-rect, label: "Editable AudioVersions" }
    AV --> COMPLETE{Complete valid audio + timings?}
    COMPLETE -->|No - continue timing work| AV
    COMPLETE -->|Yes| PC{Publish permitted?}
    PC -->|Yes| PUBLISH[Publish]
    PC -->|No| PS[SubmitForPublish - lock submitted version]
    PS --> PR{Super Review}
    PR -->|Accept| PUBLISH
    PR -->|Reject with remarks| AV

    PUBLISH --> PAIR[Frozen DeckVersion + selected Frozen AudioVersion]
    PAIR -->|Copy published payload| PL[(PublicLibrary)]
    PAIR -.-> BUILD[BuildPublicLibrary]
    BUILD -.-> PL
    PL --> UNP[Unpublish - unfreeze selected AudioVersion]
    UNP -->|Deck remains frozen| FD
    UNP -.-> ARCH[Archive withdrawn publication if student history exists]
```

This is the master lifecycle. The authorization decision is made at the application boundary, not by having role-dependent versions of the underlying Actions. A Teacher without an optional capability may be allowed to submit for approval only in the two agreed cases.

### 4.2 Phase one: establish a syllabus identity and author versions

1. A permitted producer establishes a DeckSyllabus identity within a Group. It may have a slug, title and relevant production metadata.
2. DeckVersions are created as independent authored alternatives under that identity. They can be saved, modified and compared without overwriting one another.
3. Saving an authored copy does not submit it.
4. A producer may explicitly submit candidate copies for freezing, or freeze a selected copy directly if authorized.
5. Exactly one version may be frozen under the identity. The freeze selects a particular immutable body, not whatever happened to be the newest working JSON.
6. Remaining unfrozen copies continue to exist. They may be kept, improved, selected for reuse, promoted into new identities or deleted when eligible.

Ordinary editing of a working DeckVersion does not need to create a new copy on every save. A separate authored candidate has its own record. Whether the editor offers a save-as-new or copy convenience is an interface decision.

### 4.3 Phase two: freeze the selected DeckVersion

`MakeFrozen` freezes one specific valid authored copy. It must refuse a second frozen DeckVersion for the same DeckSyllabus identity. That invariant must remain true even if multiple requests occur concurrently.

The frozen body is protected. Once it has AudioVersions, it may not be unfrozen. If another presentation is better, promote that alternative into a new Deck identity rather than invalidate timings built against the existing frozen copy.

If a frozen Deck has no AudioVersions, whether to expose an explicit UnfreezeDeck Action remains a narrow decision; it was discussed as possible, but it is not required for the agreed end-to-end path. Unpublish is never UnfreezeDeck.

A frozen Deck becomes available for audio/timing work immediately. No audio assignment, extra submission or permission-request record is created. If a Teacher is not authorized for Version production, that Teacher waits until Super grants the capability; they can coordinate verbally.

### 4.4 Phase three: create AudioVersions

There are two routes to an AudioVersion:

```mermaid
flowchart TD
    FD[Frozen DeckVersion] --> U[UploadAudio - new physical recording]
    FD --> A[AttachAudio - reuse existing recording]
    U --> FILE[(Physical Audio Files)]
    FILE -->|Audio reference| AV[[AudioVersions]]
    A -->|Reference same file, empty timings| AV
    AV --> T[UpdateTimingsForAudioVersion]
    T --> CHECK{Complete and compatible?}
    CHECK -->|No| T
    CHECK -->|Yes| READY[Eligible for submission or publication]
```

- UploadAudio uploads a recording and automatically creates its AudioVersion. There is no redundant independent CreateAudioVersion operation for the same upload.
- AttachAudio creates a new AudioVersion by referencing ANY existing available audio file, including a recording used by a published Deck or an AudioVersion with already-completed timings.
- The source recording and source AudioVersion are not modified. No physical file is copied.
- The new attached AudioVersion always starts without timings.
- An AudioVersion's audio reference is not edited in place. A different recording is another AudioVersion. UpdateTimingsForAudioVersion modifies timing data only.
- One recording can be shared between many AudioVersions; each has independent timings for its own frozen Deck.
- An incomplete AudioVersion can be saved and worked on. Neither missing nor incomplete timings qualify for SubmitForPublish or Publish.
- Improving existing timing data is ordinary editing of that AudioVersion. Retiming requests are rejection remarks, not a separate workflow, assignment, capability or alternative timing record.

```mermaid
flowchart TD
    FILE[(One physical audio file)] -->|Same file reference| V1[AudioVersion A - Timings A]
    FILE -->|Same file reference| V2[AudioVersion B - Timings B]
    V1 --> D1[Frozen Deck A - SVG presentation]
    V2 --> D2[Frozen Deck B - Equation presentation]
```

### 4.5 Phase four: publish the selected pair

A publish-ready presentation is composed of a valid frozen DeckVersion and a complete, compatible AudioVersion belonging to it.

When Publish succeeds:

1. The selected AudioVersion is frozen, including its audio reference, its Timings JSON and relationship to that DeckVersion.
2. The selected DeckVersion remains frozen.
3. A student-ready published copy is created in PublicLibrary under the syllabus identity, including the assembled payload and required metadata.
4. Competing pending publish submissions for the same identity are closed.
5. All other AudioVersions remain available as production material.

The freeze of the selected AudioVersion and creation of the active publication are one logical business operation. They must not leave an inconsistent state if an error occurs.

An active frozen AudioVersion is the production-side marker identifying the selected published combination. A frozen Deck without a selected frozen AudioVersion is not yet published. A frozen pair must never be confused with a merely complete but unselected AudioVersion.

### 4.6 Promotion and alternative products

Promote creates a new DeckSyllabus identity with its own slug, using an existing authored copy as the starting DeckVersion. It can be invoked on an unfrozen alternative or copy an already frozen presentation to begin an independent production journey.

Promotion must not modify the existing frozen or published content. The new identity begins as Draft. It can then select a frozen copy, create or attach AudioVersions and publish independently.

```mermaid
flowchart TD
    D[Original DeckSyllabus] --> A[Selected Frozen DeckVersion]
    D --> B[Alternative Draft DeckVersion]
    A --> P[Original published product]
    A -.-> PRO[Promote as independent Deck]
    B -.-> PRO
    PRO --> N[New DeckSyllabus - own slug]
    N --> NV[Independent Draft DeckVersion]
    NV --> NF[Frozen DeckVersion]
    NF --> AT[UploadAudio or AttachAudio]
    AT --> NP[New published product]
```

Whether an unfrozen promoted candidate is retained under the old identity or moved out of it is still a choice. The conservative draft rule is to preserve the original and copy the authored material. Do not silently move a published or frozen source. Any cross-Course/Group movement and slug changes belong to the later identity-management discussion.

## 5. The only two formal Processes

A Process is necessary when work requires communication or approval. These Processes are conditional handoffs, not stages through which every Teacher must pass.

| Process | Trigger | Successful end | Alternative end |
| --- | --- | --- | --- |
| Freeze Submission | Producer wants to freeze a particular DeckVersion but lacks Freeze capability. | Super accepts; MakeFrozen freezes that candidate. | Super rejects with remarks; candidate is unlocked for correction or reuse. |
| Publish Submission | Producer wants to publish a specific complete AudioVersion but lacks Publish capability. | Super accepts; Publish freezes that AudioVersion and creates the public copy. | Super rejects with remarks; the version is unlocked for correction or reuse. |

### 5.1 Freeze Submission

```mermaid
flowchart TD
    D[Editable DeckVersion] --> S[SubmitForFreeze]
    S --> Q[Pending review - submitted copy locked]
    Q --> R{Super Review}
    R -->|Accept| F[MakeFrozen]
    R -->|Reject with remarks| U[RejectFreezeSubmission - unlock]
    F --> C[Frozen DeckVersion]
    U --> D
    F -.-> O[Close competing pending Freeze submissions]
```

Business rules:

- A submission identifies an exact DeckVersion, the submitter and time. Authorization is checked for the request; it does not grant Freeze permission.
- The submitted copy cannot be edited or deleted while pending review. Other copies remain independent.
- Saving a candidate must never implicitly create a submission. The Teacher deliberately selects which candidates to submit; several different copies may be pending.
- Acceptance invokes MakeFrozen, rather than a separately implemented AcceptFreezeSubmission Action that duplicates its freeze logic.
- Rejection records the reviewer decision and remarks and unlocks the candidate for correction.
- Resubmission is a deliberate new submission after correction; previous decisions remain historical.
- One frozen DeckVersion ends the Freeze phase of the identity. All competing pending submissions must be closed and released back to Deck History so they do not stay locked indefinitely.
- Before selection, the UI cautions that other pending submissions will be closed. The confirmation dialogue itself is not a database workflow or record. Actual closures must nevertheless be represented in the stored or derived submission state. Do not pretend that an unselected candidate failed a quality review.

### 5.2 Publish Submission

```mermaid
flowchart TD
    A[Editable complete AudioVersion] --> S[SubmitForPublish]
    S --> Q[Pending review - submitted version locked]
    Q --> R{Super Review}
    R -->|Accept| P[Publish]
    R -->|Reject with remarks| U[RejectPublishSubmission - unlock]
    P --> C[Frozen AudioVersion + PublicLibrary copy]
    U --> A
    P -.-> O[Close competing pending Publish submissions]
```

Business rules:

- The specific AudioVersion must belong to the intended frozen DeckVersion and contain usable audio and complete, valid, compatible timings. An audio-only draft cannot enter this Process.
- The submitted AudioVersion is locked while pending. No timing edit, audio replacement or deletion of the submitted version is allowed during review.
- A Teacher may deliberately submit several complete AudioVersions. Other saved versions do not enter the review queue.
- Acceptance calls the existing Publish Action. No duplicated AcceptPublishSubmission business implementation.
- Rejection records remarks and unlocks the version. A remark such as "improve the timings" leads to UpdateTimingsForAudioVersion and a new submission, not to a Retiming assignment.
- Once a selected AudioVersion is published, competing pending Publish submissions for the same identity must close and return to Audio History. UI warns about this; confirmation is not a stored workflow.
- A directly authorized Publish must respect the same business invariants and competing-submission closure rule.

### 5.3 Common process boundaries

Each pending submission has a beginning and a definitive ending: accepted, rejected or closed because another candidate was selected. The exact table design and review field names remain open. A durable submission decision and attribution are needed; the architecture does not require separate review tables or separate approval implementations for Super.

The restriction on editing protects precisely the copy being reviewed. Communication outside these two approval handoffs can remain verbal. A pending submission may only be resolved by the agreed review or competing-selection rules; whether Teacher-initiated withdrawal is needed is an optional later decision, not a third formal Process.

No formal audio assignment, request for Version permission, Retiming assignment, promotion approval, error-remark discussion, unpublish approval or archival approval is introduced in this draft.

## 6. Publish, Unpublish and BuildPublicLibrary

### 6.1 Symmetrical publication Actions

| State or resource | Before Publish | After Publish | After Unpublish |
| --- | --- | --- | --- |
| DeckVersion | Frozen | Frozen | Remains frozen |
| Selected AudioVersion | Complete and editable, or locked for review | Frozen | Unfrozen / editable |
| Active PublicLibrary entry | Absent | Present | Withdrawn |
| Student history | Existing history, if any, remains protected | Attaches to published product | Retained through archived publication when history exists |
| Other production alternatives | Preserved | Preserved | Preserved |

```mermaid
flowchart LR
    F[Frozen Deck + editable AudioVersion]
    F -->|Publish| P[Frozen Deck + selected frozen AudioVersion]
    P -->|Unpublish| F
    P -->|Active public copy| L[(PublicLibrary)]
    L -.->|Withdraw and retain if history exists| AR[(Archived publication)]
```

Unpublish is a single independent business Action. It withdraws the active publication and unfreezes its selected AudioVersion. The DeckVersion stays frozen. The producer may improve timings, choose another AudioVersion, attach another recording or promote an alternative Deck.

If a withdrawn public entry has Student history, archive it rather than delete it. Where no Student history exists, retention/deletion can follow the simpler withdrawal policy; do not lose questions, feedback or progress. The distinction between active and archived publications is part of the delivery boundary, not a separate production Archive resource.

Publish and Unpublish should update the production marker and public availability consistently. Unpublish must not unlock an unrelated version, modify the frozen Deck, or delete the physical recording. Prior publication/review Events remain historical.

### 6.2 Rebuilding the active library

Since the published combination is explicitly identified by the frozen DeckVersion and selected frozen AudioVersion, active PublicLibrary content can be regenerated by one operation, BuildPublicLibrary.

```mermaid
flowchart TD
    D[[Frozen DeckVersions]] --> PAIR[Find each selected frozen AudioVersion]
    A[[Frozen AudioVersions]] --> PAIR
    PAIR --> V[Check source files, timings and identity]
    V --> B[BuildPublicLibrary]
    B --> PL[(Active PublicLibrary)]
    ARCH[(Archived publications and Student history)] -.->|Preserve; do not regenerate from current pairs| PL
```

Business rules for the rebuild:

- Enumerate finalized production pairs, not every frozen Deck and not every complete AudioVersion.
- A Deck without a selected frozen AudioVersion remains unpublished. An unpublish clears the publication marker, so rebuilding must not resurrect that withdrawn item.
- Assemble the same published payload using the preserved frozen Deck body, audio reference, timings, associated immutable assets and required publication metadata.
- Reconcile/upsert the active publication for each syllabus identity with no duplicate active entries. A rebuild must be repeatable without unnecessarily changing publication identities.
- Do not delete archived publications or Student history. Do not overwrite archived snapshots with newly edited production copies.
- Do not reset freeze timestamps, review decisions or otherwise pretend that a rebuild is a new human submission or approval process.
- Report missing or inconsistent sources; never fabricate a replacement publication.
- This is a reconstruction capability, not a physical database/filesystem backup. It requires source data, files and stable publication identity/metadata to be available.

The intended source of truth for reconstruction is the active frozen pair. Events remain useful for auditing, but events alone cannot restore deleted payloads. Exact historical reconstruction requires retention of the relevant snapshots and media. How the stable public identity is reused or versioned on republish, and how publication metadata is preserved if production metadata changes, are implementation decisions that must respect these rules.

## 7. History as a reusable production resource

The user-defined History views are not event logs and not separate database tables.

| Logical resource | Definition |
| --- | --- |
| `course-deck-history` | All unfrozen DeckVersions under syllabus identities in a Course. |
| `group-deck-history` | All unfrozen DeckVersions under syllabus identities in a Group. |
| `course-audio-history` | All unfrozen AudioVersions belonging to frozen DeckVersions in a Course. |
| `group-audio-history` | All unfrozen AudioVersions belonging to frozen DeckVersions in a Group. |

These views include working drafts and pending review, as well as unselected and previously used material. Their state remains visible. Listing an item does not grant permission to edit or delete it. A pending submitted copy is still locked.

```mermaid
flowchart TD
    DV[[DeckVersions]] -->|Selected| FD[Frozen DeckVersion]
    DV -->|Unfrozen| DH[[Deck History]]
    FD --> AV[[AudioVersions]]
    AV -->|Selected and frozen| P[(PublicLibrary)]
    AV -->|Unfrozen| AH[[Audio History]]
    DH -->|Promote| NEW[Independent Draft Deck]
    DH -->|Eligible deletion| DELD[DeleteDeckVersion]
    AH -->|AttachAudio| NEWA[New AudioVersion - empty timings]
    AH -->|Eligible deletion| DELA[DeleteAudioVersion]
    FD -->|Browse reusable audio| AH
```

History lets Producers keep, reuse or delete material depending on its value. No separate production Archive table, archive queue or deletion approval Process is needed. PublicLibrary archives have a different purpose: to preserve published products with Student history.

### 7.1 Reuse has become productive work

Separating the creation target and the publishing target removes the pressure to make every initial attempt the final product. A library of authored candidates and recordings supports selection, adaptation and new combinations. This improves optionality and can reduce new work, although it does not guarantee that all combinations are useful or lessen the need for quality review.

Examples:

- A narration-based Deck, an SVG-based Deck and an equation-based Deck may cover the same topic. Select one; promote a useful alternative into its own independently publishable lesson.
- A chapter already containing visual explanations and narrations can be the starting material for new Decks, rather than beginning from zero.
- One suitable original or authorized music recording can be used as background for many visual presentations. Each AudioVersion has its own timing data, with duration/compatibility checked; no special MusicDeck resource is necessary.
- A frozen mathematics presentation with language-neutral visuals can be promoted into Urdu, Pashto or English versions. Supply the corresponding narration and timings. Where slide text needs translation, edit the promoted Draft before freezing.
- A detailed lesson and a short revision lesson are separate audio recordings, each with independent timing data. A different narration is not multiple alternative timings for a single AudioVersion.
- Content Curation is a legitimate productive activity: promote and combine existing work, synchronize it and publish a useful new product. Original asset creation and assembled product publication can eventually be measured separately without introducing a new Teacher role.

## 8. Final Action inventory for Deck production

The following is the complete working catalogue for this concept draft's **Deck production scope**. It consolidates the discovered operations, removes duplicates, and excludes unrelated ordinary Course/Group/people administration. Exact function signatures and persistence are not decided. The agreed names MakeFrozen, Promote, AttachAudio, Publish and Unpublish are preserved. BuildPublicLibrary is the current rebuild name. Other names are the working terms used in the discussion, not a finalized public API.

| Action | Purpose | Classification |
| --- | --- | --- |
| `CreateDeck` | Establish a syllabus identity in a Group. | Write |
| `CreateDeckVersion` | Create an authored copy under a Deck identity. | Write |
| `UpdateDeckVersion` | Modify an editable authored copy. | Write |
| `MakeFrozen` | Select and freeze one DeckVersion. | Write |
| `Promote` | Create an independent Deck from an existing copy. | Write |
| `UploadAudio` | Upload recording and automatically create its AudioVersion. | Write |
| `AttachAudio` | Reference any existing audio file in a new AudioVersion with empty timings. | Write |
| `UpdateTimingsForAudioVersion` | Save or improve only that editable version's Timings JSON. | Write |
| `SubmitForFreeze` | Record deliberate Freeze submission and lock candidate. | Process-support Action |
| `RejectFreezeSubmission` | Record rejection and release the candidate. | Process-support Action |
| `SubmitForPublish` | Record deliberate Publish submission and lock complete AudioVersion. | Process-support Action |
| `RejectPublishSubmission` | Record rejection and release AudioVersion. | Process-support Action |
| `Publish` | Freeze the selected AudioVersion and create active PublicLibrary copy. | Write |
| `Unpublish` | Withdraw public copy and unfreeze selected AudioVersion only. | Write |
| `BuildPublicLibrary` | Reconstruct/reconcile active public products from finalized production pairs. | Write / maintenance |
| `ListDeckHistory` | Retrieve unfrozen DeckVersions scoped to a Course or Group. | Read |
| `ListAudioHistory` | Retrieve unfrozen AudioVersions scoped to a Course or Group. | Read |
| `DeleteDeckVersion` | Remove an eligible unwanted DeckVersion. | Write |
| `DeleteAudioVersion` | Remove an eligible unwanted AudioVersion record. | Write |
| `MarkForErrors` | Mark content requiring attention without automatically changing production state. | Supporting capability |

**20 named operations in this scope, including two read queries, four process-support operations and one non-core error-marking capability.** They are not 20 formal Processes.

The following are intentionally not separately implemented duplicate business Actions:

- AcceptFreezeSubmission → acceptance invokes MakeFrozen.
- AcceptPublishSubmission → acceptance invokes Publish.
- CreateAudioVersion after uploading audio → automatic consequence of UploadAudio.
- UpdateAudioVersion → replace with UpdateTimingsForAudioVersion; audio reference is not editable.
- Retiming → ordinary correction of timings within UpdateTimingsForAudioVersion.
- RequestAudioAssignment / AssignRetiming → not needed.
- FreezePresentation as a separate approval operation → automatic consequence of Publish.

The list does not exclude ordinary get/list/copy/move/reorder and identity updates from the wider application. Their exact scope, business rules and deletion policies will be discussed separately. Do not implement them speculatively as new production workflows.

### 8.1 Action business logic: authoring

| Action | Preconditions and safeguards | Outcome |
| --- | --- | --- |
| CreateDeck | Target Group belongs to a valid Course; identity must be valid and not conflict according to agreed slug rules. No role check inside Action. | DeckSyllabus identity established; authored versions can be created. |
| CreateDeckVersion | Parent identity exists; candidate creation must not replace its frozen copy. Payload is stored through the agreed boundary. | Independent editable DeckVersion; not automatically submitted. |
| UpdateDeckVersion | Exact record exists, is unfrozen and not pending review. Only permitted editable payload fields change. | Updated working body; frozen and public copies untouched. |
| MakeFrozen | Candidate belongs to the identity; business-valid authored copy; no conflicting frozen DeckVersion. Pending acceptance, if applicable, must identify the exact reviewed copy. | Selected copy frozen; competing pending Freeze submissions closed; other drafts retained. |
| Promote | Source DeckVersion exists and can legitimately be reused; target identity and destination valid. Existing frozen/public source must not be altered. | New independent DeckSyllabus and Draft copy with its own slug, ready for its own journey. |

### 8.2 Action business logic: audio and timings

| Action | Preconditions and safeguards | Outcome |
| --- | --- | --- |
| UploadAudio | Target DeckVersion exists and is frozen; upload is valid and physical file is stored successfully. The selected frozen Deck must not be altered. | One new AudioVersion referencing that file, initially with absent or not-yet-complete timings. No submission. |
| AttachAudio | Target is a frozen DeckVersion; selected existing available physical audio exists. Source AudioVersion may be unfrozen, frozen, timed, untimed or previously published. | New target AudioVersion with same file reference and null/empty timings. Source record, source timing data and physical file unchanged. |
| UpdateTimingsForAudioVersion | Target exists, belongs to its frozen DeckVersion, is unfrozen and not pending review. Validate the stored timing representation and do not change audio reference. Partial timing work may be saved. | Current timings updated in place; no separate timing alternative, assignment or implicit submission. |

The ability to work with audio and timings is a production capability. Recording, attaching and improving timings are separate operations with coherent authorization grants. Exact grant options must not accidentally prevent an authorized producer from completing the AudioVersion they are allowed to create.

### 8.3 Action business logic: process support

| Action | Preconditions and safeguards | Outcome |
| --- | --- | --- |
| SubmitForFreeze | Exact unfrozen candidate is eligible; no conflicting active submission for that same candidate; no existing frozen winner under its identity. | Pending submission and editing/deletion lock. Other copies remain independent. |
| RejectFreezeSubmission | Submission is still pending; decision identifies the exact submitted candidate; record reviewer and remarks. | Submission ends as rejected; candidate unlocked unless another business invariant locks it. |
| SubmitForPublish | AudioVersion belongs to a frozen DeckVersion, is unfrozen and editable, has valid complete timings and usable audio; no active publication conflict or duplicate pending submission for that candidate. | Pending submission and version lock; no published entry yet. |
| RejectPublishSubmission | Submission is still pending; decision identifies the exact submitted AudioVersion; record reviewer and remarks. | Submission ends as rejected; version unlocked for correction or reuse. |

The two acceptance paths are Process steps, not alternative implementations of the underlying operation. Their accepted-submission closure, selected resource freeze, and competing-submission resolution must be consistent with the Action's actual success. A failed Action must not be recorded as an accepted and completed submission.

### 8.4 Action business logic: delivery and reversal

| Action | Preconditions and safeguards | Outcome |
| --- | --- | --- |
| Publish | Exact DeckVersion is the identity's frozen copy; selected AudioVersion belongs to it and is complete, valid and compatible; file exists; no conflicting active publication or selected frozen AudioVersion. Review acceptance, if applicable, identifies exact locked copy. | Freeze selected AudioVersion; copy assembled publication into PublicLibrary; close competing submissions. No unrelated production copies changed. |
| Unpublish | Active published entry exists and matches its selected frozen production pair. Preserve Student history and shared files. | Withdraw active copy; archive when student history exists; unfreeze selected AudioVersion only. DeckVersion remains frozen. |
| BuildPublicLibrary | Source finalized pairs and requisite publication identity/metadata are available; validate files and payload compatibility; preserve archive and student relationships. | Deterministic reconciliation of the active public library without duplicate entries or loss of history. |

### 8.5 Action business logic: management of History

| Action | Preconditions and safeguards | Outcome |
| --- | --- | --- |
| ListDeckHistory | Resolve Course or Group scope; filter to unfrozen DeckVersions; do not hide pending-review state. | Derived collection of matching records, with enough identity/state information for subsequent permitted Actions. |
| ListAudioHistory | Resolve Course or Group scope through frozen Deck parents; filter unfrozen AudioVersions; preserve pending-review state. | Derived collection of matching AudioVersions. It is a useful browsing source, not a restriction that AttachAudio may only reuse these files. |
| DeleteDeckVersion | Record is unfrozen, not under review, and has no dependency that requires it to remain. Preserve required historical records. | Eligible unwanted authored copy removed; other drafts, frozen copy and public product untouched. |
| DeleteAudioVersion | Record is unfrozen, not under review, and no publication/dependency requires the record itself. Check shared-file references separately. | Eligible record removed. Physical audio is not removed if it is used by any other AudioVersion or retained publication. |
| MarkForErrors | Target content exists; mark does not change or unlock a frozen/public payload. | An error mark is visible to authorized management views; no automatic unfreeze, unpublish or approval Process. |

The precise field for MarkForErrors and whether a remark accompanies it are ancillary; a simple mark is sufficient for the initial design. Full Discussion or ticketing features are deferred.

## 9. Deletion and preservation boundaries

Only history-level deletion is settled at this point. The general principle for the later deletion discussion is: **the higher a resource sits in the hierarchy, the more dependencies must be checked before deletion**.

| Item | Current business rule |
| --- | --- |
| Unfrozen DeckVersion in History | May be deleted if not pending review and eligible. |
| Unfrozen AudioVersion in History | May be deleted if not pending review and eligible. |
| Submitted version | No edits or deletion while pending review. |
| Frozen DeckVersion | Not directly deletable through History; do not unfreeze it while AudioVersions exist. |
| Selected frozen AudioVersion | Protected while published; Unpublish first if production must resume. |
| Shared physical recording | Cannot be destructively replaced or deleted while any active AudioVersion or retained publication requires it. |
| Published product with Student history | Unpublish archives it rather than deleting it. |
| Archived publication and Student history | Preserve independently of later production changes. |
| DeckSyllabus, Group, Course | Higher-level deletion rules await separate dependency review. |

Removing a production reference does not automatically delete the physical file. An audio may be used by another Course or archived product. The same stability principle applies to referenced visual assets in a frozen or published presentation; the exact Image/SVG storage and mutation policy remains open.

Keeping an unused candidate in History is enough. Do not introduce a production Archive table or workflow merely to delete it later.

## 10. Endpoint audit

A production design is complete when every starting point has a clear destination and no resource is stranded unnecessarily.

| Starting point | End / continuation | Rule |
| --- | --- | --- |
| DeckSyllabus identity | One selected Frozen DeckVersion | MakeFrozen can select only one. |
| Additional authored DeckVersions | Deck History | Preserve, improve, promote or delete when eligible. |
| Pending Freeze submission | Accepted, rejected or closed | No permanently locked competing submissions. |
| Frozen DeckVersion | Multiple audio/timing combinations | Automatically available for authorized Version production. |
| Editable AudioVersion | A complete candidate or Audio History | No implicit submission on save. |
| Pending Publish submission | Accepted, rejected or closed | No stranded locked candidate. |
| Frozen selected AudioVersion | Active PublicLibrary product | Frozen pair identifies selected publication. |
| Unselected AudioVersions | Audio History | Preserve, reuse or delete when eligible. |
| Published product | Unpublish / archived product if history exists | Deck remains frozen; selected AudioVersion is released. |
| Finalized production pairs | Rebuilt active PublicLibrary | Preserve publication identity and archived student history. |
| Promoted candidate | New DeckSyllabus identity | Starts own independent Draft journey. |

```mermaid
flowchart TD
    D[DeckSyllabus] --> DV[[DeckVersions]]
    DV -->|Selected| FD[Frozen Deck]
    DV -->|Unfrozen| DH[[Deck History]]
    DH -->|Promote| ND[New DeckSyllabus]
    ND --> DV
    FD --> AV[[AudioVersions]]
    AV -->|Selected and frozen| FA[Frozen AudioVersion]
    AV -->|Unfrozen| AH[[Audio History]]
    AH -->|AttachAudio after target freeze| AV
    FA --> P[(PublicLibrary)]
    P -->|Unpublish - Deck stays frozen| AV
```

History is a destination, not a dead end. It feeds future production. No extra Process is needed for allocating this unused material.

## 11. Testing the system independently of HTTP

This architecture enables a testable core before implementing any UI or network endpoint. An Action can be invoked directly with controlled inputs, a test database and temporary file fixtures. Actor-independent business rules can be tested without opening a browser, creating a token or building a role-specific dashboard.

The following describes test intent, not an implementation framework.

| Test area | Essential cases |
| --- | --- |
| Identity and authored copies | Create identity and multiple copies; modifying one leaves the others untouched; promotion establishes new identity without modifying original. |
| Freeze invariants | Freeze one candidate; reject second freeze even under Super authority; reject editing/deleting frozen copy; enforce one selected version under concurrent attempts. |
| Audio upload and attachment | Upload creates record; attach references same file with empty timings even from a published source; no duplicate physical file; source unchanged; target must be frozen. |
| Timing work | Save partial timings; reject wrong/incompatible structure; update timings only; reject direct change of audio reference; frozen and pending versions immutable. |
| Freeze submission | Save does not submit; pending locks exact candidate; rejection unlocks; acceptance calls MakeFrozen; competing submissions close. |
| Publish submission | Incomplete timings refused; saving does not submit; review locks; rejection unlocks and enables correction; acceptance calls Publish; competing submissions close. |
| Publication | Refuse incomplete/wrong pair; freeze only selected AudioVersion; create exactly one active public product; preserve other candidates; no partial success. |
| Reversal | Unpublish releases selected AudioVersion and preserves frozen Deck; student history causes archive; publishing again respects active identity constraint. |
| Rebuild | Reconstruct selected frozen pairs; omit unpublished/frozen-only Decks; repeat without duplicates; preserve archived rows and student links; handle missing source file explicitly. |
| History and deletion | Correct Course/Group filter; pending item shown but protected; deletion does not remove shared audio or published media. |
| Authorization integration | Separate tests verify current grants, target Course scope, revoked permissions, direct API requests, and Super still subject to business invariants. |
| Events | Attribution and decision history recorded; no false acceptance, freeze or publish recorded after a failed Action. |

The two Processes can also be tested by calling their component Actions in sequence and examining submissions, locks and resulting data. HTTP dispatch, authentication, CASL enforcement and UI behavior require separate integration tests. A fully passing Action test suite does not by itself prove authorization is secure.

Development approach: agree on one Action's inputs, preconditions, invariants, outcomes and failure cases; implement it; test it independently; then move to the next Action. Do not begin by building every endpoint and UI control.

## 12. MCQs and Articles — intentionally brief

The wider architecture also contains MCQSyllabus and ArticleSyllabus. They and DeckSyllabus collectively replace the former Library production table. Unlike Decks, MCQs and Articles store the content body directly on their syllabus identity; separate DeckVersions/AudioVersions machinery is unnecessary.

Their simpler conceptual path is:

```mermaid
flowchart TD
    C[MCQ or Article content] --> G{Publish permitted?}
    G -->|Yes| P[Publish content]
    G -->|No| S[Submit for Publish]
    S --> R{Super Review}
    R -->|Accept| P
    R -->|Reject with remarks| C
    P --> L[(PublicLibrary)]
```

Their creation capabilities are separate from Deck creation. They use the publication approval pattern where necessary, not a third kind of Process. The public library serves the different types uniformly through identity, type and body format. Detailed authoring, freezing/reversal rules and final action names for these two content types are outside the current Deck-focused draft.

## 13. Deliberately unresolved decisions

These questions are not additional workflows. They are narrow design points to resolve before their related Actions are implemented.

| Topic | Decision still required |
| --- | --- |
| Slug and identity changes | When and why may an existing Deck slug change? How are stable internal and public identities preserved? This is the next identity-management topic, not a loose end in Deck production. |
| Higher-level deletion | Define dependency checks for removing a frozen DeckVersion, DeckSyllabus, Group or Course; decide when physical media cleanup is permitted. |
| Unfreeze without AudioVersions | Whether to expose an explicit Action for a frozen Deck with no audio dependencies. No unfreeze is allowed while AudioVersions exist. |
| Promotion and movement | Final copy-versus-move behavior for an unfrozen promoted DeckVersion; cross-Group/Course rules and target authorization. Copying is the conservative default proposed here. |
| Submission representation | Exact records, statuses, uniqueness, timestamps, concurrent acceptance/rejection behavior and whether voluntary withdrawal is needed. The agreed locking and closure behavior is fixed. |
| Public identity and rebuilding | How republishing relates to archived published records and the Student history attached to them; stable reconstruction keys and metadata snapshots. One active publication per syllabus identity remains fixed. |
| Media and payload compatibility | How completeness and payload assembly are implemented, whether a Deck Shell is needed under the new immutable Deck rule, and how mutable shared SVG/Image assets are protected. |
| Capability catalogue and API | Exact grant names, Action signatures and route/dispatcher structure; do not use the older role-specific implementations as the new design. |

## 14. Final baseline

- Three actors: Super, Teacher, Student.
- One Capability Based UI for Super and Teacher, with delegated Course-scoped authority.
- Independent Actions that protect business rules instead of roles.
- Two formal Processes only: Freeze Submission and Publish Submission.
- One Deck identity, multiple authored copies, at most one frozen DeckVersion.
- One frozen DeckVersion, multiple AudioVersions, at most one selected frozen AudioVersion.
- Audio files may be shared; timings are independent per AudioVersion.
- Publish freezes the selected AudioVersion and writes an independent public copy; Unpublish reverses that selection but leaves the Deck frozen.
- PublicLibrary has at most one active published product per syllabus identity, archives a withdrawn product if it has Student history, and can be rebuilt from preserved finalized production data.
- Promote, AttachAudio and History are productive reuse mechanisms, not approval workflows.
- Keep, reuse or delete eligible history. No separate production Archive, AssignedDecks, AssignedAudio or Retiming workflow.
- Test business Actions and Processes without HTTP before wiring authorization and UI.

The conceptual change is from a single linear publishing pipeline to a repository of reusable educational assets feeding a controlled delivery boundary. Production is cumulative; publication is stable; approval is limited to the points where it genuinely matters.

---

**Source and continuity:** This draft consolidates Taleem's 31 December 2026 content-production discussion, the Enterprise Design Register version 18, and the three previously captured Mermaid architecture diagrams. Where older register entries conflict with the newer explicitly agreed rules, the current decisions in this draft take precedence for Deck production. This is a working concept draft, not a claim that the new implementation or its tests already exist.
