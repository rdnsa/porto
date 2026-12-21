import Lenis from "lenis";
import "lenis/dist/lenis.css";

/** Page-wide smooth scrolling. Null when the reader asked for reduced motion: native scroll then. */
export const lenis =
  typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? new Lenis({ autoRaf: true, lerp: 0.07, wheelMultiplier: 0.9 })
    : null;
