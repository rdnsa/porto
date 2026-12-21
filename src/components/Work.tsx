import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { Project } from "../../shared/types";
import { useT } from "../lib/prefs";
import { glideScroll } from "../lib/scroll";
import { ProjectCard } from "./ProjectCard";
import { Reveal, SectionHeading } from "./ui";

const GAP = 20;
const SLIDE_MS = 2000;
const DRAG_THRESHOLD = 6;

/**
 * DESIGN.md "Highlights Stage": a Studio Mist band with a sideways run of 28px media cards, the
 * current one centred on screen (the side padding is half the viewport minus half a card).
 * Advances on its own (paused while focused, dragged or off-screen), swipes on touch,
 * drags with a mouse, and answers the arrow keys. Endless: the cards are laid out three times and,
 * once scrolling settles in an outer copy, it jumps unseen to the same card in the middle copy.
 */
export function Work({ projects, onOpen }: { projects: Project[]; onOpen: (slug: string) => void }) {
  const t = useT();
  const section = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startScroll: 0 });
  const cancelGlide = useRef<() => void>(() => {});
  // The slide a glide is heading to. Rapid clicks step on from here, not from the scroll position,
  // which lags behind mid-glide (so spamming Next used to keep re-aiming at the same slide).
  const target = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  const n = projects.length;
  const mod = (slide: number) => ((slide % n) + n) % n;
  // Always starts playing (every 2s); the pause button is there for anyone who wants it still.
  const [playing, setPlaying] = useState(true);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [inView, setInView] = useState(false);
  const running = playing && !focused && !dragging && inView;

  const step = () => (scroller.current?.querySelector("article")?.offsetWidth ?? 0) + GAP;

  // Absolute slide across all three copies.
  const slideAt = () => Math.round((scroller.current?.scrollLeft ?? 0) / Math.max(step(), 1));

  const sync = useCallback(() => {
    const slide = target.current ?? slideAt();
    setIndex(((slide % n) + n) % n);
  }, [n]);

  // Settled in the first or last copy: jump by one copy, onto an identical card, so it never runs out.
  const recenter = useCallback(() => {
    const node = scroller.current;
    if (!node || target.current !== null || drag.current.active) return;
    const slide = slideAt();
    const shift = slide < n ? n : slide >= 2 * n ? -n : 0;
    if (!shift) return;
    node.style.scrollSnapType = "none";
    node.scrollLeft += shift * step();
    node.style.scrollSnapType = "";
  }, [n]);

  // Start on the first project of the middle copy.
  useLayoutEffect(() => {
    const node = scroller.current;
    if (node) node.scrollLeft = n * step();
    setIndex(0);
  }, [n]);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    let frame = 0;
    let idle = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
      // Native swipes and snaps: wait until the scroll has come to rest before jumping.
      clearTimeout(idle);
      idle = window.setTimeout(recenter, 150);
    };
    node.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(idle);
      node.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sync, recenter]);

  // Only count down while the carousel is actually on screen and the tab is visible.
  useEffect(() => {
    const node = section.current;
    if (!node) return;
    let visible = false;
    const update = () => setInView(visible && document.visibilityState === "visible");
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        update();
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const go = (slide: number) => {
    const node = scroller.current;
    if (!node) return;
    const clamped = Math.max(0, Math.min(3 * n - 1, slide));
    const continuing = target.current !== null;
    target.current = clamped;
    setIndex(mod(clamped));
    cancelGlide.current();
    cancelGlide.current = glideScroll(node, clamped * step(), {
      continuing,
      onDone: () => {
        target.current = null;
        recenter();
        sync();
      },
    });
  };

  const stopGlide = () => {
    cancelGlide.current();
    target.current = null;
  };

  useEffect(() => () => cancelGlide.current(), []);

  // Where the next step starts from: the glide's destination while one is running.
  const current = () => target.current ?? slideAt();
  const advance = () => go(current() + 1);

  const openCase = (event: MouseEvent, slug: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    onOpen(slug);
  };

  // Mouse drag-to-scroll (touch and trackpads already scroll natively).
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // Any touch or click takes over from a glide in progress.
    stopGlide();
    const node = scroller.current;
    if (event.pointerType !== "mouse" || event.button !== 0 || !node) return;
    drag.current = { active: true, moved: false, startX: event.clientX, startScroll: node.scrollLeft };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    const node = scroller.current;
    if (!state.active || !node) return;
    const dx = event.clientX - state.startX;
    if (!state.moved) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      state.moved = true;
      setDragging(true);
      node.setPointerCapture(event.pointerId);
      node.style.scrollSnapType = "none";
      node.style.scrollBehavior = "auto";
    }
    node.scrollLeft = state.startScroll - dx;
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    const node = scroller.current;
    if (!state.active || !node) return;
    state.active = false;
    if (!state.moved) return;
    if (node.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId);
    const dx = event.clientX - state.startX;
    // Flick direction wins over position, so a short drag still turns the page.
    const base = state.startScroll / Math.max(step(), 1);
    const slide = Math.abs(dx) > 60 ? Math.round(base) + (dx < 0 ? 1 : -1) : Math.round(node.scrollLeft / step());
    go(slide);
    setDragging(false);
  };

  // A drag that ends over a card must not also open it.
  const onClickCapture = (event: MouseEvent) => {
    if (drag.current.moved) {
      event.preventDefault();
      event.stopPropagation();
      drag.current.moved = false;
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") go(current() + 1);
    else if (event.key === "ArrowLeft") go(current() - 1);
    else return;
    event.preventDefault();
  };

  return (
    <section
      ref={section}
      id="work"
      aria-labelledby="work-title"
      aria-roledescription="carousel"
      className="overflow-hidden bg-studio-mist py-[90px] sm:py-32"
    >
      <div className="page flex items-end justify-between gap-8">
        <SectionHeading
          id="work-title"
          kicker={t("work.kicker")}
          title={t("work.title")}
          aside={t("work.aside", { count: projects.length })}
        />
        <a href="#contact" className="mb-2 hidden shrink-0 text-body text-apple-blue hover:underline md:inline">
          {t("work.startConversation")}
        </a>
      </div>

      <Reveal delay={100}>
        <div
          ref={scroller}
          tabIndex={0}
          aria-label={t("work.carouselLabel")}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={onClickCapture}
          onFocus={() => setFocused(true)}
          onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setFocused(false)}
          className={`no-scrollbar mt-12 flex snap-x px-[calc(50%-min(42vw,200px))] sm:px-[calc(50%-200px)] snap-mandatory gap-5 overflow-x-auto overscroll-x-contain pb-2 focus-visible:outline-offset-8 lg:mt-16 ${dragging ? "cursor-grabbing select-none" : "md:cursor-grab"}`}
        >
          {[...projects, ...projects, ...projects].map((project, i) => (
            <ProjectCard
              key={`${Math.floor(i / n)}-${project.slug}`}
              project={project}
              position={mod(i) + 1}
              total={n}
              clone={i < n || i >= 2 * n}
              interactive={!dragging}
              onOpen={openCase}
            />
          ))}
        </div>
      </Reveal>

      <div className="page mt-8 flex items-center justify-center gap-3">
        <CarouselButton label={t("work.previous")} onClick={() => go(current() - 1)} className="hidden sm:grid">
          <ChevronLeft size={20} strokeWidth={2} />
        </CarouselButton>
        <div className="flex h-11 items-center gap-2.5 rounded-[36px] bg-[rgba(210,210,215,0.64)] px-5 backdrop-blur-md dark:bg-[rgba(66,66,69,0.72)]">
          {projects.map((project, i) => (
            <button
              key={project.slug}
              type="button"
              onClick={() => go(current() - mod(current()) + i)}
              aria-label={t("work.show", { name: project.name })}
              aria-current={i === index ? "true" : undefined}
              className={`relative h-2 overflow-hidden rounded-full transition-all duration-500 ease-out-quint before:absolute before:-inset-3 before:content-[''] ${i === index ? "w-8 bg-black/20 dark:bg-white/20" : "w-2 bg-black/25 hover:bg-black/40 dark:bg-white/30 dark:hover:bg-white/50"}`}
            >
              {i === index &&
                (playing ? (
                  <span
                    key={index}
                    onAnimationEnd={advance}
                    className="dot-fill absolute inset-0 rounded-full bg-black/60 dark:bg-white/85"
                    style={{ animationPlayState: running ? "running" : "paused", ["--dot-duration" as string]: `${SLIDE_MS}ms` }}
                  />
                ) : (
                  <span className="absolute inset-0 rounded-full bg-black/60 dark:bg-white/85" />
                ))}
            </button>
          ))}
        </div>
        <CarouselButton label={t("work.next")} onClick={() => go(current() + 1)} className="hidden sm:grid">
          <ChevronRight size={20} strokeWidth={2} />
        </CarouselButton>
        <CarouselButton
          label={t(playing ? "work.pause" : "work.play")}
          onClick={() => setPlaying((value) => !value)}
        >
          {playing ? <Pause size={16} strokeWidth={2} fill="currentColor" /> : <Play size={16} strokeWidth={2} fill="currentColor" />}
        </CarouselButton>
      </div>
    </section>
  );
}

function CarouselButton({
  label,
  disabled = false,
  onClick,
  className = "grid",
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`size-11 place-items-center rounded-full bg-[rgba(210,210,215,0.64)] text-black/60 backdrop-blur-md transition-[opacity,background-color,transform] duration-300 hover:bg-[rgba(210,210,215,0.9)] dark:bg-[rgba(66,66,69,0.72)] dark:text-white/80 dark:hover:bg-[rgba(86,86,90,0.9)] active:scale-95 disabled:opacity-35 ${className}`}
    >
      {children}
    </button>
  );
}
