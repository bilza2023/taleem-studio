
# Taleem Data Model

This document describes the data model and the rules that keep Taleem data consistent.

It is not just a description of database tables. It explains what the data represents, how records relate to each other, what makes them valid, who is allowed to change them, and which rules must be preserved as the application evolves.

The data model has two closely related parts:

1. **Application data:** courses, groups, library items, users, admins, subscriptions, assets and other records stored in the database.
2. **Educational content data:** the structured content stored inside library items, including Taleem decks, slides, EQ content and their timelines.

Both parts must remain consistent.

## 1. Fundamental rules

### 1.1 Domain values come from system enums

No domain string literals (magic strings) are allowed outside the central system-enum definitions.

Domain values must be imported from their corresponding enum constants.

This applies to values such as:

- Course access types.
- Library content types and statuses.
- Admin roles.
- Inquiry statuses.
- Notification audiences.
- Deck versions.
- Slide types.
- Slide content types.
- EQ line and side-panel types.
- Player themes.
- Asset extensions and other defined domain vocabularies.

Do not independently type domain values into modules, validators, components or other application code.

The enum definitions are the central vocabulary of the system.

### 1.2 Database validity and application validity are different

A record can satisfy the database schema and still violate an application rule.

For example, an Admin record can exist in the database without any course assignments. That does not mean the admin can edit content belonging to an arbitrary course.

Every important rule should be understood at the appropriate layer:

- **Database constraint:** required fields, relations, uniqueness and referential integrity.
- **Backend rule:** business validation and permitted state changes.
- **Access rule:** which identity may perform an operation.
- **Content validation:** whether structured educational content satisfies its schema and timeline requirements.

A rule should be documented according to where it is actually enforced.

## 2. Educational structure

The main educational hierarchy is:

```text
Course
  └── Group
        └── Library Item
              ├── ARTICLE
              ├── PLAYER
              └── MCQ
```

### 2.1 Course

A Course represents an educational course or subject.

Important properties include:

- `slug`: stable identifier.
- `title`: display name.
- `description` and related presentation fields.
- `access`: course access policy.
- `price`: course price.
- `isActive`: whether the course is active.

Course access values:

- `OPEN`
- `MEMBERS`
- `SUBSCRIPTION`

Rules:

- A course must have a unique slug.
- Inactive courses are hidden from ordinary public and student retrieval.
- Admins can see inactive courses.
- A course cannot be deleted while dependent Groups or Subscriptions remain.
- When a course is deleted, its slug must also be removed from administrator course assignments.

Course creation, updating and deletion are super-admin operations.

### 2.2 Group

A Group represents a chapter or organizational unit inside a Course.

A Group belongs to exactly one Course.

Its identity is based on the combination:

```text
courseSlug + groupSlug
```

Rules:

- A group must belong to an existing course.
- Group slugs must be unique within their course.
- A group slug is immutable because Library items reference it.
- A group cannot be deleted while it contains Library items.
- Reordering must include every group exactly once.
- Reordering is performed as a transaction.

Course and Group structural operations are managed by super admins.

### 2.3 Library Item

A Library Item represents a piece of educational content.

Supported content types:

- `ARTICLE`
- `PLAYER`
- `MCQ`

A Library Item belongs to a Course and Group.

Important properties include:

- `slug`
- `type`
- `status`
- `courseSlug`
- `groupSlug`
- `sortOrder`
- `body`
- `narration`
- `tags`
- `meta`
- `allowCommunication`

Library lifecycle statuses:

- `DRAFT`
- `PUBLISHED`
- `ARCHIVED`

Rules:

- A Library Item must reference a valid Course and Group.
- Its Group must belong to the same Course identified by `courseSlug`.
- New items default to `DRAFT`.
- Students normally receive published content only.
- Archived content is not included in student-facing lists.
- Assigned teachers can manage content belonging to their courses.
- Moving an item to another course requires authorization for the target course.
- Moving an item to another group requires the target group to exist.
- Archiving is a distinct operation rather than an ordinary status update.

The Library module is the central owner of content lifecycle and student-facing content access.

## 3. Identity and ownership

### 3.1 User

A User represents a student.

