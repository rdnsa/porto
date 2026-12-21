import { useMemo } from "react";

// A small seeded generator, so the sky is the same on every visit and every render.
function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A field of twinkling stars: mostly faint specks, a few brighter ones with a glow. Positions are
 * percentages, so the field fills its positioned parent at any size. Twinkling is CSS (opacity only).
 */
export function Stars({ count = 140, seed = 7 }: { count?: number; seed?: number }) {
  const stars = useMemo(() => {
    const rand = mulberry32(seed);
    return Array.from({ length: count }, () => {
      const bright = rand() < 0.12;
      return {
        left: rand() * 100,
        top: rand() * 100,
        size: bright ? 2 + rand() * 1.4 : 0.8 + rand() * 1.2,
        bright,
        duration: 2.5 + rand() * 4,
        delay: -rand() * 6,
        low: 0.15 + rand() * 0.35,
      };
    });
  }, [count, seed]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {stars.map((s, i) => (
        <span
          key={i}
          className={s.bright ? "star star-bright" : "star"}
          style={
            {
              left: `${s.left}%`,
              top: `${s.top}%`,
              width: s.size,
              height: s.size,
              animationDuration: `${s.duration}s`,
              animationDelay: `${s.delay}s`,
              "--low": s.low,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
