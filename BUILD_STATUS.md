# Build status

Updated 2026-11-28. The workspace was initially empty except for `outputs/` and `work/`: no Git repository, code, README, environment configuration, Docker setup, or database schema. No official Scaler × Wispr Docker starter was present or identified from the event page/search. The app below is a new foundation, not a replacement of an existing template.

## Current architecture

- **Frontend:** React, Vite 8, TypeScript, Tailwind CSS, responsive owner feed and public service enquiry, PWA manifest/service worker/offline page.
- **Backend:** FastAPI + Pydantic + SQLAlchemy REST API.
- **Database:** SQLite for local/demo by default; PostgreSQL via `DATABASE_URL`/psycopg. Supabase Auth verifies business-owner sessions. Business rows are scoped by the verified Supabase user ID; existing seed data and the unauthenticated enquiry form belong to the original demo workspace.
- **AI:** Claude Messages API intent extraction when configured; without a Claude key, a clearly labelled deterministic demo parser handles a limited set of tested commands.
- **Speech:** Wispr Flow/native dictation fills the focused text fields. Vyapari does not record or upload audio. Browser `SpeechSynthesis` reads content aloud.
- **Languages:** English, Hindi, Bengali, and Kannada interface strings, with a persistent top-bar language selector. User-entered customer/job details are preserved as entered.
- **Containers:** `api` and `web` services in local Docker Compose; SQLite data persists in a named volume. `Dockerfile.public` serves the built frontend and API from one container for low-cost hosting.

## Implemented

- Mobile-first scrolling business feed in a soft pastel, rounded-card style based on the provided visual reference; desktop sidebar and mobile bottom navigation.
- Seeded demo repair business with Amit, Rahul, Priya, sample jobs, balances, and follow-ups; reset demo control.
- Owner view for jobs and customers, customer creation, job status transitions, in-app reminder completion, search, and computed summary.
- Customer-facing no-login service enquiry form creates a customer and booking-request job visible in the owner feed.
- Voice affordances focus the assistant or enquiry text field for Wispr Flow/keyboard dictation; action confirmation and per-card/page read-aloud controls.
- Direct job payment entry with balance validation and confirmation through the job card.
- Language picker for English, Hindi, Bengali, and Kannada; selection persists in the current browser.
- API intent operations: complete job, record payment, create booking request, create in-app follow-up, list pending payments, list reminders, customer lookup, and business summary.
- Server checks for valid job status, missing customer/amount/date, and payment against outstanding balance; financial and booking mutations require confirmation.
- Environment example, Dockerfiles, Compose, PWA manifest/icon/service worker/offline screen, local setup, API docs, and run instructions.
- Email/password business-owner sign-in, self-service account creation, password recovery, and Supabase session refresh; no shared setup code.
- Tenant scoping for customers, jobs/payments, follow-ups, assistant parsing/actions, snapshots, and row updates. A business owner cannot access another owner's rows by changing a record ID.
- Empty authenticated workspaces can opt in to fictional sample customers, jobs, addresses, payments, and follow-ups for demos.
- PostgreSQL-only public mode and Render Blueprint variables for Supabase Auth; customer enquiry receipts do not expose owner records.
- Three-minute hackathon video script in `outputs/VIDEO_SCRIPT_3_MIN.md`.

## Verification

- `backend/.venv/bin/pytest -q` — **14 passed**.
- `npm run build` — passed with Vite 8.4.0 after account and tenant changes.
- `python3 -m py_compile backend/app.py` — passed after account and tenant changes.
- npm install audit summary after upgrading the vulnerable Vite 5 toolchain — **0 vulnerabilities**.
- `docker compose config --quiet` — passed. Attempting to build the new public image in this session failed because Docker Desktop's socket denied access (`permission denied`); image runtime remains to be verified after Docker permissions/daemon are available.
- `docker compose up --build -d` — both containers running; API health check green. Vite-to-API service health verified inside the Compose network.
- Browser inspection at mobile width confirmed the owner feed; the confirmed Hinglish Amit repair/payment action updated the database and feed; customer enquiry and customer creation persisted through the API. Demo data was reset to the original seeded state afterward.
- Wispr Flow dictation depends on the Wispr app/keyboard being installed and authorized on the user's device. Vyapari does not request microphone permission or transmit audio. Claude is not called unless an Anthropic API key is explicitly configured.

## Required configuration

Copy `.env.example` to `.env`:

- `ANTHROPIC_API_KEY` is optional. Keep it blank to use the local demo parser and make no Claude API calls.
- `DATABASE_URL`: SQLite demo by default, or SQLAlchemy PostgreSQL URL for Supabase Postgres.
- `SUPABASE_URL` and `SUPABASE_ANON_KEY`: required in public mode for owner sign-in, signup, password reset, and API session verification. The service-role key is not used.
- Browser speech synthesis and Wispr/native keyboard dictation need no app API key.

Wispr Flow is used through normal focused text fields; there is no Vyapari-to-Wispr API integration and no audio upload from Vyapari. See the [official hackathon page](https://hackos.scaler.com/wispr/).

## In progress / not ready for submission

1. **Business completeness:** quotations, richer customer/job history, custom service catalogue, booking reschedule/cancel, and voice customer/job creation remain.
2. **Conversation quality:** limited demo rule parser; broader Hindi, English, and Hinglish tests, context across turns, clarification/resume state, and strict versioned Claude schema validation remain.
3. **Production security:** SQLAlchemy enforces application-level tenant scoping. Supabase RLS is not enabled because the app database is accessed through the server-side PostgreSQL connection. Add rate limiting for public enquiries, configure reliable SMTP and URL allowlists, and publish a privacy/data-retention policy before production use.
4. **Voice QA:** test Wispr dictation insertion on Android/iOS and desktop, plus device TTS voice coverage.
5. **PWA/device QA:** test install and offline shell on Android Chrome and iOS Safari; check touch, screen reader, tablet, and desktop layouts.
6. **Delivery:** create/connect a private source repository, configure Render/Supabase secrets, deploy a public URL, verify it through 2 Dec 2026, and prepare the YouTube walkthrough and text-readable idea deck.

The app code and Render Blueprint now support Supabase email/password auth and account-scoped owner workspaces. Deployment still requires the Supabase anon key in Render, Auth Site URL/redirect allowlist setup, and working confirmation/reset email delivery. Each new account starts empty. The public booking form is still bound to the original demo business; business-specific public booking pages or a business directory are not implemented.

## Run locally

Full local app with Docker:

```sh
cp .env.example .env
docker compose up --build
```

Open <http://127.0.0.1:5173>. API health is at <http://127.0.0.1:8000/api/health>; interactive API docs are at <http://127.0.0.1:8000/docs>. On this machine `localhost` resolves to a separate Growbie app over IPv6, so use `127.0.0.1` to reach this project.

Or run without Docker in two terminals:

```sh
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```

```sh
npm ci
npm run dev
```
