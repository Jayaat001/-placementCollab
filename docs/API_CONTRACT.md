# API Contract — Career Guidance Portal

This contract is the **single source of truth** for both Backend and frontend. If you need a change, update this file first.
Base URL: `http://localhost:5000/api` (frontend: `import.meta.env.VITE_API_BASE_URL`).

## Conventions

- Auth header: `Authorization: Bearer <jwt>`. The JWT payload is `{ id, role }`, and it expires after 7 days.
- Every document is returned with Mongo's `_id` (string). No `id` aliasing anywhere, including the auth user.
- Success: `{ "success": true, "data": <payload>, "message"?: string }`
- Paginated lists: `{ "success": true, "data": [...], "meta": { "total", "page", "limit" } }`. Defaults are `page=1` and `limit=20`; the maximum is `limit=100`.
- Error: `{ "success": false, "message": string, "errors"?: { [field]: string } }`
- Status codes: 400 validation (with an `errors` map when field-level) · 401 missing/invalid token or inactive user · 403 wrong role · 404 not found or not owner · 409 duplicate.
- Roles: `student`, `user` (general user), `admin`. The `[...]` after an endpoint lists the allowed roles. `[any]` means any authenticated user.
- Timestamps are ISO strings. Every model has `createdAt` and `updatedAt`.

### Shared shapes

```
User       { _id, name, email, role, avatar, isActive, createdAt }
Difficulty "Easy" | "Medium" | "Hard"
```

---

## Auth — `/api/auth`

| Method | Path | Access | Body | `data` |
|---|---|---|---|---|
| POST | `/register` | public | `{ name, email, password(min 6), role?: "student"\|"user" }` | `{ token, user: User }` (201). Any other role → 400. Duplicate email → 409. |
| POST | `/login` | public | `{ email, password }` | `{ token, user: User }`. Bad credentials → 401 "Invalid email or password". `isActive:false` → 403 "Account is deactivated". |
| GET | `/me` | [any] | — | `User` |
| POST | `/forgot-password` | public | `{ email }` | `null`. Always 200 with message "If an account exists, reset instructions would be sent. (Demo — no email is sent.)" |

AuthMiddleware also rejects users with `isActive:false` (401).

## Profile — `/api/profile`

| GET | `/me` | [any] | — | `Profile` |
|---|---|---|---|---|
| PUT | `/me` | [any] | partial `Profile` editable fields | `Profile`. Validation: `name` required; `graduationYear` is 4 digits 1990–2100 when set; `phone` is 7–15 digits/`+- ` when set. |
| POST | `/api/uploads/avatar` | [any] | multipart, field `avatar` (jpg/png/webp ≤ 5 MB) | `{ avatar: "/uploads/<file>" }`, also saved to `User.avatar` |

```
Profile { user: User, phone, college, degree, graduationYear, skills: string[], careerInterests: string[],
          linkedIn, github, about }
```
Editable via PUT: `name` (stored on User), `phone, college, degree, graduationYear, skills, careerInterests, linkedIn, github, about`.

## DSA — `/api/dsa`  (reads: [student, admin]; progress: [student])

| GET | `/topics` | | | `DSATopic[]` sorted by `order` |
|---|---|---|---|---|
| GET | `/questions?topic=<topicId>&difficulty=&q=&bookmarked=true&status=&page=&limit=` | | | paginated `DSAQuestion[]` (`q` is a case-insensitive match on title) |
| GET | `/questions/:id` | | | `DSAQuestion` |
| PUT | `/progress/:questionId` | student | `{ status: "Not Started"\|"Attempted"\|"Solved" }` | `{ questionId, status, completedAt }`. Solving logs Activity `dsa_solved`. |
| GET | `/progress/summary` | student | | `{ total, solved, attempted, byTopic: [{ topicId, topicName, total, solved }], byDifficulty: { Easy:{total,solved}, Medium:{...}, Hard:{...} } }` |

```
DSATopic    { _id, topicName, slug, description, order, totalQuestions, solvedCount }   // solvedCount = current user's (0 for admin)
DSAQuestion { _id, topic: { _id, topicName, slug }, title, description, difficulty, solution, problemLink, tags: string[],
              status: "Not Started"|"Attempted"|"Solved", bookmarked: boolean }          // status/bookmarked are per current user
```
There are 14 topics (slug in parentheses): Arrays (arrays), Strings (strings), Linked Lists (linked-lists), Stacks (stacks), Queues (queues), Searching (searching), Sorting (sorting), Recursion (recursion), Trees (trees), Binary Search Trees (bst), Graphs (graphs), Dynamic Programming (dp), Greedy Algorithms (greedy), Hashing (hashing).

## Interview — `/api/interview`  (reads: [student, admin]; progress: [student])

