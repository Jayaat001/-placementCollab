# Career Guidance Portal — Development & Test Plan (MERN)

Sources: `Career_Guidance_Portal_PRD.md`, flowcharts (system flow, frontend flow), ER diagram.
Date: 30 Nov 2026

---

## 0. Decisions on conflicting inputs

| Conflict | Decision |
|---|---|
| PRD §1/§3 says **frontend-only, no Express/MongoDB**; system flowchart + ERD show **REST API + MongoDB** | **Build MERN.** Every PRD *feature* is kept; persistence moves from localStorage to MongoDB via the API. |
| Frontend flowchart: "React State → localStorage → Persisted data" | localStorage holds only the **JWT**, UI prefs (sidebar collapsed), and an **auto-save cache of the resume draft**. Everything else comes from the API. |
| Existing code has an **`employer`** role, `Job` and `Application` models | PRD roles are **student / user / admin**. `employer` is removed. `Job` → `PlacementResource`, `Application` → `PlacementApplication` (a personal tracker, not a real application to an employer — PRD §6.8). |
| PRD needs a **Learning Hub** (C, C++, Java, Python, JS, React, SQL) but the ERD has no tables for it | Add `LearningPath`, `LearningTopic` and `LearningProgress` (§3). |
| PRD says "simulated login" | Real JWT + bcrypt auth (already built). Demo accounts are seeded for all three roles. |

---

## 1. Current state vs. target (gap analysis)

| Area | Exists | Gap |
|---|---|---|
| Server bootstrap | `server.js`, `app.js` split (good for testing), error and 404 middleware | No tests; no `.env.example`; no `.gitignore` in Backend; `.env` holds real secrets |
| Auth | register/login/me, JWT, bcrypt, `AuthMiddleware`, `RoleMiddleware` | **Privilege escalation:** `register` trusts `role` from the body. No `isActive` check. Enum has `employer` instead of `user`. |
| User model | name, email, password, role, timestamps | Add `isActive`, `avatar` |
| Student profile | Rich model + controller | Add `college`, `degree`, `graduationYear`, `careerInterests` (PRD §6.3) |
| DSA | Question + progress models, CRUD, seeder | No `DSATopic` collection (ERD); `topic` is a free string; no `solution`; topics don't match the PRD's 14 |
| Interview | Question + progress models | No `InterviewCategory` (ERD); category enum is missing SQL, MERN Stack, Technical |
| Resume | Model + CRUD | Missing internships, achievements, languages fields |
| Bookmarks | — | Whole module (ERD `BOOKMARK`) |
| Placement | Job/Application (employer-centric) | Replace with `PlacementResource` + `PlacementApplication` tracker |
| Learning Hub | — | Whole module |
| Activity / analytics | Basic dashboard counters | `Activity` collection (ERD) feeding the weekly charts and admin analytics |
| Frontend | Vite + React 19 + Tailwind + Router + axios, Login/Register, one shared `Layout`, placeholder pages | No public Home/About/Forgot-password; no role layouts; no `/student/*`, `/user/*`, `/admin/*` route groups; no Recharts; sidebar has no collapse or mobile drawer; pages hold hard-coded data |
| Testing | none | Vitest + Supertest + in-memory Mongo (backend); Vitest + RTL (frontend) — **set up in this pass** |

---

## 2. Architecture

```
React (Vite) ──axios + JWT──▶ Express REST /api ──Mongoose──▶ MongoDB
   │ AuthContext (user, token)        │ AuthMiddleware → RoleMiddleware → controller
   │ localStorage: token, ui prefs,   │ ErrorMiddleware (uniform {success,message})
   │ resume draft cache               │ Activity logged on progress/resume/tracker writes
```

### Roles and route groups (PRD §5, §9)

| Role | Frontend base | Sidebar |
|---|---|---|
| public | `/`, `/about`, `/login`, `/register`, `/forgot-password` | top links only |
| student | `/student/*` | Dashboard, My Profile, DSA, Interview, Resume Builder, Placement, Learning Hub, My Progress, Settings |
| user | `/user/*` | Dashboard, Career Resources, Learning Hub, Saved Resources, My Profile, Settings |
| admin | `/admin/*` | Overview, Users, Students, DSA Mgmt, Interview Mgmt, Placement Resources, Learning Resources, Analytics, Settings |

