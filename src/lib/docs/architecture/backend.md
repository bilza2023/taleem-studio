
# Backend

This document describes the backend architecture of Taleem, primarily implemented in `src/lib/server/`.

It is intended for developers maintaining and upgrading the application. It explains the major backend concepts, their responsibilities, and the design decisions that connect them.

The backend is built around a shared API dispatcher, a centralized authorization system, a Prisma database client, and feature-specific modules.

---

## 1. Backend Structure

The backend lives in:

`src/lib/server/`

Its current structure:

```text
server/
├── files/
│   ├── assetFiles.js
│   └── audioFiles.js
├── modules/
│   ├── _asset.js
│   ├── admin.js
│   ├── analytics.js
│   ├── assets.js
│   ├── audio.js
│   ├── course.js
│   ├── group.js
│   ├── hub.js
│   ├── image.js
│   ├── inquiry.js
│   ├── library.js
│   ├── mcqResult.js
│   ├── notification.js
│   ├── rating.js
│   ├── subscription.js
│   ├── svg.js
│   └── user.js
├── access.js
├── api.js
├── auth.js
├── db.js
├── dispatcher.js
├── http.js
└── server.js
```

The backend has three broad responsibilities:

1. Receive and dispatch API requests.
2. Authenticate identities and enforce authorization.
3. Execute application operations through feature modules.

The `modules/` and `files/` directories are covered separately after reviewing their implementations.

---

## 2. Request Lifecycle

The browser communicates with the backend through the shared client-side `send()` utility.

A request identifies:

- An API module.
- A method within that module.
- Input data for that operation.

The SvelteKit endpoint in `server.js` receives the request and passes it to the dispatcher.

The general flow is:

```text
Browser
  ↓
send()
  ↓
server.js
  ↓
dispatcher.request()
  ↓
API entry lookup
  ↓
buildContext()
  ↓
checkAccess()
  ↓
entry.run()
  ↓
JSON response
```

The endpoint reads `{ module, method, data }`, extracts the available identity tokens, and invokes the dispatcher.

The dispatcher handles routing, input-shape validation, context creation, and authorization before executing the selected handler.

The endpoint serializes the result as JSON. An undefined result is normalized to null.

Relevant files:

- `server.js`
- `dispatcher.js`
- `api.js`

---

## 3. API Dispatcher

`dispatcher.js` is the common execution path for API operations.

It looks up the requested module and method in the API definition exported by `api.js`.

Each API entry describes:

- Its access level.
- Its handler (`run`).
- An optional course resolver (`course`) for teacher-level operations.

The dispatcher rejects:

- Unknown modules with 404.
- Unknown methods with 404.
- Non-object input with 400.
- Invalid API contract entries through contract errors in the authorization layer.

The dispatcher does not contain feature-specific business logic. It is responsible for safely routing requests and enforcing the common execution sequence.

This separation allows feature modules to concentrate on their own application operations.

Relevant files:

- `dispatcher.js`
- `api.js`

---

## 4. Identity, Roles and Authorization

This distinction is important to the Taleem architecture.

There are two identity types:

- Student
- Admin

Admin accounts have two possible roles:

- `ADMIN`
- `SUPER_ADMIN`

A regular admin account represents a teacher/admin who can be assigned to specific courses. A super admin has system-wide administrative privileges.

These identity types and roles are separate from the access levels declared on API methods.

### 4.1 Identity tokens

Taleem maintains two independent JWT tokens:

| Identity | localStorage key | Request header |
|---|---|---|
| Student | `taleem-token` | `X-User-Token` |
| Admin | `taleem-admin-token` | `X-Admin-Token` |

Both tokens can coexist in the same browser.

This is intentional. A person can have a student login and an admin login simultaneously. The identities are resolved independently and do not replace one another.

`tokensFrom()` extracts the tokens from the request headers. It also supports a legacy `Authorization: Bearer` header as a fallback for the admin token.

### 4.2 Request context

`buildContext()` independently validates the supplied tokens and loads the corresponding database records.

The resulting context contains:

- `ctx.user`
- `ctx.admin`
- `ctx.isSuper`
- `ctx.adminCourses`
- `ctx.badUserToken`
- `ctx.badAdminToken`

Password fields are removed before account records are exposed through the context.

Admin resolution also checks that the account is active.

Invalid tokens do not automatically make every request fail. Instead, the corresponding `badUserToken` or `badAdminToken` flag is set. The API method's access requirement determines whether the identity is needed.

