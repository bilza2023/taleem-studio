
# Backend Modules

This document describes the responsibilities and behavior of the modules under `src/lib/server/modules/`.

The backend is organized by application domain. Each module owns its operations and business rules, while `api.js` defines which operations are exposed and the access level required to call them.

## 1. Identity and Administration

### user.js

Handles student identity.

Responsibilities:
- Register students.
- Authenticate students.
- Return the currently authenticated student's profile.

Registration validates the email and password, hashes the password and creates the user record. Login returns a student JWT.

Password fields are never returned to the caller. Authentication errors use a generic message rather than revealing whether an email exists.

### admin.js

Handles administrator identity and management.

Responsibilities:
- Admin login and identity retrieval.
- Create, update and list admin accounts.
- Assign and unassign courses.
- Manage admin roles and active status.

Admin roles are `ADMIN` and `SUPER_ADMIN`.

A regular admin's course assignments are stored in `courseSlugs`. The module converts this stored JSON representation into an array when returning admin data.

Important safeguards:
- Only active admins can log in.
- Duplicate email addresses are rejected.
- A super admin cannot demote, deactivate or delete their own account.
- Course assignment requires the course to exist.
- Passwords are hashed and never returned.

The API configuration restricts admin-management operations to super admins.

## 2. Educational Structure

### course.js

Manages courses.

Responsibilities:
- List and retrieve courses.
- Create and update courses.
- Delete courses when dependencies allow it.

Courses support three access settings:

- `OPEN`
- `MEMBERS`
- `SUBSCRIPTION`

Inactive courses are hidden from ordinary public and student retrieval. Admins can see inactive courses.

Deletion is restricted while groups or subscriptions still depend on the course. When a course is deleted, its slug is also removed from all administrators' course assignments.

Course structure operations are super-admin operations.

### group.js

Manages groups or chapters within a course.

Responsibilities:
- List and retrieve groups.
- Create and update groups.
- Delete empty groups.
- Reorder groups.

A group is identified within its course by the combination of `courseSlug` and `slug`.

Group slugs are immutable because library items reference them.

Reordering requires the complete list of group slugs, with every group represented exactly once. The update is performed in a database transaction.

A group cannot be deleted while it contains library items.

## 3. Library and Learning Content

### library.js

The central content module.

It manages the three library content types:

- `ARTICLE`
- `PLAYER`
- `MCQ`

Responsibilities:
- Retrieve and list content.
- Create and update content.
- Publish and archive content.
- Enforce student visibility and course access.
- Provide lesson navigation helpers.

The module serves both teachers and students. It does not maintain separate content systems for administration and student consumption. Instead, it uses the request context to determine what a caller can see.

#### Content visibility

Content has three lifecycle states:

- `DRAFT`
- `PUBLISHED`
- `ARCHIVED`

Teacher access is determined by course assignment. An assigned teacher can manage content in their course.

Student-facing retrieval is restricted to published content. The `studentList` operation also includes drafts as upcoming content, but never includes archived items.

#### Course access

The module checks the course's access setting:

- `OPEN`: available without a student login.
- `MEMBERS`: requires a logged-in student.
- `SUBSCRIPTION`: requires an active subscription.

A library item tagged `pinned` is treated as a free sample and bypasses the normal course access gate.

#### Content management

New items default to `DRAFT`.

Publishing transitions trigger an analytics event. Moving content to another course or group requires the target course to be authorized and the target group to exist.

Archiving is a separate operation rather than setting the status through the ordinary update operation.

#### Navigation helpers

The module also provides helpers used by the student experience:

- Find the next item in a group.
- Find the first item in a course.
- Retrieve published cards by slug.

These helpers are used by other modules, including the Hub.

## 4. Assets

### _asset.js

Shared implementation for image, audio and SVG asset modules.

It provides common functionality for:

- Retrieve an asset.
- List and paginate assets.
- Search assets.
- Create, update and remove assets.
- Validate and serialize tags.
- Shape database records for API responses.

The shared implementation accepts configuration such as the Prisma model, whether the asset contains a body, slug validation rules and a file-removal callback.

SVG listing can omit the SVG body unless a full record is requested.

Asset deletion removes the database record first and then calls the file-removal callback. A failed file deletion can therefore leave an orphaned physical file.

### image.js

Provides image-specific handlers using the shared asset implementation.

It supplies the image Prisma model and the image-file deletion callback.

### audio.js

Provides audio-specific handlers using the shared asset implementation.

It supplies the audio Prisma model and the audio-file deletion callback.

### svg.js

Provides SVG-specific handlers.

SVG slugs represent filenames and must end with `.svg`.

In addition to the shared asset operations, the module supports bulk creation.

Bulk creation:
1. Requires a non-empty list.
2. Validates all entries.
3. Rejects duplicate slugs within the input.
4. Checks for existing records.
5. Creates all records in a transaction.

This ensures that bulk creation is all-or-nothing.

### assets.js

Provides an aggregated asset listing across images, audio and SVGs.

It combines the three asset collections and omits SVG bodies from the listing.

This gives the admin interface one place to browse the available assets without merging the underlying asset models.

## 5. Communication

### inquiry.js

Handles student questions and teacher replies.

Responsibilities:
- Create student inquiries.
- List a student's inquiries.
- Mark replies as read.
- List and retrieve course inquiries for teachers.
- Reply to inquiries.
- Update inquiry status and tags.

Student inquiry creation has two limits:

- Maximum two inquiries per week.
- Maximum message length of 1,000 characters.

