# Career Guidance Portal: CareerPath (placementCollab)

A MERN-stack web app that helps students prepare for placements:
- **Practice:** DSA questions with a built-in code editor, timed aptitude tests, and interview prep.
- **Placements:** a resume builder, sample jobs and campus drives, and an application tracker that follows each selection round.
- **Other roles:** general users explore career resources, and admins manage all of the content and the hiring pipeline.

- **Backend:** Express 5, Mongoose 9, JWT auth, multer for avatar uploads
- **Frontend:** React 19, Vite 8, React Router 7, Tailwind CSS 3, Recharts, CodeMirror 6
- **Testing:** Vitest + Supertest (API), Vitest + Testing Library (UI), Playwright (end-to-end)

Related documents:

- [PLAN.md](PLAN.md): architecture decisions, data model and delivery phases
- [docs/API_CONTRACT.md](docs/API_CONTRACT.md): every endpoint and response shape (v1, plus the v2 and v3 additions)
- [Career_Guidance_Portal_PRD.md](Career_Guidance_Portal_PRD.md): the product requirements

> **Sample data:** all jobs and drives use **fictional companies**, and recruiter messages are marked "(sample)". Nothing is ever sent to a real employer.

---

## 1. Application workflow

### 1.1 Roles

| Role | How the account is created | What they can do |
|---|---|---|
| **Student** | Self-registration | Prepare (DSA with code editor, aptitude tests, interview prep, learning hub) and get placed (jobs & drives, application tracker, resume builder), with progress dashboards |
| **General user** | Self-registration | Browse jobs & drives, career resources and the learning hub; save bookmarks |
| **Admin** | The seed script, or another admin | Manage users and all content, **post jobs and move applicants through the hiring pipeline**, view analytics |

The role is stored on the user and carried inside the JWT. Nobody picks a role at login: the app reads it from the token and opens the matching dashboard.

### 1.2 Sign-in flow

```mermaid
flowchart TD
    A[Landing page /] --> B{Have an account?}
    B -- No --> C[Register: choose Student or General user]
    B -- Yes --> D[Login: email + password]
    C --> D
    D --> E[API returns a JWT + user<br/>saved in localStorage]
    E --> F{user.role}
    F -- student --> G[/student/dashboard]
    F -- user --> H[/user/dashboard]
    F -- admin --> I[/admin/dashboard]
    D -. account deactivated .-> X[403: login blocked]
```

- Protected routes check both the token and the role. If you open another role's URL, you are sent back to your own dashboard.
- "Forgot password" is a demo screen only: it shows a confirmation message but **no email is sent**.

### 1.3 Pages for each role

The sidebar is grouped into sections. The header has breadcrumbs, a **Ctrl/Cmd + K** page search, and a notifications bell that shows deadlines and recruiter updates.

**Student**

| Section | Page | Route |
|---|---|---|
| Overview | Dashboard: readiness score, weekly activity, upcoming deadlines, application updates, practice performance | `/student/dashboard` |
| | My Progress (charts) | `/student/progress` |
| Prepare | DSA Practice: topics and questions | `/student/dsa`, `/student/dsa/:slug` |
| | **Code workspace** for a question | `/student/dsa/:slug/:questionId` |
| | Aptitude Practice: timed tests, test runner and result review | `/student/practice`, `/student/practice/:slug`, `/student/practice/attempts/:id` |
| | Interview Prep and Mock interview | `/student/interview`, `/student/interview/mock` |
| | Learning Hub | `/student/learning`, `/student/learning/:slug` |
| Placements | **Jobs & Drives** (board and detail) | `/student/jobs`, `/student/jobs/:id` |
| | **My Applications** (board and list, detail drawer) | `/student/applications` |
| | Placement Prep resources | `/student/placement` |
| | Resume Builder | `/student/resume` |
| Account | My Profile, Settings | `/student/profile`, `/student/settings` |

**General user:**
- Dashboard (`/user/dashboard`).
- Jobs & Drives, browse and save only (`/user/jobs`, `/user/jobs/:id`).
- Career Resources (`/user/resources`).
- Learning Hub (`/user/learning`).
- Saved Resources (`/user/saved`).
- Profile and Settings.

