# Career Guidance Portal (placementCollab)

A MERN-stack web app that helps students prepare for placements and helps general users explore career resources. Admins manage all of the content.

- **Backend:** Express 5, Mongoose 9, JWT auth, multer for avatar uploads
- **Frontend:** React 19, Vite 8, React Router 7, Tailwind CSS 3, Recharts
- **Testing:** Vitest + Supertest (API), Vitest + Testing Library (UI), Playwright (end-to-end)

Related documents:

- [PLAN.md](PLAN.md): architecture decisions, data model and delivery phases
- [docs/API_CONTRACT.md](docs/API_CONTRACT.md): every endpoint and response shape
- [Career_Guidance_Portal_PRD.md](Career_Guidance_Portal_PRD.md): the product requirements

---

## 1. Application workflow

### 1.1 Roles

| Role | How the account is created | What they can do |
|---|---|---|
| **Student** | Self-registration | DSA practice, interview prep, mock interview, resume builder, placement tracker, learning hub, progress dashboard |
| **General user** | Self-registration | Career resources, learning hub, saved resources, profile |
| **Admin** | The seed script, or another admin | Manage users, students and all content (DSA, interview, placement, learning), plus analytics |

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

### 1.3 What each role sees

```mermaid
flowchart LR
    subgraph Student
      S1[Dashboard<br/>readiness score + weekly chart] --> S2[DSA Preparation<br/>topics → questions → mark solved]
      S1 --> S3[Interview Preparation<br/>categories → Q&A → mock interview]
      S1 --> S4[Resume Builder<br/>templates, live preview, draft autosave]
      S1 --> S5[Placement Preparation<br/>save company → track status + notes]
      S1 --> S6[Learning Hub<br/>paths → topics → mark complete]
      S1 --> S7[My Progress]
    end
    subgraph General user
      U1[Dashboard] --> U2[Career Resources]
      U1 --> U3[Learning Hub]
      U1 --> U4[Saved Resources / bookmarks]
    end
    subgraph Admin
      A1[Overview] --> A2[User & Student management]
      A1 --> A3[DSA / Interview / Placement / Learning CRUD]
      A1 --> A4[Analytics]
    end
```

Every role also gets **My Profile** (with avatar upload) and **Settings**.

### 1.4 How a request moves through the system

```mermaid
sequenceDiagram
    participant UI as React (Vite :5173)
    participant API as Express API (:5000/api)
    participant DB as MongoDB
    UI->>API: request with Authorization: Bearer <JWT>
    API->>API: auth middleware checks the token, then the role guard
    API->>DB: Mongoose query
    DB-->>API: documents
    API->>DB: log an Activity entry (for progress actions)
    API-->>UI: { success, data, meta? }
```

- **Errors** come back as `{ success: false, message, errors? }`, where `errors` maps a field name to its message.
- **Activity log:** student actions (solving a question, completing a topic, saving a resume, and so on) are recorded as `Activity` entries. These feed the dashboard charts, the recent-activity list and the readiness score.
- **Readiness score:** DSA 35%, interview 25%, resume 20%, learning 20%.

---

## 2. Project structure

```
full-stack-mits/
├── Backend/
│   ├── server.js              # entry: loads .env, connects to MongoDB, starts Express
│   ├── src/
│   │   ├── app.js             # middleware + route mounting
│   │   ├── config/            # DB connection
│   │   ├── controllers/       # request handlers
│   │   ├── middleware/        # auth, role guard, validation, errors, uploads
│   │   ├── models/            # 16 Mongoose models
│   │   ├── routes/            # /api/auth, /profile, /dsa, /interview, /bookmarks,
│   │   │                      # /resumes, /placement, /learning, /dashboard, /admin, /uploads
│   │   ├── seeders/           # seed.js (idempotent) + data/
│   │   └── utils/
│   ├── tests/                 # Vitest + Supertest (in-memory MongoDB)
│   └── uploads/               # avatar files (created at runtime, git-ignored)
├── frontend/
│   ├── src/
│   │   ├── pages/{public,student,user,admin,shared}/
│   │   ├── layouts/           # AppShell (sidebar + header), PublicLayout
│   │   ├── components/        # shared UI
│   │   ├── services/          # axios API calls, one file per area
│   │   ├── context/           # AuthContext
│   │   └── config/navConfig.js  # sidebar menu for each role
│   └── e2e/                   # Playwright specs
├── docs/API_CONTRACT.md
└── PLAN.md
```

---

## 3. Running the application locally

### 3.1 Prerequisites

- **Node.js 20.19+ or 22.12+.** Vite 8 requires one of these versions. The project was developed on Node 24.
- **npm**, which comes with Node.
- **MongoDB:** a MongoDB Atlas connection string, or a local `mongod` (for example `mongodb://127.0.0.1:27017/career-portal`).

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

> Never commit `.env` files. They are already listed in `.gitignore`.

### 3.4 Seed the database

```bash
cd Backend
npm run seed
```

- This creates the three demo accounts and the starter content: DSA topics and questions, interview categories, placement resources and learning paths.
- It is **idempotent**: it upserts and never deletes, so you can safely run it again.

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

| Role | Email |
|---|---|
| Student | `student@demo.dev` |
| General user | `user@demo.dev` |
| Admin | `admin@demo.dev` |

### 3.7 Production build

```bash
cd frontend
npm run build      # outputs to frontend/dist
npm run preview    # serves the build locally to check it
```

Serve `frontend/dist` from any static host. Set `VITE_API_BASE_URL` to the deployed API before building, and set `CLIENT_URL` on the API to the deployed frontend URL.

---

## 4. Testing

| Suite | Command | Needs running servers? | Notes |
|---|---|---|---|
| Backend API | `cd Backend && npm test` | No | Uses a throwaway in-memory MongoDB, so your real data is never touched |
| Backend coverage | `cd Backend && npm run test:coverage` | No | |
| Frontend unit | `cd frontend && npm test` | No | Vitest + jsdom |
| End-to-end | `cd frontend && npm run test:e2e` | **Yes** (both servers) | Playwright: desktop, tablet and mobile viewports |

**Before the first e2e run**, install the browser:

```bash
cd frontend
npx playwright install chromium
```

How the e2e suite works:

- It runs against the **live** API and database: it checks that both servers are up, then runs serially in one worker.
- Any records it creates are named with an e2e prefix and are deleted in the global teardown.
- Reports:
  - HTML: `frontend/e2e-report/`. Open it with `npx playwright show-report e2e-report`.
  - JSON: `frontend/e2e-results/`.

> The backend uses **Vitest, not Jest** on purpose. The MongoDB driver's handshake fails inside Jest's VM sandbox.

---

## 5. Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| `server error ... querySrv` / cannot connect | Check `MONGO_URI`. For Atlas, allow your IP address under **Network Access**. |
| The UI loads but every request fails, with CORS errors | `CLIENT_URL` in `Backend/.env` must exactly match the URL the UI is served from. |
| Login works, then you are bounced back to login | `JWT_SECRET` changed while you were logged in. Log out, or clear localStorage. |
| Demo login fails | Run `npm run seed` in `Backend/`. |
| The e2e run says "Server not reachable" | Start both servers first. The suite never starts them itself. |
| Port already in use | Change `PORT` in `Backend/.env` (and update `VITE_API_BASE_URL` to match), or stop the other process. |
| Avatar images don't load | They are served from the API origin at `/uploads/...`. Check that the backend is running. |
