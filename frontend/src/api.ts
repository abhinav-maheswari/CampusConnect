import type { Attendee, CampusEvent, EventInput, Registration } from "./types";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const API_BASE = (configuredApiUrl || (import.meta.env.DEV ? "http://localhost:5000" : "")).replace(/\/$/, "");

function configurationError() {
  if (!API_BASE) return new Error("VITE_API_URL is missing. Set it to the deployed Flask API URL in Vercel.");
  if (import.meta.env.PROD && !API_BASE.startsWith("https://")) {
    return new Error("VITE_API_URL must use HTTPS in production.");
  }
  return null;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const configError = configurationError();
  if (configError) throw configError;
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { Accept: "application/json", "Content-Type": "application/json", ...(options?.headers || {}) },
  });
  const body = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
  return body as T;
}

export const api = {
  events: (organizerId?: string) =>
    request<CampusEvent[]>(`/api/events${organizerId ? `?organizer_id=${encodeURIComponent(organizerId)}` : ""}`),
  event: (id: string) => request<CampusEvent>(`/api/events/${id}`),
  registrations: (userId: string) =>
    request<Registration[]>(`/api/me/registrations?user_id=${encodeURIComponent(userId)}`),
  attendees: (eventId: string) => request<Attendee[]>(`/api/events/${eventId}/registrations`),
  register: (userId: string, eventId: string) =>
    request<Registration>("/api/registrations", {
      method: "POST",
      body: JSON.stringify({ user_id: userId, event_id: eventId }),
    }),
  deregister: (registrationId: string) =>
    request<{ message: string }>(`/api/registrations/${registrationId}`, { method: "DELETE" }),
  createEvent: (event: EventInput) =>
    request<CampusEvent>("/api/events", { method: "POST", body: JSON.stringify(event) }),
  updateEvent: (id: string, event: Partial<Omit<EventInput, "organizer_id">>) =>
    request<CampusEvent>(`/api/events/${id}`, { method: "PATCH", body: JSON.stringify(event) }),
  deleteEvent: (id: string) =>
    request<{ message: string }>(`/api/events/${id}`, { method: "DELETE" }),
};
