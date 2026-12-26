import { useState } from 'react';
import { GENERATED_IMAGES } from '../data/assetManifest';

/**
 * Cohesive naturalist botanical & wildlife plates for all 12 real BIODEX species.
 * - Featured species (Paon-du-jour adult & caterpillar stage, Pâquerette, Coccinelle,
 *   Rougegorge, Abeille mellifère) render full-bleed hand-painted gouache/watercolor plates.
 * - Remaining species render richly shaded painterly multi-stop SVG botanical plates
 *   sharing the exact same upper-left morning sunlight, sage foliage bokeh, and warm palette.
 * - Supports full color (discovered) and calm sepia field-notebook silhouette (undiscovered).
 */

function getPaintedPlateSrc(speciesId: string, observationId?: string): string | null {
  if (speciesId === 'paon_du_jour') {
    return observationId === 'paon_chenilles'
      ? GENERATED_IMAGES.speciesPaonChenilles
      : GENERATED_IMAGES.speciesPaonAdulte;
  }
  if (speciesId === 'paquerette') return GENERATED_IMAGES.speciesPaquerette;
  if (speciesId === 'coccinelle') return GENERATED_IMAGES.speciesCoccinelle;
  if (speciesId === 'rougegorge') return GENERATED_IMAGES.speciesRougegorge;
  if (speciesId === 'abeille_mellifere') return GENERATED_IMAGES.speciesAbeille;
  return null;
}

