# Index

A modern, responsive TypeScript web application with PostgreSQL, server-side session authentication, and a component-based UI.

The app has two screens:

- **Login** (`/login`) — public
- **Main** (`/main`) — authenticated, with independent **News** and **Chat API** tabs

## Requirements

- Node.js 20 or later
- PostgreSQL 14 or later

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a database and environment file:

```bash
cp .env.example .env
```

Set the values in `.env`:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/index
SESSION_SECRET=change-this-secret
PORT=3000
NODE_ENV=development
```

Never commit `.env`. Database credentials and the session secret must come from environment variables.

Optional Update News settings:

```env
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4.1-mini
NEWS_UPDATE_MAX_ARTICLES=10
```

3. Run migrations:

```bash
npm run migrate
```

This creates the `users` table, the server-side `session` table, the `news` table, and the `news_sources` table. Migrations create schema only. They do not insert application records.

## Run

Development (API on port 3000, Vite UI on port 5173):

```bash
npm run dev
```

Open [http://localhost:5173/login](http://localhost:5173/login).

Production build:

```bash
npm run build
NODE_ENV=production npm start
```

The production server serves the built client and protects `/main`.

## Optional: PostgreSQL with Docker

```bash
docker compose up -d
```

Then set:

```env
DATABASE_URL=postgresql://index:index@localhost:5432/index
```

## Project structure

```text
src/
├── server/          REST API, sessions, middleware, database
├── client/          React UI
│   ├── pages/       Login and Main screens
│   ├── components/  Header and Tabs
│   ├── features/    News and Chat API modules
│   └── lib/         Browser API client
└── shared/          Shared TypeScript types
migrations/          SQL migrations
```

Architecture:

```text
UI → API → authentication middleware → services → repositories → PostgreSQL
```

## API

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | No | Create an authenticated server session |
| `POST` | `/api/auth/logout` | Yes | Destroy the session |
| `GET` | `/api/auth/me` | No | Return session user info, or `{ authenticated: false }` |
| `GET` | `/api/news` | Yes | List news articles, newest first |
| `POST` | `/api/news` | Yes | Create a news article |
| `DELETE` | `/api/news/:id` | Yes | Delete a news article |
| `POST` | `/api/news/update` | Yes | Fetch sources, classify with OpenAI, save relevant news |
| `GET` | `/api/chat` | Yes | Chat API placeholder |

`GET /api/auth/me` is intentionally callable without a session so the UI can check authentication state. It never returns a password or password hash.

Protected pages:

- `GET /main`

Public pages:

- `GET /login`

## Security

- Passwords are hashed with bcrypt (never stored in plain text)
- Sessions are stored in PostgreSQL
- Session cookies are `httpOnly`, `sameSite=lax`, and `secure` in production
- SQL uses parameterized queries
- Authentication always uses the server session, not client-supplied user data
