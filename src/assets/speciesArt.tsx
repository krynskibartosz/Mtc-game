import { useState } from 'react';
import { GENERATED_IMAGES } from '../data/assetManifest';

/**
 * Cohesive naturalist botanical & wildlife plates for all 12 real BIODEX species.
 * - All 12 of 12 species (13 plates including Paon-du-jour adult & caterpillar stages)
 *   render full-bleed hand-painted gouache/watercolor plates.
 * - Supports full sunlit color (discovered) and a refined warm sepia botanical
 *   ink-wash silhouette (undiscovered) inspired by vintage field notebooks.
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
  if (speciesId === 'herisson') return GENERATED_IMAGES.speciesHerisson;
  if (speciesId === 'mesange') return GENERATED_IMAGES.speciesMesange;
  if (speciesId === 'osmie') return GENERATED_IMAGES.speciesOsmie;
  if (speciesId === 'bourdon') return GENERATED_IMAGES.speciesBourdon;
  if (speciesId === 'trefle_pres') return GENERATED_IMAGES.speciesTrefle;
  if (speciesId === 'noisetier') return GENERATED_IMAGES.speciesNoisetier;
  if (speciesId === 'ortie') return GENERATED_IMAGES.speciesOrtie;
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
        className={`relative overflow-hidden select-none ${
          discovered ? 'bg-[#E7DEC8]' : 'bg-[#EFE3C6]'
        } ${className}`}
        data-species-stage={isCaterpillarStage ? 'paon_chenilles' : observationId ?? speciesId}
        data-art-kind="painted-plate"
      >
        <img
          src={paintedSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-cover scale-[1.11] transition-all duration-300 ${
            discovered
              ? ''
              : 'grayscale sepia-[0.82] brightness-[0.58] contrast-[1.08] opacity-35'
          }`}
        />
        {/* Subtle warm field-journal edge vignette tying the plate seamlessly into cream parchment */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(74,46,20,0.22)]"
        />
        {!discovered && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#F5E9CE]/50 via-[#EFE1C0]/42 to-[#E5D3AD]/58 mix-blend-multiply"
            />
            {/* Delicate pressed-herbarium inner sketch hairline */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-lg border border-dashed border-[#A68452]/45"
            />
          </>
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
              <defs>
                <linearGradient id={`ortieSky_${uid}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FDF3C8" />
                  <stop offset="48%" stopColor="#E7E6B2" />
                  <stop offset="100%" stopColor="#8AA856" />
                </linearGradient>
                <radialGradient id={`ortieSun_${uid}`} cx="22%" cy="18%" r="65%">
                  <stop offset="0%" stopColor="#FFFBE0" stopOpacity="0.92" />
                  <stop offset="45%" stopColor="#FCE79C" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#FCE79C" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`ortieLeafHi_${uid}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#B8D964" />
                  <stop offset="48%" stopColor="#659B3E" />
                  <stop offset="100%" stopColor="#35652B" />
                </linearGradient>
                <linearGradient id={`ortieLeafShade_${uid}`} x1="0" y1="0" x2="0.8" y2="1">
                  <stop offset="0%" stopColor="#77A949" />
                  <stop offset="60%" stopColor="#467B33" />
                  <stop offset="100%" stopColor="#274E22" />
                </linearGradient>
              </defs>

              {/* Golden-hour painted meadow wash matching the 11 watercolor plates */}
              <rect width="240" height="180" fill={`url(#ortieSky_${uid})`} />
              <rect width="240" height="180" fill={`url(#ortieSun_${uid})`} />

              {/* Soft distant wooded hedgerow & warm sunlight bokeh */}
              <ellipse cx="28" cy="118" rx="64" ry="44" fill="#6D9443" opacity="0.42" />
              <ellipse cx="212" cy="108" rx="68" ry="48" fill="#5B863B" opacity="0.38" />
              <ellipse cx="148" cy="142" rx="92" ry="42" fill="#497631" opacity="0.45" />
              <ellipse cx="86" cy="158" rx="96" ry="38" fill="#3D6829" opacity="0.52" />
              <circle cx="48" cy="38" r="26" fill="#FFF9D4" opacity="0.55" />
              <circle cx="88" cy="52" r="14" fill="#FFF7C4" opacity="0.45" />
              <circle cx="192" cy="34" r="20" fill="#FFF5BA" opacity="0.42" />
              <circle cx="164" cy="64" r="10" fill="#FFFBE2" opacity="0.4" />
              {/* Diagonal warm morning sunbeam */}
              <polygon points="0,0 92,0 185,180 78,180" fill="#FFF8D2" opacity="0.16" />

              {/* Soft wildflower meadow specks in distance */}
              {[
                [30, 124, '#FFF7DE', 3.2], [44, 134, '#F5C451', 2.8], [198, 122, '#FFF7DE', 3],
                [214, 132, '#C89DF0', 2.8], [184, 138, '#F5C451', 2.4], [22, 146, '#C89DF0', 2.5],
              ].map(([fx, fy, fc, fr], idx) => (
                <circle key={`wf_${idx}`} cx={fx as number} cy={fy as number} r={fr as number} fill={fc as string} opacity="0.72" />
              ))}

              {/* Background soft-focus nettle clump stalks for natural depth */}
              <g opacity="0.58">
                <path d="M58 180 Q54 132 64 78" stroke="#3D6E2E" strokeWidth="4.2" fill="none" strokeLinecap="round" />
                <path d="M182 180 Q188 128 176 74" stroke="#35642A" strokeWidth="4.2" fill="none" strokeLinecap="round" />
                {[
                  { x: 56, y: 112, r: -46, s: 0.78 },
                  { x: 74, y: 98, r: 34, s: 0.72 },
                  { x: 184, y: 106, r: 44, s: 0.8 },
                  { x: 162, y: 96, r: -36, s: 0.72 },
                ].map((bl, idx) => (
                  <path
                    key={`bl_${idx}`}
                    transform={`translate(${bl.x},${bl.y}) rotate(${bl.r}) scale(${bl.s})`}
                    d="M0 -24 C8 -16 16 -4 14 12 C10 22 4 26 0 28 C-4 26 -10 22 -14 12 C-16 -4 -8 -16 0 -24 Z"
                    fill="#4F8436"
                  />
                ))}
              </g>

              {/* Soft natural shadows underneath main clump */}
              <ellipse cx="120" cy="170" rx="74" ry="14" fill="#23411A" opacity="0.34" />

              {/* Main gently curving botanical nettle stems (2 natural stalks, asymmetric & alive) */}
              <path d="M108 180 Q105 112 114 34" stroke="#2D5C25" strokeWidth="5.4" strokeLinecap="round" fill="none" />
              <path d="M106.8 178 Q104 112 112.8 36" stroke="#99C858" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.75" />
              <path d="M142 180 Q145 126 138 64" stroke="#34662B" strokeWidth="4.2" strokeLinecap="round" fill="none" />
              <path d="M140.8 178 Q143.8 126 137 66" stroke="#8FBF52" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.7" />

              {/* Hanging golden-green stinging nettle flower racemes (catkins) */}
              {[
                { x: 110, y: 82, dir: -1 },
                { x: 112, y: 86, dir: 1 },
                { x: 108, y: 120, dir: -1 },
                { x: 141, y: 104, dir: 1 },
              ].map((cat, idx) => (
                <g key={`cat_${idx}`} opacity="0.88">
                  <path
                    d={`M${cat.x} ${cat.y} Q${cat.x + cat.dir * 16} ${cat.y + 8} ${cat.x + cat.dir * 30} ${cat.y + 22}`}
                    stroke="#75A143"
                    strokeWidth="1.4"
                    fill="none"
                    strokeLinecap="round"
                  />
                  {[0, 1, 2, 3, 4].map((d) => (
                    <circle
                      key={d}
                      cx={cat.x + cat.dir * (6 + d * 5.8)}
                      cy={cat.y + 3 + d * 4.4}
                      r={2.2 - d * 0.2}
                      fill="#C6DE70"
                      stroke="#608A33"
                      strokeWidth="0.45"
                    />
                  ))}
                </g>
              ))}

              {/* Painterly organic curved serrated Urtica dioica leaves (soft watercolor ink, zero cartoon thick borders) */}
              {[
                { x: 114, y: 38, rot: 4, s: 0.68, shade: false, dew: false },
                { x: 82, y: 74, rot: -52, s: 0.96, shade: false, dew: true },
                { x: 144, y: 66, rot: 42, s: 0.84, shade: true, dew: false },
                { x: 74, y: 122, rot: -42, s: 1.12, shade: false, dew: false },
                { x: 162, y: 114, rot: 46, s: 1.04, shade: true, dew: true },
                { x: 124, y: 102, rot: 14, s: 0.94, shade: false, dew: false },
                { x: 112, y: 148, rot: -14, s: 0.98, shade: true, dew: false },
                { x: 152, y: 150, rot: 28, s: 0.9, shade: false, dew: false },
              ].map((l, idx) => (
                <g key={`nl_${idx}`} transform={`translate(${l.x},${l.y}) rotate(${l.rot}) scale(${l.s})`}>
                  {/* Soft cast shadow */}
                  <path
                    d="M2 -27 C7 -21 12 -14 14 -12 C16 -8 18 -3 17 1 C19 6 18 11 14 15 C12 20 8 24 2 27 C-5 24 -10 20 -12 15 C-16 11 -17 6 -15 1 C-16 -3 -14 -8 -11 -12 C-9 -14 -4 -21 2 -27 Z"
                    fill="#1E3D19"
                    opacity="0.2"
                  />
                  {/* Curved organic saw-toothed ovate leaf blade */}
                  <path
                    d="M0 -30 Q5 -23 9 -18 L6 -16 Q12 -12 15 -7 L11 -5 Q17 -1 19 5 L14 7 Q18 12 16 17 L11 17 Q11 22 6 25 Q2 27 0 27 Q-2 27 -6 25 Q-11 22 -11 17 L-16 17 Q-18 12 -14 7 L-19 5 Q-17 -1 -11 -5 L-15 -7 Q-12 -12 -6 -16 L-9 -18 Q-5 -23 0 -30 Z"
                    fill={l.shade ? `url(#ortieLeafShade_${uid})` : `url(#ortieLeafHi_${uid})`}
                    stroke="#2B5223"
                    strokeWidth="0.85"
                    strokeLinejoin="round"
                  />
                  {/* Sunlit watercolor highlight wash on upper-left lobe */}
                  <path
                    d="M0 -28 Q-5 -21 -8 -16 L-13 -7 L-16 4 L-12 16 Q-6 23 0 24 Z"
                    fill="#D9F08A"
                    opacity={l.shade ? 0.14 : 0.28}
                  />
                  {/* Delicate botanical midrib and arched lateral veins */}
                  <path
                    d="M0 -24 Q-0.5 0 0 24 M0 -12 Q6 -8 11 -4 M0 -12 Q-6 -8 -11 -4 M0 -1 Q7 3 13 7 M0 -1 Q-7 3 -13 7 M0 10 Q6 13 10 17 M0 10 Q-6 13 -10 17"
                    stroke="#E3F5A8"
                    strokeWidth="1.05"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.72"
                  />
                  {/* Fine translucent trichomes (stinging hairs) catching rim light */}
                  <g stroke="#FAFCE6" strokeWidth="0.6" strokeLinecap="round" opacity="0.6">
                    <line x1="-13" y1="-6" x2="-17" y2="-9" />
                    <line x1="14" y1="3" x2="18" y2="1" />
                    <line x1="-14" y1="11" x2="-18" y2="12" />
                  </g>
                  {/* Morning dewdrop */}
                  {l.dew && (
                    <g transform="translate(-6, 1)">
                      <ellipse cx="0" cy="0" rx="2.9" ry="2.1" fill="#F2FDFF" stroke="#85B8BF" strokeWidth="0.55" opacity="0.92" />
                      <circle cx="-0.9" cy="-0.6" r="0.9" fill="#FFFFFF" />
                    </g>
                  )}
                </g>
              ))}

              {/* Warm painterly foreground grass blades & sunlit bokeh motes */}
              <path
                d="M8 180 Q22 146 34 134 M28 180 Q36 156 48 144 M230 180 Q216 148 200 136 M206 180 Q198 158 186 146"
                stroke="#3A6B29"
                strokeWidth="2.8"
                strokeLinecap="round"
                fill="none"
                opacity="0.7"
              />
              <path
                d="M18 180 Q30 158 40 150 M220 180 Q208 160 198 152"
                stroke="#85B84B"
                strokeWidth="1.8"
                strokeLinecap="round"
                fill="none"
                opacity="0.65"
              />
              <circle cx="98" cy="46" r="3" fill="#FFFCE2" opacity="0.6" />
              <circle cx="156" cy="84" r="2.2" fill="#FFF9CC" opacity="0.55" />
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