**Admin:**
- Dashboard, with the application pipeline counts (`/admin/dashboard`).
- Analytics (`/admin/analytics`).
- Users and Students.
- Content management: DSA Questions, Interview Questions, **Practice Tests** (`/admin/practice`), Learning Paths, Placement Resources.
- **Jobs & Drives** (`/admin/jobs`).
- **Applications** (`/admin/applications`).
- Settings.

### 1.4 Job application workflow

The application status is **driven by actions**. A student can never set "Shortlisted", "Interview" or "Selected" on their own: those come from the admin who posted the job (the recruiter).

```mermaid
stateDiagram-v2
    [*] --> Saved: Student saves a job
    [*] --> Applied: Student applies (drive must be open)
    Saved --> Applied: Student applies
    Applied --> Shortlisted: Recruiter shortlists
    Applied --> Rejected: Recruiter rejects
    Shortlisted --> Interview: Recruiter schedules round N
    Shortlisted --> Rejected
    Interview --> Interview: Recruiter moves to next round
    Interview --> Selected: Recruiter selects (offer)
    Interview --> Rejected
    Applied --> Withdrawn: Student withdraws
    Shortlisted --> Withdrawn
    Interview --> Withdrawn
    Selected --> [*]
    Rejected --> [*]
    Withdrawn --> [*]
```

