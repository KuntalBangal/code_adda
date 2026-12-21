import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

/* =====================================================================
   WHERE THE BACKEND LIVES
   While developing, Vite forwards "/api" to http://localhost:4000 (see vite.config.js).
   When you publish, set VITE_API_URL to your deployed API, e.g. https://api.your-site.com/api
   ===================================================================== */
const API = (import.meta.env && import.meta.env.VITE_API_URL) || "/api";

/* Text on the page - edit freely */
const TEXT = {
  kicker: "FIELD NOTES / 003",
  team: "code_ADDA",
  about: "An independent developer collective. Making small tools for a more open web.",
  members: ["KB", "AD", "RS", "AR"],
  makers: "4 makers · many ideas",
  note: ["Built in the open.", "Better with your input."],
  motto: ["Small tools.", "Shared ground."],
  notice: ["A STUDENT COLLECTIVE", "Projects & discussion", "are added by the team."],
  masthead: "CODE_ADDA / OPEN-SOURCE FIELD JOURNAL",
  mastheadRight: "A WORK IN COMMON ↗",
  title: "Ours projects",
  intro: "Real problems. Small, considered solutions. Explore what we’re building, read the thinking behind it, and help us make the next version better.",
  sealLabel: "OPEN BY DEFAULT",
  curated: "CURATED BY THE COLLECTIVE ↓",
  commentsTitle: "Add comments about our projects",
  commentsKicker: "THE NEXT VERSION STARTS HERE.",
  footLeft: "MADE TO BE USED. BUILT TO BE SHARED.",
  footRight: "CODE_ADDA © 2026",
};

const STATUSES = ["Stable", "Public beta", "In progress", "Archived"];
const ICON_CHOICES = [["grid", "Grid"], ["chart", "Chart"], ["chat", "Chat"], ["code", "Code"], ["folder", "Folder"]];
const EMPTY_FORM = {
  name: "", description: "", problem: "", solution: "", why: "", language: "", license: "",
  version: "", status: "In progress", icon: "grid", stars: 0, repoUrl: "", liveUrl: "", storyUrl: "",
};

/* ===================================================================== */

const pad = (n) => String(n).padStart(2, "0");
const initials = (name) =>
  name.replace(/[^\p{L}\s]/gu, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");

function timeAgo(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) { const h = Math.floor(s / 3600); return `${h} hour${h > 1 ? "s" : ""} ago`; }
  if (s < 172800) return "Yesterday";
  if (s < 2592000) return `${Math.floor(s / 86400)} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

/* ---------- tiny API client ---------- */
function visitorId() {
  try {
    let v = localStorage.getItem("adda_visitor");
    if (!v) { v = (crypto.randomUUID && crypto.randomUUID()) || `v-${Date.now()}-${Math.random().toString(16).slice(2)}-xxxx`; localStorage.setItem("adda_visitor", v); }
    return v;
  } catch { return "anonymous-visitor-" + Math.random().toString(16).slice(2).padEnd(12, "0"); }
}
const readToken = () => { try { return sessionStorage.getItem("adda_admin") || ""; } catch { return ""; } };
const saveToken = (t) => { try { t ? sessionStorage.setItem("adda_admin", t) : sessionStorage.removeItem("adda_admin"); } catch { /* private mode */ } };

async function request(path, { method = "GET", body, token } = {}) {
  const headers = { "X-Visitor-Id": visitorId() };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(API + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    const e = new Error("Can’t reach the server. Check your connection and try again."); e.network = true; throw e;
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) { const e = new Error((data && data.error) || `Request failed (${res.status}).`); e.status = res.status; e.fields = data && data.fields; throw e; }
  return data;
}

/* ---------- icons ---------- */
const STAR = "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z";
const ICONS = {
  arrowUpRight: <><path d="M7 7h10v10" /><path d="M7 17 17 7" /></>,
  arrowRight: <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  code: <><path d="m16 18 6-6-6-6" /><path d="m8 6-6 6 6 6" /></>,
  gitBranch: <><path d="M6 3v12" /><circle cx="18" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M18 9a9 9 0 0 1-9 9" /></>,
  folder: <><path d="M9 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v5" /><circle cx="13" cy="12" r="2" /><path d="M18 19c-2.8 0-5-2.2-5-5v8" /><circle cx="20" cy="19" r="2" /></>,
  bookOpen: <><path d="M12 7v14" /><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" /></>,
  thumbsUp: <><path d="M7 10v12" /><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" /></>,
  grid: <><rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" /></>,
  chart: <><path d="M3 21h18" /><path d="M6 21v-5" /><path d="M10 21v-8" /><path d="M14 21v-6" /><path d="M18 21v-10" /><path d="m4 11 5-4 4 3 6-6" /></>,
  chat: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  starOutline: <path d={STAR} />,
  plus: <><path d="M5 12h14" /><path d="M12 5v14" /></>,
};

function Icon({ name, size = 16, sw = 2 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ICONS[name] || ICONS.folder}
    </svg>
  );
}

function TeamLogo() {
  const arms = [90, 30, -30].map((deg) => {
    const r = (deg * Math.PI) / 180, x = Math.cos(r) * 19, y = Math.sin(r) * 19;
    return <line key={deg} x1={32 - x} y1={32 - y} x2={32 + x} y2={32 + y} />;
  });
  const tips = [0, 60, 120, 180, 240, 300].map((deg) => {
    const r = (deg * Math.PI) / 180, bx = 32 + Math.cos(r) * 12, by = 32 + Math.sin(r) * 12;
    const a1 = r + 0.8, a2 = r - 0.8;
    return <path key={deg} d={`M${bx + Math.cos(a1) * 6} ${by + Math.sin(a1) * 6}L${32 + Math.cos(r) * 19} ${32 + Math.sin(r) * 19}L${bx + Math.cos(a2) * 6} ${by + Math.sin(a2) * 6}`} />;
  });
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`${TEXT.team} logo`}>
      <circle cx="32" cy="32" r="32" fill="#6b0f0f" />
      <g stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none">{arms}{tips}</g>
    </svg>
  );
}

function Stars({ value, hover, onHover, onPick, name }) {
  const shown = hover || value;
  return (
    <div className="op-stars" role="radiogroup" aria-label={`Rate ${name}`} onMouseLeave={() => onHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} out of 5`}
          className="op-star" onMouseEnter={() => onHover(n)} onFocus={() => onHover(n)} onBlur={() => onHover(0)}
          onClick={() => onPick(n)}>
          <svg width="19" height="19" viewBox="0 0 24 24" strokeWidth="1.6" strokeLinejoin="round"
            fill={n <= shown ? "#6b0f0f" : "none"} stroke={n <= shown ? "#6b0f0f" : "#8a8c80"} aria-hidden="true">
            <path d={STAR} />
          </svg>
        </button>
      ))}
    </div>
  );
}

