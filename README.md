# node-notes-api

A notes app. One small API and one React Native client that runs on web, Android, and iOS.

Live web app: https://notes.hkdailyplaces.win
API: https://notes.hkdailyplaces.win/api/

## What it does

- List notes, newest first.
- Add a note (text, up to 500 characters).
- Delete a note, with a confirm step.
- `GET /api/hello` returns a hello message. It works even when the database is not set up.

## API

| Method | Path | What it does |
| --- | --- | --- |
| GET | /api/hello | Returns `{"message": "Hello, World! [node]"}`. Accepts `?name=`. |
| GET | /api/notes | Lists all notes, newest first. |
| GET | /api/notes/:id | Returns one note, or 404. |
| POST | /api/notes | Creates a note. Body: `{"text": "..."}`. Returns 201. |
| DELETE | /api/notes/:id | Deletes a note, or 404. |

## Tech stack

Backend (`server.js`):

- Node.js 18+ (the Docker image uses node:20-alpine), Express 4, `pg` 8.
- Postgres on Neon. All queries use parameters (`$1`), so no SQL is built from strings.
- The `notes` table is created on startup if it does not exist (`CREATE TABLE IF NOT EXISTS`, see `schema.sql`).

Mobile (`mobile/`):

- React Native 0.88.1, Expo SDK 58, React 19.3.0.
- One codebase for web, Android, and iOS. Web uses react-native-web.
- Talks to the API at `https://notes.hkdailyplaces.win` (see `API_BASE` in `mobile/App.js`).

## How it runs

```mermaid
flowchart LR
    User([User]) --> Web[Web app<br/>notes.hkdailyplaces.win]
    User --> Go[Expo Go<br/>exp://notes.hkdailyplaces.win]
    Web --> Nginx[nginx + Let's Encrypt TLS]
    Go --> Nginx
    Nginx --> Metro[Metro :8082<br/>Expo dev server]
    Nginx --> API[node-notes-api :3000<br/>Express, Docker]
    API --> DB[(Neon Postgres<br/>notes table)]
```

Full system design diagram: https://app.eraser.io/workspace/V8w1TpfCjr6ScyJlWrwC

- The API runs as a Docker container on a hands-on AWS EC2 instance (port 3000).
- Metro runs as a systemd service on the same instance (port 8082). It serves the web app and the bundle for Expo Go.
- nginx is the reverse proxy, with Let's Encrypt TLS.
- An EAS project (@kwokkc721/notes-app) exists for development builds. Those builds are for testing only, not for distribution.

## Run it locally

Backend:

```bash
npm install
DATABASE_URL=<postgres connection string> npm start
```

Listens on port 3000 by default (`PORT` to change it). Without `DATABASE_URL`, `/api/hello` still works and `/api/notes` returns 503.

Mobile:

```bash
cd mobile
npm install
npm start
```

Then press `w` for web, or scan the QR code with Expo Go (phone and computer on the same Wi-Fi). `npm run web`, `npm run android`, and `npm run ios` do the same for one platform.

## Limits

- There is no login. Anyone who can reach the API can read and delete notes. This is a learning project, not a product.
