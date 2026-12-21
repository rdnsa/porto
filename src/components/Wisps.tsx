import { type RefObject, useEffect, useRef } from "react";

// How long a piece of the trail lives, in ms: it fades linearly to nothing over that time, so the
// trail can never pile up however much the pointer moves.
const LIFE = 450;

// The tail in three layers, widest first: a soft halo, the body, a white-hot core. Width is a
// multiple of the tail's size; every layer tapers and fades toward the end of the tail.
const LAYERS = [
  { width: 3.2, alpha: 0.12, white: false },
  { width: 1.4, alpha: 0.35, white: false },
  { width: 0.45, alpha: 0.9, white: true },
];
// Sparks shed from the head: how long each lives (ms) and the chance of one per frame of motion.
const SPARK_LIFE = 700;
const SPARK_RATE = 0.6;

/**
 * A shooting star trailing the mouse across the night sky: an eased pen lays a glowing tail that
 * tapers and fades over LIFE, with a bright head in front shedding a few drifting sparks.
 * Fills its positioned parent and follows the pointer over it. Sleeps when idle or off screen;
 * absent for touch and reduced motion. Colour comes from the theme's --wisp (an "r g b" triple).
 *
 * With `moon` and `front` (a second canvas the caller stacks above the moon), the star alternates
 * each time it crosses the moon: behind it on one pass, in front of it on the next, and so on.
 */
