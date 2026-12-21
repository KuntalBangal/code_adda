// import { HACKATHONS } from "../data";
// import { Reveal } from "./common";

// export default function Hackathons() {
//   return (
//     <section id="hackathons">
//       <h2>Previous hackathons</h2>
//       <p className="lead">Where we competed and what we shipped.</p>
//       <div className="hk">
//         {HACKATHONS.map((h, i) => (
//           <Reveal className="card" key={i}>
//             <div className="yr">{h.year}</div>
//             <div><h3 style={{ margin: "0 0 .4rem" }}>{h.name}</h3><p>Built: <b>{h.project}</b></p></div>
//             <span className="badge">{h.badge}</span>
//           </Reveal>
//         ))}
//       </div>
//     </section>
//   );
// }
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

/* =====================================================================
   WHERE THE BACKEND LIVES
   While developing, Vite forwards "/api" to http://localhost:4000 (see vite.config.js).
   When you publish, set VITE_API_URL to your deployed API, e.g. https://api.your-site.com/api
   ===================================================================== */
const API = (import.meta.env && import.meta.env.VITE_API_URL) || "/api";

/* Text on the page - edit freely */
const TEXT = {
  team: "code_ADDA",
  archive: "THE HACKATHON ARCHIVE",
  kicker: "BUILT TOGETHER. RECOGNISED TOGETHER.",
  title: "Our hackathon honour roll.",
  intro: "Where we competed, what we built, and the results we brought home.",
  stampTop: "IDEAS INTO",
  stampBottom: "ACHIEVEMENTS",
  cabinet: "The trophy cabinet",
  cabinetNote: "EVERY ENTRY HAS A STORY. EXPLORE THE DETAILS ↓",
  footRight: "code_ADDA / KEEP BUILDING.",
  emptyTitle: "The cabinet is empty — for now.",
  emptyText: "Our hackathon results will appear here as soon as the team adds them.",
};

