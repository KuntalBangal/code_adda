// import { EMAIL } from "../data";

// export default function Contact() {
//   return (
//     <div className="cta" id="contact">
//       <h2>Want to build with us?</h2>
//       <p style={{ margin: "0 0 2rem", opacity: 0.85 }}>Reach out for collaborations, hackathon teams or just a chat.</p>
//       <a className="btn" href={`mailto:${EMAIL}`}>Say hello</a>
//     </div>
//   );
// }

import { useEffect, useId, useMemo, useRef, useState } from "react";

/* =====================================================================
   EDIT THESE
   ===================================================================== */
/* The email and member count are saved in your backend: sign in as the team (link at the bottom of this section)
   and click "EDIT DETAILS". These two values are only the fallback shown if the backend can't be reached. */
const EMAIL = "";
const MEMBERS = 4;

/* Where the live numbers come from. Vite forwards "/api" to the backend while developing;
   when you publish, set VITE_API_URL to your deployed API, e.g. https://api.your-site.com/api */
const API = (import.meta.env && import.meta.env.VITE_API_URL) || "/api";

/* Text on the page - edit freely */
const TEXT = {
  team: "code_ADDA",
  crumb: "code_ADDA / THE COLLECTIVE",
  status: "ALWAYS ROOM FOR A GOOD IDEA",
  storyKicker: "THE STORY SO FAR",
  storyTitle: "Small team. Real momentum.",
  storyFoot: "LESS TALK. MORE THINGS THAT WORK.",
  nextKicker: "NEXT CHAPTER / YOUR IDEA",
  headline: ["Want to build", "with us?"],
  body: "Have a project in mind, a hackathon on the horizon, or just a good question? Let’s turn a conversation into something worth building.",
  button: "Say hello",
  mailSubject: "Let’s build something together",
  start: "LET’S START WITH AN EMAIL",
  nopitch: "NO PERFECT PITCH REQUIRED.",
  tag: "BUILT BY OUR TEAM. BETTER TOGETHER.",
  keep: "KEEP BUILDING. STAY CURIOUS.",
  thanks: "Thank you for visiting our-side..",
};
const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const two = (n) => String(n).padStart(2, "0");

const readToken = () => { try { return sessionStorage.getItem("adda_admin") || ""; } catch { return ""; } };
const saveToken = (t) => { try { t ? sessionStorage.setItem("adda_admin", t) : sessionStorage.removeItem("adda_admin"); } catch { /* private mode */ } };

async function request(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try { res = await fetch(API + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined }); }
  catch { throw new Error("Can’t reach the server. Check your connection and try again."); }
  const data = await res.json().catch(() => null);
  if (!res.ok) { const e = new Error((data && data.error) || `Request failed (${res.status}).`); e.status = res.status; throw e; }
  return data;
}
const validStats = (d) => d && typeof d === "object" && Number.isInteger(d.projects) && Number.isInteger(d.hackathons) && Number.isInteger(d.awards) && Number.isInteger(d.members);

function Icon({ name, size = 16, sw = 1.6 }) {
  const P = {
    code: <><path d="m18 16 4-4-4-4" /><path d="m6 8-4 4 4 4" /><path d="m14.5 4-5 16" /></>,
    mail: <><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></>,
    arrowUpRight: <><path d="M7 7h10v10" /><path d="M7 17 17 7" /></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{P[name]}</svg>
  );
}

