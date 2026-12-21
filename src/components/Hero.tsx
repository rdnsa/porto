import { type CSSProperties, type PointerEvent, useRef } from "react";
import type { Profile, Social } from "../../shared/types";
import { NAV } from "../lib/nav";
import { useT } from "../lib/prefs";
import { useScrollVar } from "../lib/scroll";
import { Moon } from "./Moon";
import { Preferences } from "./Preferences";
import { Stars } from "./Stars";
import { Wisps } from "./Wisps";
import { BluePill } from "./ui";

const delay = (ms: number) => ({ animationDelay: `${ms}ms` });
// The top bar fades as soon as the scroll starts; LocalNav's capsule takes over once it is gone.
const chromeExit: CSSProperties = { opacity: "calc(1 - var(--hp, 0) * 4)" };

// 0 when the hero starts, 1 when its sticky stage is about to scroll away.
const heroProgress = (rect: DOMRect, vh: number) => -rect.top / Math.max(1, rect.height - vh);

// Orbits, inner to outer: inset of the ring inside the stage, and seconds per revolution.
const RINGS = [
  { inset: "16%", seconds: 22 },
  { inset: "6%", seconds: 34 },
  { inset: "-8%", seconds: 52 },
];

// The roadmap the orbits stand for, pinned around the system.
const MILESTONES = [
  { label: "Discover", className: "left-[4%] top-[30%]" },
  { label: "Plan", className: "right-[6%] top-[22%]" },
  { label: "Build", className: "left-[10%] bottom-[24%]" },
  { label: "Ship", className: "right-[2%] bottom-[30%]" },
];

const v = (expr: string) => `calc(${expr})`;

/**
 * A night sky with a small planetary system at its centre: rings for the stages of a roadmap,
 * nodes travelling round them. The stage is sticky for a little over two screens; as you scroll the
 * rings tip flat, the core dims and the sky fades into the page. The top bar is the one the site always had.
 */