After login, redirect to `/${role}/dashboard`. If a user hits another role's route, send them to their own dashboard. A `*` route shows the NotFound page.

---

## 3. Data model (ERD + PRD additions)

`*` marks an addition beyond the ERD. Every collection has `timestamps: true`.

| Collection | Fields | Indexes |
|---|---|---|
| **User** | name, email (unique, lowercase), password (select:false), role `student\|user\|admin`, isActive*, avatar* | email unique |
| **StudentProfile** | user→User (unique), phone, profilePhoto, college, degree*, graduationYear*, education[], skills[], careerInterests*[], linkedIn, github, about | user unique |
| **DSATopic** | topicName (unique), description, order* | — |
| **DSAQuestion** | topic→DSATopic, title, description, difficulty `Easy\|Medium\|Hard`, solution, problemLink, tags[] | topic, difficulty |
| **DSAProgress** | user→User, question→DSAQuestion, status `Not Started\|Attempted\|Solved`, completedAt | (user, question) unique |
| **InterviewCategory** | categoryName (unique) | — |
| **InterviewQuestion** | category→InterviewCategory, question, answer, difficulty | category, difficulty |
| **InterviewProgress** | user, question, completed (bool) | (user, question) unique |
| **Bookmark** | user, resourceType `dsa\|interview\|learning\|placement`, resourceId | (user, resourceType, resourceId) unique |
| **Resume** | user, template `classic\|modern\|professional`, personalInfo, summary, education[], skills[], projects[], experience[], internships*[], certifications[], achievements*[], languages*[] | user |
| **PlacementResource** | companyName, role, description, category* `aptitude\|reasoning\|verbal\|technical\|hr\|company\|experience\|roadmap`, isSample* | category |
| **PlacementApplication** | user, resource→PlacementResource, applicationStatus `Saved\|Applied\|Interview\|Selected\|Rejected`, notes* | (user, resource) unique |
| **Activity** | user, activityType (e.g. `dsa_solved`, `interview_done`, `resume_saved`, `topic_done`, `login`), meta*, timestamp | (user, timestamp) |
| **LearningPath*** | language `C\|C++\|Java\|Python\|JavaScript\|React.js\|SQL`, overview, roadmap[] | language unique |
| **LearningTopic*** | path→LearningPath, title, notes, exercises[], order | path |
| **LearningProgress*** | user, topic→LearningTopic, completed | (user, topic) unique |

PRD §10 rule: dashboard metrics are **computed with aggregation queries** and never stored as hard-coded numbers.

---

## 4. REST API

All responses use `{ success, message?, data? }`. 🔒 = JWT required; role is shown in brackets.

**Auth** — `POST /api/auth/register` (role must be `student\|user`; anything else → 400) · `POST /api/auth/login` (inactive user → 403) · 🔒 `GET /api/auth/me` · `POST /api/auth/forgot-password` (always 200 with a generic message; sends no real email)

**Profile** — 🔒 `GET/PUT /api/profile/me` · 🔒 `POST /api/uploads/avatar`

**DSA** — 🔒 `GET /api/dsa/topics` (includes per-user progress counts) · 🔒 `GET /api/dsa/questions?topic=&difficulty=&q=&page=` · 🔒 `GET /api/dsa/questions/:id` · 🔒[student] `PUT /api/dsa/progress/:questionId` · 🔒[student] `GET /api/dsa/progress/summary`

**Interview** — same shape as DSA: `/api/interview/categories`, `/questions`, `/progress/:id`, `/progress/summary`, `GET /api/interview/mock?category=&count=`

**Bookmarks** — 🔒 `GET /api/bookmarks?type=` · `POST /api/bookmarks` · `DELETE /api/bookmarks/:id`

**Resume** — 🔒[student] `GET/POST /api/resumes`, `GET/PUT/DELETE /api/resumes/:id` (owner only). PDF export happens client-side.