const RESULTS = ["Winner", "Finalist", "Top 10", "Participant"];
const TAGLINE = {
  Winner: "One build. A winning finish.",
  Finalist: "Made it to the final round.",
  "Top 10": "Among the best ten.",
  Participant: "Built it. Shipped it. Learned loads.",
};
const WORDS = ["ZERO", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE", "TEN"];
const two = (n) => String(n).padStart(2, "0");
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
const safeImg = (u) => (/^https?:\/\//i.test(u || "") || /^\/(?!\/)\S*$/.test(u || "") ? u : "");

const EMPTY_FORM = { year: new Date().getFullYear(), name: "", result: "Participant", projectName: "", overview: "", track: "", team: "", link: "", imageUrl: "" };

/* ---------- tiny API client ---------- */
const readToken = () => { try { return sessionStorage.getItem("adda_admin") || ""; } catch { return ""; } };
const saveToken = (t) => { try { t ? sessionStorage.setItem("adda_admin", t) : sessionStorage.removeItem("adda_admin"); } catch { /* private mode */ } };

async function request(path, { method = "GET", body, token } = {}) {
  const headers = {};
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
const ICONS = {
  trophy: <><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" /><path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" /><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" /><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" /></>,
  medal: <><path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15" /><path d="M11 12 5.12 2.2" /><path d="m13 12 5.88-9.8" /><path d="M8 7h8" /><circle cx="12" cy="17" r="5" /><path d="M12 18v-2h-.5" /></>,
  award: <><path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526" /><circle cx="12" cy="8" r="6" /></>,
  code: <><path d="m16 18 6-6-6-6" /><path d="m8 6-6 6 6 6" /></>,
  link: <><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></>,
  arrowRight: <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>,
  arrowUpRight: <><path d="M7 7h10v10" /><path d="M7 17 17 7" /></>,
  plus: <><path d="M5 12h14" /><path d="M12 5v14" /></>,
  x: <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
};
function Icon({ name, size = 14, sw = 1.8 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ICONS[name] || ICONS.award}
    </svg>
  );
}
const badgeIcon = (r) => (r === "Winner" ? "trophy" : r === "Finalist" ? "medal" : r === "Top 10" ? "award" : "code");

/* Drawn artwork used when an entry has no photo of its own */
function Art({ result }) {
  const gold = <linearGradient id="hk-gold" x1="0" x2="1"><stop offset="0" stopColor="#e9c46a" /><stop offset=".5" stopColor="#b8862b" /><stop offset="1" stopColor="#8a5f17" /></linearGradient>;
  return (
    <svg className="hk-art" viewBox="0 0 200 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`${result} artwork`}>
      <defs>{gold}</defs>
      <rect width="200" height="180" fill="#dcc3b8" />
      <rect x="38" y="20" width="124" height="140" fill="#cfb1a5" opacity=".55" />
      <ellipse cx="100" cy="158" rx="62" ry="7" fill="#6b0f0f" opacity=".18" />
      {result === "Winner" && (
        <g>
          <rect x="72" y="136" width="56" height="16" rx="2" fill="#7a1a1f" />
          <rect x="92" y="112" width="16" height="26" fill="url(#hk-gold)" />
          <path d="M70 52h60v28a30 30 0 0 1-60 0z" fill="url(#hk-gold)" />
          <path d="M70 60H56a6 6 0 0 0 0 12c4 0 10 2 14 8M130 60h14a6 6 0 0 1 0 12c-4 0-10 2-14 8" fill="none" stroke="url(#hk-gold)" strokeWidth="6" strokeLinecap="round" />
          <path d="M82 58v26" stroke="#fff" strokeOpacity=".4" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {result === "Finalist" && (
        <g>
          <path d="M80 30l20 46 20-46z" fill="#7a1a1f" />
          <circle cx="100" cy="102" r="34" fill="url(#hk-gold)" />
          <circle cx="100" cy="102" r="24" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="3" />
          <path d="M100 88l4.5 9.5 10.5 1.4-7.7 7.3 2 10.3-9.3-5.1-9.3 5.1 2-10.3-7.7-7.3 10.5-1.4z" fill="#fff" fillOpacity=".8" />
        </g>
      )}
      {result === "Top 10" && (
        <g>
          <path d="M100 38l40 22v46l-40 22-40-22V60z" fill="#7a1a1f" />
          <path d="M100 48l31 17v36l-31 17-31-17V65z" fill="none" stroke="#e9c46a" strokeWidth="3" />
          <text x="100" y="97" textAnchor="middle" fontFamily="Georgia,serif" fontSize="34" fill="#e9c46a">10</text>
        </g>
      )}
      {result === "Participant" && (
        <g>
          <rect x="56" y="54" width="88" height="62" rx="6" fill="#7a1a1f" />
          <rect x="62" y="60" width="76" height="50" rx="3" fill="#2b0a0d" />
          <path d="M86 78l-10 8 10 8M114 78l10 8-10 8M104 74l-8 24" fill="none" stroke="#e9c46a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M46 124h108l-8 12H54z" fill="#a8808a" />
        </g>
      )}
    </svg>
  );
}

function Photo({ entry }) {
  const [failed, setFailed] = useState(false);
  const src = safeImg(entry.imageUrl);
  if (!src || failed) return <Art result={entry.result} />;
  return <img className="hk-photo" src={src} alt={`${entry.name} — ${entry.result}`} onError={() => setFailed(true)} />;
}

/* ---------- entry form (team only) ---------- */
function EntryForm({ initial, busy, error, fields, onSave, onCancel }) {
  const uid = useId();
  const [f, setF] = useState(() => Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, initial && initial[k] != null ? initial[k] : EMPTY_FORM[k]])));
  const firstRef = useRef(null);
  useEffect(() => {
    firstRef.current && firstRef.current.focus();
    const onKey = (e) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const field = (k, label, { max, area, type = "text", placeholder, required, wide, ref } = {}) => (
    <div className={`hk-f${wide ? " wide" : ""}`}>
      <label htmlFor={`${uid}-${k}`}>{label}{required && <i> *</i>}</label>
      {area
        ? <textarea id={`${uid}-${k}`} rows={4} maxLength={max} value={f[k]} onChange={set(k)} placeholder={placeholder} aria-invalid={!!(fields && fields[k])} />
        : <input id={`${uid}-${k}`} ref={ref} type={type} maxLength={max} value={f[k]} onChange={set(k)} placeholder={placeholder} required={required} aria-invalid={!!(fields && fields[k])} />}
      {fields && fields[k] && <span className="hk-ferr-field" role="alert">{fields[k]}</span>}
    </div>
  );
  return (
    <div className="hk-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <form className="hk-form" role="dialog" aria-modal="true" aria-label={initial && initial.id ? "Edit hackathon entry" : "Add hackathon entry"}
        onSubmit={(e) => { e.preventDefault(); onSave({ ...f, year: Number(f.year) }); }}>
        <div className="hk-formhead">
          <h3>{initial && initial.id ? "Edit entry" : "Add a hackathon"}</h3>
          <button type="button" className="hk-iconbtn" onClick={onCancel} aria-label="Close"><Icon name="x" size={16} /></button>
        </div>
        <div className="hk-grid">
          {field("name", "Hackathon name", { max: 80, required: true, placeholder: "Smart India Hackathon", wide: true, ref: firstRef })}
          {field("year", "Year", { type: "number", required: true })}
          <div className="hk-f">
            <label htmlFor={`${uid}-result`}>Result</label>
            <select id={`${uid}-result`} value={f.result} onChange={set("result")}>{RESULTS.map((r) => <option key={r}>{r}</option>)}</select>
          </div>
          {field("projectName", "Project we built", { max: 80, placeholder: "FixMyCity", wide: true })}
          {field("overview", "Short overview", { max: 500, area: true, wide: true, placeholder: "The problem, the solution, and what the team built." })}
          {field("track", "Track / theme", { max: 80, placeholder: "Smart cities" })}
          {field("team", "Team members", { max: 160, placeholder: "Kuntal, Aman, Riya" })}
          {field("link", "Demo or repository link", { type: "url", max: 300, placeholder: "https://github.com/you/project", wide: true })}
          {field("imageUrl", "Photo (optional)", { max: 300, placeholder: "https://… or /hackathons/trophy.jpg", wide: true })}
        </div>
        <p className="hk-hint">Photo: paste an https link, or put the image in your site’s <b>public/hackathons</b> folder and write <b>/hackathons/your-file.jpg</b>. Leave empty to use the built-in artwork.</p>
        {error && <p className="hk-ferr" role="alert">{error}</p>}
        <div className="hk-formfoot">
          <button type="button" className="hk-btn ghost" onClick={onCancel}>Cancel</button>
          <button type="submit" className="hk-btn" disabled={busy}>{busy ? "Saving…" : "Save entry"}</button>
        </div>
      </form>
    </div>
  );
}

/* ---------- the page ---------- */
export default function Hackathons({ topSpace = 0, showHeader = true }) {
  const uid = useId();
  const [items, setItems] = useState([]);
  const [phase, setPhase] = useState("loading"); // loading | ready | error
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState("all");
  const [newest, setNewest] = useState(true);
  const [selId, setSelId] = useState(null);
  const [token, setToken] = useState(readToken);
  const [loginOpen, setLoginOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [editing, setEditing] = useState(null); // null | {} (new) | entry
  const [formBusy, setFormBusy] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [formFields, setFormFields] = useState(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const [flash, setFlash] = useState("");
  const flashTimer = useRef(null);
  const isAdmin = !!token;

  const say = (m) => { setFlash(m); clearTimeout(flashTimer.current); flashTimer.current = setTimeout(() => setFlash(""), 3500); };
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  const load = useCallback(async () => {
    setPhase("loading");
    try {
      const list = await request("/hackathons");
      if (!Array.isArray(list)) throw new Error("The website can’t reach the hackathon server. Make sure the backend is running (npm run dev inside the server folder), then restart the website.");
      setItems(list); setPhase("ready"); setLoadError("");
    } catch (e) { setLoadError(e.message); setPhase("error"); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const c = { Winner: 0, Finalist: 0, "Top 10": 0, Participant: 0 };
    const yr = { Winner: [], Finalist: [], "Top 10": [] };
    for (const h of items) { c[h.result] = (c[h.result] || 0) + 1; if (yr[h.result]) yr[h.result].push(h.year); }
    return { c, yr };
  }, [items]);

  const shown = useMemo(() => {
    let l = items;
    if (filter === "winner") l = items.filter((h) => h.result === "Winner");
    if (filter === "podium") l = items.filter((h) => h.result === "Finalist" || h.result === "Top 10");
    return newest ? l : [...l].reverse();
  }, [items, filter, newest]);

  const selected = shown.find((h) => h.id === selId) || shown[0] || null;
  useEffect(() => { setConfirmDel(false); }, [selected && selected.id]);

  const years = items.map((h) => h.year);
  const range = years.length ? (Math.min(...years) === Math.max(...years) ? `${Math.min(...years)}` : `${Math.min(...years)} — ${Math.max(...years)}`) : `${new Date().getFullYear()}`;

  const statSub = (r, one, many) => {
    const ys = counts.yr[r];
    if (!ys.length) return "NOT YET — KEEP BUILDING";
    return ys.length === 1 ? `${ys[0]} · ${one}` : `${ys.length} ${many}`;
  };

  /* ---- team actions ---- */
  const signIn = async (e) => {
    e.preventDefault(); setLoginErr("");
    try {
      await request("/admin/login", { method: "POST", token: pw.trim() });
      saveToken(pw.trim()); setToken(pw.trim()); setPw(""); setLoginOpen(false); say("Signed in as the team.");
    } catch (err) { setLoginErr(err.message); }
  };
  const signOut = () => { saveToken(""); setToken(""); setEditing(null); say("Signed out."); };
  const expired = (err) => { if (err.status === 401) { signOut(); setLoginOpen(true); setLoginErr("Your session ended. Please sign in again."); return true; } return false; };

  const save = async (data) => {
    setFormBusy(true); setFormErr(""); setFormFields(null);
    try {
      const saved = editing && editing.id
        ? await request(`/hackathons/${editing.id}`, { method: "PUT", body: data, token })
        : await request("/hackathons", { method: "POST", body: data, token });
      await load();
      setSelId(saved.id); setEditing(null); say(editing && editing.id ? "Entry updated." : "Entry added.");
    } catch (err) {
      if (!expired(err)) { setFormErr(err.message); setFormFields(err.fields || null); }
    } finally { setFormBusy(false); }
  };
  const remove = async () => {
    if (!selected) return;
    try {
      await request(`/hackathons/${selected.id}`, { method: "DELETE", token });
      setItems((l) => l.filter((h) => h.id !== selected.id)); setSelId(null); setConfirmDel(false); say("Entry deleted.");
    } catch (err) { if (!expired(err)) say(err.message); }
  };
  const openForm = (entry) => { setFormErr(""); setFormFields(null); setEditing(entry); };
  const closeForm = useCallback(() => setEditing(null), []);

  const tabs = [
    ["all", `All entries (${items.length})`],
    ["winner", `Winner (${counts.c.Winner})`],
    ["podium", `Finalist & Top 10 (${counts.c.Finalist + counts.c["Top 10"]})`],
  ];
  const link = selected ? safeUrl(selected.link) : "";

  return (
    <section className="hk" id ="hackathons" style={{ "--hk-top": `${topSpace}px` }} aria-labelledby={`${uid}-title`}>
      <style>{CSS}</style>
      <div className="hk-wrap">
        {showHeader && (
          <header className="hk-top">
            <span className="hk-brand">{TEXT.team}</span>
            <span className="hk-mono hk-topright"><b>{TEXT.archive}</b><span>{range}</span></span>
          </header>
        )}

        <div className="hk-hero">
          <div>
            <p className="hk-mono hk-kicker">{TEXT.kicker}</p>
            <h1 id={`${uid}-title`} className="hk-title">{TEXT.title}</h1>
            <p className="hk-intro">{TEXT.intro}</p>
          </div>
          <div className="hk-stamp" aria-hidden="true">
            <span>{TEXT.stampTop}</span><Icon name="code" size={16} sw={1.6} /><span>{TEXT.stampBottom}</span>
          </div>
        </div>

        <div className="hk-stats">
          <div className="hk-stat hot">
            <b>{two(items.length)}</b>
            <span className="hk-sl">Hackathons participated</span>
            <span className="hk-mono">{items.length ? `${WORDS[items.length] || items.length} ${items.length === 1 ? "ENTRY" : "ENTRIES"} IN THE ARCHIVE` : "NOTHING IN THE ARCHIVE YET"}</span>
          </div>
          <div className="hk-stat"><b>{two(counts.c.Winner)}</b><span className="hk-sl">Winner</span><span className="hk-mono">{statSub("Winner", "WINNING ENTRY", "WINNING ENTRIES")}</span></div>
          <div className="hk-stat"><b>{two(counts.c.Finalist)}</b><span className="hk-sl">Finalist</span><span className="hk-mono">{statSub("Finalist", "FINALIST ENTRY", "FINALIST ENTRIES")}</span></div>
          <div className="hk-stat"><b>{two(counts.c["Top 10"])}</b><span className="hk-sl">Top 10</span><span className="hk-mono">{statSub("Top 10", "TOP-TEN ENTRY", "TOP-TEN ENTRIES")}</span></div>
        </div>

        <div className="hk-cabhead">
          <h2>{TEXT.cabinet}</h2>
          <div className="hk-cabright">
            {isAdmin && <button type="button" className="hk-btn small" onClick={() => openForm({})}><Icon name="plus" size={13} sw={2.2} /> Add hackathon</button>}
            <span className="hk-mono">{TEXT.cabinetNote}</span>
          </div>
        </div>

        {phase === "loading" && <p className="hk-state" role="status">Loading the archive…</p>}
        {phase === "error" && (
          <div className="hk-state err" role="alert">
            <p>{loadError}</p>
            <button type="button" className="hk-btn small" onClick={load}>Try again</button>
          </div>
        )}
        {phase === "ready" && items.length === 0 && (
          <div className="hk-empty">
            <Art result="Winner" />
            <div>
              <h3>{TEXT.emptyTitle}</h3>
              <p>{TEXT.emptyText}</p>
              {isAdmin
                ? <button type="button" className="hk-btn" onClick={() => openForm({})}><Icon name="plus" size={14} sw={2.2} /> Add your first hackathon</button>
                : <span className="hk-mono">CHECK BACK SOON</span>}
            </div>
          </div>
        )}

        {phase === "ready" && items.length > 0 && (
          <div className="hk-cabinet">
            <div className="hk-listcol">
              <div className="hk-filters">
                <div className="hk-tabs" role="tablist" aria-label="Filter entries">
                  {tabs.map(([k, label]) => (
                    <button key={k} type="button" role="tab" aria-selected={filter === k} className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{label}</button>
                  ))}
                </div>
                <button type="button" className="hk-mono hk-sort" onClick={() => setNewest((v) => !v)} aria-label={`Sort ${newest ? "oldest" : "newest"} first`}>{newest ? "NEWEST ↓" : "OLDEST ↑"}</button>
              </div>

              {shown.length === 0 && <p className="hk-none">No entries in this view yet.</p>}
              <ul className="hk-list">
                {shown.map((h) => {
                  const on = selected && selected.id === h.id;
                  return (
                    <li key={h.id}>
                      <button type="button" className={`hk-entry${on ? " on" : ""}`} aria-pressed={on} onClick={() => setSelId(h.id)}>
                        <span className="hk-eyear">{h.year}</span>
                        <span className="hk-badge"><Icon name={badgeIcon(h.result)} size={12} />{h.result}</span>
                        <span className="hk-ename">{h.name}</span>
                        <span className="hk-ebuilt">Built: {h.projectName || "—"}</span>
                        {on && <span className="hk-mono hk-esel">SELECTED ENTRY / DETAILS OPEN →</span>}
                        <span className="hk-earrow"><Icon name={on ? "arrowRight" : "arrowUpRight"} size={on ? 16 : 14} /></span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {selected && (
              <aside className="hk-detail" aria-live="polite" aria-label="Entry details">
                <div className="hk-dtop hk-mono"><span>INSIDE THE ENTRY</span><span>{selected.year}</span></div>
                <div className="hk-dhero">
                  <div className="hk-dres">
                    <span className="hk-mono">THE RESULT</span>
                    <h3>{selected.result}.</h3>
                    <p>{TAGLINE[selected.result]}</p>
                  </div>
                  <div className="hk-dpic"><Photo key={selected.id + selected.imageUrl} entry={selected} /></div>
                </div>
                <div className="hk-dsec">
                  <span className="hk-mono">COMPETITION</span>
                  <h4>{selected.name}</h4>
                </div>
                <div className="hk-dsec">
                  <span className="hk-mono">THE BUILD</span>
                  <h5>{selected.projectName || "—"}</h5>
                  {selected.overview && <p>{selected.overview}</p>}
                </div>
                <div className="hk-dsec two">
                  <div><span className="hk-mono">TRACK / THEME</span><p>{selected.track || "—"}</p></div>
                  <div><span className="hk-mono">TEAM</span><p>{selected.team || "—"}</p></div>
                </div>
                {link && (
                  <div className="hk-dlinkwrap">
                    <a className="hk-dlink hk-mono" href={link} target="_blank" rel="noopener noreferrer"><Icon name="link" size={13} /><span>{link.replace(/^https?:\/\//i, "")}</span></a>
                  </div>
                )}
                {isAdmin && (
                  <div className="hk-dadmin">
                    <button type="button" className="hk-btn ghost small" onClick={() => openForm(selected)}>Edit</button>
                    {confirmDel
                      ? <><span className="hk-mono">DELETE THIS ENTRY?</span><button type="button" className="hk-btn danger small" onClick={remove}>Yes, delete</button><button type="button" className="hk-btn ghost small" onClick={() => setConfirmDel(false)}>No</button></>
                      : <button type="button" className="hk-btn ghost small" onClick={() => setConfirmDel(true)}>Delete</button>}
                  </div>
                )}
              </aside>
            )}
          </div>
        )}

        {flash && <p className="hk-flash" role="status">{flash}</p>}

        <footer className="hk-foot hk-mono">
          <span>{two(shown.length)} SHOWN {shown.length === 1 ? "ENTRY" : "ENTRIES"}</span>
          {isAdmin
            ? <button type="button" className="hk-team" onClick={signOut}>TEAM · SIGN OUT</button>
            : <button type="button" className="hk-team" onClick={() => setLoginOpen((v) => !v)} aria-expanded={loginOpen}>TEAM SIGN-IN</button>}
          <span>{TEXT.footRight}</span>
        </footer>
        {loginOpen && !isAdmin && (
          <form className="hk-login" onSubmit={signIn}>
            <label htmlFor={`${uid}-pw`}>Team password</label>
            <input id={`${uid}-pw`} type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
            <button type="submit" className="hk-btn small" disabled={!pw.trim()}>Sign in</button>
            {loginErr && <p className="hk-ferr" role="alert">{loginErr}</p>}
          </form>
        )}
      </div>

      {editing && <EntryForm initial={editing} busy={formBusy} error={formErr} fields={formFields} onSave={save} onCancel={closeForm} />}
    </section>
  );
}

/* All class names start with "hk-" so they never clash with the rest of your site. */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600;700&family=Instrument+Serif&display=swap');
.hk{--bg:#f3eee1;--card:#fdf9ee;--ink:#2a1d1c;--mut:#7b716a;--accent:#6b0f0f;--accent-hover:#4a0a0a;--line:#b98f8b;--tint:#e6d4cb;--shadow:#cdb9a8;
  --serif:'Instrument Serif',Georgia,serif;--mono:'IBM Plex Mono',ui-monospace,Menlo,monospace;--sans:Inter,system-ui,sans-serif;
  box-sizing:border-box;width:100%;max-width:none;margin:0;min-height:100vh;background:var(--bg);color:var(--ink);font-family:var(--sans);text-align:left;
  padding:var(--hk-top,0px) 0 0}
.hk *,.hk *:before,.hk *:after{box-sizing:border-box}
.hk :where(p,h1,h2,h3,h4,h5,ul){margin:0;padding:0}
.hk :where(ul){list-style:none}
.hk :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:inherit}
.hk :where(button:disabled){cursor:not-allowed;opacity:.6}
.hk :where(a){color:inherit;text-decoration:none}
.hk :focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:3px}
.hk-wrap{width:100%;max-width:none;margin:0;padding:36px 30px 40px}
.hk-mono{font-family:var(--mono);font-size:9px;letter-spacing:.06em;color:var(--mut);text-transform:uppercase}
/* top bar */
.hk-top{display:flex;justify-content:space-between;align-items:center;padding-bottom:14px;border-bottom:1px solid var(--accent)}
.hk-brand{font:700 17px/1 var(--sans);color:var(--accent);letter-spacing:-.01em}
.hk-topright{display:flex;gap:18px}.hk-topright b{font-weight:500;color:var(--accent)}
/* hero */
.hk-hero{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;padding:18px 0 26px}
.hk-kicker{color:var(--accent);font-size:8.5px;margin-bottom:6px}
.hk-title{font:400 clamp(40px,6.4vw,70px)/1 var(--serif);color:var(--accent);letter-spacing:-.01em}
.hk-intro{margin-top:14px;font-size:12px;color:var(--mut)}
.hk-stamp{flex:none;width:80px;height:80px;border:1px solid var(--accent);border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:var(--accent)}
.hk-stamp span{font:400 5.5px/1 var(--mono);letter-spacing:.1em}
/* stats */
.hk-stats{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.hk-stat{display:flex;flex-direction:column;gap:2px;padding:14px 18px 14px;border-left:1px solid var(--line);color:var(--accent);min-height:106px;justify-content:flex-end}
.hk-stat:first-child{border-left:0}
.hk-stat b{font:600 clamp(40px,5vw,58px)/.95 var(--sans);letter-spacing:-.04em;margin-bottom:4px}
.hk-stat .hk-sl{font-size:11px;font-weight:500;color:var(--ink)}
.hk-stat .hk-mono{font-size:7px;color:var(--mut)}
.hk-stat.hot{background:var(--accent);color:#f6efe6;border-left:0}
.hk-stat.hot .hk-sl{color:#f6efe6}.hk-stat.hot .hk-mono{color:#e2c6c2}
/* cabinet head */
.hk-cabhead{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin:34px 0 14px;flex-wrap:wrap}
.hk-cabhead h2{font:400 clamp(26px,3vw,32px)/1 var(--serif);color:var(--accent)}
.hk-cabright{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.hk-cabright .hk-mono{font-size:7.5px}
.hk-cabinet{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:20px;align-items:start}
/* filters */
.hk-filters{display:flex;justify-content:space-between;align-items:center;gap:12px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:9px 0;margin-bottom:12px;flex-wrap:wrap}
.hk-tabs{display:flex;gap:18px;flex-wrap:wrap}
.hk-tabs button{font-size:10px;color:var(--mut);font-weight:500}
.hk-tabs button.on{color:var(--accent);font-weight:700}
.hk-tabs button:hover{color:var(--accent)}
.hk-sort{font-size:8px}
.hk-sort:hover{color:var(--accent)}
.hk-none{padding:24px 0;font-size:12px;color:var(--mut)}
/* entries */
.hk-list{display:flex;flex-direction:column;gap:14px}
.hk button.hk-entry{position:relative;display:grid;grid-template-columns:1fr auto;grid-template-areas:"year badge" "name name" "built built" "sel sel";gap:0;width:100%;
  background:var(--card);border:1px solid var(--accent);padding:18px 20px 16px;color:var(--accent);transition:transform .18s,box-shadow .18s,background .18s}
.hk button.hk-entry:hover{background:#fffaf0;transform:translate(-1px,-1px)}
.hk-eyear{grid-area:year;font:400 26px/1 var(--serif)}
.hk-badge{grid-area:badge;justify-self:end;display:inline-flex;align-items:center;gap:6px;border:1px solid var(--accent);padding:4px 9px;font:400 9px/1 var(--mono);height:22px}
.hk-ename{grid-area:name;margin-top:22px;font:600 14px/1.3 var(--sans);padding-right:30px}
.hk-ebuilt{grid-area:built;margin-top:6px;font-size:10px;color:var(--mut);padding-right:30px}
.hk-esel{grid-area:sel;margin-top:12px;font-size:7px;color:#e2c6c2}
.hk-earrow{position:absolute;right:18px;bottom:16px}
.hk button.hk-entry.on{background:var(--accent);color:#f6efe6;box-shadow:7px 7px 0 var(--shadow);transform:none}
.hk button.hk-entry.on .hk-badge{border-color:#e2c6c2}
.hk button.hk-entry.on .hk-ebuilt{color:#e6cfcb}
.hk button.hk-entry.on .hk-earrow{top:50%;bottom:auto;transform:translateY(-50%)}
/* detail */
.hk-detail{background:var(--card);border:1px solid var(--accent);display:flex;flex-direction:column;position:sticky;top:16px}
.hk-dtop{display:flex;justify-content:space-between;padding:11px 16px;border-bottom:1px solid var(--line);color:var(--accent);font-size:8px}
.hk-dhero{display:grid;grid-template-columns:1.15fr 1fr;background:var(--tint);min-height:98px}
.hk-dres{padding:16px 16px 14px;display:flex;flex-direction:column;justify-content:center;gap:5px}
.hk-dres .hk-mono{font-size:7px}
.hk-dres h3{font:400 clamp(30px,3.4vw,40px)/1 var(--serif);color:var(--accent)}
.hk-dres p{font-size:10px;color:var(--mut)}
.hk-dpic{position:relative;overflow:hidden;min-height:98px}
.hk-photo,.hk-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.hk-dsec{padding:14px 16px;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:6px}
.hk-dsec .hk-mono{font-size:7px}
.hk-dsec h4{font:400 24px/1.1 var(--serif);color:var(--ink);overflow-wrap:anywhere}
.hk-dsec h5{font:600 15px/1.25 var(--sans);color:var(--accent);overflow-wrap:anywhere}
.hk-dsec p{font-size:10.5px;line-height:1.55;color:var(--mut);overflow-wrap:anywhere}
.hk-dsec.two{display:grid;grid-template-columns:1fr 1fr;gap:14px;border-bottom:0;padding-bottom:6px}
.hk-dsec.two>div{display:flex;flex-direction:column;gap:6px}
.hk-dsec.two p{color:var(--accent)}
.hk-dlinkwrap{padding:10px 16px 16px}
.hk a.hk-dlink{display:flex;align-items:center;gap:8px;background:var(--tint);border:1px solid #d3bdb2;padding:11px 12px;color:var(--mut);text-transform:none;font-size:9px;min-width:0}
.hk a.hk-dlink span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hk a.hk-dlink:hover{color:var(--accent);border-color:var(--accent)}
.hk-dadmin{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 16px;border-top:1px dashed var(--line)}
/* states */
.hk-state{padding:40px 0;font-size:13px;color:var(--mut)}
.hk-state.err{display:flex;flex-direction:column;gap:12px;align-items:flex-start;color:#8a1c1c}
.hk-empty{display:grid;grid-template-columns:200px 1fr;gap:28px;align-items:center;border:1px dashed var(--accent);background:var(--card);padding:22px}
.hk-empty .hk-art{position:static;height:150px;width:200px}
.hk-empty h3{font:400 28px/1.1 var(--serif);color:var(--accent);margin-bottom:8px}
.hk-empty p{font-size:12px;color:var(--mut);margin-bottom:16px;max-width:46ch}
/* footer */
.hk-foot{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:40px;padding-top:12px;border-top:1px solid var(--accent);font-size:7.5px;flex-wrap:wrap}
.hk-foot span:last-child{color:var(--accent)}
.hk button.hk-team{font:400 7.5px/1 var(--mono);letter-spacing:.06em;color:var(--mut);text-decoration:underline;text-underline-offset:3px}
.hk button.hk-team:hover{color:var(--accent)}
.hk-login{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px}
.hk-login label{font-size:11px;color:var(--mut)}
.hk-login input{border:1px solid var(--line);background:var(--card);padding:8px 10px;font:inherit;font-size:12px;min-width:220px}
.hk-flash{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--accent);color:#fff;font-size:12px;padding:10px 16px;z-index:60;box-shadow:0 8px 24px rgba(0,0,0,.2)}
/* buttons */
.hk button.hk-btn{display:inline-flex;align-items:center;gap:8px;background:var(--accent);color:#fff;padding:11px 16px;font-size:12px;font-weight:600;white-space:nowrap;border:1px solid var(--accent);transition:background .2s}
.hk button.hk-btn:hover:not(:disabled){background:var(--accent-hover)}
.hk button.hk-btn.small{padding:7px 11px;font-size:11px}
.hk button.hk-btn.ghost{background:transparent;color:var(--accent)}
.hk button.hk-btn.ghost:hover:not(:disabled){background:var(--tint)}
.hk button.hk-btn.danger{background:#8a1c1c;border-color:#8a1c1c}
.hk button.hk-iconbtn{padding:6px;border-radius:4px;color:var(--mut)}
.hk button.hk-iconbtn:hover{color:var(--accent);background:var(--tint)}
/* form */
.hk-overlay{position:fixed;inset:0;background:rgba(42,29,28,.5);display:flex;align-items:flex-start;justify-content:center;padding:4vh 16px;overflow:auto;z-index:50}
.hk-form{background:var(--card);border:1px solid var(--accent);width:100%;max-width:640px;padding:22px;box-shadow:10px 10px 0 var(--shadow)}
.hk-formhead{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}
.hk-formhead h3{font:400 28px/1 var(--serif);color:var(--accent)}
.hk-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px}
.hk-f{display:flex;flex-direction:column;gap:5px;min-width:0}.hk-f.wide{grid-column:1/-1}
.hk-f label{font-size:11px;font-weight:600;color:var(--ink)}.hk-f label i{color:#8a1c1c;font-style:normal}
.hk-f input,.hk-f select,.hk-f textarea{font:inherit;font-size:13px;color:var(--ink);background:#fff;border:1px solid #cdb9a8;padding:9px 10px;width:100%;border-radius:0}
.hk-f textarea{resize:vertical;min-height:84px}
.hk-f input:focus,.hk-f select:focus,.hk-f textarea:focus{outline:2px solid var(--accent);outline-offset:0;border-color:var(--accent)}
.hk-f [aria-invalid="true"]{border-color:#8a1c1c}
.hk-ferr-field{font-size:11px;color:#8a1c1c}
.hk-hint{margin-top:12px;font-size:11px;color:var(--mut);line-height:1.5}
.hk-ferr{margin-top:10px;font-size:12px;color:#8a1c1c;background:#f8e4e1;border:1px solid #e3b9b4;padding:8px 10px}
.hk-formfoot{display:flex;justify-content:flex-end;gap:10px;margin-top:16px}
@media(max-width:900px){
  .hk-wrap{padding:24px 30px 32px}
  .hk-cabinet{grid-template-columns:1fr}
  .hk-detail{position:static}
  .hk-stats{grid-template-columns:1fr 1fr}
  .hk-stat:nth-child(3){border-left:0}
  .hk-stat:nth-child(n+3){border-top:1px solid var(--line)}
  .hk-empty{grid-template-columns:1fr}.hk-empty .hk-art{width:100%}
  .hk-grid{grid-template-columns:1fr}
  .hk-stamp{width:64px;height:64px}
}
@media(prefers-reduced-motion:reduce){.hk *{transition:none!important}}
`;