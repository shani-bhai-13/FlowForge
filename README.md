# FlowForge — Full-stack Project Management Workspace

FlowForge is a portfolio-ready project management app built with React 19, Vite, Tailwind CSS 4, Zustand, React Router, Node.js, Express, MongoDB/Mongoose, Zod validation and JWT authentication.

## What is included

- Responsive workspace UI with dashboard, tasks, task details, projects, Kanban board, calendar, activity history and settings.
- Task quick views for all, due in the next seven days, overdue, and completed items; combines with search, status, priority, project filters and sorting.
- Bulk task selection supports status and priority updates, with confirmation before bulk deletion.
- Comfortable/compact task-list density toggle and CSV export for the currently filtered result set.
- Register/sign-in screen with password hashing, validation, password visibility toggle and API status feedback.
- Account-scoped workspace persistence in MongoDB.
- Debounced workspace autosave, visible save status and manual retry after sync failures. Writes are serialized to reduce stale overlapping snapshots.
- Backend validation for auth and workspace payloads, collection limits, duplicate IDs, task/project references and date values.
- Helmet headers, CORS origin allowlist, authentication and global rate limits, JWT issuer/audience/algorithm checks, and bounded JSON payloads.
- Validated JSON workspace backup export/import with collection limits, duplicate-ID checks, project-reference checks and a confirmation before replacing current data.
- Unit tests, lint/check scripts, CI workflow, environment examples and deployment notes.
- API request timeouts, private-response cache controls, and stricter validation for duplicate comment/activity IDs.

> **Honest status:** this is a strong portfolio starter, not a certified production SaaS. Real MongoDB integration, browser end-to-end testing, deployment, load testing and an independent security review still need to be completed in your environment.

## Requirements

- Node.js 22 LTS recommended (use a current supported release compatible with Vite 8)
- npm
- MongoDB locally or a MongoDB Atlas database

## Run locally

### 1. Configure the API

Open a terminal in the project folder:

```bash
cd server
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp` if needed.

Set these values in `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://YOUR_DB_USER:YOUR_DB_PASSWORD@YOUR_CLUSTER.mongodb.net/flowforge?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters-long
CLIENT_ORIGIN=http://localhost:5173
```

Generate a strong secret rather than using the example value. Keep `.env` private and never commit it. Start MongoDB or configure the Atlas connection string first.

Install and start the API:

```bash
npm install
npm run dev
```

The API should report that MongoDB connected and listen on `http://localhost:5000`. Check `http://localhost:5000/api/health` in your browser. The health endpoint returns HTTP 503 while MongoDB is disconnected, so it acts as a readiness check rather than only proving that Express is running.

### 2. Start the frontend

Open a **second** terminal in the project root (the folder containing the root `package.json`):

```bash
npm install
npm run dev
```

Open the Vite URL printed in the terminal, normally `http://localhost:5173`, and create an account. Tasks and projects are saved to the authenticated account's MongoDB workspace.

The root `.env.example` contains `VITE_API_URL=http://localhost:5000/api`. To override the API URL, copy it to `.env` in the project root and edit the value. Any variable prefixed with `VITE_` is public in the browser; **never put server secrets there**.

## Scripts

Run from the project root unless specified otherwise:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite frontend |
| `npm run build` | Create the production frontend build in `dist/` |
| `npm run preview` | Preview the production frontend build |
| `npm run lint` | Run Oxlint on the frontend |
| `npm test` | Run frontend utility tests |
| `npm run server:install` | Install API dependencies |
| `npm run server:dev` | Start the API in watch mode |
| `npm run server:test` | Run API validation and HTTP smoke tests (install server dependencies first) |
| `npm run server:lint` | Syntax-check backend JavaScript files |
| `npm run test:all` | Run frontend and backend tests |
| `npm run verify` | Run lint, tests, backend syntax checks and frontend build |

## API overview

| Method | Endpoint | Purpose | Authentication |
|---|---|---|---|
| GET | `/api/health` | API health response | No |
| POST | `/api/auth/register` | Create account | No |
| POST | `/api/auth/login` | Sign in | No |
| GET | `/api/auth/me` | Current account | Bearer token |
| GET | `/api/workspace` | Read the signed-in user's workspace | Bearer token |
| PUT | `/api/workspace` | Validate and save a workspace snapshot | Bearer token |

## Troubleshooting

- **Cannot reach API:** make sure the backend is running, MongoDB is reachable, and `VITE_API_URL` ends with `/api`. Requests time out after 15 seconds with a clear message if the API does not respond.
- **JWT_SECRET error:** replace the example value in `server/.env` with a random string of at least 32 characters.
- **CORS error:** set `CLIENT_ORIGIN` to the exact frontend origin, including the correct scheme and port. Multiple origins can be comma-separated.
- **MongoDB connection error:** verify `MONGODB_URI`, database network access, credentials and Atlas IP access rules.
- **Port already in use:** change `PORT` in `server/.env` and update `VITE_API_URL` accordingly.
- **Changes not saved:** look at the save status in the app, check the API terminal and retry after restoring the connection.

## Architecture

- `src/` — React app, UI, routes, pages and Zustand workspace state.
- `src/features/auth/` — auth screen and API client.
- `src/store/workspaceStore.js` — task/project/activity actions and local persisted state.
- `server/src/models/` — Mongoose User and Workspace models.
- `server/src/routes/` — auth and workspace APIs.
- `server/src/utils/validation.js` — shared backend payload schemas.
- `tests/` and `server/tests/` — unit and validation tests.

## Production considerations

Before a public launch, add integration tests against a disposable MongoDB database, browser E2E tests, a session revocation/refresh strategy, concurrency/version handling for simultaneous tabs/devices, backups, monitoring, TLS, deployment-specific CORS settings and an independent security review. Workspace JSON backups can be exported and imported from Settings. Imports are limited to 5 MB and validated before replacing the current workspace. The browser stores a short-lived bearer token in localStorage; higher-risk deployments should consider secure HttpOnly cookies with an appropriate CSRF strategy. Workspace sync is snapshot-based and is not real-time collaborative editing.

## License

MIT — see `LICENSE`.

### Graceful shutdown

The API handles `SIGINT` and `SIGTERM` by stopping the HTTP listener before disconnecting from MongoDB. This reduces the chance of interrupting in-flight requests during local shutdowns and container/platform restarts. Shutdown is bounded by a 10-second timeout; if active connections prevent closure, the process exits with a failure code so the host can restart or report it.


## Focus Mode

Use the Focus Mode page for Pomodoro sessions (25-minute focus, 5-minute break, 15-minute long break), track completed sessions locally, and optionally link a session to a task.

### Productivity shortcuts and exports

- `Ctrl/Cmd + K`: search tasks and projects.
- `N`: open the new-task form when not typing in an input.
- `Ctrl/Cmd + Shift + F`: open Focus mode.
- `?`: open the keyboard-shortcuts guide.
- On **My Tasks**, use **Export CSV** to download the currently filtered task list for spreadsheet analysis.

The keyboard guide is available from the keyboard icon in the topbar. CSV export is generated locally in the browser and does not require a server request.

### Smarter task search and faster exports

- Task search now checks the linked project name, assignee, status, priority, due date and labels in addition to title and description. Matching is case-insensitive and ignores surrounding whitespace.
- Task filtering builds a project-name lookup once per filter pass, rather than scanning the full project list for each task.
- CSV export uses a prebuilt project lookup map, avoiding repeated project scans when exporting large task lists.
- Regression tests cover metadata search, empty/malformed search inputs and project lookup behavior in CSV exports.
