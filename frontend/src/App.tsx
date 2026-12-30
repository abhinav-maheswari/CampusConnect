import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { api } from "./api";
import type { Attendee, CampusEvent, EventInput, Registration, Role, Section } from "./types";

const roleLabels: Record<Role, string> = { student: "Student", organizer: "Organizer" };

function formatDate(value?: string) {
  if (!value) return "Live from Supabase";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

function availableSeats(event: CampusEvent) {
  return Math.max(event.available_seats ?? event.capacity - (event.registration_count || 0), 0);
}

function eventState(event: CampusEvent) {
  if (event.status.toLowerCase() === "closed") return "closed";
  if (availableSeats(event) <= 0) return "full";
  return "open";
}

function App() {
  const [role, setRole] = useState<Role>(() => (localStorage.getItem("campusconnect_role") as Role) || "student");
  const [userId, setUserId] = useState(() => localStorage.getItem("campusconnect_user_id") || "");
  const [profileDraft, setProfileDraft] = useState(userId);
  const [section, setSection] = useState<Section>(() => (role === "student" ? "overview" : "manage"));
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingEvent, setEditingEvent] = useState<CampusEvent | null>(null);
  const [selectedRosterEvent, setSelectedRosterEvent] = useState<CampusEvent | null>(null);
  const [roster, setRoster] = useState<Attendee[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const refresh = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const eventRows = await api.events(role === "organizer" && userId ? userId : undefined);
      setEvents(eventRows);
      if (role === "student" && userId) setRegistrations(await api.registrations(userId));
      else setRegistrations([]);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load live data.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [role, userId]);

  useEffect(() => {
    localStorage.setItem("campusconnect_role", role);
    setSection(role === "student" ? "overview" : "manage");
    void refresh();
  }, [role, refresh]);

  useEffect(() => {
    const timer = window.setInterval(() => void refresh(true), 10000);
    const onFocus = () => void refresh(true);
    window.addEventListener("focus", onFocus);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", onFocus); };
  }, [refresh]);

  const registeredIds = useMemo(() => new Set(registrations.map((registration) => registration.event_id)), [registrations]);
  const filteredEvents = useMemo(() => events.filter((event) => {
    const matchesSearch = event.title.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || eventState(event) === statusFilter;
    return matchesSearch && matchesStatus;
  }), [events, search, statusFilter]);

  function saveProfile() {
    const nextId = profileDraft.trim();
    setUserId(nextId);
    localStorage.setItem("campusconnect_user_id", nextId);
    setNotice(nextId ? "Active profile saved." : "Add a user ID to enable registrations and event management.");
  }

  async function register(event: CampusEvent) {
    if (!userId) return setError("Save a user ID in the profile panel before registering.");
    setBusy(`register-${event.id}`); setError("");
    try { await api.register(userId, event.id); setNotice("Registration confirmed."); await refresh(true); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Registration failed."); }
    finally { setBusy(null); }
  }

  async function deregister(registration: Registration) {
    setBusy(`deregister-${registration.id}`); setError("");
    try { await api.deregister(registration.id); setNotice("Registration cancelled and the seat is available again."); await refresh(true); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not cancel registration."); }
    finally { setBusy(null); }
  }

  async function saveEvent(input: EventInput) {
    setBusy("event-form"); setError("");
    try {
      if (editingEvent) await api.updateEvent(editingEvent.id, { title: input.title, capacity: input.capacity, status: input.status });
      else await api.createEvent(input);
      setNotice(editingEvent ? "Event updated." : "Event published.");
      setEditingEvent(null); await refresh(true);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save event."); }
    finally { setBusy(null); }
  }

  async function removeEvent(event: CampusEvent) {
    if (!window.confirm(`Delete “${event.title}”? This also removes its registrations.`)) return;
    setBusy(`delete-${event.id}`); setError("");
    try { await api.deleteEvent(event.id); setNotice("Event deleted."); await refresh(true); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete event."); }
    finally { setBusy(null); }
  }

  async function showRoster(event: CampusEvent) {
    setSelectedRosterEvent(event); setBusy(`roster-${event.id}`); setError("");
    try { setRoster(await api.attendees(event.id)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load participants."); }
    finally { setBusy(null); }
  }

  const studentNav: Array<[Section, string, string]> = [["overview", "▦", "Dashboard Overview"], ["explore", "⌕", "Explore Events"], ["registrations", "✓", "My Registrations"]];
  const organizerNav: Array<[Section, string, string]> = [["manage", "▣", "Manage Events"], ["participants", "◎", "Participant Roster"]];
  const nav = role === "student" ? studentNav : organizerNav;

  return <div className="app-shell">
    <aside className="sidebar">
      <div>
        <div className="brand"><span className="brand-mark">C</span><div><strong>CampusConnect</strong><span>{role === "student" ? "Student Portal" : "Organizer Studio"}</span></div></div>
        <nav className="nav-list" aria-label="Main navigation">
          {nav.map(([id, icon, label]) => <button key={id} className={`nav-item ${section === id ? "active" : ""}`} onClick={() => setSection(id)}><span>{icon}</span>{label}</button>)}
        </nav>
      </div>
      <div className="profile-box">
        <div className="profile-heading"><div className="avatar">{role === "student" ? "S" : "O"}</div><div><b>{roleLabels[role]} profile</b><small>{userId ? `${userId.slice(0, 8)}…` : "No user ID saved"}</small></div></div>
        <label className="field-label" htmlFor="profile-id">User ID</label>
        <input id="profile-id" value={profileDraft} onChange={(event) => setProfileDraft(event.target.value)} placeholder="Paste a UUID" />
        <button className="button button-primary full-width" onClick={saveProfile}>Save profile</button>
        <small className="helper">Authentication is disabled. This ID identifies the selected database row.</small>
      </div>
    </aside>

    <div className="workspace">
      <header className="topbar"><div><span className="eyebrow">CAMPUS EVENT MANAGEMENT</span><h1>{role === "student" ? "Student Dashboard" : "Organizer Studio"}</h1></div><div className="topbar-actions"><span className="live-dot"><i /> Live data</span><label className="role-switcher">View as <select value={role} onChange={(event) => setRole(event.target.value as Role)}><option value="student">Student</option><option value="organizer">Organizer</option></select></label></div></header>
      <main className="content">
        {error && <div className="alert error"><b>Something went wrong</b><span>{error}</span><button onClick={() => setError("")}>×</button></div>}
        {notice && <div className="alert success"><b>Done</b><span>{notice}</span><button onClick={() => setNotice("")}>×</button></div>}
        {loading ? <Loading /> : role === "student" ? <StudentView section={section} events={filteredEvents} allEvents={events} registrations={registrations} registeredIds={registeredIds} search={search} setSearch={setSearch} statusFilter={statusFilter} setStatusFilter={setStatusFilter} onRegister={register} onDeregister={deregister} busy={busy} setSection={setSection} /> : <OrganizerView section={section} events={events} userId={userId} editingEvent={editingEvent} setEditingEvent={setEditingEvent} onSave={saveEvent} onDelete={removeEvent} onRoster={showRoster} selectedRosterEvent={selectedRosterEvent} roster={roster} busy={busy} />}
      </main>
    </div>
  </div>;
}

function Loading() { return <div className="loading-state"><span className="spinner" /><p>Loading live campus data…</p></div>; }

interface StudentProps {
  section: Section; events: CampusEvent[]; allEvents: CampusEvent[]; registrations: Registration[]; registeredIds: Set<string>; search: string; setSearch: (value: string) => void; statusFilter: string; setStatusFilter: (value: string) => void; onRegister: (event: CampusEvent) => void; onDeregister: (registration: Registration) => void; busy: string | null; setSection: (section: Section) => void;
}

function StudentView(props: StudentProps) {
  const registeredEvents = props.registrations.map((registration) => registration.events || props.allEvents.find((event) => event.id === registration.event_id)).filter(Boolean) as CampusEvent[];
  const openEvents = props.allEvents.filter((event) => eventState(event) === "open");
  if (props.section === "registrations") return <section><PageIntro kicker="YOUR CAMPUS PLAN" title="My Registrations" copy="Keep track of the events you are attending and release a seat whenever your plans change." /><RegistrationTable registrations={props.registrations} onDeregister={props.onDeregister} busy={props.busy} /></section>;
  return <>
    <PageIntro kicker="WELCOME BACK" title="Find your next campus moment" copy="Explore what is happening across campus and reserve a place in the experiences that matter to you." action={<button className="button button-primary" onClick={() => props.setSection("explore")}>Explore events <span>→</span></button>} />
    <section className="kpi-grid"><Metric label="Available events" value={openEvents.length} detail="Open for registration" tone="blue" /><Metric label="My registrations" value={props.registrations.length} detail="Events on your plan" tone="indigo" /><Metric label="Seats available" value={openEvents.reduce((total, event) => total + availableSeats(event), 0)} detail="Across open events" tone="green" /></section>
    {props.section === "overview" && <section className="section-block"><SectionHeading title="Explore Events" action={<button className="text-button" onClick={() => props.setSection("explore")}>View all →</button>} /><EventGrid events={props.events.slice(0, 6)} registeredIds={props.registeredIds} onRegister={props.onRegister} onDeregister={(event) => { const registration = props.registrations.find((item) => item.event_id === event.id); if (registration) props.onDeregister(registration); }} busy={props.busy} /></section>}
    {props.section === "explore" && <section className="section-block"><SectionHeading title="Explore Events" /><div className="toolbar"><div className="search-box"><span>⌕</span><input value={props.search} onChange={(event) => props.setSearch(event.target.value)} placeholder="Search events by title…" /></div><select value={props.statusFilter} onChange={(event) => props.setStatusFilter(event.target.value)}><option value="all">All availability</option><option value="open">Open</option><option value="full">Full</option><option value="closed">Closed</option></select></div><EventGrid events={props.events} registeredIds={props.registeredIds} onRegister={props.onRegister} onDeregister={(event) => { const registration = props.registrations.find((item) => item.event_id === event.id); if (registration) props.onDeregister(registration); }} busy={props.busy} /></section>}
    {props.section === "overview" && registeredEvents.length > 0 && <section className="section-block"><SectionHeading title="Coming up for you" action={<button className="text-button" onClick={() => props.setSection("registrations")}>See registrations →</button>} /><div className="mini-list">{registeredEvents.slice(0, 3).map((event) => <div className="mini-row" key={event.id}><div className="event-icon">{event.title.slice(0, 1).toUpperCase()}</div><div><b>{event.title}</b><small>{availableSeats(event)} seats still available</small></div><span className="status-pill success">Registered</span></div>)}</div></section>}
  </>;
}

function PageIntro({ kicker, title, copy, action }: { kicker: string; title: string; copy: string; action?: ReactNode }) { return <div className="page-intro"><div><span className="eyebrow">{kicker}</span><h2>{title}</h2><p>{copy}</p></div>{action}</div>; }
function SectionHeading({ title, action }: { title: string; action?: React.ReactNode }) { return <div className="section-heading"><h3>{title}</h3>{action}</div>; }
function Metric({ label, value, detail, tone }: { label: string; value: number; detail: string; tone: string }) { return <div className={`metric ${tone}`}><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>; }

function EventGrid({ events, registeredIds, onRegister, onDeregister, busy }: { events: CampusEvent[]; registeredIds: Set<string>; onRegister: (event: CampusEvent) => void; onDeregister: (event: CampusEvent) => void; busy: string | null }) {
  if (!events.length) return <EmptyState title="No events found" copy="Events created in Supabase will appear here automatically." />;
  return <div className="event-grid">{events.map((event) => { const state = eventState(event); const registered = registeredIds.has(event.id); return <article className="event-card" key={event.id}><div className={`event-banner ${state}`}><span className="banner-label">{state === "open" ? "Open registration" : state === "full" ? "At capacity" : "Registration closed"}</span><span className="event-letter">{event.title.slice(0, 1).toUpperCase()}</span></div><div className="event-card-body"><div className="event-meta"><span>{formatDate()}</span><span className={`status-pill ${state}`}>{event.status}</span></div><h4>{event.title}</h4><p className="muted">Campus event · {event.organizer_id.slice(0, 8)}…</p><div className="capacity"><div><span>Seats remaining</span><b>{availableSeats(event)} / {event.capacity}</b></div><div className="progress"><i style={{ width: `${Math.min(((event.registration_count || 0) / Math.max(event.capacity, 1)) * 100, 100)}%` }} /></div></div><button className={`button ${registered ? "button-success" : "button-primary"} full-width`} disabled={Boolean(busy) || (!registered && state !== "open")} onClick={() => registered ? onDeregister(event) : onRegister(event)}>{busy === `register-${event.id}` || busy === `deregister-${event.id}` ? "Updating…" : registered ? "Cancel registration" : state === "full" ? "Event is full" : state === "closed" ? "Registration closed" : "Register now"}</button></div></article>; })}</div>;
}

function RegistrationTable({ registrations, onDeregister, busy }: { registrations: Registration[]; onDeregister: (registration: Registration) => void; busy: string | null }) { return registrations.length ? <div className="table-card"><table><thead><tr><th>Event</th><th>Registration ID</th><th>Registered</th><th /></tr></thead><tbody>{registrations.map((registration) => <tr key={registration.id}><td><b>{registration.events?.title || registration.event_id}</b><small>{registration.events?.status || "Live event"}</small></td><td className="mono">{registration.id}</td><td>{formatDate(registration.created_at)}</td><td><button className="text-button danger" disabled={busy === `deregister-${registration.id}`} onClick={() => onDeregister(registration)}>{busy === `deregister-${registration.id}` ? "Cancelling…" : "Cancel"}</button></td></tr>)}</tbody></table></div> : <EmptyState title="No registrations yet" copy="Browse open events to start building your campus plan." />; }
function EmptyState({ title, copy }: { title: string; copy: string }) { return <div className="empty-state"><span>○</span><h4>{title}</h4><p>{copy}</p></div>; }

function OrganizerView({ section, events, userId, editingEvent, setEditingEvent, onSave, onDelete, onRoster, selectedRosterEvent, roster, busy }: { section: Section; events: CampusEvent[]; userId: string; editingEvent: CampusEvent | null; setEditingEvent: (event: CampusEvent | null) => void; onSave: (input: EventInput) => void; onDelete: (event: CampusEvent) => void; onRoster: (event: CampusEvent) => void; selectedRosterEvent: CampusEvent | null; roster: Attendee[]; busy: string | null }) {
  const registrationTotal = events.reduce((sum, event) => sum + (event.registration_count || 0), 0);
  return <><PageIntro kicker="ORGANIZER WORKSPACE" title="Turn an idea into a campus moment" copy="Publish and manage your events from one live workspace. Changes are reflected for students automatically." action={<span className="sync-note"><i /> Synced every 10 seconds</span>} /><section className="kpi-grid"><Metric label="Events created" value={events.length} detail="Owned by this profile" tone="blue" /><Metric label="Total applicants" value={registrationTotal} detail="Across your events" tone="indigo" /><Metric label="Average fill" value={events.length ? Math.round((registrationTotal / events.reduce((sum, event) => sum + event.capacity, 0)) * 100) : 0} detail="Percent of capacity" tone="green" /></section>{section === "participants" ? <RosterPanel events={events} selected={selectedRosterEvent} roster={roster} onRoster={onRoster} busy={busy} /> : <><EventForm organizerId={userId} editingEvent={editingEvent} onSave={onSave} onCancel={() => setEditingEvent(null)} busy={busy} /><section className="section-block"><SectionHeading title="Manage Events" /><div className="table-card"><table><thead><tr><th>Event</th><th>Capacity</th><th>Applicants</th><th>Status</th><th>Actions</th></tr></thead><tbody>{events.map((event) => <tr key={event.id}><td><b>{event.title}</b><small className="mono">{event.id}</small></td><td>{event.capacity}</td><td><b>{event.registration_count || 0}</b> / {event.capacity}</td><td><span className={`status-pill ${eventState(event)}`}>{event.status}</span></td><td><div className="row-actions"><button className="text-button" onClick={() => setEditingEvent(event)}>Edit</button><button className="text-button" onClick={() => onRoster(event)}>Roster</button><button className="text-button danger" disabled={busy === `delete-${event.id}`} onClick={() => onDelete(event)}>Delete</button></div></td></tr>)}</tbody></table>{!events.length && <EmptyState title="No events yet" copy="Use the form above to publish your first event." />}</div></section></>}</>;
}

function EventForm({ organizerId, editingEvent, onSave, onCancel, busy }: { organizerId: string; editingEvent: CampusEvent | null; onSave: (input: EventInput) => void; onCancel: () => void; busy: string | null }) {
  const [title, setTitle] = useState(""); const [capacity, setCapacity] = useState("100"); const [status, setStatus] = useState<"open" | "closed">("open");
  useEffect(() => { setTitle(editingEvent?.title || ""); setCapacity(String(editingEvent?.capacity || 100)); setStatus(editingEvent?.status === "closed" ? "closed" : "open"); }, [editingEvent]);
  function submit(event: FormEvent) { event.preventDefault(); onSave({ organizer_id: organizerId, title: title.trim(), capacity: Number(capacity), status }); }
  return <section className="form-card"><div className="form-heading"><div><span className="eyebrow">{editingEvent ? "EDIT EVENT" : "CREATE NEW EVENT"}</span><h3>{editingEvent ? "Update event details" : "Publish a campus event"}</h3></div>{editingEvent && <button className="text-button" onClick={onCancel}>Cancel editing</button>}</div><form onSubmit={submit} className="event-form"><label>Event title<input value={title} required onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Annual Campus Hackathon" /></label><label>Maximum capacity<input type="number" min="1" required value={capacity} onChange={(event) => setCapacity(event.target.value)} /></label><label>Status<select value={status} onChange={(event) => setStatus(event.target.value as "open" | "closed")}><option value="open">Open for registration</option><option value="closed">Closed</option></select></label><button className="button button-primary" disabled={busy === "event-form" || !organizerId}>{busy === "event-form" ? "Saving…" : editingEvent ? "Save changes" : "Publish event"}</button></form>{!organizerId && <small className="form-warning">Save an organizer user ID in the profile panel before publishing.</small>}</section>;
}

function RosterPanel({ events, selected, roster, onRoster, busy }: { events: CampusEvent[]; selected: CampusEvent | null; roster: Attendee[]; onRoster: (event: CampusEvent) => void; busy: string | null }) { return <section className="section-block"><PageIntro kicker="PARTICIPANT MANAGEMENT" title="Know who is showing up" copy="Select an event to view the live registration roster and attendee details." /><div className="roster-layout"><div className="event-selector">{events.map((event) => <button className={`selector-row ${selected?.id === event.id ? "selected" : ""}`} key={event.id} onClick={() => onRoster(event)}><div><b>{event.title}</b><small>{event.registration_count || 0} applicants · {event.status}</small></div><span>→</span></button>)}{!events.length && <EmptyState title="No events to manage" copy="Create an event first." />}</div><div className="table-card roster-table">{selected ? <><div className="roster-title"><div><span className="eyebrow">LIVE ROSTER</span><h3>{selected.title}</h3></div><strong>{roster.length} applicants</strong></div><table><thead><tr><th>Student</th><th>Email</th><th>User ID</th><th>Registered</th></tr></thead><tbody>{roster.map((row) => <tr key={row.id}><td><div className="student-cell"><span className="avatar small">{(row.users?.email || row.user_id).slice(0, 1).toUpperCase()}</span><b>{row.users?.email?.split("@")[0] || "Student"}</b></div></td><td>{row.users?.email || "—"}</td><td className="mono">{row.user_id}</td><td>{formatDate(row.created_at)}</td></tr>)}</tbody></table>{!roster.length && <EmptyState title="No applicants yet" copy="Registrations will appear here as students join." />}</> : <EmptyState title="Choose an event" copy="Select an event to load its registered students." />}</div></div>{busy?.startsWith("roster-") && <div className="loading-inline"><span className="spinner" /> Loading roster…</div>}</section>; }

export default App;