| GET | `/categories` | | | `InterviewCategory[]` |
|---|---|---|---|---|
| GET | `/questions?category=<categoryId>&difficulty=&q=&bookmarked=true&completed=true\|false&page=&limit=` | | | paginated `InterviewQuestion[]` |
| PUT | `/progress/:questionId` | student | `{ completed: boolean }` | `{ questionId, completed }`. `true` logs Activity `interview_completed`. |
| GET | `/progress/summary` | student | | `{ total, completed, byCategory: [{ categoryId, categoryName, total, completed }] }` |
| GET | `/mock?category=<categoryId>&count=5` | student | | `InterviewQuestion[]` (random sample; `count` 1–20) |

```
InterviewCategory { _id, categoryName, slug, totalQuestions, completedCount }
InterviewQuestion { _id, category: { _id, categoryName, slug }, question, answer, difficulty, completed: boolean, bookmarked: boolean }
```
There are 11 categories: HTML, CSS, JavaScript, React.js, Node.js, Express.js, MongoDB, SQL, MERN Stack, HR Interview, Technical Interview.

## Bookmarks — `/api/bookmarks`  [student, user]

| GET | `/?type=dsa\|interview\|learning\|placement` | | | `Bookmark[]` newest first |
|---|---|---|---|---|
| POST | `/toggle` | | `{ resourceType, resourceId }` | `{ bookmarked: boolean, bookmark: Bookmark\|null }`. Returns 404 if the resource doesn't exist. |
| DELETE | `/:id` | | | `null` (owner only) |

```
Bookmark { _id, resourceType, resourceId, title, subtitle, createdAt }
  // title/subtitle resolved server-side: dsa → question title / topic; interview → question / category;
  // learning → topic title / path language; placement → companyName / role
```

## Resume — `/api/resumes`  [student], owner only (others → 404)

| GET | `/` | | | `Resume[]` |
|---|---|---|---|---|
| POST | `/` | | `ResumeInput` | `Resume` (201). Logs Activity `resume_saved`. |
| GET | `/:id` | | | `Resume` |
| PUT | `/:id` | | `ResumeInput` (full replace of the sections sent) | `Resume`. Logs `resume_saved`. |
| DELETE | `/:id` | | | `null` |

```
ResumeInput {
  title, template: "classic"|"modern"|"professional",
  personalInfo: { fullName, email, phone, address, linkedIn, github, portfolio },
  summary,
  education:      [{ degree, institution, fieldOfStudy, startYear, endYear, grade }],
  skills:         string[],
  projects:       [{ title, description, technologies: string[], projectLink }],
  experience:     [{ company, position, description, startDate, endDate }],
  internships:    [{ company, position, description, startDate, endDate }],
  certifications: [{ name, organization, issueDate, credentialLink }],
  achievements:   string[],
  languages:      string[]
}
Resume = ResumeInput + { _id, user, completion: number(0-100), createdAt, updatedAt }
```
Validation: `personalInfo.fullName` and `personalInfo.email` (valid format) are required.
`completion` = % of these 8 checks met: fullName, email, phone, summary, ≥1 education, ≥3 skills, ≥1 project, ≥1 of (experience|internships|certifications).

## Placement — `/api/placement`

| GET | `/resources?category=` | [student, user, admin] | | `PlacementResource[]` |
|---|---|---|---|---|
| GET | `/applications` | [student] | | `PlacementApplication[]` newest first |
| POST | `/applications` | [student] | `{ resourceId, applicationStatus?, notes? }` | `PlacementApplication` (201). Duplicate → 409. |
| PATCH | `/applications/:id` | [student] owner | `{ applicationStatus?, notes? }` | `PlacementApplication`. Logs `placement_updated`. |
| DELETE | `/applications/:id` | [student] owner | | `null` |

```
PlacementResource    { _id, companyName, role, description, category, isSample: boolean }
  category: "aptitude"|"reasoning"|"verbal"|"technical"|"hr"|"company"|"experience"|"roadmap"
PlacementApplication { _id, resource: PlacementResource, applicationStatus, notes, createdAt, updatedAt }
  applicationStatus: "Saved"|"Applied"|"Interview"|"Selected"|"Rejected"  (default "Saved")
```

## Learning Hub — `/api/learning`  [student, user, admin]

| GET | `/paths` | | | `LearningPath[]` (no topics) |
|---|---|---|---|---|
| GET | `/paths/:slug` | | | `LearningPath & { topics: LearningTopic[] }` sorted by `order` |
| PUT | `/progress/:topicId` | [student, user] | `{ completed: boolean }` | `{ topicId, completed }`. `true` logs `learning_completed`. |

