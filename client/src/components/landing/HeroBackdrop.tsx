/** Animated isometric vault wireframe for the landing hero */
export function HeroBackdrop() {
  return (
    <div className="hero-backdrop" aria-hidden="true">
      <div className="hero-backdrop__glow hero-backdrop__glow--a" />
      <div className="hero-backdrop__glow hero-backdrop__glow--b" />
      <div className="hero-backdrop__glow hero-backdrop__glow--c" />
      <div className="hero-backdrop__particles">
        {Array.from({length: 18}, (_, i) => (
          <span key={i} className={`hero-particle hero-particle--${i + 1}`} />
        ))}
      </div>
      <div className="hero-backdrop__grid" />
      <svg
        className="hero-wire"
        viewBox="0 0 900 520"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="hw-line" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#d9825b" stopOpacity="0.15" />
            <stop offset="45%" stopColor="#e8b892" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#d9825b" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="hw-core" x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#f0c4a0" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#d9825b" stopOpacity="0.45" />
          </linearGradient>
          <filter id="hw-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.2" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Floor grid */}
        <g className="hero-wire__floor" stroke="url(#hw-line)" strokeWidth="1">
          <path d="M80 390 L450 480 L820 390 L450 300 Z" opacity="0.35" />
          <path d="M155 372 L450 445 L745 372" opacity="0.28" />
          <path d="M230 354 L450 410 L670 354" opacity="0.28" />
          <path d="M305 336 L450 375 L595 336" opacity="0.28" />
          <path d="M160 360 L265 335" opacity="0.22" />
          <path d="M240 380 L345 355" opacity="0.22" />
          <path d="M320 400 L425 375" opacity="0.22" />
          <path d="M555 375 L660 400" opacity="0.22" />
          <path d="M635 355 L740 380" opacity="0.22" />
          <path d="M715 335 L820 360" opacity="0.22" />
        </g>

        {/* Outer structure */}
        <g
          className="hero-wire__shell"
          stroke="url(#hw-line)"
          strokeWidth="1.25"
          filter="url(#hw-soft)"
        >
          <path d="M450 95 L620 185 L620 345 L450 435 L280 345 L280 185 Z" />
          <path d="M280 185 L450 255 L620 185" opacity="0.7" />
          <path d="M450 255 L450 435" opacity="0.55" />
          <path d="M280 345 L450 255 L620 345" opacity="0.45" />
        </g>

        {/* Mid cube */}
        <g className="hero-wire__mid" stroke="url(#hw-core)" strokeWidth="1.35">
          <path d="M450 155 L545 210 L545 310 L450 365 L355 310 L355 210 Z" />
          <path d="M355 210 L450 255 L545 210" opacity="0.85" />
          <path d="M450 255 L450 365" opacity="0.65" />
          <path d="M355 310 L450 255 L545 310" opacity="0.5" />
        </g>

        {/* Inner core */}
        <g className="hero-wire__core" stroke="url(#hw-core)" strokeWidth="1.5">
          <path d="M450 205 L495 232 L495 282 L450 309 L405 282 L405 232 Z" />
          <path d="M405 232 L450 252 L495 232" />
          <path d="M450 252 L450 309" opacity="0.75" />
        </g>

        {/* Connection beams */}
        <g className="hero-wire__beams" stroke="#d9825b" strokeWidth="1" opacity="0.45">
          <path className="hero-wire__beam" d="M280 185 L140 145" />
          <path className="hero-wire__beam hero-wire__beam--delay" d="M620 185 L760 145" />
          <path className="hero-wire__beam" d="M280 345 L130 390" />
          <path className="hero-wire__beam hero-wire__beam--delay" d="M620 345 L770 390" />
          <path className="hero-wire__beam" d="M450 95 L450 40" />
        </g>

        {/* Nodes */}
        <g className="hero-wire__nodes" fill="#d9825b">
          <circle className="hero-node" cx="450" cy="95" r="3.5" />
          <circle className="hero-node hero-node--delay" cx="280" cy="185" r="3" />
          <circle className="hero-node" cx="620" cy="185" r="3" />
          <circle className="hero-node hero-node--delay" cx="280" cy="345" r="3" />
          <circle className="hero-node" cx="620" cy="345" r="3" />
          <circle className="hero-node hero-node--delay" cx="450" cy="435" r="3" />
          <circle className="hero-node" cx="450" cy="255" r="4" />
          <circle className="hero-node hero-node--delay" cx="140" cy="145" r="2.5" />
          <circle className="hero-node" cx="760" cy="145" r="2.5" />
          <circle className="hero-node hero-node--delay" cx="130" cy="390" r="2.5" />
          <circle className="hero-node" cx="770" cy="390" r="2.5" />
          <circle className="hero-node" cx="450" cy="40" r="2.5" />
        </g>
      </svg>
    </div>
  );
}
