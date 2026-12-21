// import { TEAM } from "../data";
// import { Reveal, Tags } from "./common";

// export default function About() {
//   return (
//     <section id="about">
//       <h2>About the team</h2>
//       <p className="lead">We are a group of students who love building things in a weekend. Write a short story about your team here.</p>
//       <div className="team">
//         {TEAM.map((m) => (
//           <Reveal className="card" key={m.name}>
//             <div className="av">{m.initials}</div>
//             <h3 style={{ margin: 0 }}>{m.name}</h3>
//             <span className="role">{m.role}</span>
//             <p>Short bio about this teammate goes here.</p>
//             <Tags items={m.skills} />
//             <div className="links"><a href={m.github}>GitHub</a><a href={m.linkedin}>LinkedIn</a></div>
//           </Reveal>
//         ))}
//       </div>
//     </section>
//   );
// }
import { useRef, useState } from "react";

/* =====================================================================
   EDIT YOUR TEAM HERE
   photo: path or URL to a portrait (put files in /public, e.g. "/team/arjun.jpg").
          Leave "" to show a clean placeholder portrait.
   short: label shown on the narrow strip   title: line shown when in focus
   ===================================================================== */
const MEMBERS = [
  { name: "Er. Kuntal Bangal", short: "Full stack", title: "Lead developer & systems thinker", bio: "Turns rough ideas into working products fast. Calm under deadline, obsessive about clean code.", photo: "/team/kuntal.png", link: "#" },
  { name: "Avirup Dutta", short: "AI / ML", title: "Machine learning engineer", bio: "Finds the pattern hidden in messy data and turns it into something people can actually use.", photo: "", link: "#" },
  { name: "Rohan Sen", short: "Design", title: "UI / UX designer", bio: "Makes complicated things feel simple. Every pixel on our projects has a reason to be there.", photo: "", link: "#" },
  { name: "Ananya Roy", short: "Backend", title: "Backend & cloud engineer", bio: "Keeps everything fast, secure and online, even at 3am before a demo.", photo: "", link: "#" },
];

const TEXT = {
  brand: "code_ADDA..",
  label: "THE PEOPLE BEHIND THE WORK",
  eyebrow: "GOOD PEOPLE. GREAT WORK.",
  sub: "The backbone of every project.",
  desc: "Different minds. A shared obsession for craft. These are the people I trust to turn a good idea into something unforgettable.",
  hint: "Choose a face. Meet the mind behind it.",
  footLeft: "INDEPENDENT IN SPIRIT. COLLECTIVE BY DESIGN",
  footRight: "BACK TO TOP",
};

const TINTS = ["#c6a07f", "#8c9873", "#b97f60", "#94a1ba", "#b88aa0", "#7fa9a3"];
const pad = (x) => String(x).padStart(2, "0");

function Portrait({ m, tint }) {
  if (m.photo) {
    return <img className="ab-img" src={m.photo} alt={m.name} loading="lazy" draggable="false" />;
  }
  return (
    <div className="ab-ph" style={{ "--tint": tint }} aria-hidden="true">
      <span className="ab-head" />
      <span className="ab-body" />
    </div>
  );
}