export function Hero({ profile, socials }: { profile: Profile; socials: Social[] }) {
  const t = useT();
  const year = new Date().getFullYear();
  const section = useRef<HTMLElement>(null);
  useScrollVar(section, heroProgress, "--hp");

  // The cursor, as --mx/--my in -1…1 from the stage's centre. Eased per frame toward the pointer
  // (a CSS transition restarts on every pointermove and stutters), and asleep once it arrives.
  const stage = useRef<HTMLDivElement>(null);
  const moon = useRef<HTMLDivElement>(null);
  const wispsFront = useRef<HTMLCanvasElement>(null);
  const cursor = useRef({ x: 0, y: 0, tx: 0, ty: 0, frame: 0 });
  const glide = () => {
    const c = cursor.current;
    c.x += (c.tx - c.x) * 0.1;
    c.y += (c.ty - c.y) * 0.1;
    stage.current?.style.setProperty("--mx", c.x.toFixed(4));
    stage.current?.style.setProperty("--my", c.y.toFixed(4));
    c.frame = Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) > 0.0005 ? requestAnimationFrame(glide) : 0;
  };
  const aim = (x: number, y: number) => {
    const c = cursor.current;
    c.tx = x;
    c.ty = y;
    if (!c.frame) c.frame = requestAnimationFrame(glide);
  };
  const follow = (event: PointerEvent) => {
    const node = stage.current;
    if (!node || event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = node.getBoundingClientRect();
    aim(((event.clientX - rect.left) / rect.width) * 2 - 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
  };
  const rest = () => aim(0, 0);

  // --tilt is shared with the nodes, which turn back by the same angle so they stay round.
  const tilt = {
    "--tilt": v("64deg + var(--hp, 0) * 24deg"),
    transformStyle: "preserve-3d",
    transform: `rotateX(var(--tilt)) rotateZ(-16deg) scale(${v("1 - var(--hp, 0) * 0.2")})`,
    opacity: v("1 - var(--hp, 0) * 0.85"),
  } as CSSProperties;

  return (
    <section
      ref={section}
      id="top"
      aria-labelledby="hero-title"
      onPointerMove={follow}
      onPointerLeave={rest}
      className="relative h-[220svh]"
    >
      <header
        id="hero-nav"
        style={chromeExit}
        className="absolute inset-x-0 top-0 z-30 flex items-start justify-between px-6 pt-6 sm:px-10 sm:pt-8 short:pt-5"
      >
        <a href="#top" className="anim-fade-up font-display text-nav-title" style={delay(800)}>
          {profile.lastName}
        </a>
        {/* Phones: language/theme sit beside the name, clear of the menu button in the corner. */}
        <Preferences className="anim-fade-up -mt-1 mr-10 sm:hidden short:!flex" style={delay(900)} />
        <div className="hidden items-start gap-10 text-body-sm sm:flex md:gap-16 lg:gap-24 short:!hidden">
          <span className="anim-fade-up text-ink/55" style={delay(900)}>
            {year}
          </span>
          <nav aria-label={t("nav.siteIndex")} className="flex flex-col gap-0.5">
            {NAV.map((item, i) => (
              <a
                key={item.href}
                href={item.href}
                className="anim-fade-up transition-opacity duration-300 hover:opacity-60"
                style={delay(1000 + i * 80)}
              >
                {t(item.key)}
              </a>
            ))}
          </nav>
          <nav aria-label={t("nav.findMe")} className="flex flex-col gap-0.5">
            {socials.map((social, i) => (
              <a
                key={social.url}
                href={social.url}
                target="_blank"
                rel="noreferrer"
                className="anim-fade-up transition-opacity duration-300 hover:opacity-60"
                style={delay(1150 + i * 80)}
              >
                {social.label}
              </a>
            ))}
          </nav>
          <div className="anim-fade-up -mt-1.5 flex flex-col items-end gap-2" style={delay(1150 + socials.length * 80)}>
            <BluePill href="#contact">{t("nav.letsTalk")}</BluePill>
            <Preferences className="-mr-1.5" />
          </div>
        </div>
      </header>

      <div
        ref={stage}
        className="hero-stage sticky top-0 h-[100svh] overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 50% 38%, var(--sky-glow), var(--sky-mid) 45%, var(--sky-edge) 100%)",
        }}
      >
        {/* The sky darkens with the moon as you scroll. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[var(--eclipse-sky)]"
          style={{ opacity: v("min(0.9, var(--hp, 0) * 1.6)") }}
        />
        {/* A soft glow that trails the cursor across the sky. */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[40%] size-[70vmax] rounded-full opacity-40 transition-transform duration-[1400ms] ease-out-quint"
          style={{
            background: "radial-gradient(circle, var(--sky-glow), transparent 60%)",
            transform: "translate(calc(-50% + var(--mx, 0) * 28vw), calc(-50% + var(--my, 0) * 26svh))",
          }}
        />
        {/* Stars drift against the cursor; the system leans toward it — depth by parallax. */}
        <div
          aria-hidden
          className="hero-stars absolute -inset-8 transition-transform duration-[1200ms] ease-out-quint"
          style={{
            transform: "translate(calc(var(--mx, 0) * -18px), calc(var(--my, 0) * -14px))",
          }}
        >
          <Stars />
        </div>

        <Wisps className="blur-[0.4px]" moon={moon} front={wispsFront} />

        {/* The system. */}
        <div
          aria-hidden
          className="anim-fade-in absolute left-1/2 top-[40%] size-[min(96vw,74svh)] [perspective:1400px]"
          style={{
            animationDuration: "2s",
            translate: "-50% -50%",
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              transformStyle: "preserve-3d",
              transform:
                "translate(calc(var(--mx, 0) * 14px), calc(var(--my, 0) * 10px)) rotateY(calc(var(--mx, 0) * 10deg)) rotateX(calc(var(--my, 0) * -8deg))",
            }}
          >
            <div className="absolute inset-0" style={tilt}>
              {RINGS.map((ring, i) => (
                <div
                  key={i}
                  className="orbit-ring absolute rounded-full border border-ink/10"
                  style={{
                    inset: ring.inset,
                    animationDuration: `${ring.seconds}s`,
                    animationDelay: `-${i * 7}s`,
                  }}
                >
                  <span
                    className="orbit-node"
                    style={{
                      animationDuration: `${ring.seconds}s`,
                      animationDelay: `-${i * 7}s`,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
          <Moon
            ref={moon}
            className="absolute left-1/2 top-1/2 size-[54%] -translate-x-1/2 -translate-y-1/2"
            style={{
              // Scrolling dims the moon where it hangs: its light and bloom fall as the shade crosses it.
              filter: `brightness(${v("1 - var(--hp, 0) * 0.55")})`,
              transform: "translate(calc(var(--mx, 0) * 10px), calc(var(--my, 0) * 8px))",
            }}
          />
          {MILESTONES.map((m, i) => (
            <span
              key={m.label}
              className={`anim-fade-up absolute text-[0.62rem] uppercase tracking-[0.28em] text-ink/45 ${m.className}`}
              style={{
                animationDelay: `${900 + i * 150}ms`,
                opacity: v("1 - var(--hp, 0) * 2"),
              }}
            >
              {m.label}
            </span>
          ))}
        </div>

        {/* The shooting star's passes in front of the moon are drawn here, above the system. */}
        <canvas ref={wispsFront} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full blur-[0.4px]" />

        <div
          className="absolute inset-x-0 bottom-[24svh] px-6 text-center"
          style={{
            opacity: v("1 - var(--hp, 0) * 2.2"),
            translate: `0 ${v("var(--hp, 0) * -6svh")}`,
          }}
        >
          <h1
            id="hero-title"
            className="anim-fade-up font-display text-[clamp(1.6rem,2.8vw,2.4rem)] font-medium leading-[1.15] tracking-[-0.02em] text-ink"
            style={{ animationDelay: "500ms" }}
          >
            <span className="sr-only">
              {profile.firstName} {profile.lastName} —{" "}
            </span>
            {profile.role}
          </h1>
          <p
            className="anim-fade-up mx-auto mt-3 max-w-[40ch] text-body-sm text-ink/60"
            style={{ animationDelay: "700ms" }}
          >
            {profile.tagline}
          </p>
        </div>

        <div
          aria-hidden
          className="anim-fade-in absolute bottom-6 left-1/2 hidden -translate-x-1/2 lg:flex short:!hidden flex-col items-center gap-2 text-[0.6rem] uppercase tracking-[0.3em] text-ink/45"
          style={{
            animationDelay: "1400ms",
            opacity: v("1 - var(--hp, 0) * 4"),
          }}
        >
          {t("hero.scroll")}
          <span className="scroll-cue block h-8 w-px bg-ink/40" />
        </div>

        {/* Phones and tablets: DESIGN.md "Floating Pricing Callout", held at the foot of the screen
            while the hero is pinned and faded out as you scroll (not scrolled away). Once invisible
            it also drops below the clipped stage, so it can't be tapped. */}
        <div
          className="absolute inset-x-4 bottom-4 z-30 lg:hidden short:!block"
          style={{
            opacity: v("1 - var(--hp, 0) * 4"),
            translate: `0 ${v("max(0, var(--hp, 0) * 4 - 1) * 200%")}`,
          }}
        >
          <div
            className="anim-fade-up mx-auto flex max-w-md items-center justify-between gap-4 rounded-[28px] border glass px-5 py-3"
            style={delay(1400)}
          >
            <p className="min-w-0">
              <span className="block truncate text-body-sm font-semibold">{`${profile.firstName} ${profile.lastName}`}</span>
              <span className="block truncate text-control text-slate">{profile.location}</span>
            </p>
          </div>
        </div>

        {/* Night falls: the sky fades into the page as the stage leaves. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gallery-white"
          style={{ opacity: v("min(0.8, var(--hp, 0) * 3 - 2.2)") }}
        />
      </div>
    </section>
  );
}
