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
