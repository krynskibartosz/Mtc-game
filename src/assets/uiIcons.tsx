import { GoalType, PieceColor } from '../core/types';

export function HeartIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M16 28.5S4 20.6 4 11.8C4 7.4 7.4 4.5 11.3 4.5c2.4 0 4.1 1.2 4.7 2.5.6-1.3 2.3-2.5 4.7-2.5 3.9 0 7.3 2.9 7.3 7.3 0 8.8-12 16.7-12 16.7Z"
        fill="#E53E3E"
        stroke="#6E1616"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <ellipse cx="11" cy="10.5" rx="2.6" ry="1.6" transform="rotate(-25 11 10.5)" fill="#FFB3B3" opacity="0.85" />
    </svg>
  );
}

export function CoinIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="#F4BB42" stroke="#7A4B0E" strokeWidth="2.4" />
      <circle cx="16" cy="16" r="9.5" fill="#FCD96B" stroke="#C5821A" strokeWidth="1.6" />
      <path d="M12 21c1-5 5-9 9-10-1 5-4 9-9 10Z" fill="#C5821A" />
      <path d="M12 21l7-8" stroke="#FFF4C2" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function StarIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M16 3.5l3.7 7.6 8.3 1.2-6 5.9 1.4 8.3L16 22.6l-7.4 3.9 1.4-8.3-6-5.9 8.3-1.2L16 3.5Z"
        fill="#F4BB42"
        stroke="#7A480B"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path d="M16 7.5l2 4.3 4.6.7-3.3 3.2" fill="none" stroke="#FFF7C8" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function NotebookIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect x="8" y="6" width="32" height="37" rx="6" fill="#7D4C24" stroke="#40230D" strokeWidth="2.6" />
      <rect x="13" y="8" width="24" height="32" rx="4" fill="#9E6230" />
      <path d="M12 40h26a2 2 0 0 0 2-2v-3H12v5Z" fill="#FFF1D0" stroke="#40230D" strokeWidth="2" />
      <rect x="33" y="20" width="9" height="8" rx="2.5" fill="#F4BB42" stroke="#5B3610" strokeWidth="2" />
      {/* Botanical leaf on cover */}
      <path d="M18 30c1-8 7-14 14-15-1 8-6 14-14 15Z" fill="#87BA48" stroke="#24532E" strokeWidth="2" strokeLinejoin="round" />
      <path d="M18 30l10-11" stroke="#E8F9C5" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function BiodexCardsIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect x="6" y="10" width="22" height="29" rx="4" transform="rotate(-10 17 24)" fill="#F3E2BA" stroke="#6B421F" strokeWidth="2.3" />
      <rect x="18" y="8" width="24" height="31" rx="4" transform="rotate(6 30 23)" fill="#FFF7E4" stroke="#6B421F" strokeWidth="2.4" />
      {/* Stylized butterfly silhouette on top card */}
      <circle cx="29" cy="22" r="5" fill="#ED765C" stroke="#5A2216" strokeWidth="1.6" />
      <circle cx="34" cy="23" r="4.5" fill="#F4BB42" stroke="#5A2216" strokeWidth="1.6" />
      <path d="M23 32h14" stroke="#87BA48" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function ShovelIcon({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M26 6l8 8-8 8-8-8 8-8Z" fill="#B8C4CC" stroke="#36424A" strokeWidth="2.3" strokeLinejoin="round" />
      <path d="M20 20l-9 9" stroke="#8F5928" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M13 27l-5 5" stroke="#D46648" strokeWidth="6.5" strokeLinecap="round" />
    </svg>
  );
}

export function BreezeIcon({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M6 16h18a5 5 0 1 0-5-5" fill="none" stroke="#2D7E87" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M4 23h25a4.5 4.5 0 1 1-4.5 4.5" fill="none" stroke="#5CAEB4" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M10 30h10" fill="none" stroke="#87BA48" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function HoneyJarIcon({
  className = 'w-10 h-10',
  labelColor = '#FFF1D0',
  accentColor = '#246A43',
}: {
  className?: string;
  labelColor?: string;
  accentColor?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      {/* Lid */}
      <rect x="13" y="6" width="22" height="8" rx="3" fill="#FFF7E4" stroke="#6B421F" strokeWidth="2.4" />
      <path d="M13 11h22" stroke="#D9A762" strokeWidth="2" />
      {/* Glass body with golden honey */}
      <rect x="10" y="14" width="28" height="28" rx="8" fill="#F4BB42" stroke="#6B421F" strokeWidth="2.6" />
      <rect x="14" y="17" width="4" height="20" rx="2" fill="#FFF7C8" opacity="0.6" />
      {/* Custom label */}
      <rect x="13" y="21" width="22" height="14" rx="3" fill={labelColor} stroke="#7A4C1E" strokeWidth="1.8" />
      <circle cx="24" cy="28" r="3.5" fill={accentColor} />
    </svg>
  );
}

