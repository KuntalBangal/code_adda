import { STACK } from "../data";

export default function Ticker() {
  const items = [...STACK, ...STACK, ...STACK, ...STACK];
  return (
    <div className="tick"><div>{items.map((x, i) => <span key={i}>&#9670; {x}</span>)}</div></div>
  );
}