This allows public operations to remain public even if an expired token is present in the browser.

### 4.3 API access levels

Taleem uses five access levels:

| Access level | Meaning |
|---|---|
| `public` | No authenticated identity required |
| `student` | Requires a valid student identity |
| `admin` | Requires a valid admin identity |
| `teacher` | Requires an admin identity authorized for the relevant course |
| `super` | Requires a super admin identity |

The distinction between `admin` and `teacher` is deliberate:

**`admin` checks the identity. `teacher` checks course-level authorization.**

A teacher is an admin account, but not every admin operation is necessarily a teacher operation.

### 4.4 Course authorization and adminCourses

Each admin account stores its assigned course slugs in the `courseSlugs` field.

This field is stored as JSON text in the database and parsed into `ctx.adminCourses` when the request context is built.

For example:

```js
ctx.adminCourses = ["fbise9math", "fbise10math"];
```

A regular admin can perform teacher-level operations only for assigned courses.

The `teacher` access rule uses a course resolver attached to the API entry. The resolver determines which course the operation concerns.

Current resolvers:

- `from.input`: obtains `courseSlug` from request input.
- `from.library`: looks up the library item and obtains its course from the database.
- `from.inquiry`: looks up the inquiry and obtains its course from the database.

For non-super admins, the resolved course must be included in `ctx.adminCourses`.

A super admin bypasses this course restriction and passes every teacher-level check.

### 4.5 Authorization status codes

The authorization system distinguishes between authentication and permission failures:

- `401 Unauthorized`: The required identity is missing or invalid.
- `403 Forbidden`: The identity is valid but does not have the required permission.

`checkAccess()` in `access.js` is the central enforcement point.

Relevant files:

- `auth.js`
- `access.js`
- `http.js`
- `api.js`

---

## 5. Database

Taleem uses Prisma ORM with SQLite.

The Prisma schema is the authoritative definition of the application's relational data model.

The shared Prisma client is exported by `db.js`. During development, the client is cached on `globalThis` to avoid repeatedly creating clients during Vite hot reloads.

Feature modules and backend helpers import this shared client.

Relevant files:

- `prisma/schema.prisma`
- `src/lib/server/db.js`

### 5.1 Data model overview

The database contains the following models:

| Model | Responsibility |
|---|---|
| `Course` | Course definition, access type, price and availability |
| `Group` | Ordered grouping of library content within a course |
| `Library` | Educational content such as articles, players and MCQs |
| `User` | Student accounts |
| `Admin` | Teacher/admin accounts and course assignments |
| `Subscription` | Student course subscriptions |
| `Svg` | SVG assets |
| `Image` | Image asset metadata |
| `Audio` | Audio asset metadata |
| `AnalyticsEvent` | Recorded application events |
| `Rating` | Student ratings and feedback on library content |
| `Inquiry` | Student messages and admin replies |
| `Notification` | Application, course and user-targeted notifications |

### 5.2 Course and content hierarchy

The main educational content hierarchy is:

```text
Course
  └── Group
        └── Library
```

A course contains multiple groups.

A group belongs to one course and contains library items.

A library item belongs to a group through the combination of `courseSlug` and `groupSlug`.

The database enforces:

- Unique group slugs within a course.
- A library item's group relationship.
- Restricted deletion where dependent groups or content still exist.

The library model supports three content types:

- `ARTICLE`
- `PLAYER`
- `MCQ`

Library content also has a publication status:

- `DRAFT`
- `PUBLISHED`
- `ARCHIVED`

### 5.3 Users and administrators

`User` represents student accounts.

`Admin` represents teacher/admin accounts.

Both models store passwords, but the backend must never expose password fields through API responses or request contexts.

An admin account contains:

- `role`: `ADMIN` or `SUPER_ADMIN`.
- `isActive`: whether the account is enabled.
- `courseSlugs`: JSON text containing assigned course slugs.

The course assignment field is important to the authorization system described above.

### 5.4 Subscriptions

A subscription connects a student to a course.

It records:

- The student.
- The course.
- Start and optional end dates.
- Optional payment amount.
- Optional cancellation date.

The course relationship uses restricted deletion.

### 5.5 Ratings

A rating connects a student to a library item.

It contains:

- A star rating.
- Optional selected feedback options.
- An optional comment.
- The associated course slug.

The database enforces one rating per student per library item through a unique constraint on `userId` and `librarySlug`.