export function PieceOrGoalIcon({
  type,
  color,
  className = 'w-7 h-7',
}: {
  type: GoalType;
  color?: PieceColor;
  className?: string;
}) {
  if (type === 'crate') {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <rect x="3" y="3" width="26" height="26" rx="4" fill="#C68846" stroke="#6B421F" strokeWidth="2.4" />
        <path d="M6 26L26 6M6 6h20v20H6z" fill="none" stroke="#6B421F" strokeWidth="2.2" />
      </svg>
    );
  }
  if (type === 'rope') {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path d="M5 7l22 18M27 7L5 25" stroke="#6B421F" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M5 7l22 18M27 7L5 25" stroke="#E5C07B" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="16" cy="16" r="4.5" fill="#D9AF6B" stroke="#6B421F" strokeWidth="2" />
      </svg>
    );
  }
  if (type === 'capsule') {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <ellipse cx="9" cy="11" rx="5.5" ry="2.8" transform="rotate(-30 9 11)" fill="#87BA48" stroke="#1E4C2B" strokeWidth="1.6" />
        <ellipse cx="23" cy="11" rx="5.5" ry="2.8" transform="rotate(30 23 11)" fill="#87BA48" stroke="#1E4C2B" strokeWidth="1.6" />
        <ellipse cx="16" cy="18" rx="7" ry="9.5" fill="#F4BB42" stroke="#6B421F" strokeWidth="2.2" />
        <ellipse cx="16" cy="11" rx="6" ry="2.8" fill="#8C5624" stroke="#4D2D0E" strokeWidth="1.6" />
      </svg>
    );
  }
  switch (color) {
    case 'leaf':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M7 25C4 13 15 4 26 6c1 12-7 22-19 19Z" fill="#77B943" stroke="#1C4F2E" strokeWidth="2.2" />
          <path d="M8 24L23 9" stroke="#E8F9C4" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'berry':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="12" cy="14" r="5" fill="#E43D3D" stroke="#6B1018" strokeWidth="1.8" />
          <circle cx="20" cy="14" r="5" fill="#E43D3D" stroke="#6B1018" strokeWidth="1.8" />
          <circle cx="10" cy="20" r="5" fill="#E43D3D" stroke="#6B1018" strokeWidth="1.8" />
          <circle cx="22" cy="20" r="5" fill="#E43D3D" stroke="#6B1018" strokeWidth="1.8" />
          <circle cx="16" cy="22" r="5.5" fill="#E43D3D" stroke="#6B1018" strokeWidth="1.8" />
          <path d="M16 10c-4-4-8-1-8-1s4 2 8 2 8-2 8-2-4-3-8 1Z" fill="#5CA83A" stroke="#1C4F2E" strokeWidth="1.5" />
        </svg>
      );
    case 'drop':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M16 4c7 9 9 14 7 20a9 9 0 0 1-14 0C7 18 9 13 16 4Z" fill="#4AB6D6" stroke="#134C6B" strokeWidth="2.2" />
          <ellipse cx="12.5" cy="17" rx="2" ry="4" transform="rotate(15 12.5 17)" fill="#D9F9FF" />
        </svg>
      );
    case 'flower':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          {[0, 72, 144, 216, 288].map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            return (
              <circle
                key={deg}
                cx={16 + Math.cos(rad) * 6.5}
                cy={16 + Math.sin(rad) * 6.5}
                r="5.5"
                fill="#A155DE"
                stroke="#491B73"
                strokeWidth="1.8"
              />
            );
          })}
          <circle cx="16" cy="16" r="4.5" fill="#F4BB42" stroke="#6E4108" strokeWidth="1.8" />
        </svg>
      );
    case 'seed':
    default:
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="12" cy="17" rx="5.2" ry="9" transform="rotate(-18 12 17)" fill="#F4BB42" stroke="#6E4108" strokeWidth="2" />
          <ellipse cx="20" cy="15" rx="5.2" ry="9" transform="rotate(18 20 15)" fill="#FCD668" stroke="#6E4108" strokeWidth="2" />
        </svg>
      );
  }
}

export function BiodexTitleEmblem() {
  return (
    <svg viewBox="0 0 420 128" className="w-full max-w-[360px] sm:max-w-[420px] h-auto drop-shadow-[0_6px_14px_rgba(20,30,14,0.45)]" aria-label="BIODEX — Jardins du vivant">
      {/* Sprout leaves above */}
      <path d="M210 24c-6-16-24-20-34-14 4 14 16 20 34 14Z" fill="#87BA48" stroke="#1C4D2D" strokeWidth="3" strokeLinejoin="round" />
      <path d="M210 24c6-16 24-20 34-14-4 14-16 20-34 14Z" fill="#A6D959" stroke="#1C4D2D" strokeWidth="3" strokeLinejoin="round" />
      {/* Decorative small blossom left & right */}
      <circle cx="48" cy="68" r="7" fill="#FFF7E4" stroke="#6B421F" strokeWidth="2.4" />
      <circle cx="48" cy="68" r="2.8" fill="#F4BB42" />
      <circle cx="372" cy="68" r="7" fill="#FFF7E4" stroke="#6B421F" strokeWidth="2.4" />
      <circle cx="372" cy="68" r="2.8" fill="#ED765C" />
      {/* Wordmark with crisp warm outline */}
      <text
        x="210"
        y="84"
        textAnchor="middle"
        fontFamily="Fraunces, Georgia, serif"
        fontWeight="800"
        fontSize="68"
        letterSpacing="3"
        fill="#FFF7E4"
        stroke="#214F32"
        strokeWidth="12"
        paintOrder="stroke fill"
      >
        BIODEX
      </text>
      {/* Gentle underline swoosh */}
      <path d="M98 98 Q210 112 322 98" fill="none" stroke="#F4BB42" strokeWidth="5" strokeLinecap="round" />
      <text
        x="210"
        y="122"
        textAnchor="middle"
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontWeight="700"
        fontSize="16"
        letterSpacing="2.2"
        fill="#FFF4D4"
        stroke="#1C3D26"
        strokeWidth="4"
        paintOrder="stroke fill"
      >
        JARDINS DU VIVANT
      </text>
    </svg>
  );
}
