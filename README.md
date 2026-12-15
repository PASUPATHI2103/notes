# NoteNest

NoteNest is a full-stack personal notes management web application built with **React**, **TypeScript**, **Node.js**, **Express**, and **MongoDB**. It features account signup and login, **JWT authentication**, **bcrypt password hashing**, protected REST endpoints, and a responsive workspace dashboard for creating, viewing, editing, searching, pinning, and deleting user-scoped notes.

---

## Features

- **User Authentication & Security**
  - Account registration and sign-in with email/password validation.
  - Password hashing using `bcryptjs` (12 salt rounds; password hashes are never returned in API responses).
  - Stateless **HS256 JWT** tokens verified on every protected endpoint via `Authorization: Bearer <token>`.
  - Strict resource isolation: every note query and mutation scopes by the authenticated `userId`.
  - NoSQL operator-injection protection, escaped search regex, and XSS-safe React text rendering.
- **Notes Management**
  - Create, view (Read View), edit, and delete notes with inline confirmation.
  - Pin and unpin important notes to keep them anchored at the top of your workspace.
  - Organize notes across categories (`General`, `Work`, `Personal`, `Ideas`, `Archive`) and custom `#tags`.
  - Real-time search across note titles, body content, and tags (`/` shortcut to focus search).
  - Sort by Last Updated, Newest Created, or Title A–Z.
  - Switch between Split Editor view and Grid Overview, with Light and Dark themes.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express 4, TypeScript (`tsx` in dev, native Node 22 TypeScript execution in production)
- **Database**: MongoDB with Mongoose ODM (`MONGODB_URI` for MongoDB Atlas / self-hosted MongoDB; automatic local persisted `MongoMemoryServer` fallback when `MONGODB_URI` is unset)
- **Security**: `bcryptjs`, `jsonwebtoken`

---

## Architecture

```text
├── server.ts                  # Express server + Vite dev middleware / production SPA static host
├── server/
│   ├── app.ts                 # Express app, security headers, JSON limits, /api routing
│   ├── db.ts                  # MongoDB connection manager (MONGODB_URI or local fallback)
│   ├── config/auth.ts         # JWT signing/verification & bcrypt configuration
│   ├── middleware/auth.ts     # Bearer JWT verification middleware (requireAuth)
│   ├── models/
│   │   ├── User.ts            # Mongoose User schema & safe DTO
│   │   └── Note.ts            # Mongoose Note schema, indexes, & DTO
│   └── routes/
│       ├── auth.ts            # POST /api/auth/signup, POST /api/auth/login, GET /api/auth/me
│       └── notes.ts           # Protected CRUD, search, and pin endpoints (/api/notes/*)
├── src/
│   ├── App.tsx                # Workspace shell, in-memory auth session, state orchestration
│   ├── types.ts               # Shared frontend TypeScript definitions
│   ├── lib/
│   │   ├── api.ts             # Typed REST client sending Authorization: Bearer tokens
│   │   └── format.ts          # Timestamp, word count, excerpt, and avatar helpers
│   └── components/
│       ├── AuthScreen.tsx     # Split-panel Sign In / Create Account view
│       ├── Sidebar.tsx        # Library navigation, category counts, theme toggle, sign out
│       ├── NoteList.tsx       # Pinned & chronological list view with quick actions
│       ├── NoteGrid.tsx       # Multi-column overview grid
│       └── NoteEditor.tsx     # Distraction-free editor & read-only view
├── .env.example               # Environment variable template
└── package.json               # Scripts: dev, build, start, lint
```

---

## REST API Reference

### Health & Authentication

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns server and MongoDB connection status |
| `POST` | `/api/auth/signup` | Public | Registers a new user, hashes password with bcrypt, returns JWT + user |
| `POST` | `/api/auth/login` | Public | Verifies credentials, returns JWT + user |
| `GET` | `/api/auth/me` | Bearer JWT | Returns current user profile and note counts |

### Notes (Protected — Requires `Authorization: Bearer <token>`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/notes` | List authenticated user's notes (supports `q`, `pinned`, `category`, `sort`) |
| `GET` | `/api/notes/:id` | Fetch a single user-owned note |
| `POST` | `/api/notes` | Create a new note |
| `PATCH` / `PUT` | `/api/notes/:id` | Update title, content, category, tags, or pin status |
| `PATCH` | `/api/notes/:id/pin` | Toggle or set `isPinned` |
| `DELETE` | `/api/notes/:id` | Permanently delete a user-owned note |

---

## Setup & Deployment

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env` (or configure secrets in your hosting provider):

- `MONGODB_URI`: Connection string for your MongoDB Atlas cluster or MongoDB server (e.g., `mongodb+srv://<user>:<password>@cluster.mongodb.net/notenest`). When omitted in local development/preview, NoteNest automatically boots a local persisted MongoDB instance in `.data/mongo`.
- `JWT_SECRET`: Secret key used to sign and verify JWT tokens in production (recommended 32+ random bytes). If omitted, the server generates an ephemeral cryptographic key in memory on startup.
- `PORT`: Listening port (defaults to `3000`).

### 3. Local Development

```bash
npm run dev
```

Starts the Express API server with Vite HMR middleware on `http://localhost:3000`.

### 4. Production Build & Start

```bash
npm run build
NODE_ENV=production npm start
```

`npm run build` compiles the React client into `dist/`. `npm start` executes `node server.ts`, serving both the `/api/*` endpoints and the compiled frontend SPA from port `3000` (or `process.env.PORT`).