A User can have:

- Subscriptions.
- Ratings.
- Inquiries.
- Learning activity recorded through analytics events.

Student identity is separate from administrator identity.

Password values are stored as hashes and must never be exposed through API responses.

### 3.2 Admin

An Admin represents a member of the Taleem administration or teaching team.

Admin roles:

- `ADMIN`
- `SUPER_ADMIN`

An Admin has an `isActive` flag and a `courseSlugs` assignment list.

The course assignment list is stored as JSON in the database and converted into an array when used by the application.

#### Admin course permissions

A regular Admin must be assigned to a course before editing that course's Library content.

For example:

```text
Admin A
  courseSlugs: ["physics-9"]

Admin A can:
  Edit content in physics-9.

Admin A cannot:
  Edit content in biology-9.
```

The authorization decision is based on the course associated with the content, not merely on a course name or identifier supplied by the client.

A Super Admin is not restricted by course assignments and passes teacher-level course checks.

Important distinctions:

- Having an Admin account does not automatically grant access to every course.
- Being assigned to one course does not grant access to another course.
- An inactive Admin cannot authenticate.
- A Super Admin has unrestricted administrative access.

The API access levels distinguish `admin`, `teacher` and `super` permissions. These are authorization levels, not additional identity types.

## 4. Subscriptions and course access

A Subscription connects a User to a Course.

Important properties include:

- `userId`
- `courseSlug`
- `startsAt`
- `endsAt`
- `amount`
- `cancelledAt`

A subscription is active when:

- Its start date has arrived.
- It has not been cancelled.
- Its end date is either absent or has not passed.

A lifetime subscription has no end date.

Rules:

- A Subscription must reference an existing User and Course.
- A subscription can be granted for 1–36 months or for an unlimited period.
- Renewals can stack after an existing active or future subscription.
- A second lifetime subscription cannot be granted while a lifetime subscription is active.
- Revocation records `cancelledAt`; it does not delete the subscription record.

The subscription record is both an access-control record and a historical record.

### Course access rules

The Library module applies the course access policy:

| Course access | Student requirement |
|---|---|
| `OPEN` | No login required |
| `MEMBERS` | Logged-in student |
| `SUBSCRIPTION` | Active subscription |

A Library item tagged `pinned` is treated as a free sample and bypasses the normal course access gate.

The pinned tag is an application-level convention and should be treated as part of the content contract.

## 5. Ratings

A Rating connects a User to a Library Item.

Important properties include:

- `userId`
- `librarySlug`
- `courseSlug`
- `stars`
- `options`
- `comment`

Rules:

- A rating belongs to an existing User and Library Item.
- A student can have one rating per Library Item.
- Saving another rating updates the existing record.
- Star values must be between 1 and 5.
- Only published Library items can be rated.
- The course is derived from the Library Item rather than trusted from client input.
- The module checks `allowCommunication` before accepting a rating.
- Comments are limited to 300 characters.
- Selected feedback options are filtered against the allowed option vocabulary.

The course slug is also stored with the rating to support course-level reporting.

## 6. Inquiries

An Inquiry represents a student's question or communication with the teaching team.

Important properties include:

- `userId`
- `courseSlug`
- `message`
- `reply`
- `repliedBy`
- `repliedAt`
- `replyReadAt`
- `status`
- `tags`
- `isPublic`

Inquiry statuses include:

- `OPEN`
- `ANSWERED`
- `CLOSED`

Rules:

- An Inquiry belongs to a User.
- Its course context is optional.
- A supplied course is accepted only if that course exists.
- Student inquiry creation is limited to two messages per week.
- A message is limited to 1,000 characters.
- Students can retrieve their own inquiries.
- Assigned teachers can manage inquiries associated with their courses.
- A teacher reply records the responder and reply timestamp.
- A new reply resets the reply-read timestamp.

Students do not receive internal tags or responder information in their student-facing inquiry results.

The Inquiry model's optional `courseSlug` is important: not every inquiry necessarily belongs to a course.

## 7. Notifications

A Notification represents an announcement or targeted message.

Supported audiences:

- `APP`
- `COURSE`
- `USER`

Important properties include:

- `audience`
- `courseSlug`
- `userId`
- `title`
- `body`
- `link`
- `createdBy`
- `publishAt`
- `expiresAt`

Rules:

- Application notifications target the application audience.
- Course notifications must reference an existing Course.
- User notifications must reference an existing User.
- Student retrieval respects publication and expiry times.
- Students receive notifications relevant to the application, their relevant courses or their own user account.

Notification management is restricted to super admins.

## 8. Assets

Taleem stores asset metadata separately from the physical files.

Asset models include:

- Image
- Audio
- SVG

The shared `_asset.js` implementation provides common CRUD, validation, pagination and search behavior.

Rules:

- Asset slugs must satisfy the relevant asset-specific validation.
- Tags are normalized and stored as JSON.
- SVG records can contain their SVG body.
- Asset listings can omit large bodies when they are not needed.
- Physical file deletion is coordinated through file callbacks.

Asset deletion removes the database record before invoking the file deletion callback. A failed file deletion can leave an orphaned physical file.

Database existence and physical file existence are therefore related but distinct concerns.

## 9. Analytics and MCQ results

### 9.1 AnalyticsEvent

AnalyticsEvent records application activity.

It can include:

- `name`
- `userId`
- `role`
- `slug`
- `courseSlug`
- `meta`
- `createdAt`

Client tracking is restricted to the event vocabulary accepted by the Analytics module.

Currently accepted client events include:

- `lesson.open`
- `lesson.complete`

The event writer derives the course from the referenced Library item rather than trusting a client-supplied course.

### 9.2 MCQ results

MCQ results do not have a separate database table.

The MCQ result module stores a completed report as an AnalyticsEvent:

```text
event name: mcq.result
```

The report is stored in the event metadata.

Rules:

- The referenced Library item must exist.
- The item must have type `MCQ`.
- The report is limited to 100,000 characters.
- Anonymous submissions are not saved as personal results.
- Retrieving personal results requires authentication.

AnalyticsEvent therefore serves both activity tracking and MCQ report persistence.

This is an intentional data-model decision and should be preserved unless a future migration explicitly changes the storage design.

## 10. Educational content schema

The database stores Library content, but the content itself has its own structured schema.

For PLAYER content, the deck format defines the presentation structure.

The current deck creator uses `DeckVersion.V2`.

A new V2 presentation is initialized with:

- Version `deck-v2`.
- Null audio.
- Default background settings.
- An empty deck array.

The deck schema is defined by Zod and uses central system enums.

### 10.1 Deck structure

A V2 deck contains:

- Optional name.
- Optional player theme.
- Optional audio filename.
- Optional background configuration.
- An array of slides.

The slide array uses a discriminated union based on slide `type`.

Each slide has:

- `type`
- `start`
- `end`
- `data`

The slide type determines the allowed data structure.

### 10.2 Slide types

The current slide vocabulary includes:

- `titleAndSubtitle`
- `titleAndPara`
- `bulletList`
- `twoColumnText`
- `imageSlide`
- `fillImage`
- `imageWithTitle`
- `imageWithCaption`
- `imageLeftBulletsRight`
- `imageRightBulletsLeft`
- `table`
- `barChart`
- `progressbar`
- `quoteSlide`
- `keyIdeasSlide`
- `eq`

These values must come from `SlideType`, not be independently typed as strings in application code.

### 10.3 Slide content

The `data` structure depends on the slide type.

Examples:

- Text slides contain named text items.
- Image slides contain image items.
- Bullet slides contain heading and bullet items.
- Tables contain arrays of strings.
- Charts contain labelled numeric values.
- EQ slides contain typed lines and optional side-panel items.

The content names and EQ types are defined by their respective system enums.

A table is structurally different from the other slide data types: its rows are arrays of strings, not objects with `showAt`.

### 10.4 EQ content

EQ slides contain lines with:

- A line name.
- A line type.
- Content.
- Optional `showAt`.
- Optional side-panel items.

EQ line types:

- `heading`
- `text`
- `math`

Side-panel item types:

- `heading`
- `text`
- `math`
- `image`

Side-panel items do not define their own timeline. Their visibility belongs to the parent EQ line.

