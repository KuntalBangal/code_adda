import { NAV } from "../data";

export default function Navbar() {
  return (
    <nav>
      <a className="logo" href="#home"><img src="/logo-preview.png" alt="code_ADDA" height="40" /></a>
      <ul>
        {NAV.map(([label, id], i) => (
          <li key={id}><a className={i === 0 ? "on" : ""} href={`#${id}`}>{label}</a></li>
        ))}
      </ul>
    </nav>
  );
}
