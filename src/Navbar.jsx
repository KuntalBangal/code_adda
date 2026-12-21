import { NAV } from "../data";
import "./navbar-logo.css";

export default function Navbar() {
  return (
    <nav>
      <a className="logo" href="#home" aria-label="code_ADDA home">
        <img src="/logo.svg" alt="code_ADDA" height="40" />
      </a>
      <ul>
        {NAV.map(([label, id], i) => (
          <li key={id}><a className={i === 0 ? "on" : ""} href={`#${id}`}>{label}</a></li>
        ))}
      </ul>
    </nav>
  );
}