export default function About({ members = MEMBERS, text = TEXT, topHref = "#home", sectionNo = "02" }) {
  const [active, setActive] = useState(0);
  const refs = useRef([]);
  const touchX = useRef(null);
  const n = members.length;
  const T = { ...TEXT, ...text };

  const go = (i, focus = false) => {
    const k = (i + n) % n;
    setActive(k);
    if (focus) refs.current[k] && refs.current[k].focus();
  };

  const onKeyDown = (e) => {
    const map = { ArrowRight: active + 1, ArrowDown: active + 1, ArrowLeft: active - 1, ArrowUp: active - 1, Home: 0, End: n - 1 };
    if (e.key in map) {
      e.preventDefault();
      go(map[e.key], true);
    }
  };

  const onTouchEnd = (e) => {
    if (touchX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1));
  };

  const cur = members[active];

  return (
    <section className="ab" id="about" aria-labelledby="ab-title">
      <style>{CSS}</style>
      <div className="ab-frame">
        {/* <header className="ab-top">
          <span className="ab-brand"><i aria-hidden="true">✱</i>{T.brand}</span>
          <span className="ab-mono">{sectionNo} / {T.label}</span>
        </header> */}

        <div className="ab-main">
          <div className="ab-copy">
            <div>
              <span className="ab-eyebrow"><i />{T.eyebrow}</span>
              <h2 id="ab-title">Meet my<br />teammates<b>.</b></h2>
              <p className="ab-sub">{T.sub}</p>
              <p className="ab-desc">{T.desc}</p>
            </div>
            <div>
              <div className="ab-stats">
                <div><strong>{pad(n)}</strong><span>INDIVIDUAL MINDS</span></div>
                <div><strong>01</strong><span>SHARED STANDARD</span></div>
              </div>
              <p className="ab-hint"><span aria-hidden="true">→</span>{T.hint}</p>
            </div>
          </div>

          <div
            className="ab-strip"
            role="list"
            aria-label="Team members"
            onKeyDown={onKeyDown}
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={onTouchEnd}
          >
            {members.map((m, i) => {
              const on = i === active;
              return (
                <article key={m.name + i} role="listitem" className={"ab-p" + (on ? " on" : "")}>
                  <Portrait m={m} tint={TINTS[i % TINTS.length]} />
                  <div className="ab-shade" />
                  <span className="ab-num">{pad(i + 1)}</span>
                  <span className="ab-focus"><i />IN FOCUS</span>

                  <div className="ab-mini" aria-hidden={on}>
                    <h3>{m.name.split(" ")[0]}</h3>
                    <span className="ab-role">{m.short}</span>
                    <span className="ab-plus">+</span>
                  </div>

                  <div className="ab-full" aria-hidden={!on}>
                    <h3>{m.name}</h3>
                    <span className="ab-role">{m.title}</span>
                    <p>{m.bio}</p>
                  </div>

                  {on && (
                    <a className="ab-go" href={m.link || "#"} aria-label={`More about ${m.name}`}>↗</a>
                  )}
                  <button
                    type="button"
                    ref={(el) => (refs.current[i] = el)}
                    className="ab-hit"
                    aria-label={on ? `${m.name}, in focus` : `Show ${m.name}`}
                    aria-current={on ? "true" : undefined}
                    tabIndex={on || (active === -1 && i === 0) ? 0 : -1}
                    onClick={() => go(i)}
                  />
                  {on && <span className="ab-bar" />}
                </article>
              );
            })}
          </div>
        </div>

        {/* <footer className="ab-foot">
          <span className="ab-mono">{T.footLeft}</span>
          <div className="ab-mid">
            <span className="ab-mono ab-dark">{pad(active + 1)} / {pad(n)} — {cur.name.toUpperCase()}</span>
            <div className="ab-dashes">
              {members.map((m, i) => (
                <button
                  key={i}
                  type="button"
                  className={"ab-dash" + (i === active ? " on" : "")}
                  aria-label={`Show ${m.name}`}
                  onClick={() => go(i)}
                />
              ))}
            </div>
          </div>
          <a className="ab-mono ab-top-link" href={topHref}>{T.footRight} ↑</a>
        </footer> */}
      </div>
    </section>
  );
}

/* All class names are prefixed with "ab-" so they never clash with your other CSS. */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
.ab{--ab-bg:#f1ede3;--ab-ink:#1c1a16;--ab-mut:#6f6a60;--ab-line:#d8d2c2;--ab-blue:#2b3df5;
  box-sizing:border-box;background:var(--ab-bg);color:var(--ab-ink);font-family:Inter,system-ui,sans-serif;
  width:100%;max-width:none;margin:0;padding:clamp(.9rem,2.2vw,1.8rem);min-height:100vh;min-height:100svh;display:flex}
