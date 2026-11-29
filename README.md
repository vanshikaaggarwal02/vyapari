# Vyapari — voice-first business assistant

Vyapari helps India's independent service professionals manage enquiries, jobs, appointments and payments by speaking naturally. The owner feed and the customer enquiry path are designed for phones first. Text entry remains available for Wispr Flow and native keyboard dictation.

## Current build

The repository began empty; no official Docker starter was included. The current build has a FastAPI API, seeded SQLite demo data, a mobile-first React/Vite/TypeScript interface, and Docker Compose services. The owner feed, customer list/create, job status, in-app follow-ups, customer enquiries, read-aloud, payment recording, and action confirmation are wired to the API. Voice dictation uses Wispr Flow to fill focused text fields; Vyapari does not record or upload audio. Intent handling uses local demo rules unless an Anthropic key is explicitly configured.

## Run locally with Docker

Requirements: Docker Engine/Desktop with Docker Compose.

```sh
cp .env.example .env
docker compose up --build
```

Open the frontend at <http://127.0.0.1:5173> and API health at <http://127.0.0.1:8000/api/health>. API schema is at <http://127.0.0.1:8000/docs>. Use `127.0.0.1` rather than `localhost` on this machine: `localhost` currently routes to a separate Growbie app over IPv6. Demo data is seeded automatically. Stop with `Ctrl+C`; run `docker compose down` to stop containers. Persistent demo data lives in the `boli-data` volume. To recreate seeded data, run `docker compose down -v` and start again.

## Run without Docker

Terminal 1:

```sh
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```

Terminal 2, from the repository root:

```sh
npm install
npm run dev -- --host 0.0.0.0
```

Then open <http://127.0.0.1:5173>.

Open <http://127.0.0.1:5173>. The Vite development server proxies `/api` requests to port 8000.

## Environment configuration

Copy `.env.example` to `.env` and configure only the providers you have credentials for:

- `ANTHROPIC_API_KEY`: optional for the current demo. When configured, FastAPI uses Claude for intent extraction.
- `ANTHROPIC_MODEL`: model name accepted by your Anthropic account (defaults to `claude-haiku-4-5-20251001`, listed as active in Anthropic's [model deprecation reference](https://docs.anthropic.com/en/docs/about-claude/model-deprecations)).
- `DATABASE_URL`: defaults to local SQLite. For Supabase, copy the project's Session Pooler connection string and enter it only in Render's secret field. The app accepts `postgres://`, `postgresql://`, or `postgresql+psycopg://` and selects psycopg automatically. Keep passwords private. Database access stays server-side.
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`: required in public mode for Supabase email/password sign-in, account creation, and password recovery. The anon key is safe for browser use; never use a service-role key here.

Do not put secret values in `VITE_*` frontend variables or commit `.env`.

## API overview

- `GET /api/health` — service state and intent mode.
- `GET /api/snapshot` — business profile, customers, jobs, follow-ups and computed summary.
- `POST /api/assistant` — intent preview; send `confirm: true` and the returned `pending_action` to execute a supported operation.
- `POST /api/customers` — add an owner-managed customer.
- `POST /api/enquiries` — customer enquiry to a booking-request job.
- `POST /api/jobs/{id}/status` — update job status.
- `POST /api/jobs/{id}/payment` — record a received payment against that job's outstanding balance.
- `POST /api/followups` and `POST /api/followups/{id}/done` — add and complete in-app reminders.
- `POST /api/demo/reset` — reset demo seed data.
- `POST /api/demo/load` — add fictional sample records to an empty signed-in business workspace.

The public deployment recipe uses Supabase Auth for email/password sign-in, self-service account creation, and password recovery. No shared setup code is required. Each owner record is scoped to the verified Supabase user ID; new owner workspaces start empty. Existing sample records and public enquiries remain in the original demo business workspace. Supabase email confirmation and recovery depend on its email provider; configure the Supabase Site URL and redirect allowlist for the deployed app, and configure custom SMTP for reliable delivery. Public customers can submit service enquiries without an account and receive a receipt. Customer registration, customer sign-in, and self-service booking history are not implemented. By default, intent parsing uses local demo rules and audio is never sent by Vyapari. Claude intent processing runs only if `ANTHROPIC_API_KEY` is configured.

## Public hosting (Render + Supabase)

`Dockerfile.public` builds the Vite frontend into the FastAPI container. `render.yaml` configures a free Render web service. The service requires these Render environment variables:

- `PUBLIC_MODE=true` (set by the blueprint)
- `DATABASE_URL`: Supabase's Session Pooler PostgreSQL URL (copy it from the Supabase Connect panel).
- `SUPABASE_ANON_KEY`: Supabase project's anon/publishable key.

To deploy, push this project to GitHub, configure the Supabase Auth URL and email settings, then create a Render Blueprint from that repository. Enter the database URL and Supabase anon key into Render's secret fields. Business owners can then create accounts with email and password, sign in, or request a password reset. Keep database credentials in the provider dashboard; never commit them or paste them into chat. The public service enquiry page currently belongs to the original demo business; a business directory or per-business booking URL is needed before each new owner can receive customer bookings through their own public page. The service health endpoint is `/api/health`.

New service requests now capture the customer's service address or nearby landmark. Business users can copy it or open it in Google Maps from the job card. Automatic distance calculation, worker location tracking, and distance-based job claiming are not implemented; those need worker profiles with location data and a geocoding/routing provider.

Render's free service sleeps after inactivity and has monthly usage limits; Supabase's free database has storage/egress limits and can pause when inactive. This can be $0 for a small pilot within current quotas, but is not guaranteed free at higher usage and is not suitable for an always-on reliability requirement.

## Voice provider choice

The voice buttons focus the related text field and show a Wispr Flow hint. Wispr Flow inserts its transcript as text; Vyapari does not access the microphone or call a speech-to-text API. Vyapari's business intent parser is deterministic demo logic by default. Browser SpeechSynthesis reads content aloud using voices available on the device/browser. Vyapari does not call an undocumented Wispr API.

## Languages

Use the language picker in the top bar to switch the interface among English, Hindi (हिन्दी), Bengali (বাংলা), and Kannada (ಕನ್ನಡ). The choice is saved in the current browser. Navigation, section headings, core actions, enquiry forms, and confirmations are translated. Customer names, service/job descriptions, and other business records stay as entered by the business owner.

## Status

See [BUILD_STATUS.md](BUILD_STATUS.md) for completed work, pending phases, known limitations, integration status and deployment checklist.
