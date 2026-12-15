import type {SVGProps} from "react";

type EnvelopeLogoProps = SVGProps<SVGSVGElement> & {
  /** idle = static · float = bob · flap = flap pulse · hero = float + flap */
  animate?: "idle" | "float" | "flap" | "hero";
  /** Visual size preset */
  size?: "sm" | "md" | "lg" | "hero";
};

const SIZE_PX = {
  sm: 22,
  md: 28,
  lg: 40,
  hero: 88,
} as const;

/**
 * Envelope brand mark — transparent background, currentColor fill.
 * Matches the flat mail-icon silhouette used across the product.
 */
export function EnvelopeLogo({
  animate = "idle",
  size = "md",
  className = "",
  ...props
}: EnvelopeLogoProps) {
  const px = SIZE_PX[size];
  const motion =
    animate === "hero"
      ? "envelope-logo--float envelope-logo--flap"
      : animate !== "idle"
        ? `envelope-logo--${animate}`
        : "";
  const classes = ["envelope-logo", `envelope-logo--${size}`, motion, className]
    .filter(Boolean)
    .join(" ");

  return (
    <svg
      className={classes}
      width={px}
      height={px}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden={props["aria-label"] ? undefined : true}
      role={props["aria-label"] ? "img" : undefined}
      {...props}
    >
      <g className="envelope-logo__flap">
        <path
          className="envelope-logo__panel"
          d="M10 16c0-3.3 2.7-6 6-6h32c3.3 0 6 2.7 6 6v1L34.6 34.2a4 4 0 0 1-5.2 0L10 17v-1Z"
        />
      </g>
      <path
        className="envelope-logo__panel"
        d="M10 21.5 28.2 37a4.2 4.2 0 0 1 0 6.4L15.6 54.2A3.2 3.2 0 0 1 10 51.6V21.5Z"
      />
      <path
        className="envelope-logo__panel"
        d="M54 21.5v30.1a3.2 3.2 0 0 1-5.6 2.6L35.8 43.4a4.2 4.2 0 0 1 0-6.4L54 21.5Z"
      />
    </svg>
  );
}
