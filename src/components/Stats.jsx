import { STATS } from "../data";
import { Counter } from "./common";

export default function Stats() {
  return (
    <section className="stats-section">
      <div className="stats">
        {STATS.map(([n, label]) => <div key={label}><Counter to={n} />{label}</div>)}
      </div>
    </section>
  );
}