The course slug is also stored on the rating for efficient per-course queries.

### 5.6 Inquiries

An inquiry represents a message from a student to the application.

It may optionally reference a course.

It stores the student's message, an optional admin reply, reply information, status, tags and visibility.

The inquiry model supports:

- `OPEN`
- `ANSWERED`
- `CLOSED`

The course association is optional. An inquiry without a course can still exist.

### 5.7 Notifications

Notifications are stored once and filtered by audience.

The supported audiences are:

- `APP`: everyone.
- `COURSE`: students of a particular course.
- `USER`: one specific student.

Notifications can include an optional link, publication time and expiration time.

### 5.8 Analytics

`AnalyticsEvent` stores application events such as lesson openings, lesson completion and logins.

It supports optional user, role, content slug, course slug and metadata fields.

The schema indexes common query dimensions such as event name and time, user and role, content slug, and course and time.

### 5.9 Asset metadata

The database contains separate models for:

- `Svg`
- `Image`
- `Audio`

These models store asset identifiers, titles, tags and timestamps.

The actual file-handling responsibilities are covered separately in the file infrastructure section after reviewing `files/`.

### 5.10 JSON stored as text

Some fields contain JSON serialized into SQLite string columns rather than relational tables.

Examples include:

- `Admin.courseSlugs`
- `Library.tags`
- `Library.meta`
- `Rating.options`
- `Inquiry.tags`

These fields require application-level parsing and serialization.

They should not be treated as native Prisma relation fields.

---

## 6. HTTP Utilities and Error Handling

`http.js` contains shared HTTP helpers.

Its responsibilities include:

- Extracting identity tokens from request headers.
- Building a request context and applying access rules through `guard()`.
- Converting errors into JSON HTTP responses through `errorResponse()`.

Errors carrying an HTTP status are returned with that status and their message.

Unexpected errors are logged on the server and returned to the client as a generic 500 response:

`Server error.`

The main API endpoint uses `errorResponse()` so dispatcher errors are translated consistently.

Relevant files:

- `http.js`
- `server.js`

---

## 7. Testing and Architectural Guarantees

The backend has dedicated tests for authorization, API contracts, identity management and structural data operations.

These tests are important architectural documentation: they express expected behavior independently of the implementation.

### 7.1 Access tests

`tests/access.test.js`

Tests the access matrix across anonymous users, students, regular admins and super admins.

It verifies:

- The five access levels.
- Expected 401 versus 403 responses.
- Student and admin token separation.
- Inactive admin rejection.
- Password removal from request context.
- Course-level authorization.
- Super admin bypass of course restrictions.
- Rejection of teacher access to inquiries without a course.

### 7.2 Contract tests

`tests/contract.test.js`

Tests the API definition and dispatcher boundary.

It verifies:

- The API loads with all registered modules.
- Every API entry has a valid access level and handler.
- Teacher entries provide a course resolver.
- Unknown modules and methods are rejected.
- Inherited object properties cannot be accessed as API methods.
- Non-object input is rejected.
- Public methods can execute without login.

### 7.3 Identity tests

`tests/identity.test.js`

Tests student and admin identity workflows.

It verifies:

- Student registration and login.
- Duplicate registration and password validation.
- Generic login failure messages.
- Student token authentication.
- Admin login and identity information.
- Admin creation, update and deletion.
- Course assignment and removal.
- Protection against self-demotion, self-deactivation and self-deletion by a super admin.
- Password fields are not returned.

### 7.4 Structure tests

`tests/structure.test.js`

Tests course and group behavior.

It verifies:

- Inactive course visibility.
- Course creation, update and deletion.
- Course access and price validation.
- Group creation and ordering.
- Group update, deletion and reordering.
- Protection against deleting groups containing library items.
- Removal of deleted courses from admin course assignments.

### 7.5 Current test baseline

The previously recorded test baseline was:

```text
12 test files passed
274 tests passed
Duration: 2.77s
```

This is a historical baseline, not a guarantee that the current working tree still produces the same result. Run the test suite again when making significant backend changes.

---

## 8. Remaining Backend Areas

The following areas still need implementation review before this document is considered complete:

### File infrastructure

`src/lib/server/files/`

Review the responsibilities of asset and audio file handling, including how database metadata relates to physical files.

### Feature modules

`src/lib/server/modules/`

Review the API handlers and their responsibilities, module by module.

The goal is to document the actual architecture and its design decisions without duplicating source code or assuming behavior that has not been inspected.