```
LearningPath  { _id, language, slug, overview, roadmap: string[], totalTopics, completedTopics }
LearningTopic { _id, path, title, notes, exercises: string[], order, completed: boolean }
```
There are 7 paths (slug in parentheses): C (c), C++ (cpp), Java (java), Python (python), JavaScript (javascript), React.js (react), SQL (sql).

## Dashboards

**GET `/api/dashboard/student`** [student] →
```
{ dsa: { solved, total }, interview: { completed, total }, learning: { completed, total },
  resumeCompletion,                       // best completion across the user's resumes, 0 if none
  placement: { tracked, byStatus: { Saved, Applied, Interview, Selected, Rejected } },
  readiness,                              // round(0.35*dsa% + 0.25*interview% + 0.20*resume% + 0.20*learning%)
  weeklyActivity: [{ date: "YYYY-MM-DD", day: "Mon", count }],   // last 7 days incl. today, zero-filled
  recentActivity: [{ _id, activityType, meta, timestamp }],      // latest 10
  nextSteps: [{ label, link }] }          // up to 4, rule-based (e.g. "Build your resume" → /student/resume)
```

**GET `/api/dashboard/user`** [user] →
```
{ featuredResources: PlacementResource[4], recommendedPaths: LearningPath[3],
  savedCount, recentBookmarks: Bookmark[5], learning: { completed, total } }
```

## Admin — `/api/admin`  [admin]

**GET `/overview`** → `{ totalUsers, totalStudents, totalGeneralUsers, totalAdmins, activeUsers, dsaQuestions, interviewQuestions, resumes, placementResources, learningTopics }`

**GET `/analytics`** →
```
{ monthlyGrowth: [{ month: "YYYY-MM", users, students }],          // last 6 months, zero-filled
  moduleEngagement: [{ module: "DSA"|"Interview"|"Resume"|"Learning"|"Placement", count }],   // from Activity
  dailyActivity: [{ date: "YYYY-MM-DD", count }],                   // last 30 days, zero-filled
  resumeActivity: [{ month: "YYYY-MM", count }] }                   // resume_saved per month, last 6
```

**Users**
| GET | `/users?role=&q=&page=&limit=` | paginated `User[]` (`q` matches name/email) |
|---|---|---|
| POST | `/users` `{ name, email, password, role }` (any role) | `User` (201) |
| PATCH | `/users/:id` `{ name?, role?, isActive? }` | `User`. Changing your own role, deactivating yourself, or deleting yourself → 400. |
| DELETE | `/users/:id` | `null` (also removes that user's profile, progress, bookmarks, resumes, applications, activity) |
| GET | `/students?q=&page=&limit=` | paginated `[{ _id, name, email, isActive, createdAt, dsaSolved, interviewCompleted, learningCompleted, resumeCount }]` |

**Content CRUD.** The same 4 endpoints exist for each resource: `GET /` (paginated, `q` filter), `POST /`, `PUT /:id`, `DELETE /:id`.
| Path | Resource | Notes |
|---|---|---|
| `/dsa/topics` | DSATopic | delete → 400 if it has questions |
| `/dsa/questions` | DSAQuestion (body `topic` = topicId) | GET accepts `topic`, `difficulty` |
| `/interview/categories` | InterviewCategory | delete → 400 if it has questions |
| `/interview/questions` | InterviewQuestion (body `category` = categoryId) | GET accepts `category`, `difficulty` |
| `/placement-resources` | PlacementResource | GET accepts `category` |
| `/learning/paths` | LearningPath | delete → 400 if it has topics |
| `/learning/topics` | LearningTopic (body `path` = pathId) | GET accepts `path` |

Deleting a question, resource or topic also deletes its progress and bookmark records.

## Activity types
`register`, `login`, `dsa_solved`, `interview_completed`, `learning_completed`, `resume_saved`, `placement_updated`.
Module mapping for analytics: dsa_solved→DSA, interview_completed→Interview, resume_saved→Resume, learning_completed→Learning, placement_updated→Placement.

## Seed data (`npm run seed` in Backend)
Idempotent (upsert by natural key; **never deletes**). It creates:
- Demo accounts, all with password `Demo@123`: `student@demo.dev` (Demo Student), `user@demo.dev` (Demo User), `admin@demo.dev` (Demo Admin).
- 14 DSA topics × ≥3 questions each (mixed difficulty, with description + solution).
- 11 interview categories × ≥3 Q&A each.
- 7 learning paths × ≥4 topics each, with notes and exercises.
- ≥16 placement resources covering all 8 categories, `isSample: true`.
- ~12 sample users (mix of student/user, `@sample.dev`) with `createdAt` spread over the last 6 months.
- Activity and progress for the demo student across the last 14 days, so the charts aren't empty.
