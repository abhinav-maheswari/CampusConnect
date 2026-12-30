import os
from threading import Lock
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
registration_lock = Lock()


@app.after_request
def add_cors_headers(response):
    """Allow browser clients from any origin to call this API."""
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, DELETE, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return response


def database_error(error: APIError):
    """Return a consistent JSON error for Supabase/PostgREST failures."""
    status_code = getattr(error, "code", None)
    http_status = (
        404 if str(status_code) == "P0002" else
        409 if str(status_code) in {"23505", "409", "P0001"} else
        500
    )
    return jsonify({"error": getattr(error, "message", str(error))}), http_status


def required_value(payload: dict[str, Any], field: str):
    value = payload.get(field)
    if not value:
        return jsonify({"error": f"'{field}' is required"}), 400
    return value


def event_with_capacity(event: dict[str, Any], registrations: list[dict[str, Any]]):
    event_id = event.get("id")
    registered = sum(1 for registration in registrations if registration.get("event_id") == event_id)
    capacity = event.get("capacity")
    return {
        **event,
        "registration_count": registered,
        "available_seats": max(int(capacity or 0) - registered, 0),
    }


def all_registration_rows() -> list[dict[str, Any]]:
    return supabase.table("registrations").select("id, event_id, user_id").execute().data


@app.get("/")
def index():
    return jsonify({"message": "CampusConnect API is running"})


@app.get("/api/events")
def list_events():
    """Browse events, optionally filtered by status."""
    try:
        query = supabase.table("events").select("*")
        status = request.args.get("status")
        organizer_id = request.args.get("organizer_id")
        if status:
            query = query.eq("status", status)
        if organizer_id:
            query = query.eq("organizer_id", organizer_id)
        events = query.execute().data
        registrations = all_registration_rows()
        return jsonify([event_with_capacity(event, registrations) for event in events])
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
        return jsonify(event_with_capacity(response.data, all_registration_rows()))
    except APIError as error:
        return database_error(error)


@app.post("/api/events")
def create_event():
    payload = request.get_json(silent=True) or {}
    organizer_id = required_value(payload, "organizer_id")
    if not isinstance(organizer_id, str):
        return organizer_id
    title = required_value(payload, "title")
    if not isinstance(title, str):
        return title
    capacity = payload.get("capacity")
    if not isinstance(capacity, int) or capacity < 1:
        return jsonify({"error": "'capacity' must be a positive integer"}), 400

    try:
        response = (
            supabase.table("events")
            .insert({
                "organizer_id": organizer_id,
                "title": title.strip(),
                "capacity": capacity,
                "status": payload.get("status", "open"),
            })
            .execute()
        )
        return jsonify(event_with_capacity(response.data[0], [])), 201
    except APIError as error:
        return database_error(error)


@app.patch("/api/events/<event_id>")
def update_event(event_id: str):
    payload = request.get_json(silent=True) or {}
    updates: dict[str, Any] = {}
    if "title" in payload:
        if not isinstance(payload["title"], str) or not payload["title"].strip():
            return jsonify({"error": "'title' must be a non-empty string"}), 400
        updates["title"] = payload["title"].strip()
    if "capacity" in payload:
        if not isinstance(payload["capacity"], int) or payload["capacity"] < 1:
            return jsonify({"error": "'capacity' must be a positive integer"}), 400
        try:
            registrations = (
                supabase.table("registrations")
                .select("id")
                .eq("event_id", event_id)
                .execute()
                .data
            )
        except APIError as error:
            return database_error(error)
        if payload["capacity"] < len(registrations):
            return jsonify({"error": "Capacity cannot be lower than current registrations"}), 409
        updates["capacity"] = payload["capacity"]
    if "status" in payload:
        if payload["status"] not in {"open", "closed"}:
            return jsonify({"error": "status must be 'open' or 'closed'"}), 400
        updates["status"] = payload["status"]
    if not updates:
        return jsonify({"error": "No valid event fields were provided"}), 400

    try:
        response = (
            supabase.table("events")
            .update(updates)
            .eq("id", event_id)
            .execute()
        )
        if not response.data:
            return jsonify({"error": "Event not found"}), 404
        return jsonify(event_with_capacity(response.data[0], all_registration_rows()))
    except APIError as error:
        return database_error(error)


@app.delete("/api/events/<event_id>")
def delete_event(event_id: str):
    try:
        # Remove dependent registrations first so deletion works with either
        # restrictive or cascading foreign-key settings.
        supabase.table("registrations").delete().eq("event_id", event_id).execute()
        response = supabase.table("events").delete().eq("id", event_id).execute()
        if not response.data:
            return jsonify({"error": "Event not found"}), 404
        return jsonify({"message": "Event deleted"})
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
        # The SQL function is preferred for a database-wide transaction and row lock.
        # The lock-based fallback keeps local/single-instance development functional.
        try:
            response = supabase.rpc(
                "register_for_event",
                {"p_user_id": user_id, "p_event_id": event_id},
            ).execute()
            row = response.data[0] if isinstance(response.data, list) else response.data
            return jsonify(row), 201
        except APIError as rpc_error:
            if "register_for_event" not in str(rpc_error).lower() and "function" not in str(rpc_error).lower():
                return database_error(rpc_error)

        with registration_lock:
            event_response = (
                supabase.table("events")
                .select("id, capacity, status")
                .eq("id", event_id)
                .maybe_single()
                .execute()
            )
            if not event_response.data:
                return jsonify({"error": "Event not found"}), 404
            event = event_response.data
            if event.get("status") == "closed":
                return jsonify({"error": "This event is closed"}), 409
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
            count = len(supabase.table("registrations").select("id").eq("event_id", event_id).execute().data)
            if count >= int(event.get("capacity") or 0):
                return jsonify({"error": "This event is full"}), 409
            response = supabase.table("registrations").insert({"user_id": user_id, "event_id": event_id}).execute()
            return jsonify(response.data[0]), 201
    except APIError as error:
        return database_error(error)


@app.delete("/api/registrations/<registration_id>")
def delete_registration(registration_id: str):
    try:
        response = supabase.table("registrations").delete().eq("id", registration_id).execute()
        if not response.data:
            return jsonify({"error": "Registration not found"}), 404
        return jsonify({"message": "Registration cancelled"})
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