export default function Contact({ topSpace = 0, members: membersFallback = MEMBERS, email: emailFallback = EMAIL, year = new Date().getFullYear() }) {
  const uid = useId();
  const [data, setData] = useState({ projects: 0, hackathons: 0, awards: 0, members: membersFallback, email: emailFallback });
  const [token, setToken] = useState(readToken);
  const [panel, setPanel] = useState(""); // "" | "login" | "edit"
  const [pw, setPw] = useState("");
  const [fMembers, setFMembers] = useState("");
  const [fEmail, setFEmail] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState("");
  const flashTimer = useRef(null);
  const isAdmin = !!token;

  useEffect(() => {
    let live = true;
    request("/stats").then((d) => { if (live && validStats(d)) setData({ ...d, email: d.email || emailFallback }); }).catch(() => {});
    return () => { live = false; clearTimeout(flashTimer.current); };
  }, [emailFallback]);

  const say = (m) => { setFlash(m); clearTimeout(flashTimer.current); flashTimer.current = setTimeout(() => setFlash(""), 3500); };
  const signIn = async (e) => {
    e.preventDefault(); setErr("");
    try {
      await request("/admin/login", { method: "POST", token: pw.trim() });
      saveToken(pw.trim()); setToken(pw.trim()); setPw(""); setPanel(""); say("Signed in as the team.");
    } catch (x) { setErr(x.message); }
  };
  const signOut = () => { saveToken(""); setToken(""); setPanel(""); say("Signed out."); };
  const openEdit = () => { setErr(""); setFMembers(String(data.members)); setFEmail(data.email || ""); setPanel("edit"); };
  const saveDetails = async (e) => {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const d = await request("/settings", { method: "PUT", token, body: { members: Number(fMembers), email: fEmail.trim() } });
      setData(d); setPanel(""); say("Details saved.");
    } catch (x) {
      if (x.status === 401) { saveToken(""); setToken(""); setPanel("login"); setErr("Your session ended. Please sign in again."); }
      else setErr(x.message);
    } finally { setBusy(false); }
  };

  const members = data.members;
  const email = data.email;
  const counts = data;
  const stats = useMemo(() => [
    { n: counts.projects, label: counts.projects === 1 ? "PROJECT" : "PROJECTS", note: "Ideas made tangible." },
    { n: counts.hackathons, label: counts.hackathons === 1 ? "HACKATHON" : "HACKATHONS", note: "Built against the clock." },
    { n: counts.awards, label: counts.awards === 1 ? "AWARD" : "AWARDS", note: counts.awards === 1 ? "One winning entry." : counts.awards === 0 ? "Our first one is coming." : `${WORDS[counts.awards] || counts.awards} winning entries.` },
    { n: members, label: members === 1 ? "MEMBER" : "MEMBERS", note: "Different minds. Shared drive." },
  ], [counts, members]);

  const mail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ? `mailto:${email}?subject=${encodeURIComponent(TEXT.mailSubject)}` : "";
  const makers = `${WORDS[members] || members} makers. One shared curiosity.`;

  return (
    <section className="ct" style={{ "--ct-top": `${topSpace}px` }} aria-labelledby={`${uid}-h`}>
      <style>{CSS}</style>
      <div className="ct-frame">
        <div className="ct-bar ct-mono">
          <span>{TEXT.crumb}</span>
          <span className="ct-status"><i aria-hidden="true" />{TEXT.status}</span>
        </div>

        <div className="ct-main">
          <div className="ct-story">
            <div className="ct-storyhead">
              <p className="ct-mono ct-dim">{TEXT.storyKicker}</p>
              <h2>{TEXT.storyTitle}</h2>
            </div>
            <ul className="ct-stats" aria-label="Team numbers">
              {stats.map((s) => (
                <li key={s.label}>
                  <b>{two(s.n)}</b>
                  <span className="ct-mono ct-lab">{s.label}</span>
                  <span className="ct-note">{s.note}</span>
                </li>
              ))}
            </ul>
            <p className="ct-mono ct-dim ct-storyfoot">{TEXT.storyFoot}</p>
          </div>

          <div className="ct-next">
            <div className="ct-nexthead">
              <p className="ct-mono">{TEXT.nextKicker}</p>
              <Icon name="code" size={18} />
            </div>
            <h2 id={`${uid}-h`}>{TEXT.headline[0]}<br />{TEXT.headline[1]}</h2>
            <div className="ct-lead">
              <svg className="ct-bigarrow" viewBox="0 0 70 70" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M8 62 62 8" /><path d="M20 8h42v42" /></svg>
              <p>{TEXT.body}</p>
            </div>
            <div className="ct-cta">
              {mail
                ? <a className="ct-hello" href={mail}><Icon name="mail" size={16} /><span>{TEXT.button}</span><Icon name="arrowUpRight" size={16} sw={1.8} /></a>
                : <span className="ct-hello off" aria-disabled="true"><Icon name="mail" size={16} /><span>{TEXT.button}</span></span>}
              <div className="ct-mono ct-ctafoot"><span>{TEXT.start}</span><span>{TEXT.nopitch}</span></div>
            </div>
          </div>
        </div>

        <div className="ct-brandrow">
          <div className="ct-brand">
            <b>{TEXT.team}</b>
            <span className="ct-mono ct-dim">{TEXT.tag}</span>
          </div>
          <div className="ct-motto">
            <svg width="30" height="20" viewBox="0 0 30 20" aria-hidden="true" fill="currentColor">
              <rect x="0" width="5" height="20" /><rect x="8.3" width="5" height="20" /><rect x="16.6" width="5" height="20" /><rect x="25" width="5" height="20" />
            </svg>
            <span>{makers}</span>
          </div>
          <div className="ct-copy ct-mono">
            <span>{TEXT.keep}</span>
            <span className="ct-dim">© {year} {TEXT.team}</span>
            <span className="ct-team">
              {isAdmin
                ? <><button type="button" onClick={openEdit}>EDIT DETAILS</button><button type="button" onClick={signOut}>SIGN OUT</button></>
                : <button type="button" onClick={() => { setErr(""); setPanel(panel === "login" ? "" : "login"); }} aria-expanded={panel === "login"}>TEAM SIGN-IN</button>}
            </span>
          </div>
        </div>

        {panel === "login" && !isAdmin && (
          <form className="ct-panel" onSubmit={signIn}>
            <label htmlFor={`${uid}-pw`}>Team password</label>
            <input id={`${uid}-pw`} type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
            <button type="submit" disabled={!pw.trim()}>Sign in</button>
            {err && <p className="ct-err" role="alert">{err}</p>}
          </form>
        )}
        {panel === "edit" && isAdmin && (
          <form className="ct-panel" onSubmit={saveDetails}>
            <label htmlFor={`${uid}-m`}>Team members</label>
            <input id={`${uid}-m`} type="number" min="1" max="99" value={fMembers} onChange={(e) => setFMembers(e.target.value)} required autoFocus />
            <label htmlFor={`${uid}-e`}>Contact email</label>
            <input id={`${uid}-e`} type="email" maxLength={120} value={fEmail} onChange={(e) => setFEmail(e.target.value)} placeholder="hello@your-domain.com" />
            <button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
            <button type="button" className="ghost" onClick={() => setPanel("")}>Cancel</button>
            {err && <p className="ct-err" role="alert">{err}</p>}
          </form>
        )}
        {flash && <p className="ct-flash" role="status">{flash}</p>}

        <p className="ct-thanks">{TEXT.thanks}</p>
      </div>
    </section>
  );
}