**Placement** — 🔒 `GET /api/placement/resources?category=` · 🔒[student] `GET/POST /api/placement/applications`, `PATCH/DELETE /api/placement/applications/:id`

**Learning** — 🔒 `GET /api/learning/paths` · `GET /api/learning/paths/:language` · 🔒 `PUT /api/learning/progress/:topicId`

**Dashboards** — 🔒[student] `GET /api/dashboard/student` (counts, readiness %, weekly activity, recent activity, next steps) · 🔒[user] `GET /api/dashboard/user` · 🔒[admin] `GET /api/admin/overview` · `GET /api/admin/analytics` (monthly growth, module engagement)

**Admin CRUD** — 🔒[admin] `/api/admin/users` (list/create/update role & isActive/delete; cannot delete or demote self) · `/api/admin/dsa/{topics,questions}` · `/api/admin/interview/{categories,questions}` · `/api/admin/placement-resources` · `/api/admin/learning/{paths,topics}`

---

## 5. Frontend structure (PRD §8)

```
src/
  components/   Sidebar (collapse + mobile drawer), StatCard, ProgressBar, ProgressCard, ChartCard,
                QuestionCard (expand/bookmark/complete), SearchBar, FilterDropdown, Modal, Toast,
                EmptyState, DataTable, ConfirmDialog
  layouts/      PublicLayout, StudentLayout, UserLayout, AdminLayout (a shared AppShell takes a nav config)
  routes/       AppRoutes.jsx, RequireRole.jsx
  pages/public  Home, About, Login, Register, ForgotPassword, NotFound
  pages/student Dashboard, Profile, DSA, DSATopic, Interview, MockInterview, ResumeBuilder, Placement,
                LearningHub, LearningPath, Progress, Settings
  pages/user    Dashboard, CareerResources, SavedResources
  pages/admin   Overview, Users, Students, DSAManage, InterviewManage, PlacementManage, LearningManage, Analytics
  services/     api.js (+401 interceptor → logout), one module per resource
  hooks/        useFetch / useApi, useDebounce, useLocalStorage
  config/       navConfig.js (one source of truth for sidebar items per role)
```

Libraries to add: `recharts`, `react-hot-toast`, `react-to-print` (or `window.print()` with print CSS for the PDF export).
Design tokens (Tailwind): navy `#0B1B3F` (sidebar), royal blue `#2554E8` (primary), surface `#FFFFFF`, background `#F5F7FB`, lavender accent `#EDE9FE`.

---

## 6. Phased delivery

Each phase ends with its tests green and is demo-able.

### Phase 1 — Foundation & auth hardening
- [x] Test infrastructure (backend + frontend), `.env.example`, `.gitignore`
- [x] Register role whitelist (`student|user`), `user` role added
- [ ] Remove the `employer` role and its routes/pages; delete `TestRoutes.js` (not mounted)
- [ ] Add `isActive` and block inactive logins; add a 401 interceptor on the frontend
- [ ] Seed script `npm run seed`: 3 demo accounts, 14 DSA topics, 11 interview categories, 7 learning paths, sample placement data
- [ ] Tailwind tokens, AppShell + Sidebar (collapse, mobile drawer, active item), PublicLayout
- [ ] **Tests:** auth suite, `RequireRole` redirects, sidebar renders role-correct items

### Phase 2 — Public site & role routing
- [ ] Home, About, ForgotPassword, NotFound; Login → `/${role}/dashboard`
- [ ] Route groups `/student/*`, `/user/*`, `/admin/*` with guards
- [ ] **Tests:** each role lands on its own dashboard; cross-role URL redirects; unauthenticated visitor → `/login`

### Phase 3 — DSA, Interview, Bookmarks (student core)
- [ ] Topic/category collections plus migration of the existing seed data
- [ ] Search, difficulty filter, pagination, progress upsert, bookmarks, Activity logging
- [ ] DSA topic grid → topic page with questions; Interview Q&A cards; Mock interview screen
- [ ] **Tests:** filter/search queries, progress uniqueness, bookmark toggle idempotency, summary math

