# ScopeSync

**A product of [Buildstead Studio](https://buildsteadstudio.com).**

Agency and project scope CRM for modern agencies, design studios, and engineering teams to manage client relationships, sync scopes, handle client approvals, record attendance, and organize deliverables — free to use for now.

## Project Structure

- `server/`: Node.js + Fastify + Prisma (Backend)
- `web/`: Next.js (Web App)
- `docker-compose.yml`: Database configuration

## Setup Instructions

### Prerequisites

- Node.js (v18+)
- Postgres (Local or via Docker)

### 1. Database Setup

The project is designed to run with Docker. Can be started with:
```bash
docker compose up -d
```
*Note: If Docker is unavailable, provide a running Postgres instance and update `server/.env` with the correct `DATABASE_URL`.*

### 2. Backend Setup

```bash
cd server
npm install
# Copy environment template and fill in values
cp .env.example .env
# Initialize Database Schema (Requires running Postgres)
npx prisma migrate dev --name init
# Generate Prisma Client
npx prisma generate
# Start Server
npm run dev
```

### 3. Web Setup (Next.js)

```bash
cd web
npm install
# Copy environment template and fill in values
cp .env.example .env.local
npm run dev
```

### 4. Google Login Setup (Buildstead Studio)

1. In [Google Cloud Console](https://console.cloud.google.com/), configure the OAuth Consent Screen:
   - App name: **ScopeSync by Buildstead Studio**
   - Support & developer contact email: `buildsteadstudio@gmail.com`
   - Home page: `https://scopesync.buildsteadstudio.com`
   - Privacy Policy: `https://scopesync.buildsteadstudio.com/privacy`
   - Terms of Service: `https://scopesync.buildsteadstudio.com/terms`
   - Authorized domains: `buildsteadstudio.com`
2. Create an **OAuth 2.0 Client ID** of type **Web application**.
3. Add your Authorized JavaScript origins:
   - `http://localhost:3000`
   - `https://scopesync.buildsteadstudio.com`
4. Set the same Client ID in both environments:
   - `server/.env` (and Vercel `server` service): `GOOGLE_CLIENT_ID`
   - `web/.env.local` (and Vercel `web` service): `NEXT_PUBLIC_GOOGLE_CLIENT_ID`

### 5. Resend Email API Setup

1. Create an API key in [Resend](https://resend.com) and verify `mail.scopesync.buildsteadstudio.com` (or `buildsteadstudio.com`).
2. Configure `server/.env` (and Vercel `server` service):
   - `RESEND_API_KEY="re_..."`
   - `RESEND_FROM="ScopeSync by Buildstead Studio <noreply@mail.scopesync.buildsteadstudio.com>"`
   - `RESEND_REPLY_TO="buildsteadstudio@gmail.com"`
3. Run `npm run test:resend -w server` from the repository root to send a test to Resend's simulated delivery address. Check the message ID in the Resend dashboard. Acceptance does not confirm inbox delivery.
4. Restart the API after changing the environment. ScopeSync uses Resend exclusively and reports failed submissions without retrying over SMTP.

## Create projects from Team chat

Paste the contents of [ScopeSync-roadmap.txt](ScopeSync-roadmap.txt) into Team chat, or use a short brief like this one.

```text
/project Cafe website
Client email: contact@example.com
- Design the homepage
- Check the mobile menu
```

Press Enter or select Preview. Use Shift+Enter for line breaks. Edit the brief and review the workspace preview before selecting Create project. The client email is optional. Each remaining line becomes a to-do task. A project can start with up to 100 tasks, with 200 characters per title.

You can also use Project from text or choose Create project under an existing message. The project is visible to workspace members even when the original message was private. Creating it sends no chat message or client email.

## Local checks

From the repository root, run `npm test` to type-check the server and web app and run the offline security tests.

For the public page and signup tests, start `npm run dev` and run the following in a second PowerShell window with Google Chrome installed.

```powershell
$env:PLAYWRIGHT_CHANNEL = "chrome"
npm run test:e2e
```

With Playwright's bundled Chromium installed, omit the channel setting. Set `PLAYWRIGHT_BASE_URL` if the web app uses a different address from `http://127.0.0.1:3000`.

## Features Implemented

- **Authentication**: JWT email/password auth, Google Sign-In (`POST /auth/google`), and Resend-powered OTP emails (`POST /auth/send-otp`).
- **Project Management**: Create and list projects.
- **Deliverables**: Deliverable versioning and client approval workflow.
- **Client Access**: Token-based access for clients (no login required).
