export type Role = "student" | "organizer";
export type Section = "overview" | "explore" | "registrations" | "manage" | "participants";

export interface User {
  id: string;
  email: string;
  role?: string;
}

export interface CampusEvent {
  id: string;
  organizer_id: string;
  title: string;
  capacity: number;
  status: string;
  registration_count?: number;
  available_seats?: number;
}

export interface Registration {
  id: string;
  user_id: string;
  event_id: string;
  created_at?: string;
  events?: CampusEvent;
}

export interface Attendee extends Registration {
  users?: User;
}

export interface EventInput {
  organizer_id: string;
  title: string;
  capacity: number;
  status: "open" | "closed";
}
