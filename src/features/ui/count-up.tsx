"use client";

import { useLayoutEffect, useRef } from "react";

// A plain number, optionally with a unit: "12", "5.5 km", "91%". Anything else
// (times, fractions, grouped thousands) is shown as is.
const countable = /^(\d+(?:\.\d+)?)(\s?(?:km|%))?$/;

const DURATION_MS = 600;

/** Rolls a number up from zero when it appears. The server renders the final value. */
export function CountUp({ value }: { value: string | number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = String(value);

  useLayoutEffect(() => {
    // Writes into React's own text node so later updates still reach the screen.
    const node = ref.current?.firstChild;
    const match = countable.exec(text);
    if (!node || !match || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const [, digits, unit = ""] = match;
    const target = Number(digits);
    const decimals = digits.split(".")[1]?.length ?? 0;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(Math.max((now - start) / DURATION_MS, 0), 1);
      node.nodeValue = progress === 1 ? text : (target * (1 - (1 - progress) ** 3)).toFixed(decimals) + unit;
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    tick(start);

    return () => {
      cancelAnimationFrame(frame);
      node.nodeValue = text;
    };
  }, [text]);

  return <span ref={ref}>{text}</span>;
}
