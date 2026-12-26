/**
 * Bespoke illustrated botanical & wildlife SVG cards for all 12 real BIODEX species.
 * Supports full color illustration (discovered) and calm sepia field-notebook silhouette (undiscovered).
 */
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
  const filterStyle = discovered ? undefined : { filter: 'brightness(0.18) sepia(0.35) opacity(0.38)' };
  const isCaterpillarStage = speciesId === 'paon_du_jour' && observationId === 'paon_chenilles';
  const gradId = `bg_${speciesId}_${observationId ?? 'default'}`;

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      data-species-stage={isCaterpillarStage ? 'paon_chenilles' : observationId ?? speciesId}
    >
      <svg
        viewBox="0 0 240 160"
        className="w-full h-full object-cover"
        aria-hidden="true"
      >
        {/* Warm natural backdrop */}
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={discovered ? '#E8F4D8' : '#E7DEC8'} />
            <stop offset="100%" stopColor={discovered ? '#CFE6BA' : '#D8CCB0'} />
          </linearGradient>
        </defs>
        <rect width="240" height="160" fill={`url(#${gradId})`} />
        {discovered && (
          <>
            <circle cx="195" cy="34" r="32" fill="#FFF7D0" opacity="0.55" />
            <ellipse cx="120" cy="146" rx="115" ry="26" fill="#7AB049" opacity="0.4" />
          </>
        )}

        <g style={filterStyle}>
          {speciesId === 'paquerette' && (
            <g>
              <path d="M120 148 Q116 112 120 76" stroke="#367C3E" strokeWidth="6" fill="none" strokeLinecap="round" />
              <ellipse cx="96" cy="134" rx="22" ry="9" transform="rotate(-18 96 134)" fill="#5AA342" stroke="#24572C" strokeWidth="2.5" />
              <ellipse cx="144" cy="132" rx="22" ry="9" transform="rotate(16 144 132)" fill="#5AA342" stroke="#24572C" strokeWidth="2.5" />
              {Array.from({ length: 14 }).map((_, i) => {
                const a = (i * 360) / 14;
                return (
                  <ellipse
                    key={i}
                    cx="120"
                    cy="48"
                    rx="7"
                    ry="22"
                    transform={`rotate(${a} 120 72)`}
                    fill="#FFFDF8"
                    stroke="#C5B59B"
                    strokeWidth="1.6"
                  />
                );
              })}
              <circle cx="120" cy="72" r="15" fill="#F4BB42" stroke="#A66F12" strokeWidth="2.5" />
              <circle cx="115" cy="68" r="3.5" fill="#FFE68A" />
            </g>
          )}

          {speciesId === 'trefle_pres' && (
            <g>
              <path d="M120 148 Q122 110 120 74" stroke="#367A3E" strokeWidth="6" fill="none" strokeLinecap="round" />
              {/* Trifoliate leaves with pale chevron */}
              <ellipse cx="92" cy="118" rx="18" ry="12" transform="rotate(-25 92 118)" fill="#4D9440" stroke="#215229" strokeWidth="2.4" />
              <ellipse cx="148" cy="118" rx="18" ry="12" transform="rotate(25 148 118)" fill="#4D9440" stroke="#215229" strokeWidth="2.4" />
              <ellipse cx="120" cy="134" rx="16" ry="11" fill="#5CA648" stroke="#215229" strokeWidth="2.4" />
              {/* Red clover flowerhead cluster */}
              {[
                [108, 66], [132, 66], [120, 52], [102, 54], [138, 54],
                [112, 42], [128, 42], [120, 74],
              ].map(([cx, cy], i) => (
                <ellipse key={i} cx={cx} cy={cy} rx="12" ry="9" fill={i % 2 === 0 ? '#D85F9E' : '#E885BA'} stroke="#7A2854" strokeWidth="1.8" />
              ))}
            </g>
          )}

          {speciesId === 'coccinelle' && (
            <g>
              <path d="M40 132 Q122 86 206 118" fill="none" stroke="#45913D" strokeWidth="14" strokeLinecap="round" />
              <ellipse cx="124" cy="86" rx="42" ry="34" fill="#DC352B" stroke="#2C1612" strokeWidth="4" />
              <path d="M124 52v68" stroke="#2C1612" strokeWidth="3.5" />
              <path d="M84 68c8-18 22-24 40-24s32 6 40 24" fill="#231D1A" />
              <circle cx="108" cy="54" r="5" fill="#FFF7E4" />
              <circle cx="140" cy="54" r="5" fill="#FFF7E4" />
              {/* 7 spots */}
              {[
                [102, 78], [146, 78], [106, 102], [142, 102],
                [124, 68], [94, 92], [154, 92],
              ].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="5.5" fill="#231D1A" />
              ))}
            </g>
          )}

          {speciesId === 'rougegorge' && (
            <g>
              <path d="M36 130 Q120 116 206 126" stroke="#7A4C24" strokeWidth="8" fill="none" strokeLinecap="round" />
              <path d="M108 106v18M128 106v18" stroke="#4D331B" strokeWidth="3" strokeLinecap="round" />
              {/* Tail & body */}
              <path d="M62 84l26 6-16 14z" fill="#7D5E40" stroke="#3E2C1B" strokeWidth="2.5" />
              <ellipse cx="118" cy="84" rx="40" ry="30" fill="#8D6E4E" stroke="#3E2C1B" strokeWidth="3" />
              {/* Iconic orange-red breast */}
              <path d="M116 56c24 0 42 14 42 32 0 12-10 22-26 24-12-8-18-24-16-56Z" fill="#EB6434" />
              {/* Beak & dark eye */}
              <path d="M156 68l16 4-15 6z" fill="#3B2A1A" />
              <circle cx="142" cy="66" r="4.5" fill="#1C140E" />
              <circle cx="143.5" cy="64.5" r="1.5" fill="#FFFFFF" />
            </g>
          )}

          {speciesId === 'ortie' && (
            <g>
              <path d="M120 148V34" stroke="#2B6B36" strokeWidth="6" strokeLinecap="round" />
              {[
                [120, 44, 0, 0.8],
                [84, 72, -32, 1],
                [156, 72, 32, 1],
                [82, 108, -26, 1.05],
                [158, 108, 26, 1.05],
              ].map(([x, y, rot, s], idx) => (
                <g key={idx} transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
                  <path
                    d="M0 -24 L14 -10 L18 4 L12 18 L0 24 L-12 18 L-18 4 L-14 -10 Z"
                    fill="#479645"
                    stroke="#1D4D26"
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                  />
                  <path d="M0 -18v36" stroke="#A6DC7A" strokeWidth="2" />
                </g>
              ))}
            </g>
          )}

          {speciesId === 'paon_du_jour' && isCaterpillarStage && (
            <g>
              {/* Serrated host nettle leaves */}
              <path d="M28 128 Q116 98 214 116" stroke="#265E30" strokeWidth="6" fill="none" strokeLinecap="round" />
              <path
                d="M44 108 L64 82 L88 86 L112 72 L138 82 L166 78 L194 102 L168 124 L132 128 L94 126 L62 122 Z"
                fill="#4C9645"
                stroke="#1E4D26"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path d="M56 106 Q116 98 184 102" stroke="#9ED876" strokeWidth="2.5" fill="none" />
              {/* Pair of iconic black spiny white-speckled Aglais io caterpillars */}
              {[
                { cx: 102, cy: 92, rot: -10, scale: 1 },
                { cx: 148, cy: 102, rot: 14, scale: 0.86 },
              ].map((cat, cIdx) => (
                <g key={cIdx} transform={`translate(${cat.cx},${cat.cy}) rotate(${cat.rot}) scale(${cat.scale})`}>
                  {[-28, -17, -6, 5, 16, 26].map((sx, sIdx) => (
                    <g key={sIdx}>
                      {/* Branched dorsal spines */}
                      <path
                        d={`M${sx} -7 L${sx - 3} -16 M${sx} -7 L${sx + 3} -15`}
                        stroke="#1D1B1A"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      {/* Velvety black body segment */}
                      <ellipse cx={sx} cy={0} rx="7.5" ry="7" fill="#232022" stroke="#121012" strokeWidth="1.8" />
                      {/* Fine white speckles characteristic of Paon-du-jour larvae */}
                      <circle cx={sx - 2} cy={-2} r="1.15" fill="#FFFDF5" />
                      <circle cx={sx + 2.2} cy={1.5} r="1.05" fill="#FFFDF5" />
                    </g>
                  ))}
                  {/* Shiny black head capsule */}
                  <circle cx="34" cy="1" r="6.5" fill="#18161A" stroke="#0C0A0D" strokeWidth="1.6" />
                  <circle cx="36" cy="-1" r="1.4" fill="#FFFFFF" opacity="0.7" />
                </g>
              ))}
            </g>
          )}

          {speciesId === 'paon_du_jour' && !isCaterpillarStage && (
            <g>
              {/* Forewings & hindwings */}
              <path d="M120 78 C78 24 32 34 40 78 C46 106 86 104 120 88 Z" fill="#C93326" stroke="#331610" strokeWidth="3.5" />
              <path d="M120 78 C162 24 208 34 200 78 C194 106 154 104 120 88 Z" fill="#C93326" stroke="#331610" strokeWidth="3.5" />
              <path d="M120 88 C86 92 54 114 70 134 C86 146 112 126 120 102 Z" fill="#9E251E" stroke="#331610" strokeWidth="3.2" />
              <path d="M120 88 C154 92 186 114 170 134 C154 146 128 126 120 102 Z" fill="#9E251E" stroke="#331610" strokeWidth="3.2" />
              {/* Iconic Peacock eyespots */}
              {[[72, 62], [168, 62]].map(([cx, cy], i) => (
                <g key={i}>
                  <circle cx={cx} cy={cy} r="16" fill="#F4BB42" stroke="#2A1710" strokeWidth="2.5" />
                  <circle cx={cx} cy={cy} r="10" fill="#3B66B8" />
                  <circle cx={cx} cy={cy} r="5" fill="#1F1A24" />
                  <circle cx={cx - 3} cy={cy - 3} r="2.2" fill="#FFFFFF" />
                </g>
              ))}
              {[[88, 118], [152, 118]].map(([cx, cy], i) => (
                <g key={i}>
                  <circle cx={cx} cy={cy} r="9" fill="#5CAEB4" stroke="#2A1710" strokeWidth="2" />
                  <circle cx={cx} cy={cy} r="4.5" fill="#1E202C" />
                </g>
              ))}
              {/* Body & antennae */}
              <ellipse cx="120" cy="88" rx="6" ry="26" fill="#2C201B" />
              <path d="M118 64 Q108 42 98 38M122 64 Q132 42 142 38" stroke="#2C201B" strokeWidth="2.5" fill="none" />
            </g>
          )}

          {speciesId === 'herisson' && (
            <g>
              {/* Spiny back */}
              <ellipse cx="106" cy="96" rx="54" ry="38" fill="#5C422A" stroke="#2F1E10" strokeWidth="3.5" />
              {/* Spines texture */}
              {[76, 94, 112, 130].map((x, i) => (
                <path key={i} d={`M${x} 66 L${x - 8} 82 M${x + 6} 76 L${x - 2} 94`} stroke="#9E7C58" strokeWidth="3" strokeLinecap="round" />
              ))}
              {/* Warm snout & belly */}
              <path d="M138 78 C164 78 186 92 192 104 C180 116 156 124 128 124 Z" fill="#DFBE99" stroke="#4D351F" strokeWidth="3" />
              <circle cx="192" cy="103" r="6" fill="#2A1C14" />
              <circle cx="164" cy="96" r="4" fill="#1F150F" />
              <ellipse cx="144" cy="78" rx="7" ry="10" fill="#B68B62" stroke="#4D351F" strokeWidth="2.5" />
              {/* Paws */}
              <ellipse cx="90" cy="134" rx="10" ry="6" fill="#8C6746" stroke="#3D2918" strokeWidth="2.5" />
              <ellipse cx="140" cy="134" rx="10" ry="6" fill="#8C6746" stroke="#3D2918" strokeWidth="2.5" />
            </g>
          )}

          {speciesId === 'osmie' && (
            <g>
              {/* Hollow reed stem nest behind */}
              <rect x="34" y="96" width="84" height="24" rx="10" fill="#E3C37D" stroke="#7A5622" strokeWidth="3" />
              <ellipse cx="114" cy="108" rx="7" ry="11" fill="#4C3216" />
              {/* Red mason bee */}
              <ellipse cx="136" cy="60" rx="22" ry="11" transform="rotate(-24 136 60)" fill="rgba(255,255,255,0.85)" stroke="#5C7A82" strokeWidth="2" />
              <ellipse cx="154" cy="62" rx="20" ry="10" transform="rotate(18 154 62)" fill="rgba(255,255,255,0.85)" stroke="#5C7A82" strokeWidth="2" />
              <ellipse cx="148" cy="84" rx="26" ry="18" fill="#C9732E" stroke="#4B280D" strokeWidth="3" />
              <circle cx="122" cy="82" r="13" fill="#4A2F1C" stroke="#24150B" strokeWidth="2.5" />
              <circle cx="117" cy="79" r="3" fill="#FFF7E4" />
            </g>
          )}

          {speciesId === 'mesange' && (
            <g>
              <path d="M44 130 Q120 120 198 128" stroke="#7A4C24" strokeWidth="8" fill="none" strokeLinecap="round" />
              {/* Yellow breast & olive-blue back */}
              <ellipse cx="116" cy="86" rx="40" ry="29" fill="#F2CF43" stroke="#382B16" strokeWidth="3" />
              <path d="M76 80 C88 54 128 52 146 72 C126 84 96 90 76 80 Z" fill="#648F4C" stroke="#2D4A24" strokeWidth="2.5" />
              {/* Black cap + white cheek */}
              <circle cx="144" cy="64" r="18" fill="#1F2429" />
              <ellipse cx="148" cy="68" rx="10" ry="7" fill="#FFFFFF" />
              {/* Black tie stripe */}
              <path d="M138 78 L128 112" stroke="#1F2429" strokeWidth="7" strokeLinecap="round" />
              <path d="M161 64l14 4-13 5z" fill="#3B3A38" />
              <circle cx="149" cy="60" r="2.8" fill="#FFFFFF" />
            </g>
          )}

          {speciesId === 'noisetier' && (
            <g>
              <path d="M40 50 Q122 68 202 44" stroke="#6B421F" strokeWidth="7" fill="none" strokeLinecap="round" />
              {/* Round serrated hazel leaves */}
              <circle cx="86" cy="78" r="32" fill="#5EA642" stroke="#225229" strokeWidth="3" />
              <circle cx="156" cy="76" r="30" fill="#4C943B" stroke="#225229" strokeWidth="3" />
              {/* Pair of hazelnuts in leafy husks */}
              {[[106, 108], [138, 102]].map(([x, y], i) => (
                <g key={i}>
                  <path d={`M${x - 16} ${y - 6} Q${x} ${y - 22} ${x + 16} ${y - 6} L${x + 12} ${y + 10} L${x - 12} ${y + 10} Z`} fill="#87BA48" stroke="#2B5B2E" strokeWidth="2.5" />
                  <ellipse cx={x} cy={y + 8} rx="14" ry="16" fill="#C48335" stroke="#5A3410" strokeWidth="3" />
                  <ellipse cx={x - 4} cy={y + 4} rx="3" ry="6" fill="#F2C87B" opacity="0.7" />
                </g>
              ))}
            </g>
          )}

          {speciesId === 'bourdon' && (
            <g>
              {/* Purple wildflower below */}
              <circle cx="120" cy="126" r="24" fill="#A56CE0" stroke="#4D267A" strokeWidth="3" />
              {/* Plump buff-tailed bumblebee */}
              <ellipse cx="106" cy="54" rx="22" ry="11" transform="rotate(-20 106 54)" fill="rgba(255,255,255,0.85)" stroke="#5A727A" strokeWidth="2" />
              <ellipse cx="136" cy="54" rx="22" ry="11" transform="rotate(20 136 54)" fill="rgba(255,255,255,0.85)" stroke="#5A727A" strokeWidth="2" />
              <ellipse cx="122" cy="82" rx="40" ry="26" fill="#23201C" stroke="#110E0C" strokeWidth="3.5" />
              <rect x="96" y="57" width="16" height="50" rx="6" fill="#F4BB42" />
              <rect x="128" y="60" width="14" height="44" rx="5" fill="#F4BB42" />
              {/* Characteristic white/buff tail tip */}
              <path d="M148 64 C162 70 162 94 148 100 Z" fill="#FFF7E4" />
              <circle cx="88" cy="78" r="3" fill="#FFF7E4" />
            </g>
          )}

          {speciesId === 'abeille_mellifere' && (
            <g>
              {/* Golden honeycomb hexagons in background */}
              {[[64, 52], [96, 52], [80, 80], [168, 108], [198, 108]].map(([x, y], i) => (
                <polygon
                  key={i}
                  points={`${x},${y - 14} ${x + 12},${y - 7} ${x + 12},${y + 7} ${x},${y + 14} ${x - 12},${y + 7} ${x - 12},${y - 7}`}
                  fill="#F7C957"
                  stroke="#B67618"
                  strokeWidth="2"
                  opacity="0.65"
                />
              ))}
              {/* Honeybee */}
              <ellipse cx="110" cy="56" rx="24" ry="10" transform="rotate(-24 110 56)" fill="rgba(255,255,255,0.88)" stroke="#5C7A82" strokeWidth="2" />
              <ellipse cx="136" cy="58" rx="22" ry="9" transform="rotate(22 136 58)" fill="rgba(255,255,255,0.88)" stroke="#5C7A82" strokeWidth="2" />
              <ellipse cx="128" cy="84" rx="34" ry="20" fill="#F4BB42" stroke="#4A2B0A" strokeWidth="3.2" />
              <rect x="116" y="65" width="7" height="38" fill="#3B230B" />
              <rect x="132" y="65" width="7" height="38" fill="#3B230B" />
              <rect x="147" y="70" width="6" height="28" fill="#3B230B" />
              <circle cx="94" cy="84" r="14" fill="#3B230B" />
              <circle cx="89" cy="80" r="3" fill="#FFF7E4" />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
