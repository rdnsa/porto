import { type Ref, useId } from "react";

/**
 * A bright full moon, drawn rather than photographed: a pale disc, soft grey "seas" and a scatter
 * of small craters from two noise layers, and a faint darkening toward the limb. The bloom around
 * it comes from the .moon class.
 */
export function Moon({
  className = "",
  style,
  ref,
}: {
  className?: string;
  style?: React.CSSProperties;
  ref?: Ref<HTMLDivElement>;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <div ref={ref} aria-hidden className={`moon rounded-full ${className}`} style={style}>
      <svg viewBox="0 0 200 200" className="block size-full">
        <defs>
          <radialGradient id={`${id}-disc`} cx="46%" cy="42%" r="62%">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.55" stopColor="#f3f6ff" />
            <stop offset="0.9" stopColor="#e2e9f8" />
            <stop offset="1" stopColor="#d4ddf2" />
          </radialGradient>
          {/* The bright, almost overexposed heart of a full moon. */}
          <radialGradient id={`${id}-core`} cx="50%" cy="52%" r="50%">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
            <stop offset="0.6" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-limb`} cx="50%" cy="50%" r="50%">
            <stop offset="0.72" stopColor="#8e9bbd" stopOpacity="0" />
            <stop offset="1" stopColor="#8e9bbd" stopOpacity="0.3" />
          </radialGradient>
          {/* Seas: low-frequency noise, thresholded into patches and softened. */}
          <filter id={`${id}-seas`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="4" seed="11" />
            <feColorMatrix values="0 0 0 0 0.47  0 0 0 0 0.52  0 0 0 0 0.66  5 0 0 0 -1.75" />
            <feGaussianBlur stdDeviation="2" />
          </filter>
          {/* Craters: sparse, finer specks. */}
          <filter id={`${id}-craters`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" />
            <feColorMatrix values="0 0 0 0 0.62  0 0 0 0 0.67  0 0 0 0 0.78  7 0 0 0 -4.1" />
            <feGaussianBlur stdDeviation="0.5" />
          </filter>
          {/* Regolith: a fine grain over everything, so the surface reads as rock rather than paint. */}
          <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.45" numOctaves="1" seed="7" />
            <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1.2 -0.4" />
          </filter>
          {/* Maria: dark plains laid out roughly as on the real near side, their edges frayed by noise. */}
          <filter id={`${id}-maria`} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="3" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="20" xChannelSelector="R" yChannelSelector="G" />
            <feGaussianBlur stdDeviation="3.2" result="soft" />
            {/* Mottle them: denser in places, thinner in others, as real maria are. */}
            <feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="3" seed="9" />
            <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.9 0 0 0 -0.25" result="mottle" />
            <feComposite in="soft" in2="mottle" operator="in" />
          </filter>
          <clipPath id={`${id}-clip`}>
            <circle cx="100" cy="100" r="100" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${id}-clip)`}>
          <circle cx="100" cy="100" r="100" fill={`url(#${id}-disc)`} />
          <g filter={`url(#${id}-maria)`} fill="#8592b2" opacity="0.78">
            <ellipse cx="40" cy="100" rx="32" ry="52" />
            <ellipse cx="76" cy="60" rx="30" ry="21" />
            <ellipse cx="120" cy="62" rx="16" ry="15" />
            <ellipse cx="136" cy="90" rx="20" ry="16" />
            <ellipse cx="176" cy="74" rx="11" ry="10" />
            <ellipse cx="166" cy="118" rx="13" ry="18" />
            <ellipse cx="140" cy="126" rx="8" ry="8" />
            <ellipse cx="86" cy="140" rx="20" ry="12" />
            <ellipse cx="55" cy="142" rx="10" ry="9" />
            <ellipse cx="100" cy="34" rx="44" ry="7" />
          </g>
          {/* Mottling inside and around the maria. */}
          <rect width="200" height="200" filter={`url(#${id}-seas)`} opacity="0.35" />
          <rect width="200" height="200" filter={`url(#${id}-craters)`} opacity="0.25" />
          <rect width="200" height="200" filter={`url(#${id}-grain)`} opacity="0.08" />
          <circle cx="100" cy="100" r="100" fill={`url(#${id}-core)`} />
          <circle cx="100" cy="100" r="100" fill={`url(#${id}-limb)`} />
        </g>
      </svg>
    </div>
  );
}
