"use client";

import { useEffect, useRef, useState } from "react";

// Animate a number toward `target` (from 0 on first render, then from the
// previous value on change). Respects prefers-reduced-motion. All state updates
// happen inside the rAF callback, so it's safe in an effect.
export function useCountUp(target: number, duration = 850): number {
  const [val, setVal] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    const from = fromRef.current;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = reduce ? 1 : Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(from + (target - from) * eased);
      if (t < 1) raf = requestAnimationFrame(step);
      else fromRef.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return val;
}

export default function CountUp({
  value,
  format,
}: {
  value: number;
  format: (n: number) => string;
}) {
  return <>{format(useCountUp(value))}</>;
}
