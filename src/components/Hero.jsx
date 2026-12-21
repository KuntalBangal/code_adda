import { HERO_IMG } from "../data";

export default function Hero() {
  return (
    <header className="hero" id="home">
      <div className="ph" role="img" aria-label="Hero photo" style={HERO_IMG ? { backgroundImage: `url(${HERO_IMG})` } : undefined}>{!HERO_IMG && <span className="phtxt">+ Add your photo here</span>}</div>
      <span className="cross" />
      <span className="gridc" />
      <div className="copy">
        <div className="line" />
        <h1>WE BUILD.<em>WE SHIP.</em></h1>
        <div className="row">
          <span className="bubble" />
          <div className="script">
            hi, we're code_ADDA..
            <svg viewBox="0 0 400 12" preserveAspectRatio="none">
              <path d="M2 10 Q200 -2 398 3" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </div>
        </div>
        <div className="btns">
          <a className="btn p" href="#projects">Explore our projects &#10230;</a>
          <a className="btn" href="#about">Meet the team</a>
        </div>
        <div className="tag"><i />Designed by us..</div>
      </div>
    </header>
  );
}