An inquiry can optionally reference a course. The supplied course context is accepted only when the course exists; otherwise it is stored without a course.

Students can see their own conversations, but internal tags and responder information are not exposed in their student-facing results.

Teacher operations are course-authorized through the API configuration and inquiry course resolver.

A teacher reply records the responder, reply time and answer status. It also resets the reply-read timestamp so the student can see the new reply as unread.

### notification.js

Handles announcements and targeted notifications.

Notifications support three audiences:

- `APP`: application-wide.
- `COURSE`: targeted at a course.
- `USER`: targeted at an individual student.

The module provides:
- Create notifications.
- List notifications.
- Remove notifications.
- Retrieve notifications relevant to a student.

Student retrieval considers publication time and expiry time. It includes application-wide notifications, notifications for relevant courses and notifications addressed to the individual student.

Creation validates that the required course or user exists for the selected audience.

Notification management is restricted to super admins through the API configuration.

## 6. Student Experience

### hub.js

Builds the student's Hub response by combining information from several modules.

It brings together:

- Relevant courses.
- Continue-learning and start-learning suggestions.
- Recently opened lessons.
- New published content.
- Student messages and unread replies.
- Announcements.

The Hub uses subscriptions and learning history to determine the student's relevant courses.

Recent lesson activity comes from analytics events. If a student has no learning history in a course, the first lesson can be suggested instead.

New content is determined using publication dates and the student's previous visit. On a first visit, the module uses a 14-day window.

The module records `hub.open` after collecting the previous-visit information.

The Hub is an aggregation layer: it combines existing domain data rather than owning separate copies of courses, lessons, subscriptions or messages.

### rating.js

Handles student ratings and teacher rating summaries.

Responsibilities:
- Return the available rating options.
- Save a student's rating.
- Retrieve a student's own rating.
- Provide course-level rating summaries and lists.

A rating includes a star value from 1 to 5 and optional selected feedback options and comment.

The course is derived from the library item rather than trusted from client input.

Only published library items can be rated. The module also checks the item's `allowCommunication` setting before accepting a rating.

A student can have one rating per library item. Saving again updates the existing record.

Teacher summaries can include average stars, total ratings, star distribution and feedback-option counts.

## 7. Subscriptions

### subscription.js

Handles student course subscriptions.

Responsibilities:
- Retrieve a student's subscriptions.
- List subscriptions for administration.
- Grant subscriptions.
- Revoke subscriptions.
- Determine active subscriptions and active courses.

A subscription is active when:

- Its start date has arrived.
- It has not been cancelled.
- Its end date is either absent or has not passed.

Subscriptions can be granted for 1–36 months or for an unlimited period.

Renewals stack: a new subscription begins after the existing active or future subscription period ends. A second lifetime subscription cannot be granted while a lifetime subscription is active.

Revocation sets `cancelledAt`. The record is retained rather than deleted, preserving the subscription history.

The student-facing response does not expose the subscription amount.

## 8. Analytics and MCQ Results

### analytics.js

Provides shared analytics event recording and reporting.

Client tracking is restricted to the following event names:

- `lesson.open`
- `lesson.complete`

The module validates the referenced library item and derives its course from the database rather than accepting the course from the client.

It provides two recording paths:

- `recordEvent`: awaited recording; failures are thrown to the caller.
- `trackEvent`: fire-and-forget recording; failures are caught and logged.

The actor helper identifies the event as admin, student or anonymous. If both identities are present, the admin takes precedence so that admin browsing does not inflate student activity.

The analytics summary aggregates lesson activity by course and lesson, including unique student counts.

### mcqResult.js

Handles saving and retrieving MCQ result reports.

**MCQ results use analytics events. There is no separate MCQ result table.**

A result is stored as an `AnalyticsEvent` with the event name:

```text
mcq.result
```

The complete report is stored in the event metadata.

The module:
- Verifies that the referenced library item exists.
- Verifies that the item is an MCQ.
- Limits the report size to 100,000 characters.
- Saves results for authenticated actors.
- Retrieves the current actor's saved results.

Anonymous submissions return a response indicating that login is required. Retrieving personal results requires authentication.

## 9. Module Relationships

The modules are separate in responsibility but cooperate to build the application.

Some important relationships:

| Module | Uses or supports |
|---|---|
| `library.js` | Course access, subscriptions, analytics and lesson navigation |
| `hub.js` | Library, subscriptions, analytics, ratings, inquiries and notifications |
| `rating.js` | Library items and course-level teacher reporting |
| `subscription.js` | User and course records |
| `inquiry.js` | User identity and course authorization |
| `notification.js` | Course and user records |
| `mcqResult.js` | Library validation and analytics event storage |
| `image.js`, `audio.js`, `svg.js` | Shared `_asset.js` implementation |
| `assets.js` | Image, audio and SVG collections |

## 10. Design Notes

A few important implementation decisions are worth preserving:

- **One Library module:** articles, players and MCQs share one content lifecycle and access model.
- **Shared asset implementation:** image, audio and SVG modules reuse `_asset.js` rather than duplicating CRUD behavior.
- **Hub as an aggregator:** the Hub composes existing application data instead of owning separate copies.
- **Analytics as shared event storage:** lesson activity and MCQ reports are stored through `AnalyticsEvent`.
- **Course-aware teacher access:** teacher permissions are checked against the actual course associated with the resource.
- **Retained subscription records:** revocation preserves history through a cancellation timestamp.
- **Database constraints plus module rules:** relationships and uniqueness are enforced at the database level where appropriate, while modules enforce application-specific behavior.