/* All class names start with "ct-" so they never clash with the rest of your site. */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600;700&family=Instrument+Serif&display=swap');
.ct{--bg:#f4efe2;--ink:#2a1d1c;--mut:#7b716a;--accent:#6b0f0f;--cream:#f6efe2;--line:#d9cdbf;--rule:#b98f8b;
  --serif:'Instrument Serif',Georgia,serif;--mono:'IBM Plex Mono',ui-monospace,Menlo,monospace;--sans:Inter,system-ui,sans-serif;
  box-sizing:border-box;width:100%;max-width:none;margin:0;background:var(--bg);color:var(--ink);font-family:var(--sans);text-align:left;padding:var(--ct-top,0px) 0 0}
.ct *,.ct *:before,.ct *:after{box-sizing:border-box}
.ct :where(p,h2,ul,li){margin:0;padding:0}
.ct :where(ul){list-style:none}
.ct :where(a){color:inherit;text-decoration:none}
.ct :focus-visible{outline:2px solid #fff;outline-offset:3px}
.ct-mono{font-family:var(--mono);font-size:8px;letter-spacing:.07em}
.ct-dim{color:var(--mut)}
.ct-frame{width:100%;max-width:none;margin:0;padding:0 30px}
/* top bar */
.ct-bar{display:flex;justify-content:space-between;align-items:center;padding:20px 44px;color:var(--accent);border-bottom:1px solid var(--rule)}
.ct-status{display:inline-flex;align-items:center;gap:8px}
.ct-status i{width:5px;height:5px;border-radius:50%;background:var(--accent)}
/* two panels */
.ct-main{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr)}
.ct-story{padding:22px 24px 14px 44px;display:flex;flex-direction:column}
.ct-storyhead{padding-bottom:12px;border-bottom:1px solid var(--rule)}
.ct-storyhead h2{margin-top:8px;font:400 clamp(24px,2.5vw,30px)/1.1 var(--serif);color:var(--accent)}
.ct-stats{display:grid;grid-template-columns:1fr 1fr;flex:1}
.ct-stats li{display:flex;flex-direction:column;justify-content:flex-end;gap:5px;padding:18px 0 22px;min-height:210px}
.ct-stats li:nth-child(odd){padding-right:20px;border-right:1px solid var(--line)}
.ct-stats li:nth-child(even){padding-left:20px}
.ct-stats li:nth-child(n+3){border-top:1px solid var(--line)}
.ct-stats b{font:500 clamp(64px,8.2vw,104px)/.9 var(--sans);letter-spacing:-.045em;color:var(--accent);margin-bottom:12px}
.ct-lab{font-weight:500;color:var(--accent);font-size:8.5px}
.ct-note{font-size:10.5px;color:var(--mut)}
.ct-storyfoot{padding-top:12px;border-top:1px solid var(--rule);font-size:7.5px}
.ct-next{background:var(--accent);color:var(--cream);padding:26px 44px 24px 40px;display:flex;flex-direction:column}
.ct-nexthead{display:flex;justify-content:space-between;align-items:flex-start}
.ct-nexthead .ct-mono{color:#e2c6c2}
.ct-next h2{margin-top:30px;font:400 clamp(44px,6vw,76px)/.98 var(--serif);letter-spacing:-.01em}
.ct-lead{display:flex;gap:26px;align-items:flex-start;margin-top:30px}
.ct-bigarrow{flex:none;width:64px;height:64px;color:#e9d3cf}
.ct-lead p{font-size:12px;line-height:1.65;color:#ecd9d5;max-width:46ch}
.ct-cta{margin-top:auto;padding-top:56px}
.ct a.ct-hello,.ct span.ct-hello{display:flex;align-items:center;gap:12px;background:var(--cream);color:var(--accent);padding:0 22px;height:46px;font:600 15px/1 var(--sans);transition:background .2s,transform .2s}
.ct a.ct-hello span,.ct span.ct-hello span{flex:1}
.ct a.ct-hello:hover{background:#fff;transform:translateY(-2px)}
.ct span.ct-hello.off{opacity:.6}
.ct-ctafoot{display:flex;justify-content:space-between;gap:12px;margin-top:10px;color:#e2c6c2;font-size:7px}
/* brand row */
.ct-brandrow{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:20px;padding:30px 44px;border-top:1px solid var(--rule)}
.ct-brand{display:flex;flex-direction:column;gap:6px}
.ct-brand b{font:700 clamp(22px,2.2vw,28px)/1 var(--sans);letter-spacing:-.02em;color:var(--accent)}
.ct-brand .ct-mono{font-size:7px}
.ct-motto{display:flex;align-items:center;gap:12px;color:var(--accent)}
.ct-motto span{font:400 clamp(17px,1.7vw,21px)/1.2 var(--serif)}
.ct-copy{display:flex;flex-direction:column;align-items:flex-end;gap:5px;color:var(--accent);font-size:7px}
.ct-team{display:flex;gap:14px;margin-top:6px}
.ct button{font:400 7px/1 var(--mono);letter-spacing:.07em;color:var(--mut);background:none;border:0;padding:0;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.ct button:hover{color:var(--accent)}
.ct-panel{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:0 44px 22px}
.ct-panel label{font-size:11px;color:var(--mut)}
.ct-panel input{border:1px solid var(--line);background:#fffdf7;padding:8px 10px;font:inherit;font-size:12px;min-width:210px;color:var(--ink)}
.ct-panel input[type=number]{min-width:70px;width:80px}
.ct .ct-panel button{font:600 11px/1 var(--sans);text-decoration:none;background:var(--accent);color:#fff;padding:9px 14px}
.ct .ct-panel button.ghost{background:none;color:var(--accent);border:1px solid var(--accent)}
.ct .ct-panel button:disabled{opacity:.6;cursor:not-allowed}
.ct-err{flex-basis:100%;font-size:12px;color:#8a1c1c}
.ct-flash{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--accent);color:#fff;font-size:12px;padding:10px 16px;z-index:60;box-shadow:0 8px 24px rgba(0,0,0,.2)}
.ct :focus-visible{outline-color:var(--accent)}
.ct-next :focus-visible{outline-color:#fff}
.ct-thanks{padding:70px 24px 90px;text-align:center;font:400 clamp(32px,4.6vw,58px)/1.1 var(--serif);color:var(--accent)}
@media(max-width:900px){
  .ct-main{grid-template-columns:1fr}
  .ct-bar{padding:16px 20px;gap:10px;flex-wrap:wrap}
  .ct-story{padding:22px 20px 14px}
  .ct-stats li{min-height:170px}
  .ct-next{padding:26px 20px}
  .ct-lead{flex-direction:column;gap:14px}.ct-bigarrow{width:48px;height:48px}
  .ct-cta{padding-top:36px}
  .ct-panel{padding:0 20px 20px}
  .ct-brandrow{grid-template-columns:1fr;gap:18px;padding:26px 20px;justify-items:start}
  .ct-copy{align-items:flex-start}
  .ct-thanks{padding:48px 20px 64px}
}
@media(prefers-reduced-motion:reduce){.ct *{transition:none!important}}
`;