| Who | Actions |
|---|---|
| **Student** | **Save**, **Apply** (only before the deadline), **Withdraw**, and **Remove** (only while Saved or Withdrawn). Private notes on each application. |
| **Recruiter (admin)** | Shortlist or reject, schedule an interview round (rounds come from the job's selection process), select or reject, and attach a message to the student. The status form only offers valid moves from the current status. It can move back one step to fix a mistake. |

What the student sees:
- **Selection progress stepper:** built from the job's rounds, with a "You are here" marker.
- **Timeline:** every change is labelled **You** or **Recruiter**, and recruiter messages appear inline.
- **Next steps card:** changes with the stage. For example:
  - Saved and closing soon: "Apply before it closes."
  - Applied or Shortlisted: prepare for the first round, with a link to practice tests or DSA depending on what the round is.
  - At an interview round: prepare for that round, and what comes after it.
  - Selected: offer guidance.
  - Rejected: encouragement and other open drives.
- **Notifications:** recruiter updates appear in the bell (with an unread count), in the dashboard's "Application updates" card, and as dashboard next steps.

### 1.5 DSA code workspace

Each DSA question opens a split screen: the problem on the left (description, tags, LeetCode link, solution toggle, progress) and a code editor on the right.

- **Languages:** JavaScript, Python, Java and C++, each with a starter template.
- **Drafts** are saved to your account (one per question per language). They save automatically and with **Ctrl/Cmd + S**. The first saved code marks the question as *Attempted*.
- **Run (JavaScript only)** with **Ctrl/Cmd + Enter**. Code runs in an isolated Web Worker in your browser, and network APIs are disabled. You get console output, errors with line numbers, the return value, and a **3-second time limit**.
- Python, Java and C++ are saved but not run in the browser.
- Code is **not graded** against hidden tests. That would need a separate code-execution service.

### 1.6 Aptitude practice tests

There are 9 timed multiple-choice sets of 10 questions each, covering aptitude, reasoning, verbal and technical.
- **Test screen:** a countdown timer (it submits automatically when time runs out), a question grid, and "mark for review".
- **Scoring:** answers are graded on the server. The browser never receives the answer key before you submit.
- **Results:** a score ring and a per-question review with explanations.

### 1.7 How a request moves through the system

```mermaid
sequenceDiagram
    participant UI as React (Vite :5173)
    participant API as Express API (:5000/api)
    participant DB as MongoDB
    UI->>API: request with Authorization: Bearer <JWT>
    API->>API: auth middleware checks the token, then the role guard
    API->>DB: Mongoose query
    DB-->>API: documents
    API->>DB: log an Activity entry (for progress / application actions)
    API-->>UI: { success, data, meta? }
```

- **Errors** come back as `{ success: false, message, errors? }`, where `errors` maps a field name to its message.
- If the database can't be reached, the API answers **503 "Database is temporarily unreachable"** and keeps retrying the connection in the background. It never shows raw driver or SSL errors.
- **Activity log:** student actions (solving a question, finishing a test, saving a resume, and so on) and recruiter status changes are recorded as `Activity` entries. These feed the dashboards, charts and the readiness score.
- **Readiness score:** DSA 35%, interview 25%, resume 20%, learning 20%.

---

## 2. Project structure

```
full-stack-mits/
├── Backend/
│   ├── server.js              # entry: loads .env, starts Express, connects to MongoDB (with retry)
│   ├── src/
│   │   ├── app.js             # middleware + route mounting
│   │   ├── config/            # DB connection
│   │   ├── controllers/       # request handlers
│   │   ├── middleware/        # auth, role guard, validation, errors, uploads
│   │   ├── models/            # 20 Mongoose models (incl. Job, PracticeSet, CodeDraft, ...)
│   │   ├── routes/            # /api/auth, /profile, /dsa, /interview, /bookmarks, /resumes,
│   │   │                      # /placement, /jobs, /practice, /learning, /dashboard, /admin, /uploads
│   │   ├── seeders/           # seed.js (idempotent) + data/ (dsa, interview, learning, placement, jobs, practice)
│   │   └── utils/             # incl. applicationWorkflow.js (status transition rules)
│   ├── tests/                 # Vitest + Supertest (in-memory MongoDB)
│   └── uploads/               # avatar files (created at runtime, git-ignored)
├── frontend/
│   ├── src/
│   │   ├── pages/{public,student,user,admin,shared}/
│   │   ├── layouts/           # AppShell (sidebar + header), PublicLayout
│   │   ├── components/        # shared UI, shell/, jobs/, applications/, admin/, dsa/
│   │   ├── services/          # axios API calls, one file per area
│   │   ├── utils/             # nextSteps.js, applicationWorkflow.js, jsRunner.js, ...
│   │   ├── context/           # AuthContext
│   │   └── config/navConfig.js  # grouped sidebar menu for each role
│   └── e2e/                   # Playwright specs
├── docs/API_CONTRACT.md
└── PLAN.md
```

---

## 3. Running the application locally

### 3.1 Prerequisites

- **Node.js 20.19+ or 22.12+.** Vite 8 requires one of these versions. The project was developed on Node 24.
- **npm**, which comes with Node.
- **MongoDB:** a MongoDB Atlas connection string, or a local `mongod` (for example `mongodb://127.0.0.1:27017/career-portal`). For Atlas, your current IP address must be on the cluster's **Network Access** list (see Troubleshooting).

### 3.2 Install dependencies

```bash
cd Backend
npm install

cd ../frontend
npm install
```

### 3.3 Configure environment variables

**Backend:** copy `Backend/.env.example` to `Backend/.env` and fill in the values:

| Variable | Example | Purpose |
|---|---|---|
| `MONGO_URI` | `mongodb+srv://<user>:<password>@<cluster>/career-portal` | Database connection |
| `PORT` | `5000` | API port |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin, which is the frontend URL |
| `JWT_SECRET` | a long random string | Signs the login tokens |

**Frontend:** optional. Copy `frontend/.env.example` to `frontend/.env` only if the API is not at the default address:

| Variable | Default |
|---|---|
| `VITE_API_BASE_URL` | `http://localhost:5000/api` |

> Never commit `.env` files, or archives that contain them. `.env` and `*.zip` are listed in `.gitignore`.

### 3.4 Seed the database

```bash
cd Backend
npm run seed
```

This creates:
- the three demo accounts and 12 sample users;
- 14 DSA topics (58 questions), 11 interview categories, 7 learning paths and 18 placement resources;
- **17 sample jobs** at fictional companies (14 open, 3 closed);
- **9 practice tests** of 10 questions each;
- sample applications across every pipeline stage, with recruiter messages, so the tracker and the admin pipeline aren't empty.

It is **idempotent**: it upserts and never deletes, so you can safely run it again. It also migrates older data, such as database indexes and timeline fields, to the current format.

### 3.5 Start both servers

Use two terminals:

```bash
# Terminal 1: API on http://localhost:5000
cd Backend
npm run dev        # nodemon, restarts on changes (use `npm start` without auto-reload)

# Terminal 2: UI on http://localhost:5173
cd frontend
npm run dev
```

Open **http://localhost:5173**.

### 3.6 Demo accounts

All three use the password `Demo@123`.

| Role | Email | Try this |
|---|---|---|
| Student | `student@demo.dev` | **My Applications**: one application at each stage. Open the **Northwind Systems** job to see an interview round with recruiter messages. Then open any DSA question and press **Solve**. |
| General user | `user@demo.dev` | Browse **Jobs & Drives** and save some to **Saved Resources** |
| Admin | `admin@demo.dev` | **Applications**: pick an applicant and choose **Update status**. Log in as the student to see the change. |

### 3.7 Production build

```bash
cd frontend
npm run build      # outputs to frontend/dist
npm run preview    # serves the build locally to check it
```

Serve `frontend/dist` from any static host. Set `VITE_API_BASE_URL` to the deployed API before building, and set `CLIENT_URL` on the API to the deployed frontend URL.

---

## 4. Testing

| Suite | Command | Needs running servers? | Current count |
|---|---|---|---|
| Backend API | `cd Backend && npm test` | No (in-memory MongoDB, your real data is never touched) | 326 tests |
| Backend coverage | `cd Backend && npm run test:coverage` | No | |
| Frontend unit | `cd frontend && npm test` | No (Vitest + jsdom) | 190 tests |
| End-to-end | `cd frontend && npm run test:e2e` | **Yes** (both servers) | 63 tests: desktop, tablet and mobile |

**Before the first e2e run**, install the browser:

```bash
cd frontend
npx playwright install chromium
```

How the e2e suite works:

- It runs against the **live** API and database: it checks that both servers are up, then runs serially in one worker.
- Any records it creates are named with an e2e prefix, or use throwaway accounts. They are deleted in the global teardown.
- Reports:
  - HTML: `frontend/e2e-report/`. Open it with `npx playwright show-report e2e-report`.
  - JSON: `frontend/e2e-results/`.

Notes:
- The backend uses **Vitest, not Jest** on purpose. The MongoDB driver's handshake fails inside Jest's VM sandbox.
- **On Windows**, run Vitest from a path with an upper-case drive letter (`C:\...`). With `c:\...`, Vitest can load two copies of itself, and every suite fails with "Vitest failed to find the runner".

---

## 5. Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| Login shows **"Database is temporarily unreachable"**, or the API log shows `SSL alert number 80` / *"IP that isn't whitelisted"* | Atlas is rejecting your IP address, usually after a network or VPN change. In Atlas, go to **Security → Network Access → Add IP Address → Add Current IP Address**. The API reconnects by itself within about 15 seconds, so no restart is needed. |
| `server error ... querySrv` / cannot connect | Check `MONGO_URI` (cluster host, user, password). |
| The UI loads but every request fails, with CORS errors | `CLIENT_URL` in `Backend/.env` must exactly match the URL the UI is served from. |
| `localhost:5173` shows a different app, or no routes | Another process (for example a Docker container) is bound to `127.0.0.1:5173`. Stop it, or start Vite on another port and update `CLIENT_URL` to match. |
| Login works, then you are bounced back to login | `JWT_SECRET` changed while you were logged in. Log out, or clear localStorage. |
| Demo login fails, or jobs/practice pages are empty | Run `npm run seed` in `Backend/`. |
| Every unit test fails with "Vitest failed to find the runner" (Windows) | Run the tests from `C:\...` rather than `c:\...` (see Testing). |
| The e2e run says "Server not reachable" | Start both servers first. The suite never starts them itself. |
| Port already in use | Change `PORT` in `Backend/.env` (and update `VITE_API_BASE_URL` to match), or stop the other process. |
| Avatar images don't load | They are served from the API origin at `/uploads/...`. Check that the backend is running. |
