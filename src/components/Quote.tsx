import type { CSSProperties } from "react";
import { media } from "../lib/media";
import { useT } from "../lib/prefs";
import { Reveal } from "./ui";

type QuoteKey = "quote" | "quoteTan";

// Both photos are portraits: on phones they fill the chapter behind the text; from sm up they stand whole
// at full chapter height on one side, fading into the black, so the face is never cropped to a strip.
const PHOTOS: Record<QuoteKey, { key: string; position: string; side: string; from: string }> = {
  quoteTan: {
    key: "quotes/tan-malaka-portrait.webp",
    position: "50% 30%",
    from: "10%",
    side: "sm:right-0 sm:origin-right sm:[mask-image:linear-gradient(to_left,black_55%,transparent)]",
  },
  quote: {
    key: "quotes/luffy-hat.webp",
    position: "50% 30%",
    from: "-10%",
    side: "sm:left-0 sm:origin-left sm:[mask-image:linear-gradient(to_right,black_55%,transparent)]",
  },
};

/** A chapter of its own: one line, set large in cream on black, with a dimmed photo of the speaker. */
export function Quote({ id = "quote" }: { id?: QuoteKey }) {
  const t = useT();
  const photo = PHOTOS[id];
  return (
    <section aria-label={t(`${id}.by`)} className="relative isolate flex items-center overflow-clip bg-black py-[120px] text-cream sm:min-h-[70vh] sm:py-40">
      {/* Decorative: the attribution line already names the speaker. */}
      <img
        src={media(photo.key)}
        alt=""
        loading="lazy"
        decoding="async"
        className={`quote-photo absolute inset-0 -z-10 h-full w-full object-cover opacity-30 sm:inset-auto sm:top-0 sm:w-auto sm:max-w-none sm:opacity-55 ${photo.side}`}
        style={{ objectPosition: photo.position, "--quote-from": photo.from } as CSSProperties}
      />
      <Reveal stagger className="page w-full text-center">
        <blockquote className="mx-auto max-w-[22ch] font-display text-headline text-balance">
          <p>&ldquo;{t(`${id}.text`)}&rdquo;</p>
        </blockquote>
        <p className="mt-6 text-body text-cream/70">— {t(`${id}.by`)}</p>
      </Reveal>
    </section>
  );
}