.ab *,.ab *:before,.ab *:after{box-sizing:border-box}
.ab-frame{flex:1;width:100%;max-width:1240px;margin:0 auto;display:flex;flex-direction:column;gap:clamp(1rem,2.4vh,1.6rem)}
.ab-top,.ab-foot{display:flex;justify-content:space-between;align-items:center;gap:1rem}
.ab-top{padding-bottom:.9rem;border-bottom:1px solid var(--ab-line)}
.ab-brand{display:flex;align-items:center;gap:.5rem;font:500 .8rem Inter,sans-serif}
.ab-brand i{font-style:normal;color:var(--ab-blue)}
.ab-mono{font:400 .6rem 'JetBrains Mono',monospace;letter-spacing:.12em;color:var(--ab-mut);text-transform:uppercase;text-decoration:none}
.ab-dark{color:var(--ab-ink)}
.ab-main{flex:1;display:grid;grid-template-columns:minmax(250px,.85fr) 1.75fr;gap:clamp(1.2rem,3vw,2.8rem);min-height:0}
.ab-copy{display:flex;flex-direction:column;justify-content:space-between;gap:2rem;padding:.3rem 0}
.ab-eyebrow{display:inline-flex;align-items:center;gap:.5rem;font:400 .58rem 'JetBrains Mono',monospace;letter-spacing:.12em;color:var(--ab-ink)}
.ab-eyebrow i{width:6px;height:6px;background:var(--ab-blue)}
.ab h2{font:400 clamp(2.5rem,5.2vw,4.3rem)/.98 'DM Serif Display',Georgia,serif;letter-spacing:-.02em;margin:1.1rem 0 1rem;padding:0;color:var(--ab-ink)}
.ab h2 b{color:var(--ab-blue);font-weight:inherit}
.ab .ab-sub{font:italic 400 clamp(1.3rem,2.4vw,1.9rem)/1.15 'DM Serif Display',Georgia,serif;color:var(--ab-blue);margin:0 0 1.1rem;max-width:12em}
.ab .ab-desc{font-size:.8rem;line-height:1.7;color:var(--ab-mut);max-width:34ch;margin:0}
.ab-stats{display:flex;gap:2.2rem;margin-bottom:1.3rem}
.ab-stats strong{display:block;font:400 1.7rem/1 'DM Serif Display',Georgia,serif}
.ab-stats span{display:block;margin-top:.4rem;font:400 .5rem 'JetBrains Mono',monospace;letter-spacing:.12em;color:var(--ab-mut)}
.ab .ab-hint{display:flex;gap:.6rem;align-items:center;margin:0;font-size:.72rem;color:var(--ab-ink)}
.ab-hint span{color:var(--ab-blue)}
.ab-strip{display:flex;gap:.55rem;min-height:clamp(390px,64vh,580px);max-height:740px;align-self:stretch;touch-action:pan-y}
.ab-p{position:relative;flex:1 1 0;min-width:0;border-radius:6px;overflow:hidden;background:#2a2622;transition:flex-grow .75s cubic-bezier(.2,.8,.2,1)}
.ab-p.on{flex-grow:5.4}
.ab-img,.ab-ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center top;transition:transform .75s cubic-bezier(.2,.8,.2,1)}
.ab-p:not(.on) .ab-img,.ab-p:not(.on) .ab-ph{transform:scale(1.1)}
.ab-ph{background:linear-gradient(165deg,var(--tint),#3b342d 85%)}
.ab-head{position:absolute;left:50%;top:22%;width:150px;height:150px;margin-left:-75px;border-radius:50%;background:rgba(20,16,12,.3)}
.ab-body{position:absolute;left:50%;top:48%;width:340px;height:420px;margin-left:-170px;border-radius:50% 50% 0 0;background:rgba(20,16,12,.3)}
.ab-shade{position:absolute;inset:0;background:linear-gradient(to top,rgba(10,8,6,.8),rgba(10,8,6,0) 58%);pointer-events:none}
.ab-num{position:absolute;top:.7rem;left:.7rem;z-index:1;min-width:26px;height:26px;padding:0 .35rem;border-radius:999px;display:grid;place-items:center;font:400 .58rem 'JetBrains Mono',monospace;color:#fff;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.45);backdrop-filter:blur(6px);transition:background .4s,border-color .4s}
.ab-p.on .ab-num{background:var(--ab-blue);border-color:var(--ab-blue)}
.ab-focus{position:absolute;top:.95rem;right:1rem;z-index:1;display:flex;align-items:center;gap:.4rem;font:400 .52rem 'JetBrains Mono',monospace;letter-spacing:.14em;color:#fff;opacity:0;transition:opacity .3s}
.ab-focus i{width:5px;height:5px;border-radius:50%;background:#fff}
.ab-p.on .ab-focus{opacity:1;transition-delay:.35s}
.ab-mini,.ab-full{position:absolute;z-index:1;color:#fff;pointer-events:none}
.ab-mini{left:.55rem;right:.3rem;bottom:.8rem;transition:opacity .2s}
.ab-mini h3{margin:0;font:600 .78rem Inter,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ab-mini .ab-role{display:block;font:400 .52rem 'JetBrains Mono',monospace;opacity:.8;margin:.15rem 0 .5rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ab-plus{font-size:.95rem;line-height:1}
.ab-p.on .ab-mini{opacity:0}
.ab-full{left:1.2rem;right:4.4rem;bottom:1.2rem;opacity:0;transform:translateY(8px);transition:opacity .25s,transform .25s}
.ab-p.on .ab-full{opacity:1;transform:none;transition:opacity .5s .3s,transform .5s .3s}
.ab-full h3{margin:0 0 .3rem;font:400 clamp(1.6rem,3vw,2.3rem)/1 'DM Serif Display',Georgia,serif}
.ab-full .ab-role{display:block;font:400 .62rem 'JetBrains Mono',monospace;letter-spacing:.04em;opacity:.85;margin-bottom:.7rem}
.ab-full p{margin:0;font-size:.75rem;line-height:1.55;color:rgba(255,255,255,.82);max-width:38ch}
.ab-go{position:absolute;z-index:3;right:1.1rem;bottom:1.1rem;width:38px;height:38px;border-radius:50%;background:var(--ab-blue);color:#fff;display:grid;place-items:center;text-decoration:none;font-size:1rem;transition:transform .2s}
.ab-go:hover,.ab-go:focus-visible{transform:scale(1.12) rotate(8deg)}
.ab-hit{position:absolute;inset:0;z-index:2;width:100%;height:100%;border:0;background:none;padding:0;cursor:pointer;border-radius:6px}
.ab-p.on .ab-hit{cursor:default}
.ab-hit:focus-visible{outline:3px solid #fff;outline-offset:-5px;box-shadow:inset 0 0 0 7px var(--ab-blue)}
.ab-bar{position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--ab-blue);transform-origin:left;animation:ab-bar .7s .2s both}
@keyframes ab-bar{from{transform:scaleX(0)}}
.ab-foot{border-top:1px solid var(--ab-line);padding-top:.9rem;display:grid;grid-template-columns:1fr auto 1fr}
.ab-mid{display:flex;align-items:center;gap:1.1rem}
.ab-dashes{display:flex;gap:.35rem}
.ab-dash{position:relative;width:14px;height:3px;padding:0;border:0;border-radius:2px;background:var(--ab-line);cursor:pointer;transition:width .4s,background .4s}
.ab-dash:after{content:"";position:absolute;inset:-9px -2px}
.ab-dash.on{width:30px;background:var(--ab-blue)}
.ab-top-link{justify-self:end}
.ab-top-link:hover{color:var(--ab-blue)}
@media(max-width:860px){
  .ab-main{grid-template-columns:1fr}
  .ab-copy{gap:1.4rem}
  .ab-strip{height:470px;min-height:0;max-height:none}
  .ab-foot{grid-template-columns:1fr auto}
  .ab-foot>.ab-mono:first-child{display:none}
  .ab-full{right:1rem;bottom:4.2rem}
  .ab-go{bottom:1rem}
}
@media(max-width:520px){.ab-p.on{flex-grow:3.4}.ab-mini h3{font-size:.68rem}.ab-top .ab-mono{display:none}.ab-mid{gap:.7rem}.ab-foot{grid-template-columns:1fr auto}}
@media(prefers-reduced-motion:reduce){.ab *{transition:none!important;animation:none!important}}
`;