### Phase 4 — Learning Hub & Profile
- [ ] LearningPath/Topic/Progress API + pages; Profile edit with validation and avatar upload
- [ ] **Tests:** completion % per path; profile validation errors

### Phase 5 — Resume Builder & Placement
- [ ] Resume with repeatable sections, 3 templates, live preview, draft auto-save to localStorage, save to API, print/PDF export
- [ ] Placement sections + application tracker with status changes (labelled as sample data)
- [ ] **Tests:** owner-only resume access; tracker status enum; resume completion %

### Phase 6 — Dashboards, Admin, Analytics, Polish
- [ ] Student, user and admin dashboards built on aggregation endpoints; Recharts charts with empty states
- [ ] Admin CRUD screens (DataTable + Modal + ConfirmDialog)
- [ ] Responsive pass, a11y pass (labels, focus rings, keyboard dialogs), toasts, loading/error states
- [ ] **Tests:** admin cannot self-delete; analytics shape; Playwright E2E on the acceptance checklist

---

## 7. Testing strategy

| Layer | Tooling | What it covers | Command |
|---|---|---|---|
| Backend integration | Vitest + Supertest + `mongodb-memory-server` | Every route: happy path, validation (400), auth (401), role (403), ownership (404/403) | `cd Backend && npm test` |
| Backend unit | Vitest | validators, readiness %/completion calculators | same |
| Frontend unit/component | Vitest + React Testing Library + jsdom | Guards, Sidebar per role, forms validation, QuestionCard interactions | `cd frontend && npm test` |
| Frontend API mocking | MSW (add in Phase 2) | Pages render with mocked API data, including empty and error states | same |
| E2E | Playwright (Phase 6) against a seeded test DB | PRD §12 acceptance criteria 1–17 | `npx playwright test` |

Rules:
- Tests never touch Atlas. The backend uses an in-memory Mongo (`tests/globalSetup.mjs`), and collections are wiped between tests.
- Don't switch the backend to Jest: the MongoDB driver's handshake fails inside Jest's VM sandbox ("Missing required sub-document 'driver'").
- `app.js` stays free of `listen()` / DB connection so Supertest can import it.
- Every new endpoint ships with at least: one success test, one 401 test, and one 403 or 400 test.
- Coverage target: 80% lines on `src/controllers` by the end of Phase 6 (`npm run test:coverage`).

### PRD §12 acceptance → test mapping
| # | Criterion | Test |
|---|---|---|
| 1 | Public pages render | RTL render tests + E2E smoke |
| 2–3 | Three roles, own dashboard and sidebar | `RequireRole.test`, `Sidebar.test`, E2E login per role |
| 4–6 | Left nav, collapse/drawer, links work | E2E at 1280px / 768px / 375px viewports |
| 7–8 | DSA/Interview search, filter, bookmark, complete | API tests + E2E |
| 9 | Learning progress updates | API test + E2E |
| 10 | Resume edit/preview/save/reopen/export | API test + E2E (print dialog stubbed) |
| 11 | Tracker status update | API test |
| 12 | Admin CRUD | API tests + E2E |
| 13 | Charts show computed data | dashboard aggregation tests |
| 14 | Persist after refresh | E2E reload assertions |
| 17 | No dead buttons | E2E link crawl per role |

---

## 8. Running locally

```bash
# Backend
cd Backend
cp .env.example .env        # fill MONGO_URI, JWT_SECRET
npm install
npm run dev                 # http://localhost:5000
npm test                    # in-memory Mongo, no Atlas needed

# Frontend
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
npm test
```

Demo accounts (after `npm run seed`, Phase 1): `student@demo.dev`, `user@demo.dev`, `admin@demo.dev` / `Demo@123`.

---

## 9. Risks / notes
- `Backend/.env` contains a live Mongo URI and JWT secret. It is now git-ignored; **rotate both** if this folder was ever shared or committed.
- `server.js` forces Google DNS (`dns.setServers`). This is a workaround for an SRV lookup issue on some networks; keep it, but don't copy it into tests.
- Keeping the JWT in localStorage is acceptable for this project scope, but it is open to XSS. Moving to an httpOnly cookie is a later hardening step.
