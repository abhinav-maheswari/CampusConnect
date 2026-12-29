import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from postgrest import APIError
from supabase import Client, create_client

load_dotenv(Path(__file__).resolve().parent / ".env")

app = Flask(__name__)

supabase_url = os.environ.get("SUPABASE_URL")
supabase_key = os.environ.get("SUPABASE_PUBLISHABLE_KEY")
if not supabase_url or not supabase_key:
    raise RuntimeError(
        "SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY must be set in Backend/.env"
    )

supabase: Client = create_client(supabase_url, supabase_key)


@app.after_request
def add_cors_headers(response):
    """Allow browser clients from any origin to call this API."""
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return response


def database_error(error: APIError):
    """Return a consistent JSON error for Supabase/PostgREST failures."""
    status_code = getattr(error, "code", None)
    http_status = 409 if str(status_code) in {"23505", "409"} else 500
    return jsonify({"error": getattr(error, "message", str(error))}), http_status


def required_value(payload: dict[str, Any], field: str):
    value = payload.get(field)
    if not value:
        return jsonify({"error": f"'{field}' is required"}), 400
    return value


@app.get("/")
def index():
    return jsonify({"message": "CampusConnect API is running"})


@app.get("/api/events")
def list_events():
    """Browse events, optionally filtered by status."""
    try:
        query = supabase.table("events").select("*")
        status = request.args.get("status")
        if status:
            query = query.eq("status", status)
        response = query.execute()
        return jsonify(response.data)
    except APIError as error:
        return database_error(error)


@app.get("/api/events/<event_id>")
def get_event(event_id: str):
    """Return details for one event."""
    try:
        response = (
            supabase.table("events")
            .select("*")
            .eq("id", event_id)
            .maybe_single()
            .execute()
        )
        if not response.data:
            return jsonify({"error": "Event not found"}), 404
        return jsonify(response.data)
    except APIError as error:
        return database_error(error)


@app.post("/api/registrations")
def create_registration():
    """Register a user for an event; duplicate registrations return 409."""
    payload = request.get_json(silent=True) or {}
    user_id = required_value(payload, "user_id")
    if not isinstance(user_id, str):
        return user_id
    event_id = required_value(payload, "event_id")
    if not isinstance(event_id, str):
        return event_id

    try:
        existing = (
            supabase.table("registrations")
            .select("id")
            .eq("user_id", user_id)
            .eq("event_id", event_id)
            .limit(1)
            .execute()
        )
        if existing.data:
            return jsonify({"error": "User is already registered for this event"}), 409

        response = (
            supabase.table("registrations")
            .insert({"user_id": user_id, "event_id": event_id})
            .execute()
        )
        return jsonify(response.data[0]), 201
    except APIError as error:
        return database_error(error)


@app.get("/api/me/registrations")
def get_user_registrations():
    """Return registrations for the user_id supplied by the caller."""
    user_id = request.args.get("user_id")
    if not user_id:
        return jsonify({"error": "'user_id' query parameter is required"}), 400

    try:
        response = (
            supabase.table("registrations")
            .select("*, events(*)")
            .eq("user_id", user_id)
            .execute()
        )
        return jsonify(response.data)
    except APIError as error:
        return database_error(error)


@app.get("/api/events/<event_id>/registrations")
def get_event_registrations(event_id: str):
    """Return the public attendee list for an event."""
    try:
        response = (
            supabase.table("registrations")
            .select("*, users(id, email, role)")
            .eq("event_id", event_id)
            .execute()
        )
        return jsonify(response.data)
    except APIError as error:
        return database_error(error)


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", "5000")),
        debug=os.environ.get("FLASK_DEBUG", "false").lower() == "true",
    )