/* ---------- team-only form to add / edit a project ---------- */
function ProjectForm({ initial, onSave, onCancel, busy, error, fieldErrors }) {
  const uid = useId();
  const [f, setF] = useState(() => Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, (initial && initial[k] != null) ? initial[k] : EMPTY_FORM[k]])));
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));
  const err = (k) => fieldErrors && fieldErrors[k];
  const field = (k, label, { type = "text", max, placeholder, area, wide, required } = {}) => (
    <div className={"op-field" + (wide ? " wide" : "")} key={k}>
      <label htmlFor={`${uid}-${k}`}>{label}{required && <i aria-hidden="true"> *</i>}</label>
      {area
        ? <textarea id={`${uid}-${k}`} rows={2} maxLength={max} value={f[k]} onChange={set(k)} placeholder={placeholder} aria-invalid={err(k) ? "true" : undefined} />
        : <input id={`${uid}-${k}`} type={type} maxLength={max} value={f[k]} onChange={set(k)} placeholder={placeholder} aria-invalid={err(k) ? "true" : undefined} />}
      {err(k) && <span className="op-ferr">{err(k)}</span>}
    </div>
  );
  return (
    <form className="op-form" onSubmit={(e) => { e.preventDefault(); onSave({ ...f, stars: Number(f.stars) || 0 }); }} noValidate>
      <h3 className="op-formtitle">{initial && initial.id ? `Edit ${initial.name}` : "Add a project"}</h3>
      <div className="op-fgrid">
        {field("name", "Project name", { max: 60, placeholder: "patchwork", required: true })}
        {field("description", "One-line summary", { max: 160, placeholder: "A calmer home for community knowledge.", required: true, wide: true })}
        {field("problem", "The problem", { max: 300, area: true, wide: true })}
        {field("solution", "Our solution", { max: 300, area: true, wide: true })}
        {field("why", "Why this", { max: 300, area: true, wide: true })}
        {field("language", "Main language", { max: 30, placeholder: "TypeScript" })}
        {field("license", "License", { max: 30, placeholder: "MIT" })}
        {field("version", "Version", { max: 20, placeholder: "v1.0.0" })}
        {field("stars", "GitHub stars", { type: "number" })}
        <div className="op-field">
          <label htmlFor={`${uid}-status`}>Status</label>
          <select id={`${uid}-status`} value={f.status} onChange={set("status")}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        </div>
        <div className="op-field">
          <label htmlFor={`${uid}-icon`}>Icon</label>
          <select id={`${uid}-icon`} value={f.icon} onChange={set("icon")}>{ICON_CHOICES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </div>
        {field("repoUrl", "GitHub link", { type: "url", max: 300, placeholder: "https://github.com/you/project" })}
        {field("liveUrl", "Live demo link", { type: "url", max: 300, placeholder: "https://" })}
        {field("storyUrl", "Build story / blog link", { type: "url", max: 300, placeholder: "https://" })}
      </div>
      {error && <p className="op-msg error" role="alert">{error}</p>}
      <div className="op-formbtns">
        <button type="submit" className="op-solid" disabled={busy}>{busy ? "Saving…" : "Save project"}</button>
        <button type="button" className="op-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

export default function Projects({ topSpace = 112 }) {
  const uid = useId();
  const [projects, setProjects] = useState([]);
  const [comments, setComments] = useState([]);
  const [phase, setPhase] = useState("loading"); // loading | ready | error
  const [loadError, setLoadError] = useState("");
  const [hover, setNewHover] = useState({});
  const [newestFirst, setNewestFirst] = useState(true);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [target, setTarget] = useState("all");
  const [msg, setMsg] = useState(null);
  const [posting, setPosting] = useState(false);
  const [flash, setFlash] = useState(null);

  const [token, setToken] = useState(readToken);
  const [loginOpen, setLoginOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [editing, setEditing] = useState(null); // null | {} (new) | project
  const [formBusy, setFormBusy] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [formFields, setFormFields] = useState(null);
  const taRef = useRef(null);
  const flashTimer = useRef(0);
  const isAdmin = !!token;

  const say = useCallback((message, type = "ok") => {
    setFlash({ message, type });
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 4500);
  }, []);
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  const load = useCallback(async () => {
    setPhase("loading");
    try {
      const [p, c] = await Promise.all([request("/projects"), request("/comments")]);
      if (!Array.isArray(p) || !Array.isArray(c)) throw new Error("The website can’t reach the projects server. Make sure the backend is running (npm run dev inside the server folder), then restart the website.");
      setProjects(p); setComments(c); setPhase("ready"); setLoadError("");
    } catch (e) { setLoadError(e.message); setPhase("error"); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const byId = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects]);
  const liveCount = projects.filter((p) => p.liveUrl).length;
  const shown = useMemo(
    () => [...comments].sort((a, b) => { const d = new Date(b.createdAt) - new Date(a.createdAt) || b.id - a.id; return newestFirst ? d : -d; }),
    [comments, newestFirst]
  );
  const targetValid = target === "all" || byId[target];

  /* ---- visitor actions ---- */
  const rate = async (p, n) => {
    const next = p.rating.mine === n ? 0 : n;
    const patch = (rating) => setProjects((list) => list.map((x) => (x.id === p.id ? { ...x, rating } : x)));
    patch({ ...p.rating, mine: next });
    try {
      const r = next ? await request(`/projects/${p.id}/rating`, { method: "PUT", body: { value: next } })
        : await request(`/projects/${p.id}/rating`, { method: "DELETE" });
      patch(r.rating);
    } catch (e) { patch(p.rating); say(e.message, "error"); }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) { setMsg({ type: "error", text: "Write a comment before posting." }); taRef.current && taRef.current.focus(); return; }
    setPosting(true);
    try {
      const c = await request("/comments", { method: "POST", body: { text: body, name, projectId: targetValid && target !== "all" ? target : null } });
      setComments((l) => [c, ...l]); setText(""); setNewestFirst(true);
      setMsg({ type: "ok", text: "Posted. Thank you for the feedback!" });
    } catch (err) { setMsg({ type: "error", text: err.message }); }
    setPosting(false);
  };

  const toggleHelpful = async (c) => {
    const patch = (v) => setComments((l) => l.map((x) => (x.id === c.id ? { ...x, ...v } : x)));
    patch({ liked: !c.liked, helpful: c.helpful + (c.liked ? -1 : 1) });
    try { patch(await request(`/comments/${c.id}/helpful`, { method: "POST" })); }
    catch (e) { patch({ liked: c.liked, helpful: c.helpful }); say(e.message, "error"); }
  };

  const reply = (c) => {
    setText(`@${c.name.split(" ")[0]} `);
    if (c.projectId && byId[c.projectId]) setTarget(c.projectId);
    setMsg(null);
    taRef.current && taRef.current.focus();
  };

  /* ---- team actions ---- */
  const signIn = async (e) => {
    e.preventDefault();
    setLoginErr("");
    try {
      await request("/admin/login", { method: "POST", token: pw.trim() });
      saveToken(pw.trim()); setToken(pw.trim()); setPw(""); setLoginOpen(false); say("Signed in as the team.");
    } catch (err) { setLoginErr(err.message); }
  };
  const signOut = () => { saveToken(""); setToken(""); setEditing(null); say("Signed out."); };
  const expired = (err) => { if (err.status === 401) { signOut(); setLoginOpen(true); setLoginErr("Your session ended. Please sign in again."); return true; } return false; };

  const saveProject = async (data) => {
    setFormBusy(true); setFormErr(""); setFormFields(null);
    try {
      const saved = editing && editing.id
        ? await request(`/projects/${editing.id}`, { method: "PUT", body: data, token })
        : await request("/projects", { method: "POST", body: data, token });
      setProjects((l) => (editing && editing.id ? l.map((p) => (p.id === saved.id ? { ...saved, rating: p.rating } : p)) : [...l, saved]));
      setEditing(null); say(editing && editing.id ? "Project updated." : "Project added.");
    } catch (err) { if (!expired(err)) { setFormErr(err.message); setFormFields(err.fields || null); } }
    setFormBusy(false);
  };

  const removeProject = async (p) => {
    if (!window.confirm(`Delete “${p.name}”? Its ratings and comments will be deleted too.`)) return;
    try {
      await request(`/projects/${p.id}`, { method: "DELETE", token });
      setProjects((l) => l.filter((x) => x.id !== p.id));
      setComments((l) => l.filter((c) => c.projectId !== p.id));
      say("Project deleted.");
    } catch (err) { if (!expired(err)) say(err.message, "error"); }
  };

  const removeComment = async (c) => {
    if (!window.confirm("Delete this comment?")) return;
    try { await request(`/comments/${c.id}`, { method: "DELETE", token }); setComments((l) => l.filter((x) => x.id !== c.id)); }
    catch (err) { if (!expired(err)) say(err.message, "error"); }
  };

  const projectLabel = (id) => (id && byId[id] ? `on ${byId[id].name}` : "on all projects");

  return (
    <section className="op" id="projects" aria-labelledby={`${uid}-title`} style={{ "--op-top": `${topSpace}px` }}>
      <style>{CSS}</style>

      <aside className="op-side">
        <div className="op-profile">
          <p className="op-mono">{TEXT.kicker}</p>
          <TeamLogo />
          <div className="op-intro">
            <p className="op-team">{TEXT.team}</p>
            <p className="op-about">{TEXT.about}</p>
          </div>
          <div className="op-members">
            <div className="op-faces">{TEXT.members.map((m, i) => <span className="op-face" key={i}>{m}</span>)}</div>
            <p className="op-mono">{TEXT.makers}</p>
          </div>
          <div className="op-rule" />
          <a className="op-selected" href="#projects" aria-current="page">
            <i /><b>Our projects</b><span className="op-mono">{pad(projects.length)}</span>
          </a>
          <div className="op-note">
            <span className="op-ico-grey"><Icon name="gitBranch" size={18} sw={1.6} /></span>
            <p>{TEXT.note[0]}<br />{TEXT.note[1]}</p>
          </div>
        </div>
        <div className="op-colophon">
          <p className="op-motto">{TEXT.motto[0]}<br />{TEXT.motto[1]}</p>
          <p className="op-notice">{TEXT.notice[0]}<br />{TEXT.notice[1]}<br />{TEXT.notice[2]}</p>
        </div>
      </aside>

      <div className="op-main">
        <div>
          <header className="op-head">
            <div className="op-masthead"><span>{TEXT.masthead}</span><span>{TEXT.mastheadRight}</span></div>
            <div className="op-titlerow">
              <h2 id={`${uid}-title`}>{TEXT.title}</h2>
              <div className="op-seal" aria-hidden="true"><Icon name="code" size={23} sw={1.6} /><span>{TEXT.sealLabel}</span></div>
            </div>
            <p className="op-lead">{TEXT.intro}</p>
          </header>

          <div className="op-toolbar">
            <div className="op-filter">
              <span className="op-sel"><Icon name="folder" size={16} sw={1.6} /><b>All projects</b><em>{pad(projects.length)}</em></span>
              <span className="op-mono">{liveCount} live {liveCount === 1 ? "demo" : "demos"}</span>
            </div>
            <div className="op-toolright">
              {isAdmin && !editing && (
                <button type="button" className="op-solid op-small" onClick={() => { setEditing({}); setFormErr(""); setFormFields(null); }}>
                  <Icon name="plus" size={13} sw={2.2} /> Add project
                </button>
              )}
              <span className="op-mono op-curated">{TEXT.curated}</span>
            </div>
          </div>

          <div className="op-live-region" role="status" aria-live="polite">
            {flash && <p className={"op-flash " + flash.type}>{flash.message}</p>}
          </div>

          {isAdmin && editing && (
            <ProjectForm key={editing.id || "new"} initial={editing} busy={formBusy} error={formErr} fieldErrors={formFields}
              onSave={saveProject} onCancel={() => setEditing(null)} />
          )}

          {phase === "loading" && <div className="op-state"><p className="op-mono">Loading projects…</p></div>}

          {phase === "error" && (
            <div className="op-state">
              <h3 className="op-statetitle">We couldn’t load the projects</h3>
              <p>{loadError}</p>
              <button type="button" className="op-solid" onClick={load}>Try again</button>
            </div>
          )}

          {phase === "ready" && projects.length === 0 && !editing && (
            <div className="op-empty">
              <div className="op-tile"><Icon name="folder" size={36} sw={1.5} /></div>
              <h3 className="op-statetitle">No projects yet</h3>
              <p>We’re building our first one. When it’s ready it will show up here, with its story, links and a place for you to rate it.</p>
              {isAdmin
                ? <button type="button" className="op-solid" onClick={() => setEditing({})}><Icon name="plus" size={14} sw={2.2} /> Add your first project</button>
                : <p className="op-mono">CHECK BACK SOON</p>}
            </div>
          )}

          {phase === "ready" && projects.map((p) => {
            const mine = p.rating.mine;
            const repo = safeUrl(p.repoUrl), live = safeUrl(p.liveUrl), story = safeUrl(p.storyUrl);
            return (
              <article className="op-repo" key={p.id} aria-label={p.name}>
                <div className="op-details">
                  <div className="op-summary">
                    <div className="op-tile"><Icon name={p.icon} size={36} sw={1.5} /></div>
                    <div className="op-ident">
                      <div className="op-namerow">
                        <h3>{p.name}</h3>
                        <span className="op-status"><i />{p.status}</span>
                      </div>
                      <p>{p.description}</p>
                    </div>
                    {isAdmin && (
                      <div className="op-adminbtns">
                        <button type="button" onClick={() => { setEditing(p); setFormErr(""); setFormFields(null); window.scrollTo?.({ top: document.getElementById("projects")?.offsetTop ?? 0, behavior: "smooth" }); }}>Edit</button>
                        <button type="button" className="danger" onClick={() => removeProject(p)}>Delete</button>
                      </div>
                    )}
                    {repo && <a className="op-corner" href={repo} target="_blank" rel="noopener noreferrer" aria-label={`Open ${p.name} repository`}><Icon name="arrowUpRight" size={18} sw={1.6} /></a>}
                  </div>

                  {(p.problem || p.solution || p.why) && (
                    <div className="op-why">
                      {p.problem && <div><p className="op-mono">THE PROBLEM</p><p>{p.problem}</p></div>}
                      {p.solution && <div><p className="op-mono">OUR SOLUTION</p><p>{p.solution}</p></div>}
                      {p.why && <div><p className="op-mono">WHY THIS</p><p>{p.why}</p></div>}
                    </div>
                  )}

                  <div className="op-links">
                    <div className="op-meta">
                      {p.language && <><i className="op-lang" /><span>{p.language}</span></>}
                      {p.license && <span>{p.license}</span>}
                      <span className="op-stat"><Icon name="starOutline" size={12} sw={1.8} />{p.stars}</span>
                      {p.version && <span>{p.version}</span>}
                    </div>
                    <div className="op-actions">
                      {live && <a className="op-live" href={live} target="_blank" rel="noopener noreferrer">Open live demo <Icon name="arrowUpRight" size={13} sw={2} /></a>}
                      {story && <a className="op-story" href={story} target="_blank" rel="noopener noreferrer"><Icon name="bookOpen" size={14} sw={1.7} /> Read the build story <Icon name="arrowRight" size={13} sw={1.8} /></a>}
                    </div>
                  </div>
                </div>

                <div className="op-rating">
                  <div className="op-score">
                    <p className="op-mono">COMMUNITY RATING</p>
                    <p className="op-avg"><strong>{p.rating.count ? p.rating.avg.toFixed(1) : "–"}</strong><span className="op-mono">/ 5</span></p>
                    <p className="op-count">{p.rating.count ? `${p.rating.count} thoughtful rating${p.rating.count === 1 ? "" : "s"}` : "No ratings yet"}</p>
                  </div>
                  <div className="op-rate">
                    <p>{mine ? "Your rating" : "How useful is it?"}</p>
                    <Stars value={mine} hover={hover[p.id] || 0} name={p.name}
                      onHover={(n) => setNewHover((h) => ({ ...h, [p.id]: n }))} onPick={(n) => rate(p, n)} />
                    <p className={"op-mono" + (mine ? " op-accent" : "")} aria-live="polite">{mine ? `${mine} / 5 · thank you!` : "Choose 1–5 stars"}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="op-comments">
          <div className="op-chead">
            <h3>{TEXT.commentsTitle}</h3>
            <span className="op-mono">{TEXT.commentsKicker}</span>
          </div>

          <div className="op-feedback">
            <form className="op-composer" onSubmit={submitComment} noValidate>
              <div className="op-ctx">
                <label htmlFor={`${uid}-c`}>What worked? What could be better?</label>
                <div className="op-select">
                  <select value={targetValid ? target : "all"} onChange={(e) => setTarget(e.target.value)} aria-label="Which project is this about?">
                    <option value="all">All projects</option>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <Icon name="chevronDown" size={12} sw={1.8} />
                </div>
              </div>
              <div className="op-input">
                <textarea id={`${uid}-c`} ref={taRef} value={text} maxLength={600}
                  onChange={(e) => { setText(e.target.value); if (msg) setMsg(null); }}
                  placeholder="Share an idea, a bug you found, or how you’re using a project…"
                  aria-invalid={msg && msg.type === "error" ? "true" : undefined} />
                <span className="op-mono">{text.length ? `${text.length} / 600` : "Plain text, up to 600 characters"}</span>
              </div>
              <div className="op-submit">
                <input className="op-name" type="text" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" />
                <button className="op-post" type="submit" disabled={posting}>{posting ? "Posting…" : "Post comment"} <Icon name="arrowRight" size={14} sw={2} /></button>
              </div>
              {msg && <p className={"op-msg " + msg.type} role={msg.type === "error" ? "alert" : "status"}>{msg.text}</p>}
              <p className="op-policy">No account needed. Keep it kind, specific, and constructive.</p>
            </form>

            <div className="op-discussion">
              <div className="op-dsum">
                <span className="op-mono">FROM THE COMMUNITY / {pad(comments.length)}</span>
                {comments.length > 1 && <button type="button" onClick={() => setNewestFirst((v) => !v)}>{newestFirst ? "Newest first ↓" : "Oldest first ↑"}</button>}
              </div>
              {phase === "ready" && comments.length === 0 && (
                <p className="op-nocomments">No comments yet. Be the first to share a thought.</p>
              )}
              <ul>
                {shown.map((c) => (
                  <li key={c.id}>
                    <span className="op-avatar">{initials(c.name)}</span>
                    <div className="op-cbody">
                      <div className="op-cmeta"><b>{c.name}</b><span className="op-mono">{timeAgo(c.createdAt)}</span></div>
                      <p className="op-ref">{projectLabel(c.projectId)}</p>
                      <p className="op-ctext">{c.text}</p>
                      <div className="op-cact">
                        <button type="button" onClick={() => reply(c)}>Reply</button>
                        <button type="button" aria-pressed={c.liked} className={c.liked ? "on" : ""} onClick={() => toggleHelpful(c)}
                          aria-label={`Mark helpful, ${c.helpful} so far`}>
                          <Icon name="thumbsUp" size={12} sw={1.8} /><span className="op-mono">{c.helpful}</span>
                        </button>
                        {isAdmin && <button type="button" className="danger" onClick={() => removeComment(c)}>Delete</button>}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="op-closing">
            <span>{TEXT.footLeft}</span>
            {isAdmin
              ? <button type="button" className="op-teamlink" onClick={signOut}>TEAM · SIGN OUT</button>
              : <button type="button" className="op-teamlink" onClick={() => setLoginOpen((v) => !v)} aria-expanded={loginOpen}>TEAM SIGN-IN</button>}
            <span>{TEXT.footRight}</span>
          </div>
          {loginOpen && !isAdmin && (
            <form className="op-login" onSubmit={signIn}>
              <label htmlFor={`${uid}-pw`}>Team password</label>
              <input id={`${uid}-pw`} type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
              <button type="submit" className="op-solid op-small" disabled={!pw.trim()}>Sign in</button>
              {loginErr && <p className="op-msg error" role="alert">{loginErr}</p>}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

/* All class names start with "op-" so they never clash with the rest of your site. */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&family=Instrument+Serif&display=swap');
.op{--bg:#f4f1e9;--card:#fcfaf5;--line:#d8d8cc;--ink:#22251f;--mut:#74766b;--accent:#6b0f0f;--accent-hover:#4a0a0a;--tint:#f1e6e3;--chip:#eae8de;
  --serif:'Instrument Serif',Georgia,serif;--mono:'IBM Plex Mono',ui-monospace,Menlo,monospace;--sans:Inter,system-ui,sans-serif;
  box-sizing:border-box;background:var(--bg);color:var(--ink);font-family:var(--sans);width:100%;max-width:none;min-height:100vh;margin:0;
  padding:var(--op-top,112px) 30px 56px;display:flex;gap:48px;align-items:stretch;text-align:left}
.op *,.op *:before,.op *:after{box-sizing:border-box}
.op p,.op h2,.op h3,.op ul{margin:0;padding:0}
.op ul{list-style:none}
.op button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
.op button:disabled{cursor:not-allowed;opacity:.6}
.op a{color:inherit;text-decoration:none}
.op :focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:4px}
.op-mono{font-family:var(--mono);font-size:10px;color:var(--mut)}
.op-accent{color:var(--accent)!important}
/* shared buttons */
.op button.op-solid{display:inline-flex;align-items:center;gap:8px;background:var(--accent);color:#fff;border-radius:6px;padding:11px 16px;font-size:12px;font-weight:600;white-space:nowrap;transition:background .2s}
.op button.op-solid:hover:not(:disabled){background:var(--accent-hover)}
.op button.op-small{padding:8px 12px;font-size:11px}
.op button.op-ghost{border:1px solid var(--line);border-radius:6px;padding:10px 16px;font-size:12px;font-weight:500;color:var(--ink)}
.op button.op-ghost:hover:not(:disabled){border-color:var(--accent);color:var(--accent)}
/* sidebar */
.op-side{width:196px;flex:none;border-right:1px solid var(--line);padding-right:28px;display:flex;flex-direction:column;justify-content:space-between}
.op-profile{display:flex;flex-direction:column;gap:28px}
.op-intro{display:flex;flex-direction:column;gap:12px}
.op-team{font:400 31px/1.02 var(--serif)}
.op-about{font-size:12px;line-height:1.65;color:var(--mut)}
.op-members{display:flex;flex-direction:column;gap:10px}
.op-faces{display:flex}
.op-face{width:30px;height:30px;border-radius:50%;background:var(--chip);border:2px solid var(--bg);display:grid;place-items:center;font:400 9px var(--mono);margin-right:-5px}
.op-face:last-child{margin-right:0}
.op-rule{height:1px;background:var(--line)}
.op-selected{display:flex;align-items:center;gap:8px}
.op-selected i{width:5px;height:5px;border-radius:50%;background:var(--accent);flex:none}
.op-selected b{font-size:13px;font-weight:600;color:var(--accent);white-space:nowrap}
.op-note{display:flex;flex-direction:column;gap:8px;font-size:11px;line-height:1.6;color:var(--mut)}
.op-ico-grey{color:var(--mut);display:inline-flex}
.op-colophon{display:flex;flex-direction:column;gap:14px;padding:80px 0 4px}
.op-motto{font:400 26px/1.12 var(--serif)}
.op-notice{font:400 9px/1.6 var(--mono);color:var(--mut)}
/* main */
.op-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:40px}
.op-head{display:flex;flex-direction:column;gap:17px;padding-bottom:32px}
.op-masthead{display:flex;justify-content:space-between;gap:16px;font:400 10px var(--mono);color:var(--mut)}
.op-titlerow{display:flex;align-items:center;justify-content:space-between;gap:16px}
.op h2{font:400 76px/1.06 var(--serif);letter-spacing:0}
.op-seal{width:80px;height:80px;flex:none;border:1px solid var(--line);border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;color:var(--accent)}
.op-seal span{font:400 8px var(--mono);color:var(--mut);text-align:center;line-height:1.1}
.op-lead{font-size:15px;line-height:1.6;color:var(--mut);max-width:530px}
.op-toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:49px;border-top:1px solid var(--ink);border-bottom:1px solid var(--ink);flex-wrap:wrap;padding:6px 0}
.op-filter,.op-toolright{display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.op-sel{display:inline-flex;align-items:center;gap:8px;color:var(--accent)}
.op-sel b{font-size:12px;font-weight:600}
.op-sel em{font:400 10px var(--mono);font-style:normal}
.op-live-region{min-height:0}
.op p.op-flash{margin:12px 0;padding:10px 14px;border-radius:6px;font-size:12px;font-weight:500;background:var(--tint);color:var(--accent)}
.op p.op-flash.error{background:#fbe9e7;color:#b3261e}
/* states */
.op-state,.op-empty{background:var(--card);border:1px solid var(--line);border-top:0;padding:40px 24px;display:flex;flex-direction:column;align-items:flex-start;gap:14px}
.op-empty{border:1px dashed #b9b9aa;border-top:1px dashed #b9b9aa;margin-top:24px;align-items:center;text-align:center;padding:56px 24px;gap:14px}
.op-empty>p:not(.op-mono){max-width:46ch;font-size:13px;line-height:1.6;color:var(--mut)}
.op-state>p:not(.op-mono){font-size:13px;color:var(--mut)}
.op h3.op-statetitle{font:400 28px/1.15 var(--serif);color:var(--ink)}
/* repo card */
.op-repo{background:var(--card);border:solid var(--line);border-width:0 1px 1px;padding:26px 24px;display:flex;gap:24px;align-items:stretch}
.op-details{flex:1;min-width:0;display:flex;flex-direction:column;gap:21px}
.op-summary{display:flex;align-items:center;gap:16px}
.op-tile{width:58px;height:58px;flex:none;border-radius:8px;background:var(--tint);color:var(--accent);display:grid;place-items:center}
.op-ident{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px}
.op-namerow{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.op h3{font:500 21px var(--mono);color:var(--accent);overflow-wrap:anywhere}
.op-status{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line);border-radius:100px;padding:4px 8px;font:400 9px var(--mono);color:var(--mut);white-space:nowrap}
.op-status i{width:4px;height:4px;border-radius:50%;background:var(--mut)}
.op-ident>p{font-size:13px;overflow-wrap:anywhere}
.op-adminbtns{display:flex;gap:12px;flex:none;font:500 11px var(--mono)}
.op-adminbtns button{color:var(--accent);text-decoration:underline;text-underline-offset:3px}
.op-adminbtns button.danger,.op-cact button.danger{color:#b3261e}
.op a.op-corner{color:var(--mut);display:inline-flex;flex:none;transition:color .2s,transform .2s}
.op a.op-corner:hover{color:var(--accent);transform:translate(2px,-2px)}
.op-why{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:24px}
.op-why>div{display:flex;flex-direction:column;gap:7px}
.op-why .op-mono{font-size:9px}
.op-why p:last-child{font-size:12px;line-height:1.55;overflow-wrap:anywhere}
.op-links{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.op-meta{display:flex;align-items:center;gap:10px;font:400 10px var(--mono);color:var(--mut);flex-wrap:wrap}
.op-stat{display:inline-flex;align-items:center;gap:8px}
.op-lang{width:6px;height:6px;border-radius:50%;background:var(--accent)}
.op-actions{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.op a.op-live{display:inline-flex;align-items:center;gap:8px;background:var(--accent);color:#fff!important;border-radius:6px;padding:9px 12px;font-size:11px;font-weight:600;white-space:nowrap;transition:background .2s}
.op a.op-live:hover{background:var(--accent-hover)}
.op a.op-story{display:inline-flex;align-items:center;gap:7px;color:var(--accent);font-size:11px;font-weight:500;white-space:nowrap}
.op a.op-story:hover{text-decoration:underline;text-underline-offset:3px}
/* rating */
.op-rating{width:144px;flex:none;border-left:1px solid var(--line);padding-left:20px;display:flex;flex-direction:column;justify-content:space-between;gap:24px}
.op-score{display:flex;flex-direction:column;gap:8px}
.op-score .op-mono{font-size:9px}
.op-avg{display:flex;align-items:baseline;gap:6px}
.op-avg strong{font:400 38px/1.15 var(--serif)}
.op-count{font-size:10px;color:var(--mut)}
.op-rate{display:flex;flex-direction:column;gap:9px}
.op-rate>p:first-child{font-size:11px;font-weight:500;white-space:nowrap}
.op-rate .op-mono{font-size:9px;white-space:nowrap}
.op-stars{display:flex;gap:5px}
.op-star{display:inline-flex;transition:transform .15s}
.op-star:hover{transform:scale(1.15)}
/* team form */
.op-form{background:var(--card);border:1px solid var(--line);border-top:0;padding:26px 24px;display:flex;flex-direction:column;gap:18px}
.op-formtitle,.op .op-formtitle{font:400 28px/1.15 var(--serif);color:var(--ink)}
.op-fgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 16px}
.op-field{display:flex;flex-direction:column;gap:6px;min-width:0}
.op-field.wide{grid-column:span 2}
.op-field label{font:500 11px var(--sans);color:var(--ink)}
.op-field label i{color:var(--accent);font-style:normal}
.op-field input,.op-field textarea,.op-field select,.op-login input{width:100%;border:1px solid var(--line);border-radius:6px;background:var(--bg);padding:9px 11px;font:400 12px/1.5 var(--sans);color:var(--ink);resize:vertical}
.op-field input:focus,.op-field textarea:focus,.op-field select:focus,.op-login input:focus{outline:0;border-color:var(--accent)}
.op-field [aria-invalid="true"]{border-color:#b3261e}
.op-ferr{font-size:10px;color:#b3261e}
.op-formbtns{display:flex;gap:12px;flex-wrap:wrap}
/* comments */
.op-comments{display:flex;flex-direction:column;gap:24px}
.op-chead{display:flex;align-items:baseline;justify-content:space-between;gap:16px;flex-wrap:wrap}
.op-chead h3{font:400 36px/1.2 var(--serif);color:var(--ink)}
.op-feedback{display:flex;gap:32px;align-items:flex-start}
.op-composer{width:560px;flex:none;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:22px;display:flex;flex-direction:column;gap:16px}
.op-ctx{display:flex;align-items:center;justify-content:space-between;gap:12px}
.op-ctx label{font-size:12px;font-weight:600}
.op-select{position:relative;display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:6px;color:var(--ink);max-width:180px}
.op-select select{appearance:none;-webkit-appearance:none;background:transparent;border:0;font:400 10px var(--mono);color:var(--ink);padding:7px 28px 7px 10px;cursor:pointer;border-radius:6px;max-width:100%;text-overflow:ellipsis}
.op-select svg{position:absolute;right:10px;pointer-events:none}
.op-input{background:var(--bg);border:1px solid var(--line);border-radius:6px;height:116px;padding:14px;display:flex;flex-direction:column;justify-content:space-between;gap:6px}
.op-input:focus-within{border-color:var(--accent)}
.op-input textarea{flex:1;min-height:0;width:100%;resize:none;border:0;outline:0;background:transparent;font:400 12px/1.6 var(--sans);color:var(--ink)}
.op-input textarea::placeholder,.op-name::placeholder{color:var(--mut);opacity:1}
.op-input .op-mono{font-size:9px}
.op-submit{display:flex;align-items:center;gap:12px}
.op-name{flex:1;min-width:0;height:38px;border:1px solid var(--line);border-radius:6px;background:transparent;padding:0 12px;font:400 11px var(--sans);color:var(--ink)}
.op-name:focus{outline:0;border-color:var(--accent)}
.op button.op-post{display:inline-flex;align-items:center;gap:9px;height:38px;padding:0 15px;background:var(--accent);color:#fff;border-radius:6px;font-size:11px;font-weight:600;white-space:nowrap;transition:background .2s}
.op button.op-post:hover:not(:disabled){background:var(--accent-hover)}
.op-policy{font-size:10px;line-height:1.5;color:var(--mut)}
.op-msg{font-size:11px;font-weight:500}
.op-msg.error{color:#b3261e}.op-msg.ok{color:var(--accent)}
.op-discussion{flex:1;min-width:0;display:flex;flex-direction:column;gap:19px}
.op-dsum{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:10px;color:var(--mut)}
.op-dsum button{font-size:10px;color:var(--mut)}.op-dsum button:hover{color:var(--accent)}
.op p.op-nocomments{font-size:12px;line-height:1.6;color:var(--mut);padding:18px;border:1px dashed #b9b9aa;border-radius:8px}
.op-discussion ul{display:flex;flex-direction:column}
.op-discussion li{display:flex;gap:12px;align-items:flex-start;padding:0 0 19px}
.op-discussion li+li{border-top:1px solid var(--line);padding-top:19px}
.op-discussion li:last-child{padding-bottom:0}
.op-avatar{width:32px;height:32px;flex:none;border-radius:50%;background:var(--chip);display:grid;place-items:center;font:400 10px var(--mono)}
.op-cbody{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}
.op-cmeta{display:flex;align-items:center;justify-content:space-between;gap:12px}
.op-cmeta b{font-size:12px;font-weight:600;overflow-wrap:anywhere}
.op-cmeta .op-mono{font-size:9px;white-space:nowrap}
.op-ref{font:400 9px var(--mono);color:var(--accent)}
.op-ctext{font-size:12px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
.op-cact{display:flex;align-items:center;gap:16px}
.op-cact button{display:inline-flex;align-items:center;gap:5px;font-size:10px;color:var(--mut)}
.op-cact button:hover,.op-cact button.on{color:var(--accent)}
.op-cact button.danger:hover{color:#b3261e}
.op-cact .op-mono{font-size:9px;color:inherit}
.op-closing{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:16px;font:400 9px var(--mono);color:var(--mut)}
.op-teamlink{font:400 9px var(--mono);color:var(--mut);letter-spacing:.04em}
.op-teamlink:hover{color:var(--accent)}
.op-login{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:14px 16px}
.op-login label{font-size:12px;font-weight:600}
.op-login input{flex:1;min-width:180px;max-width:320px;resize:none}
@media(max-width:1180px){
  .op-feedback{flex-direction:column;align-items:stretch}
  .op-composer{width:100%}
  .op-fgrid{grid-template-columns:repeat(2,1fr)}
}
@media(max-width:960px){
  .op{flex-direction:column;padding:var(--op-top,112px) 30px 40px;gap:32px;min-height:0}
  .op-side{width:100%;border-right:0;border-bottom:1px solid var(--line);padding:0 0 28px}
  .op-profile{gap:22px}
  .op-colophon{display:none}
  .op h2{font-size:52px}
  .op-seal{display:none}
  .op-repo{flex-direction:column}
  .op-rating{width:100%;border-left:0;border-top:1px solid var(--line);padding:20px 0 0;flex-direction:row;flex-wrap:wrap;align-items:flex-start;gap:24px 40px}
  .op-summary{flex-wrap:wrap}
}
@media(max-width:560px){
  .op h2{font-size:42px}
  .op-masthead span:last-child{display:none}
  .op-chead h3{font-size:28px}
  .op-composer{padding:16px}
  .op-ctx{flex-direction:column;align-items:flex-start}
  .op-submit{flex-direction:column;align-items:stretch}
  .op-curated{display:none}
  .op-fgrid{grid-template-columns:1fr}
  .op-field.wide{grid-column:auto}
  .op-form{padding:20px 16px}
}
@media(prefers-reduced-motion:reduce){.op *{transition:none!important}}
`;