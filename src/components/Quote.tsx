import { media } from "../lib/media";
import { useT } from "../lib/prefs";
import { Reveal } from "./ui";

type QuoteKey = "quote" | "quoteTan";

const PHOTOS: Record<QuoteKey, { key: string; position: string }> = {
  quoteTan: { key: "quotes/tan-malaka-portrait.webp", position: "50% 30%" },
  quote: { key: "quotes/luffy-hat.webp", position: "50% 30%" },
};

/** A chapter of its own: one line, set large in cream over a dimmed full-bleed photo of the speaker. */
export function Quote({ id = "quote" }: { id?: QuoteKey }) {
  const t = useT();
  const photo = PHOTOS[id];
  return (
    <section aria-label={t(`${id}.by`)} className="relative isolate overflow-hidden bg-black py-[120px] text-cream sm:py-40">
      {/* Decorative: the attribution line already names the speaker. */}
      <img
        src={media(photo.key)}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 -z-10 h-full w-full object-cover opacity-30"
        style={{ objectPosition: photo.position }}
      />
      <Reveal stagger className="page text-center">
        <blockquote className="mx-auto max-w-[22ch] font-display text-headline text-balance">
          <p>&ldquo;{t(`${id}.text`)}&rdquo;</p>
        </blockquote>
        <p className="mt-6 text-body text-cream/70">— {t(`${id}.by`)}</p>
      </Reveal>
    </section>
  );
}
