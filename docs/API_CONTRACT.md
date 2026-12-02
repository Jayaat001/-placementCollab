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

### v3: code workspace (DSA)

Students can write and save code for every DSA question, with one draft per question per language. Nothing is graded on the server (PRD §6.4: don't claim evaluation). JavaScript runs only in the student's browser.

| Method | Path | Access | Body | `data` |
|---|---|---|---|---|
| GET | `/questions/:id/code` | student | — | `CodeDraft[]` (this student's drafts for the question, any language; `[]` if none). Unknown question → 404. |
| PUT | `/questions/:id/code` | student | `{ language, code }` | `CodeDraft`. Upserts the draft. `code` may be empty, max 50,000 chars → 400 if longer. Unknown `language` → 400. If the student's progress is `Not Started`, it becomes `Attempted` (no Activity). |
| DELETE | `/questions/:id/code/:language` | student | — | `null` (resets that language's draft; idempotent) |

```
CodeDraft { language: "javascript"|"python"|"java"|"cpp", code, updatedAt }
DSAQuestion (v3) also has: hasCode: boolean     // the current student has ≥1 non-empty draft
```
Cascade: deleting a question or a user deletes the related drafts. The unique index is `{ user, question, language }`.

_v3 implementation notes (backend):_ `code` must be a string (missing → 400 `errors.code`; `""` is allowed). Only code with at least one non-whitespace character moves `Not Started` → `Attempted`, and saving never downgrades `Solved`/`Attempted`. `GET` lists drafts in the order javascript, python, java, cpp. `DELETE` with an unknown language → 400 (`errors.language`), unknown question → 404. `hasCode` is always `false` for admins.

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

### v2 tracker changes (jobs)

The tracker is now **job-based**. `PlacementApplication` gains an optional `job` ref, so an application references exactly one of `job` or `resource`. `resource` stays for legacy rows only, and the UI no longer offers "Add to tracker" on prep resources.

| Method | Path | Access | Body | `data` |
|---|---|---|---|---|
| POST | `/applications` | [student] | `{ jobId, applicationStatus?, notes? }` or the legacy `{ resourceId, ... }` | `PlacementApplication` (201). Sending both or neither → 400. Duplicate (same user + job) → 409. Applying to a job whose deadline has passed → 400 "Applications for this drive are closed". |
| PATCH | `/applications/:id` | [student] owner | `{ applicationStatus?, notes? }` | `PlacementApplication`. A status change appends `{ status, at }` to `timeline` (sending the current status again adds nothing). |

```
PlacementApplication { _id, job: Job|null, resource: PlacementResource|null, applicationStatus, notes,
                       timeline: [{ status, at }],     // first entry is created on POST
                       createdAt, updatedAt }
```
Indexes: the unique `{user, resource}` index must become **partial** (only where `resource` exists). Add a partial unique `{user, job}` index. The seed/migration must drop the old non-partial index if present (`syncIndexes`), or a second job application would collide on `resource: null`.

_Implementation notes (backend):_ the index names are `user_resource_unique` and `user_job_unique`, both partial on `{ <field>: { $type: "objectId" } }`. The missing ref is never stored as `null`. In tracker responses `job` is the stored Job plus the derived `status`; it has no `applicantCount`, `application` or `bookmarked`. Legacy rows that had no `timeline` are migrated by the seed to `[{ status: <current>, at: createdAt }]`. When the body has neither id, the 400 `errors` map has both `jobId` and `resourceId`.

### v3: application workflow (status is driven by actions)

v3 **replaces** the free-form status editing of v2 for **job** applications. Legacy `resource` rows keep the v2 free-form behaviour. The status now moves only through these actions:

```
Statuses: "Saved" | "Applied" | "Shortlisted" | "Interview" | "Selected" | "Rejected" | "Withdrawn"

Student actions                         Recruiter (admin, the job poster) actions
  save      → Saved   (POST)              Applied     → Shortlisted | Rejected
  apply     → Applied (POST or PATCH      Shortlisted → Interview(round) | Rejected
              from Saved; job must        Interview   → Interview(next round) | Selected | Rejected
              be open)                    (moving back one step, e.g. Rejected → Interview, is allowed to fix mistakes,
  withdraw  → Withdrawn (from Applied,     but never to Saved or Withdrawn, and never on a Saved or Withdrawn application)
              Shortlisted, Interview)
  remove    → DELETE, only while Saved or Withdrawn
```
`Selected`, `Rejected` and `Withdrawn` are final for the student, so any student status change from them returns 400.

**Student endpoints** (`/api/placement`):

| Method | Path | Body | Result |
|---|---|---|---|
| POST | `/applications` | `{ jobId, action?: "save"\|"apply", notes? }`. `action` defaults to `"save"`. The legacy `applicationStatus: "Saved"\|"Applied"` is still accepted as an alias. | 201. Applying to a closed job → 400 "Applications for this drive are closed". Saving a closed job → also 400. Duplicate → 409. |
| PATCH | `/applications/:id` | `{ action?: "apply"\|"withdraw", notes? }`. The legacy `{ applicationStatus }` is accepted for job rows only when it equals the result of a valid student action (`"Applied"` or `"Withdrawn"`). | `PlacementApplication`. Any other transition → 400 `"This status is updated by the recruiter"` (or a specific message for invalid moves). Notes-only PATCH is always allowed. |
| DELETE | `/applications/:id` | — | Only while `Saved` or `Withdrawn`. Otherwise 400 "Withdraw the application before removing it". |
| GET | `/updates?limit=20` | — | Recruiter-made timeline entries across the student's applications, newest first: `[{ applicationId, job: { _id, company, title }, status, at, round, roundName, message }]` |

**Admin endpoints** (`/api/admin`):

| Method | Path | Body | Result |
|---|---|---|---|
| GET | `/applications?job=&status=&q=&page=&limit=` | — | paginated `AdminApplication[]`. `q` matches student name/email or job company/title. Newest update first. **Excludes** `Saved` rows (those are private shortlists). |
| GET | `/jobs/:id/applicants` | — | Now `AdminApplication[]` (excluding `Saved`), with the same shape. |
| PATCH | `/applications/:id` | `{ applicationStatus, round?: number, message?: string (≤500) }` | `AdminApplication`. Must be a valid recruiter transition (above), otherwise 400. `round` is a 0-based index into `job.rounds`, **required** for `Interview` (400 if missing or out of range). It's stored as `currentRound` and also kept on `Rejected`, recording the round where the candidate stopped. Logs Activity `application_updated` **for the student** with meta `{ company, title, status, roundName }`. |

```
PlacementApplication (v3) adds:
  currentRound: number|null,                 // index into job.rounds; null until an Interview round is set
  timeline: [{ status, at, by: "student"|"recruiter", round?: number, roundName?: string, message?: string }]
AdminApplication { _id, user: { _id, name, email }, job: { _id, company, title, rounds, deadline, status },
                   applicationStatus, currentRound, timeline, appliedAt, updatedAt }   // appliedAt = first "Applied" entry
Job.application (student decoration) is now { _id, applicationStatus, currentRound }
```
- Dashboards: `placement.byStatus` gains the keys `Shortlisted` and `Withdrawn`. The student dashboard adds `recentUpdates` (same shape as `/updates`, ≤5). Student `nextSteps` must reflect application state, e.g.:
  - "Apply to <company> — closes in N days" for Saved rows near the deadline
  - "Prepare for <roundName> at <company>" for Shortlisted/Interview
- Activity: `application_updated` maps to the Placement module.
- Migration (seed): timeline entries without `by` get `by: "student"` when status ∈ {Saved, Applied, Withdrawn}, otherwise `"recruiter"`. Job rows in `Interview` without `currentRound` get `0`.
- Seed: the demo student's job applications should cover Saved, Applied, Shortlisted, Interview (round ≥1, with recruiter messages) and Rejected, with realistic recruiter messages, e.g. "Shortlisted for the online assessment on 8 Dec — check your email for the link (sample)". Sample students' applications should be spread across statuses so the admin pipeline isn't empty.

_v3 implementation notes (backend) — clarifications, nothing above changes:_
- **Student PATCH**: when both are sent, `action` wins over `applicationStatus`. Sending the current status again (`applicationStatus` equal to the current one) is a no-op (200, nothing appended), as in v2. A recruiter status (`Shortlisted`, `Interview`, `Selected`, `Rejected`) → 400 "This status is updated by the recruiter"; `Saved` → 400 "An application can't be moved back to Saved". The 400 `errors` map is keyed by the field that was sent (`action` or `applicationStatus`). Other messages: "You have already applied to this drive", "This application is <status> and can no longer be changed" (finals), "Only a submitted application can be withdrawn. Remove a saved job instead.". Withdrawing does not require the job to be open. On POST, a legacy `applicationStatus` other than `Saved`/`Applied` on a job → 400 "This status is updated by the recruiter".
- **Legacy `resource` rows**: POST/PATCH accept any of the 7 statuses (or an `action`, mapped to its status), DELETE is always allowed, and they never appear in the admin endpoints (`PATCH /admin/applications/:id` on one → 404).
- **Recruiter "one step back"** means exactly: Shortlisted → Applied, Interview → Shortlisted, Interview(r) → Interview(r−1), Selected → Interview(round), and Rejected → the status it was rejected from (the previous status in its timeline; any of Applied/Shortlisted/Interview if that is unknown). Interview → Interview moves forward to **any later** round (skipping is allowed). Selected is only reachable from Interview. `currentRound` becomes `null` when moving back to Applied/Shortlisted, is kept on Selected, and is kept on Rejected unless a `round` is sent with it (then that round is validated and recorded). `round` is ignored for Applied/Shortlisted/Selected. The same status again (other than a different Interview round) → 400. `message` is trimmed; an empty message is not stored. Field errors use the keys `applicationStatus`, `round`, `message`.
- **Timeline entries**: `round`, `roundName` and `message` are only present when set (tracker and `AdminApplication`). Recruiter `Interview` entries always carry `round`/`roundName`; recruiter `Rejected` entries carry them when a round had been reached. In `/updates` and `recentUpdates` these three keys are always present (`null` when unset). Rows not yet migrated get `by` from the migration rule when read. `appliedAt` is `null` if there is no `Applied` entry.
- **`/updates`**: only job applications; `limit` defaults to 20, max 100. **`/admin/applications`**: only job applications; `status=Saved` (or an unknown status) → 400; a malformed `job` id → 400.
- **Activity `application_updated`** meta is `{ company, title, status, roundName, applicationId, jobId }` (`roundName` is `null` without a round). It appears in the student's `recentActivity` and counts in admin `moduleEngagement` (Placement) and `dailyActivity`, but **not** in the student's `weeklyActivity` (it is not something the student did).
- **Student `nextSteps` (v3 rules)**, listed before the v2 steps, still max 4 in total: (1) up to 2 "Prepare for <roundName> at <company>" — Interview rows (current round) first, then Shortlisted rows (first round); the link is `/student/practice` when the round name looks like a test/assessment (assessment, test, aptitude, MCQ, quiz, coding, take-home), otherwise `/student/interview`; if the job has no rounds the label uses "your interview"/"the selection process". (2) up to 2 "Apply to <company> — closes in N days" (or "1 day") for Saved rows whose job is still open and closes within **7 days**, soonest first, linking to `/student/jobs/<jobId>`.
- **Seed v3**: the demo plan is Northwind Systems → Interview (round 1), Lanternstone Fintech → Shortlisted, Bluepeak Analytics → Applied, Nimbusfield Cloud → Saved (closes in 3 days), Harbor Bay Systems → Rejected (after round 0). It runs while the demo student has no v3 history (no `application_updated` activity and no Shortlisted/Withdrawn or recruiter round/message entry): existing rows for those 5 jobs are rewritten in place (notes kept), missing ones are created, and any other existing rows are left untouched. `@sample.dev` students get two applications each, spread over all statuses (their existing rows are reused first), under the same "no v3 history yet" rule. Every seeded recruiter step logs `application_updated` and its message ends with "(sample)". Rows of any other user only get the `by`/`currentRound` backfill.

## Jobs — `/api/jobs`  (reads: [student, user, admin])

These are clearly labelled **sample** opportunities with **fictional** companies. Nothing is submitted to a real employer (PRD §6.8).

| Method | Path | Access | `data` |
|---|---|---|---|
| GET | `/?q=&type=&workMode=&location=&status=open\|closed\|all&sort=deadline\|newest\|ctc&page=&limit=` | [student, user, admin] | paginated `Job[]`. Defaults: `status=open`, `sort=deadline` (soonest first). `q` matches company/title/skills, case-insensitive. `location` is an exact, case-insensitive match (use the values from `/filters`). Unknown `type`/`workMode`/`status`/`sort` values → 400. |
| GET | `/filters` | [student, user, admin] | `{ types: string[], workModes: string[], locations: string[] }` (distinct values) |
| GET | `/:id` | [student, user, admin] | `Job & { similar: Job[] (≤3, same type, open) }`. Bad or unknown id → 404. |

```
Job { _id, company, title, type: "Full-time"|"Internship"|"Internship + PPO",
      location, workMode: "On-site"|"Remote"|"Hybrid",
      ctc: string,            // display string, e.g. "₹6.5 LPA" or "₹25,000/month"
      ctcLpa: number,         // numeric annual value used for sort (internships: stipend*12/100000)
      openings: number,
      eligibility: { branches: string[], minCgpa: number, batches: number[] },
      skills: string[], description, responsibilities: string[],
      rounds: string[],       // ordered selection process, e.g. ["Online assessment","Technical interview","HR interview"]
      deadline: ISO, driveDate: ISO|null,
      status: "open"|"closed",           // derived: deadline >= now → open
      isSample: true,
      applicantCount: number,            // all users
      application: { _id, applicationStatus } | null,   // current student's tracker entry, null for other roles
                                         // v3: { _id, applicationStatus, currentRound }
      bookmarked: boolean,               // student/user, false for admin
      createdAt, updatedAt }
```
Bookmarks: `resourceType` also accepts `"job"`. Title/subtitle resolve to `company` / `title`.

## Practice tests — `/api/practice`  (reads: [student, admin]; attempts: [student])

These are timed multiple-choice sets for aptitude, reasoning, verbal and technical (PRD §6.8).

| Method | Path | Access | `data` |
|---|---|---|---|
| GET | `/sets?category=` | [student, admin] | `PracticeSet[]` sorted by category, then `order` |
| GET | `/sets/:slug` | [student, admin] | `PracticeSet & { questions: [{ _id, question, options: string[] }] }`. Answers and explanations are **never** included. |
| POST | `/sets/:slug/attempts` | [student] | Body `{ answers: [{ questionId, selectedIndex: number\|null }], timeTakenSec }` → `PracticeAttempt` with `review` (201). Unanswered or missing questions count as wrong. Logs Activity `practice_completed` with meta `{ title, score, total }` (plus `slug`, `attemptId`). An out-of-range `selectedIndex` counts as wrong and appears as `null` in `review`. A non-array `answers`, a bad `questionId` or `selectedIndex`, or a negative `timeTakenSec` → 400. `review` is a snapshot taken at grading time, so editing the set later does not change past attempts. |
| GET | `/attempts?set=<slug>&limit=10` | [student] | `PracticeAttempt[]` newest first, without `review`. An unknown `set` slug returns `[]`. `limit` is capped at 100. |
| GET | `/attempts/:id` | [student] owner | `PracticeAttempt` with `review` (others → 404) |
| GET | `/summary` | [student] | `{ totalSets, setsAttempted, attempts, avgPercent, bestPercent, byCategory: [{ category, sets, attempts, avgPercent }] }`. All percents are rounded integers. `avgPercent` and `bestPercent` are 0 when there are no attempts. `byCategory` lists only categories that have sets, in the order aptitude, reasoning, verbal, technical. |

```
PracticeSet     { _id, title, slug, category: "aptitude"|"reasoning"|"verbal"|"technical",
                  difficulty: Difficulty, durationMinutes, description, order, questionCount,
                  attempts: number, bestPercent: number|null }        // attempts/best are the current student's
PracticeAttempt { _id, set: { _id, title, slug, category }, score, total, percent, timeTakenSec, createdAt,
                  review?: [{ questionId, question, options, selectedIndex, answerIndex, correct, explanation }] }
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
v2 additions to the student dashboard (existing fields unchanged):
```
  practice: { attempts, avgPercent },                 // from PracticeAttempt
  upcomingDeadlines: Job[≤4],                         // open jobs, soonest deadline first, with `application`
  placement.byStatus now counts job applications too (all tracker rows)
```
`nextSteps` may now also link to `/student/jobs` and `/student/practice`.

**GET `/api/dashboard/user`** [user] →
```
{ featuredResources: PlacementResource[4], recommendedPaths: LearningPath[3],
  savedCount, recentBookmarks: Bookmark[5], learning: { completed, total },
  latestJobs: Job[4] }                     // v2: newest open sample jobs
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
| `/jobs` | Job (v2) | GET accepts `type`, `status` (`open\|closed\|all`, default `all`) and includes `applicantCount`. Body dates are ISO strings. Validation: `company`, `title`, `type`, `location`, `workMode`, `deadline` required. |
| `/practice/sets` | PracticeSet (v2), **including** `questions: [{ question, options (2–6), answerIndex, explanation }]` | GET accepts `category`. `slug` is generated from the title when omitted. Validation: ≥1 question, and `answerIndex` must be within `options`. Field errors use keys such as `questions.0.answerIndex`. In admin responses `attempts` counts all students' attempts. |

Deleting a question, resource, topic or job also deletes its progress, bookmark and tracker records. Deleting a practice set also deletes its attempts.

**v2 admin additions**
- `/overview` also returns `{ jobs, openJobs, applications, practiceSets, practiceAttempts }`.
- **v3:** `/overview` also returns `applicationsByStatus: { Applied, Shortlisted, Interview, Selected, Rejected, Withdrawn }` (job applications only; Saved excluded).
- `/analytics` → `moduleEngagement` also includes `"Practice"`.
- `GET /jobs/:id/applicants` → `[{ _id, user: { _id, name, email }, applicationStatus, updatedAt }]`

## Activity types
`register`, `login`, `dsa_solved`, `interview_completed`, `learning_completed`, `resume_saved`, `placement_updated`, `practice_completed` (v2), `application_updated` (v3, logged for the student when a recruiter changes their status).
Module mapping for analytics: dsa_solved→DSA, interview_completed→Interview, resume_saved→Resume, learning_completed→Learning, placement_updated→Placement, practice_completed→Practice, application_updated→Placement.

## Seed data (`npm run seed` in Backend)
Idempotent (upsert by natural key; **never deletes**). It creates:
- Demo accounts, all with password `Demo@123`: `student@demo.dev` (Demo Student), `user@demo.dev` (Demo User), `admin@demo.dev` (Demo Admin).
- 14 DSA topics × ≥3 questions each (mixed difficulty, with description + solution).
- 11 interview categories × ≥3 Q&A each.
- 7 learning paths × ≥4 topics each, with notes and exercises.
- ≥16 placement resources covering all 8 categories, `isSample: true`.
- ~12 sample users (mix of student/user, `@sample.dev`) with `createdAt` spread over the last 6 months.
- Activity and progress for the demo student across the last 14 days, so the charts aren't empty.
- **v2:** ≥14 sample jobs at **fictional** companies (no real employer names). Mix all 3 types and 3 work modes, several Indian cities plus Remote. Deadlines are set relative to seed time: most open (3–45 days ahead) and 2–3 already closed. Upsert by `{company, title}`. On re-seed, deadlines are only refreshed for sample jobs.
- **v2:** ≥8 practice sets (3 aptitude, 2 reasoning, 2 verbal, 1+ technical) × 10 MCQs, each with 4 options and an explanation. Upsert by `slug`.
- **v2:** the demo student gets 3–4 job applications in different statuses (with timelines) and 3 practice attempts. These are only created if the student has none, so a re-seed never duplicates them. (A fresh seed no longer creates legacy resource-based tracker rows; existing ones are kept.) A few `@sample.dev` students also apply to open jobs, so `applicantCount` is not always 0.