export function SpeciesIllustration({
  speciesId,
  observationId,
  discovered = true,
  className = 'w-full h-full',
}: {
  speciesId: string;
  observationId?: string;
  discovered?: boolean;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const isCaterpillarStage = speciesId === 'paon_du_jour' && observationId === 'paon_chenilles';
  const paintedSrc = !imgFailed ? getPaintedPlateSrc(speciesId, observationId) : null;
  const uid = `${speciesId}_${observationId ?? 'def'}`;
  const filterStyle = discovered ? undefined : { filter: 'brightness(0.18) sepia(0.35) opacity(0.38)' };

  if (paintedSrc) {
    return (
      <div
        className={`relative overflow-hidden select-none bg-[#E7DEC8] ${className}`}
        data-species-stage={isCaterpillarStage ? 'paon_chenilles' : observationId ?? speciesId}
        data-art-kind="painted-plate"
      >
        <img
          src={paintedSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-cover scale-[1.07] transition-all duration-300 ${
            discovered ? '' : 'grayscale sepia brightness-[0.42] contrast-110 opacity-45'
          }`}
        />
        {/* Subtle warm field-journal edge vignette tying the plate seamlessly into cream parchment */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(74,46,20,0.22)]"
        />
        {!discovered && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#EFE4CC]/45 mix-blend-multiply"
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      data-species-stage={isCaterpillarStage ? 'paon_chenilles' : observationId ?? speciesId}
      data-art-kind="painterly-svg"
    >
      <svg
        viewBox="0 0 240 180"
        className="w-full h-full object-cover"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          {/* Shared warm sunlit garden atmosphere (upper-left sun matching painted plates) */}
          <radialGradient id={`sun_${uid}`} cx="18%" cy="14%" r="78%">
            <stop offset="0%" stopColor={discovered ? '#FFF9DA' : '#EFE7D4'} />
            <stop offset="42%" stopColor={discovered ? '#E7EFBE' : '#E3D8BE'} />
            <stop offset="100%" stopColor={discovered ? '#B9D697' : '#D2C4A5'} />
          </radialGradient>
          <linearGradient id={`meadow_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#92BE67" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#588A44" stopOpacity="0.82" />
          </linearGradient>
          <radialGradient id={`bokeh1_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFBE0" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFFBE0" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`leafGrad_${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#92C855" />
            <stop offset="55%" stopColor="#52973E" />
            <stop offset="100%" stopColor="#2B622D" />
          </linearGradient>
          <linearGradient id={`leafSoft_${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A9D66A" />
            <stop offset="100%" stopColor="#3F7E34" />
          </linearGradient>
          <radialGradient id={`woodGrad_${uid}`} cx="30%" cy="25%" r="80%">
            <stop offset="0%" stopColor="#AF7E49" />
            <stop offset="65%" stopColor="#7C5128" />
            <stop offset="100%" stopColor="#4F3116" />
          </radialGradient>
          <radialGradient id={`spineGrad_${uid}`} cx="32%" cy="24%" r="75%">
            <stop offset="0%" stopColor="#8C6B4B" />
            <stop offset="55%" stopColor="#593F28" />
            <stop offset="100%" stopColor="#342213" />
          </radialGradient>
          <radialGradient id={`hazelGrad_${uid}`} cx="32%" cy="28%" r="75%">
            <stop offset="0%" stopColor="#E9B262" />
            <stop offset="55%" stopColor="#BC772B" />
            <stop offset="100%" stopColor="#6E3E11" />
          </radialGradient>
          <radialGradient id={`cloverGrad_${uid}`} cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#F5A6CE" />
            <stop offset="58%" stopColor="#D45A99" />
            <stop offset="100%" stopColor="#8A2A5C" />
          </radialGradient>
          <radialGradient id={`titYellow_${uid}`} cx="35%" cy="28%" r="75%">
            <stop offset="0%" stopColor="#FFF08C" />
            <stop offset="55%" stopColor="#EBC638" />
            <stop offset="100%" stopColor="#B88E18" />
          </radialGradient>
          <radialGradient id={`osmiaFur_${uid}`} cx="30%" cy="25%" r="78%">
            <stop offset="0%" stopColor="#EB9A4C" />
            <stop offset="55%" stopColor="#C46B24" />
            <stop offset="100%" stopColor="#6A330F" />
          </radialGradient>
        </defs>

        {/* Sunlit botanical sky & soft bokeh background */}
        <rect width="240" height="180" fill={`url(#sun_${uid})`} />
        {discovered && (
          <g>
            {/* Soft distant foliage canopy & warm morning bokeh */}
            <ellipse cx="205" cy="24" rx="58" ry="34" fill="#6EA052" opacity="0.28" />
            <ellipse cx="24" cy="142" rx="68" ry="38" fill="#5D8F44" opacity="0.24" />
            <ellipse cx="212" cy="148" rx="64" ry="36" fill="#4E813B" opacity="0.26" />
            <circle cx="48" cy="36" r="46" fill={`url(#bokeh1_${uid})`} />
            <circle cx="96" cy="54" r="16" fill="#FFFBE0" opacity="0.32" />
            <circle cx="176" cy="48" r="12" fill="#FFF7CA" opacity="0.3" />
            <circle cx="152" cy="32" r="7" fill="#FFFCE6" opacity="0.4" />
            {/* Soft meadow ground plane */}
            <path d="M0 144 Q64 128 132 138 T240 132 L240 180 L0 180 Z" fill={`url(#meadow_${uid})`} />
            {/* Delicate background grass blades */}
            <path
              d="M18 176 Q22 146 14 126 M32 178 Q38 152 44 134 M198 178 Q192 148 202 124 M218 176 Q214 150 226 132"
              stroke="#487B36"
              strokeWidth="2.4"
              strokeLinecap="round"
              fill="none"
              opacity="0.45"
            />
          </g>
        )}

        <g style={filterStyle}>
          {speciesId === 'trefle_pres' && (
            <g>
              {/* Soft ground contact shadow */}
              <ellipse cx="122" cy="160" rx="54" ry="10" fill="#2A4D22" opacity="0.24" />
              {/* Stems */}
              <path d="M120 166 Q116 122 120 76" stroke="#367638" strokeWidth="5.5" fill="none" strokeLinecap="round" />
              <path d="M118 148 Q92 136 74 118" stroke="#3E823E" strokeWidth="4" fill="none" strokeLinecap="round" />
              <path d="M120 146 Q148 134 166 114" stroke="#3E823E" strokeWidth="4" fill="none" strokeLinecap="round" />
              {/* Secondary flower bud */}
              <path d="M120 136 Q156 108 168 82" stroke="#3C7E3A" strokeWidth="3.8" fill="none" strokeLinecap="round" />
              {/* Trifoliate clover leaves with iconic pale V chevron */}
              {[
                { cx: 74, cy: 118, rot: -28 },
                { cx: 166, cy: 116, rot: 26 },
                { cx: 120, cy: 142, rot: 2 },
                { cx: 94, cy: 138, rot: -16 },
                { cx: 146, cy: 138, rot: 16 },
              ].map((leaf, i) => (
                <g key={i} transform={`translate(${leaf.cx},${leaf.cy}) rotate(${leaf.rot})`}>
                  <ellipse cx="0" cy="0" rx="20" ry="13" fill={`url(#leafGrad_${uid})`} stroke="#214E24" strokeWidth="2" />
                  <path d="M-9 2 Q0 -5 9 2" stroke="#D8F0B4" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.82" />
                </g>
              ))}
              {/* Secondary smaller clover blossom */}
              <g transform="translate(168,78) scale(0.62)">
                {[
                  [-10, 6], [10, 6], [0, -8], [-12, -4], [12, -4], [0, 8],
                ].map(([px, py], i) => (
                  <ellipse key={i} cx={px} cy={py} rx="10" ry="7.5" fill={`url(#cloverGrad_${uid})`} stroke="#70234B" strokeWidth="1.5" />
                ))}
              </g>
              {/* Main red clover globular flowerhead with layered florets */}
              <g transform="translate(120,66)">
                {[
                  [-20, 12, -20], [20, 12, 20], [-24, -2, -32], [24, -2, 32],
                  [-14, -14, -18], [14, -14, 18], [0, -20, 0], [-10, 4, -8],
                  [10, 4, 8], [0, -6, 0], [-6, 16, -6], [6, 16, 6], [0, 8, 0],
                ].map(([cx, cy, r], i) => (
                  <ellipse
                    key={i}
                    cx={cx}
                    cy={cy}
                    rx="11"
                    ry="7.5"
                    transform={`rotate(${r} ${cx} ${cy})`}
                    fill={`url(#cloverGrad_${uid})`}
                    stroke="#6B2148"
                    strokeWidth="1.4"
                  />
                ))}
                {/* Sunlit floret highlights */}
                <circle cx="-10" cy="-12" r="3" fill="#FFD9EC" opacity="0.7" />
                <circle cx="4" cy="-16" r="2.5" fill="#FFD9EC" opacity="0.65" />
                <circle cx="-4" cy="0" r="2.6" fill="#FFD9EC" opacity="0.55" />
              </g>
            </g>
          )}

          {speciesId === 'ortie' && (
            <g>
              <ellipse cx="120" cy="164" rx="52" ry="9" fill="#23471E" opacity="0.26" />
              {/* Main upright quadrangular nettle stem + side shoots */}
              <path d="M120 168 Q118 102 120 26" stroke="#2D6931" strokeWidth="6" strokeLinecap="round" fill="none" />
              <path d="M120 132 Q94 118 76 116 M120 132 Q146 118 164 116" stroke="#367738" strokeWidth="3.5" fill="none" />
              {/* Hanging green flower catkins */}
              {[84, 114].map((y, idx) => (
                <g key={idx} opacity="0.88">
                  <path d={`M118 ${y} Q98 ${y + 8} 88 ${y + 18}`} stroke="#6FA84B" strokeWidth="2.2" fill="none" />
                  <path d={`M122 ${y} Q142 ${y + 8} 152 ${y + 18}`} stroke="#6FA84B" strokeWidth="2.2" fill="none" />
                  {[0, 1, 2].map((d) => (
                    <g key={d}>
                      <circle cx={108 - d * 7} cy={y + 6 + d * 4} r="2.6" fill="#9FD068" />
                      <circle cx={132 + d * 7} cy={y + 6 + d * 4} r="2.6" fill="#9FD068" />
                    </g>
                  ))}
                </g>
              ))}
              {/* Serrated opposite stinging nettle leaves with rich venation */}
              {[
                { x: 120, y: 40, rot: 0, s: 0.72 },
                { x: 80, y: 74, rot: -46, s: 0.96 },
                { x: 160, y: 74, rot: 46, s: 0.96 },
                { x: 74, y: 118, rot: -38, s: 1.08 },
                { x: 166, y: 118, rot: 38, s: 1.08 },
              ].map((l, idx) => (
                <g key={idx} transform={`translate(${l.x},${l.y}) rotate(${l.rot}) scale(${l.s})`}>
                  <path
                    d="M0 -30 L8 -18 L14 -20 L14 -8 L20 -6 L16 6 L20 12 L10 18 L12 24 L0 28 L-12 24 L-10 18 L-20 12 L-16 6 L-20 -6 L-14 -8 L-14 -20 L-8 -18 Z"
                    fill={`url(#leafGrad_${uid})`}
                    stroke="#1D4B23"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  {/* Central & lateral light veins */}
                  <path
                    d="M0 -24 V24 M0 -10 L10 -2 M0 -10 L-10 -2 M0 4 L12 10 M0 4 L-12 10"
                    stroke="#C5EA8F"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    opacity="0.82"
                  />
                </g>
              ))}
            </g>
          )}

          {speciesId === 'herisson' && (
            <g>
              {/* Autumn leaves bed & twilight ground shadow */}
              <ellipse cx="122" cy="148" rx="72" ry="15" fill="#2A441F" opacity="0.3" />
              {[
                [56, 146, -18, '#C87932'], [84, 154, 12, '#A55B24'],
                [162, 152, -12, '#D4913B'], [188, 144, 24, '#B56B2A'],
              ].map(([x, y, r, fill], i) => (
                <ellipse
                  key={i}
                  cx={Number(x)}
                  cy={Number(y)}
                  rx="16"
                  ry="7"
                  transform={`rotate(${r} ${x} ${y})`}
                  fill={String(fill)}
                  stroke="#5E3314"
                  strokeWidth="1.5"
                />
              ))}
              {/* Paws */}
              <ellipse cx="86" cy="140" rx="11" ry="6.5" fill="#8C6645" stroke="#3D2816" strokeWidth="2.2" />
              <ellipse cx="136" cy="141" rx="11" ry="6.5" fill="#8C6645" stroke="#3D2816" strokeWidth="2.2" />
              {/* Spiny back coat */}
              <ellipse cx="104" cy="100" rx="58" ry="42" fill={`url(#spineGrad_${uid})`} stroke="#2B1A0E" strokeWidth="3" />
              {/* Layered natural banded hedgehog spines */}
              {[
                [66, 84], [78, 72], [94, 66], [112, 65], [128, 70],
                [60, 102], [74, 92], [90, 86], [108, 84], [124, 88],
                [72, 114], [90, 108], [108, 104], [122, 108],
              ].map(([x, y], i) => (
                <g key={i}>
                  <path d={`M${x} ${y} L${x - 11} ${y + 12}`} stroke="#C7A982" strokeWidth="2.8" strokeLinecap="round" />
                  <path d={`M${x - 4} ${y + 4} L${x - 9} ${y + 10}`} stroke="#3C2716" strokeWidth="2" strokeLinecap="round" />
                </g>
              ))}
              {/* Warm furry face & snout */}
              <path
                d="M132 76 C164 76 190 92 198 108 C184 124 154 134 124 132 C118 114 122 92 132 76 Z"
                fill="#E3C49E"
                stroke="#4D341E"
                strokeWidth="2.6"
              />
              <path d="M138 116 C158 116 176 112 190 108" stroke="#C59C72" strokeWidth="2" fill="none" opacity="0.7" />
              {/* Round ear */}
              <ellipse cx="142" cy="79" rx="8" ry="11" transform="rotate(-14 142 79)" fill="#BA8E64" stroke="#4D341E" strokeWidth="2.2" />
              <ellipse cx="143" cy="80" rx="4" ry="6" transform="rotate(-14 143 80)" fill="#E2BFA0" />
              {/* Expressive dark eye & wet black nose */}
              <circle cx="164" cy="98" r="5" fill="#1C130D" />
              <circle cx="162.5" cy="96.5" r="1.7" fill="#FFFFFF" />
              <ellipse cx="198" cy="107" rx="6.5" ry="5.5" fill="#231812" />
              <circle cx="196.5" cy="105" r="1.6" fill="#FFFFFF" opacity="0.6" />
            </g>
          )}

          {speciesId === 'osmie' && (
            <g>
              {/* Bundle of sunlit hollow bamboo/reed nesting stems */}
              <ellipse cx="82" cy="154" rx="56" ry="11" fill="#2A4D22" opacity="0.25" />
              <rect x="20" y="92" width="96" height="22" rx="10" fill="#D5AE62" stroke="#6E4A1B" strokeWidth="2.4" />
              <ellipse cx="112" cy="103" rx="6.5" ry="10" fill="#462C12" />
              <rect x="14" y="114" width="108" height="26" rx="12" fill="#E6C57D" stroke="#6E4A1B" strokeWidth="2.6" />
              <path d="M22 121 H102" stroke="#FFF1C2" strokeWidth="2.2" opacity="0.65" />
              <ellipse cx="118" cy="127" rx="8" ry="12" fill="#3C240E" />
              <ellipse cx="118" cy="127" rx="4.5" ry="7" fill="#221307" />
              {/* Tiny golden pollen grains at entrance */}
              <circle cx="114" cy="136" r="2.2" fill="#F4C438" />
              <circle cx="120" cy="138" r="1.8" fill="#F4C438" />
              {/* Red mason bee (Osmia bicornis) hovering toward stem */}
              <g transform="translate(154,84) rotate(-8)">
                {/* Translucent veined wings */}
                <ellipse cx="-6" cy="-26" rx="26" ry="11" transform="rotate(-26 -6 -26)" fill="#FFFFFF" fillOpacity="0.72" stroke="#6E8A8E" strokeWidth="1.8" />
                <path d="M-24 -22 Q-8 -28 12 -24" stroke="#7A9498" strokeWidth="1.2" fill="none" opacity="0.7" />
                <ellipse cx="12" cy="-22" rx="22" ry="9" transform="rotate(18 12 -22)" fill="#FFFFFF" fillOpacity="0.7" stroke="#6E8A8E" strokeWidth="1.6" />
                {/* Legs & golden pollen scopa under belly */}
                <path d="M-12 12 L-18 26 M2 14 L0 28 M14 12 L20 24" stroke="#3C2210" strokeWidth="2.5" strokeLinecap="round" />
                <ellipse cx="6" cy="14" rx="16" ry="7" fill="#F2BE36" opacity="0.92" />
                {/* Fuzzy foxy-red thorax & abdomen */}
                <ellipse cx="6" cy="0" rx="28" ry="19" fill={`url(#osmiaFur_${uid})`} stroke="#45220A" strokeWidth="2.6" />
                <path d="M-4 -14 Q0 0 -4 14 M10 -15 Q14 0 10 15" stroke="#8A4214" strokeWidth="2" fill="none" opacity="0.55" />
                {/* Head & antennae */}
                <circle cx="-22" cy="-1" r="13.5" fill="#462B19" stroke="#22130A" strokeWidth="2.4" />
                <ellipse cx="-26" cy="-2" rx="5.5" ry="8" fill="#1C1410" />
                <circle cx="-27" cy="-5" r="1.8" fill="#FFF7E4" />
                <path d="M-32 -8 Q-42 -16 -46 -10 M-32 -2 Q-42 -4 -44 4" stroke="#24150B" strokeWidth="2" fill="none" strokeLinecap="round" />
              </g>
            </g>
          )}

          {speciesId === 'mesange' && (
            <g>
              {/* Mossy oak branch with budding leaves */}
              <path d="M18 148 Q116 126 226 142" stroke={`url(#woodGrad_${uid})`} strokeWidth="12" fill="none" strokeLinecap="round" />
              <path d="M36 144 Q74 134 106 134" stroke="#85B34A" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.85" />
              <ellipse cx="44" cy="126" rx="14" ry="7" transform="rotate(-30 44 126)" fill={`url(#leafSoft_${uid})`} stroke="#245427" strokeWidth="1.6" />
              <ellipse cx="198" cy="126" rx="15" ry="7" transform="rotate(22 198 126)" fill={`url(#leafSoft_${uid})`} stroke="#245427" strokeWidth="1.6" />
              {/* Delicate feet gripping branch */}
              <path d="M110 118 L106 135 M128 118 L130 134" stroke="#4D5459" strokeWidth="3" strokeLinecap="round" />
              {/* Tail feathers */}
              <path d="M52 104 L88 94 L82 114 L46 116 Z" fill="#51687A" stroke="#25323D" strokeWidth="2.2" />
              {/* Plump lemon-yellow breast */}
              <ellipse cx="118" cy="92" rx="42" ry="32" fill={`url(#titYellow_${uid})`} stroke="#382B16" strokeWidth="2.6" />
              {/* Olive-green mantle & blue-grey folded wing with white wingbar */}
              <path
                d="M78 86 C90 56 132 54 148 76 C128 92 98 98 78 86 Z"
                fill="#6C964B"
                stroke="#2C4A22"
                strokeWidth="2.4"
              />
              <path d="M84 90 C102 82 122 80 136 86 C120 100 98 102 84 90 Z" fill="#5B758A" stroke="#2A3A47" strokeWidth="2" />
              <path d="M96 86 L124 83" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.9" />
              {/* Signature black breast tie stripe */}
              <path d="M142 84 Q134 104 124 122" stroke="#1E2329" strokeWidth="7.5" strokeLinecap="round" fill="none" />
              {/* Glossy black cap + crisp white cheek */}
              <circle cx="148" cy="64" r="20" fill="#1E2329" />
              <ellipse cx="151" cy="70" rx="11.5" ry="8" fill="#FFFFFF" />
              <path d="M132 72 Q144 82 162 77" stroke="#1E2329" strokeWidth="4" fill="none" />
              {/* Dark eye & crisp beak */}
              <circle cx="153" cy="61" r="3.4" fill="#0B0E12" />
              <circle cx="154" cy="60" r="1.2" fill="#FFFFFF" />
              <path d="M167 64 L183 68 L166 74 Z" fill="#323538" stroke="#181A1C" strokeWidth="1.5" />
            </g>
          )}

          {speciesId === 'noisetier' && (
            <g>
              {/* Woody hazel bough */}
              <path d="M18 56 Q118 76 224 44" stroke={`url(#woodGrad_${uid})`} strokeWidth="9" fill="none" strokeLinecap="round" />
              {/* Rounded doubly-serrated hazel leaves with veins */}
              {[
                { cx: 78, cy: 84, r: 34, rot: -16 },
                { cx: 162, cy: 78, r: 32, rot: 18 },
                { cx: 120, cy: 62, r: 24, rot: 4 },
              ].map((leaf, i) => (
                <g key={i} transform={`translate(${leaf.cx},${leaf.cy}) rotate(${leaf.rot})`}>
                  <path
                    d={`M0 ${-leaf.r} C${leaf.r * 0.85} ${-leaf.r * 0.75} ${leaf.r * 1.05} ${leaf.r * 0.25} 0 ${leaf.r} C${-leaf.r * 1.05} ${leaf.r * 0.25} ${-leaf.r * 0.85} ${-leaf.r * 0.75} 0 ${-leaf.r} Z`}
                    fill={`url(#leafGrad_${uid})`}
                    stroke="#1E4D24"
                    strokeWidth="2.4"
                  />
                  <path
                    d={`M0 ${-leaf.r + 6} V${leaf.r - 6} M0 -8 L${leaf.r * 0.45} 2 M0 -8 L${-leaf.r * 0.45} 2 M0 8 L${leaf.r * 0.35} 16 M0 8 L${-leaf.r * 0.35} 16`}
                    stroke="#C5EA8F"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    opacity="0.78"
                  />
                </g>
              ))}
              {/* Cluster of two sunlit hazelnuts nestled in fringed green husks */}
              {[
                { x: 102, y: 124, rot: -10 },
                { x: 140, y: 118, rot: 12 },
              ].map((nut, i) => (
                <g key={i} transform={`translate(${nut.x},${nut.y}) rotate(${nut.rot})`}>
                  {/* Fringed leafy involucre husk */}
                  <path
                    d="M-20 -16 L-12 -26 L-4 -18 L2 -28 L10 -18 L18 -24 L20 -10 L14 8 L-14 8 Z"
                    fill="#87BA48"
                    stroke="#2B5B2E"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  {/* Glossy golden-brown hazelnut */}
                  <ellipse cx="0" cy="10" rx="16" ry="18.5" fill={`url(#hazelGrad_${uid})`} stroke="#512E0D" strokeWidth="2.5" />
                  <ellipse cx="0" cy="24" rx="9" ry="4" fill="#E8CFA2" opacity="0.75" />
                  <ellipse cx="-5" cy="4" rx="3.8" ry="7.5" transform="rotate(-14 -5 4)" fill="#FFF2C6" opacity="0.6" />
                </g>
              ))}
            </g>
          )}

          {speciesId === 'bourdon' && (
            <g>
              {/* Blooming purple garden thistle / clover beneath bumblebee */}
              <path d="M120 176 Q116 146 122 126" stroke="#367A39" strokeWidth="5.5" fill="none" strokeLinecap="round" />
              <g transform="translate(122,126)">
                {[
                  [-20, 8], [20, 8], [-16, -6], [16, -6], [0, -12], [-8, 6], [8, 6], [0, 14],
                ].map(([cx, cy], i) => (
                  <circle key={i} cx={cx} cy={cy} r="13" fill={i % 2 === 0 ? '#A56CE0' : '#BE8BF0'} stroke="#4D267A" strokeWidth="1.6" />
                ))}
                <circle cx="0" cy="2" r="9" fill="#E2C0FF" opacity="0.65" />
              </g>
              {/* Plump furry buff-tailed bumblebee (Bombus terrestris) */}
              <g transform="translate(124,78) rotate(-6)">
                {/* Veined translucent wings */}
                <ellipse cx="-14" cy="-26" rx="26" ry="12" transform="rotate(-24 -14 -26)" fill="#FFFFFF" fillOpacity="0.75" stroke="#5A727A" strokeWidth="1.8" />
                <ellipse cx="14" cy="-26" rx="24" ry="11" transform="rotate(20 14 -26)" fill="#FFFFFF" fillOpacity="0.72" stroke="#5A727A" strokeWidth="1.8" />
                {/* Legs & golden pollen basket */}
                <path d="M-20 16 L-26 30 M0 20 L-2 34 M18 16 L24 30" stroke="#1E1A16" strokeWidth="3" strokeLinecap="round" />
                <ellipse cx="6" cy="24" rx="6" ry="4.5" fill="#F2BA32" stroke="#8C5D0E" strokeWidth="1.2" />
                {/* Velvety rounded body with crisp ochre bands & buff-white tail */}
                <ellipse cx="2" cy="2" rx="44" ry="28" fill="#231F1B" stroke="#110E0C" strokeWidth="3" />
                <path d="M-24 -22 Q-12 -26 -4 -24 L-4 28 Q-14 28 -24 24 Z" fill="#F2B834" />
                <path d="M8 -25 Q18 -24 24 -20 L24 24 Q16 28 8 28 Z" fill="#EBA926" />
                <path d="M30 -16 C48 -8 48 12 30 20 Z" fill="#FBF2DA" />
                {/* Head & eye */}
                <circle cx="-38" cy="2" r="14" fill="#1F1B18" stroke="#100D0B" strokeWidth="2.2" />
                <circle cx="-42" cy="-2" r="3" fill="#FFF7E4" />
                <path d="M-48 -6 Q-58 -14 -60 -6 M-48 2 Q-58 4 -58 10" stroke="#1B1714" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              </g>
            </g>
          )}

          {/* Fallback SVGs for the 6 painted species (only shown if an image fails to load) */}
          {speciesId === 'paquerette' && (
            <g>
              <path d="M120 164 Q116 122 120 82" stroke="#367C3E" strokeWidth="6" fill="none" strokeLinecap="round" />
              {Array.from({ length: 14 }).map((_, i) => (
                <ellipse key={i} cx="120" cy="54" rx="7" ry="22" transform={`rotate(${(i * 360) / 14} 120 78)`} fill="#FFFDF8" stroke="#C5B59B" strokeWidth="1.6" />
              ))}
              <circle cx="120" cy="78" r="15" fill="#F4BB42" stroke="#A66F12" strokeWidth="2.5" />
            </g>
          )}

          {speciesId === 'coccinelle' && (
            <g>
              <ellipse cx="124" cy="96" rx="42" ry="34" fill="#DC352B" stroke="#2C1612" strokeWidth="4" />
              <path d="M124 62v68" stroke="#2C1612" strokeWidth="3.5" />
              <circle cx="102" cy="88" r="5.5" fill="#231D1A" />
              <circle cx="146" cy="88" r="5.5" fill="#231D1A" />
              <circle cx="124" cy="78" r="5.5" fill="#231D1A" />
            </g>
          )}

          {speciesId === 'rougegorge' && (
            <g>
              <ellipse cx="118" cy="94" rx="40" ry="30" fill="#8D6E4E" stroke="#3E2C1B" strokeWidth="3" />
              <path d="M116 66c24 0 42 14 42 32 0 12-10 22-26 24-12-8-18-24-16-56Z" fill="#EB6434" />
            </g>
          )}

          {speciesId === 'paon_du_jour' && (
            <g>
              <path d="M120 88 C78 34 32 44 40 88 C46 116 86 114 120 98 Z" fill="#C93326" stroke="#331610" strokeWidth="3.5" />
              <path d="M120 88 C162 34 208 44 200 88 C194 116 154 114 120 98 Z" fill="#C93326" stroke="#331610" strokeWidth="3.5" />
            </g>
          )}

          {speciesId === 'abeille_mellifere' && (
            <g>
              <ellipse cx="128" cy="94" rx="34" ry="20" fill="#F4BB42" stroke="#4A2B0A" strokeWidth="3.2" />
              <rect x="116" y="75" width="7" height="38" fill="#3B230B" />
              <rect x="132" y="75" width="7" height="38" fill="#3B230B" />
            </g>
          )}
        </g>
      </svg>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 shadow-[inset_0_0_20px_rgba(74,46,20,0.18)]"
      />
    </div>
  );
}
