import type {CSSProperties} from "react";
import type {TokenSymbol} from "@/lib/config";

const TOKEN_LOGOS: Record<TokenSymbol, string> = {
  USDC: "/tokens/usdc.png?v=3",
  USDT: "/tokens/usdt.png?v=3",
  DAI: "/tokens/dai.png?v=3",
};

const TOKEN_ALT: Record<TokenSymbol, string> = {
  USDC: "USDC",
  USDT: "USDT",
  DAI: "DAI",
};

type Size = number | `${number}` | `${number}px`;

function toPx(size: Size): string {
  return typeof size === "number" ? `${size}px` : size.endsWith("px") ? size : `${size}px`;
}

type TokenIconProps = {
  symbol: TokenSymbol | string;
  size?: Size;
  className?: string;
  style?: CSSProperties;
};

/** Circular token mark (USDC / USDT / DAI). Falls back to a letter chip. */
export function TokenIcon({symbol, size = 28, className, style}: TokenIconProps) {
  const key = symbol.toUpperCase() as TokenSymbol;
  const src = TOKEN_LOGOS[key];
  const dim = toPx(size);
  const shared: CSSProperties = {
    width: dim,
    height: dim,
    borderRadius: "50%",
    flexShrink: 0,
    display: "block",
    objectFit: "cover",
    ...style,
  };

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={TOKEN_ALT[key] ?? symbol}
        width={typeof size === "number" ? size : undefined}
        height={typeof size === "number" ? size : undefined}
        className={className}
        style={shared}
        draggable={false}
      />
    );
  }

  return (
    <span
      className={className}
      style={{
        ...shared,
        display: "grid",
        placeItems: "center",
        background: "#3a4254",
        color: "#fff",
        fontSize: `calc(${dim} * 0.4)`,
        fontWeight: 700,
      }}
      aria-hidden
    >
      {symbol.slice(0, 1)}
    </span>
  );
}

type CeloIconProps = {
  size?: Size;
  className?: string;
  style?: CSSProperties;
  /** rounded = soft square (default), circle = clipped badge */
  shape?: "rounded" | "circle";
};

/** Official Celo network mark (yellow square + black geometric C). */
export function CeloIcon({size = 16, className, style, shape = "rounded"}: CeloIconProps) {
  const dim = toPx(size);
  const radius = shape === "circle" ? "50%" : "22%";
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/tokens/celo.svg"
      alt="Celo"
      width={typeof size === "number" ? size : undefined}
      height={typeof size === "number" ? size : undefined}
      className={className}
      style={{
        width: dim,
        height: dim,
        borderRadius: radius,
        flexShrink: 0,
        display: "block",
        objectFit: "cover",
        ...style,
      }}
      draggable={false}
    />
  );
}

/** @deprecated use CeloIcon — kept so older imports keep rendering Celo */
export function EthIcon(props: CeloIconProps) {
  return <CeloIcon {...props} />;
}
