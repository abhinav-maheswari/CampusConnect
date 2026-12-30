# CampusConnect API

Flask API backed by Supabase. The API intentionally has no authentication or authorization layer, and CORS is open to all origins for frontend development.

## Local setup

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example Backend\.env
# Set the two Supabase values in Backend/.env
python Backend\app.py
```

The API runs at `http://localhost:5000`.

## Frontend setup

```powershell
cd frontend
npm install
Copy-Item .env.example .env
# Set VITE_API_URL to the Flask API URL when it is not localhost:5000
npm run dev
```

The React app runs at `http://localhost:5173`.

## Vercel deployment

Create a Vercel project with `frontend` as the **Root Directory**. Vercel will use [`frontend/vercel.json`](./frontend/vercel.json), install with `npm ci`, build with `npm run build`, and serve the Vite output from `dist`.

Set this Vercel environment variable for **Production**, **Preview**, and **Development** as needed:

```text
VITE_API_URL=https://<your-render-service>.onrender.com
```

Use the exact HTTPS URL from the Render service dashboard. Do not include a trailing slash. The frontend rejects a missing or non-HTTPS API URL in production so requests cannot silently target localhost or be blocked as mixed content.

### Registration concurrency

Run [`Backend/registration_function.sql`](./Backend/registration_function.sql) once in the Supabase SQL Editor. The Flask registration endpoint calls this function first so duplicate registrations, closed events, full events, and simultaneous requests are enforced atomically in the database. If the function is not installed, local development uses a single-process fallback.

## API endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/events` | List events; optional `?status=...` filter |
| GET | `/api/events/{id}` | Get one event |
| POST | `/api/registrations` | Create a registration with `{ "user_id": "...", "event_id": "..." }` |
| GET | `/api/me/registrations?user_id={id}` | List a user's registrations |
| GET | `/api/events/{id}/registrations` | List registrations for an event |

## Render deployment

This repository includes `render.yaml`. In Render, create a Blueprint from the repository and enter these environment variables when prompted:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`

Render uses `Backend` as the service root, installs `Backend/requirements.txt`, and starts the service with Gunicorn using `Backend/app.py`.