### 10.5 Deck version

The current deck creator sets:

```text
deck-v2
```

The uploaded Golden Deck sample declares `deck-v1`.

The Golden Deck is therefore a historical example of broad slide coverage, not automatically the authoritative V2 example.

Do not assume that a V1 sample fully represents the current V2 contract.

## 11. Validation layers

Taleem uses separate validation responsibilities.

### 11.1 Zod schema validation

`zodDeckV2` validates the structural shape of a V2 deck.

It checks:

- Allowed slide types.
- Required slide fields.
- Slide-specific data structures.
- Allowed content names and EQ types.
- Numeric start and end values.
- Optional player settings and background properties.

`validateDeckV2()` wraps the Zod result and returns a consistent success or error structure.

A successful structural validation means the deck satisfies the Zod schema. It does not by itself prove that the timeline is correct.

### 11.2 Timeline validation

`validateTimelineV2()` checks timeline-specific rules:

- Slides must have numeric start and end values.
- A slide's start must be earlier than its end.
- The first slide must start at zero.
- Each slide must end exactly where the next slide starts.
- `showAt` values must be valid and within their slide range, subject to the immediate-display rule.
- EQ lines have additional ordering and timing rules.
- EQ side-panel items must not define their own `showAt`.

The immediate-display convention treats `showAt === 0` as valid regardless of the slide's start and end.

### 11.3 Validation is not the same as publication

A structurally valid deck is not necessarily ready for publication.

The application has a separate content lifecycle, and the September 20 design note specifies that timing checks should only be applied when the status is not `DRAFT`.

It also records the decision that slide timings do not need to remain synchronized continuously while authoring. Timing calculations should happen near the save stage instead.

The precise call sites and current implementation of these rules must remain consistent with that decision.

## 12. Data integrity invariants

The following rules are important to preserve during future development and migrations.

| Area | Invariant |
|---|---|
| Course | Course slug is unique |
| Group | Group belongs to an existing Course |
| Group | Group identity is unique within its Course |
| Group | Group slug remains immutable |
| Library | Library item references a Group in the same Course |
| Library | New content starts as DRAFT |
| Library | Archived content is excluded from student-facing lists |
| Admin | Regular Admin requires course assignment to manage that course |
| Admin | Super Admin bypasses course assignment checks |
| Subscription | Subscription belongs to an existing User and Course |
| Rating | One rating per User and Library Item |
| Rating | Only published content can be rated |
| Inquiry | Inquiry belongs to a User; course context is optional |
| Notification | Target references must exist for COURSE and USER audiences |
| MCQ | MCQ result references an existing MCQ Library item |
| Deck | Slide type determines the permitted data structure |
| Deck | Timeline rules are validated separately from structural rules |
| Domain values | Domain vocabulary comes from system enums |

## 13. Future changes and migrations

Changes to the data model must consider more than the database schema.

Before changing a model or field, consider:

1. Existing records and their compatibility with the new definition.
2. Backend modules that read or write the field.
3. API access rules that depend on the record.
4. Zod schemas and other validators.
5. Frontend and editor code that creates or modifies the data.
6. Published content and historical records.
7. Existing tests that describe the expected behavior.
8. Whether the change requires a migration or a compatibility strategy.

A schema change must not silently invalidate existing content.

A change to an enum value must be considered a domain-level change, not just a string replacement.

A change to a deck schema must consider existing published decks and the player that renders them.

## 14. Canonical sources

When investigating or changing data behavior, use the implementation as the source of truth.

Important source areas:

- Prisma schema: database models, fields, relations and constraints.
- `src/lib/server/modules/`: backend business rules.
- `src/lib/server/api.js`: exposed operations and access levels.
- `src/lib/server/access.js`: identity and authorization rules.
- `src/lib/taleem-specs/enums/`: central domain vocabulary.
- `src/lib/taleem-specs/schema/`: structured content schemas.
- `src/lib/taleem-specs/validation/`: structural and timeline validation.
- `src/lib/taleem-specs/create/`: canonical object creation defaults.
- Tests: executable evidence of expected behavior.

The documentation describes the intended contract, but the implementation and tests must be reviewed whenever that contract changes.
