import { useEffect, useRef, useState } from "react";

export function useInView(threshold = 0.15) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setSeen(true); io.disconnect(); }
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen];
}

export function Reveal({ className = "", children }) {
  const [ref, seen] = useInView();
  return <div ref={ref} className={`${className} rv ${seen ? "in" : ""}`}>{children}</div>;
}

export function Counter({ to }) {
  const [ref, seen] = useInView();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return;
    let v = 0;
    const id = setInterval(() => { v += 1; setN(v); if (v >= to) clearInterval(id); }, 80);
    return () => clearInterval(id);
  }, [seen, to]);
  return <b ref={ref}>{n}+</b>;
}

export const Tags = ({ items }) => <div className="tags">{items.map((t) => <span key={t}>{t}</span>)}</div>;
