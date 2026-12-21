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
            <stop offset="0.5" stopColor="#f2f5fd" />
            <stop offset="0.85" stopColor="#dbe2f2" />
            <stop offset="1" stopColor="#c3cce2" />
          </radialGradient>
          <radialGradient id={`${id}-limb`} cx="50%" cy="50%" r="50%">
            <stop offset="0.72" stopColor="#8f9cc0" stopOpacity="0" />
            <stop offset="1" stopColor="#8f9cc0" stopOpacity="0.45" />
          </radialGradient>
          {/* Seas: low-frequency noise, thresholded into patches and softened. */}
          <filter id={`${id}-seas`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="4" seed="11" />
            <feColorMatrix values="0 0 0 0 0.6  0 0 0 0 0.65  0 0 0 0 0.76  4.5 0 0 0 -2.2" />
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
          {/* Craters: sparse, finer specks. */}
          <filter id={`${id}-craters`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" />
            <feColorMatrix values="0 0 0 0 0.62  0 0 0 0 0.67  0 0 0 0 0.78  7 0 0 0 -4.1" />
            <feGaussianBlur stdDeviation="0.5" />
          </filter>
          <clipPath id={`${id}-clip`}>
            <circle cx="100" cy="100" r="100" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${id}-clip)`}>
          <circle cx="100" cy="100" r="100" fill={`url(#${id}-disc)`} />
          <rect width="200" height="200" filter={`url(#${id}-seas)`} opacity="0.9" />
          <rect width="200" height="200" filter={`url(#${id}-craters)`} opacity="0.55" />
          <circle cx="100" cy="100" r="100" fill={`url(#${id}-limb)`} />
        </g>
      </svg>
    </div>
  );
}