export function Wisps({
  className = "",
  moon,
  front,
}: {
  className?: string;
  moon?: RefObject<HTMLElement | null>;
  front?: RefObject<HTMLCanvasElement | null>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const host = el?.parentElement;
    const ctx = el?.getContext("2d");
    if (!el || !host || !ctx) return;
    if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const frontEl = front?.current ?? null;
    const frontCtx = frontEl?.getContext("2d") ?? null;

    const resize = () => {
      for (const c of [el, frontEl]) {
        if (!c) continue;
        c.width = host.clientWidth;
        c.height = host.clientHeight;
      }
    };
    resize();

    let frame = 0;
    let visible = true;
    let target: [number, number] | null = null;
    let pen: [number, number] | null = null;
    let width = 0;
    // Recent pieces of trail: from, to, the unit normal across them, width, birth time.
    type Piece = { x0: number; y0: number; x1: number; y1: number; ux: number; uy: number; w: number; t: number; front: boolean };
    let pieces: Piece[] = [];
    type Spark = { x: number; y: number; vx: number; vy: number; r: number; t: number; front: boolean };
    let sparks: Spark[] = [];
    // Which side of the moon the star is on. Flipped each time the pen enters the moon's disc, and
    // it starts "in front" so the very first crossing flips it to behind.
    let inFront = true;
    let inside = false;
    // The moon's disc in canvas coordinates (it drifts with the cursor and scroll, so ask each time).
    const disc = () => {
      const m = moon?.current;
      if (!m) return null;
      const hr = host.getBoundingClientRect();
      const r = m.getBoundingClientRect();
      return { x: r.left + r.width / 2 - hr.left, y: r.top + r.height / 2 - hr.top, r: r.width / 2 };
    };
    const crossing = (x: number, y: number) => {
      const d = frontCtx && disc();
      if (!d) return;
      const now = Math.hypot(x - d.x, y - d.y) < d.r;
      if (now && !inside) inFront = !inFront;
      inside = now;
    };

    // Draw the pieces and sparks that belong to one side of the moon onto that side's canvas.
    const paint = (c: CanvasRenderingContext2D, side: boolean, now: number, rgb: string) => {
      c.clearRect(0, 0, c.canvas.width, c.canvas.height);
      const mine = frontCtx ? pieces.filter((p) => p.front === side) : pieces;
      if (mine.length) {
        c.lineCap = "round";
        for (const layer of LAYERS) {
          const colour = layer.white ? "255 255 255" : rgb;
          for (const p of mine) {
            const life = 1 - (now - p.t) / LIFE;
            c.strokeStyle = `rgb(${colour} / ${layer.alpha * life * life})`;
            c.lineWidth = Math.max(0.5, layer.width * p.w * life);
            c.beginPath();
            c.moveTo(p.x0, p.y0);
            c.lineTo(p.x1, p.y1);
            c.stroke();
          }
        }
      }
      // The head: a bright point with a halo, only while the star is moving, on the side it is on now.
      const head = pieces[pieces.length - 1];
      if (head && pen && (!frontCtx || head.front === side)) {
        const fresh = 1 - (now - head.t) / LIFE;
        if (fresh > 0.85) {
          const r = head.w * 4;
          const glow = c.createRadialGradient(pen[0], pen[1], 0, pen[0], pen[1], r);
          glow.addColorStop(0, `rgb(255 255 255 / ${0.95 * fresh})`);
          glow.addColorStop(0.25, `rgb(${rgb} / ${0.5 * fresh})`);
          glow.addColorStop(1, `rgb(${rgb} / 0)`);
          c.fillStyle = glow;
          c.beginPath();
          c.arc(pen[0], pen[1], r, 0, Math.PI * 2);
          c.fill();
        }
      }
      for (const p of sparks) {
        if (frontCtx && p.front !== side) continue;
        const life = 1 - (now - p.t) / SPARK_LIFE;
        c.fillStyle = `rgb(255 255 255 / ${0.9 * life})`;
        c.beginPath();
        c.arc(p.x, p.y, p.r * (0.5 + 0.5 * life), 0, Math.PI * 2);
        c.fill();
      }
    };

    const draw = () => {
      frame = 0;
      const now = performance.now();

      if (target) {
        if (!pen) pen = [...target];
        const [px, py] = pen;
        const nx = px + (target[0] - px) * 0.2;
        const ny = py + (target[1] - py) * 0.2;
        const dist = Math.hypot(nx - px, ny - py);
        // Faster strokes make a broader tail; the width eases so it swells and narrows smoothly.
        width += (Math.min(9, 2.5 + dist * 0.5) - width) * 0.15;
        crossing(nx, ny);
        if (dist > 0.3) {
          pieces.push({ x0: px, y0: py, x1: nx, y1: ny, ux: -(ny - py) / dist, uy: (nx - px) / dist, w: width, t: now, front: inFront });
          if (dist > 2 && Math.random() < SPARK_RATE)
            sparks.push({
              x: nx,
              y: ny,
              // Thrown off sideways and a little backwards, then they drift.
              vx: (px - nx) * 0.04 + (Math.random() - 0.5) * 0.9,
              vy: (py - ny) * 0.04 + (Math.random() - 0.5) * 0.9,
              r: 0.8 + Math.random() * 1.4,
              t: now,
              front: inFront,
            });
        }
        pen = [nx, ny];
      }

      // Redraw what is still alive from scratch: nothing lingers on the canvas between frames.
      pieces = pieces.filter((p) => now - p.t < LIFE);
      sparks = sparks.filter((p) => now - p.t < SPARK_LIFE);
      for (const p of sparks) {
        p.x += p.vx;
        p.y += p.vy;
      }
      const rgb = getComputedStyle(host).getPropertyValue("--wisp").trim() || "200 214 255";
      paint(ctx, false, now, rgb);
      if (frontCtx) {
        paint(frontCtx, true, now, rgb);
        // The moon's bloom is translucent, so a pass behind it would still show through as a ghost
        // round the rim: erase the back canvas under the disc and its glow, fading out past the rim.
        const d = disc();
        if (d) {
          const fade = ctx.createRadialGradient(d.x, d.y, d.r * 0.98, d.x, d.y, d.r * 1.55);
          fade.addColorStop(0, "#000");
          fade.addColorStop(1, "rgb(0 0 0 / 0)");
          ctx.globalCompositeOperation = "destination-out";
          ctx.fillStyle = fade;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r * 1.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = "source-over";
        }
      }

      const settling = target && pen && Math.hypot(target[0] - pen[0], target[1] - pen[1]) > 0.3;
      if (visible && (pieces.length || sparks.length || settling)) frame = requestAnimationFrame(draw);
    };
    const wake = () => {
      if (!frame && visible) frame = requestAnimationFrame(draw);
    };

    // Read the pointer page-wide and test it against the host, so the trail also runs under
    // whatever is layered on top of the host (the hero's top bar), which never passes it events.
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !visible) return;
      const rect = host.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        target = null;
        pen = null;
        width = 0;
        inside = false;
        return;
      }
      target = [x, y];
      wake();
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    observer.observe(host);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", move);
    };
  }, [moon, front]);

  return <canvas ref={canvas} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
