import React from 'react';
import { getVividTheme } from '@/lib/brand-theme';

interface ProductArtworkProps {
  category: string;
  variantTitle?: string;
  className?: string;
  transparentStage?: boolean;
}

/**
 * Clean white cutout-style packaging rendered on a vivid colour field with a
 * soft radial glow behind and realistic drop shadow below.
 * Packaging remains crisp white/clean so it shines against every bold backdrop.
 */
export function ProductArtwork({
  category,
  variantTitle = '',
  className = '',
  transparentStage = false,
}: ProductArtworkProps) {
  const theme = getVividTheme(category, variantTitle);
  const isPackOf3 = variantTitle.toLowerCase().includes('pack of 3');
  const isPackOf2 = variantTitle.toLowerCase().includes('pack of 2');
  const cleanLabel = (variantTitle || theme.label).toUpperCase().slice(0, 12);

  return (
    <div
      className={`relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden ${className}`}
      style={transparentStage ? undefined : { background: theme.gradient }}
      role="img"
      aria-label={`${category} packaging — ${variantTitle || theme.label}`}
    >
      {/* Soft radial glow behind white packaging */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full opacity-80 blur-2xl"
        style={{ background: `radial-gradient(circle, ${theme.glow} 0%, transparent 70%)` }}
      />

      <svg
        viewBox="0 0 320 400"
        className="relative z-10 h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`shadow-${theme.id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0B0B0F" stopOpacity="0.38" />
            <stop offset="70%" stopColor="#0B0B0F" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0B0B0F" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`bodyShade-${theme.id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ECEEF2" />
            <stop offset="28%" stopColor="#FFFFFF" />
            <stop offset="72%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#D8DCE3" />
          </linearGradient>
          <linearGradient id={`crystalDome-${theme.id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
            <stop offset="55%" stopColor="#F1F5F9" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#CBD5E1" stopOpacity="0.72" />
          </linearGradient>
        </defs>

        {/* Realistic grounded contact shadow */}
        <ellipse cx="160" cy="348" rx="90" ry="18" fill={`url(#shadow-${theme.id})`} />
        <ellipse cx="160" cy="346" rx="56" ry="7" fill="#0B0B0F" fillOpacity="0.28" />

        {category === 'roll-on' && (
          <g>
            {/* Polished crystal alum dome */}
            <path
              d="M126 136C126 98 141 78 160 78C179 78 194 98 194 136V154H126V136Z"
              fill={`url(#crystalDome-${theme.id})`}
            />
            <path
              d="M140 102C146 90 156 88 165 92"
              stroke="#FFFFFF"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Clean white collar */}
            <rect x="116" y="152" width="88" height="22" rx="5" fill="#F1F3F6" />
            <rect x="116" y="170" width="88" height="4" fill="#D4D8DF" />
            {/* Crisp white cylinder packaging (never altered with dark tints) */}
            <rect
              x="110"
              y="174"
              width="100"
              height="168"
              rx="18"
              fill={`url(#bodyShade-${theme.id})`}
            />
            {/* Subtle vertical sheen */}
            <rect x="126" y="182" width="10" height="150" rx="5" fill="#FFFFFF" fillOpacity="0.75" />
            {/* Clean unaltered label */}
            <text
              x="160"
              y="238"
              textAnchor="middle"
              fill="#0B0B0F"
              fontSize="12"
              fontWeight="800"
              letterSpacing="2.4"
            >
              ALCAMIST
            </text>
            <line x1="138" y1="250" x2="182" y2="250" stroke={theme.bg} strokeWidth="2.5" />
            <text
              x="160"
              y="270"
              textAnchor="middle"
              fill="#0B0B0F"
              fontSize="8.5"
              fontWeight="700"
              letterSpacing="1.5"
            >
              {cleanLabel}
            </text>
            <text
              x="160"
              y="286"
              textAnchor="middle"
              fill="#4B5563"
              fontSize="7"
              fontWeight="600"
              letterSpacing="1.2"
            >
              60G · ROLL-ON
            </text>
          </g>
        )}

        {category === 'body-bar' && (
          <g>
            {isPackOf3 ? (
              <>
                <rect
                  x="58"
                  y="206"
                  width="136"
                  height="90"
                  rx="16"
                  fill={`url(#bodyShade-${theme.id})`}
                  transform="rotate(-9 126 251)"
                />
                <rect
                  x="126"
                  y="168"
                  width="136"
                  height="90"
                  rx="16"
                  fill={`url(#bodyShade-${theme.id})`}
                  transform="rotate(7 194 213)"
                />
                <rect
                  x="86"
                  y="236"
                  width="148"
                  height="98"
                  rx="18"
                  fill={`url(#bodyShade-${theme.id})`}
                />
                <rect x="98" y="248" width="124" height="74" rx="12" fill="#F8FAFC" />
                <text
                  x="160"
                  y="282"
                  textAnchor="middle"
                  fill="#0B0B0F"
                  fontSize="12"
                  fontWeight="800"
                  letterSpacing="2.6"
                >
                  ALCAMIST
                </text>
                <text
                  x="160"
                  y="302"
                  textAnchor="middle"
                  fill={theme.bg}
                  fontSize="8.5"
                  fontWeight="800"
                  letterSpacing="1.8"
                >
                  PACK OF 3 · 300G
                </text>
              </>
            ) : (
              <>
                <rect
                  x="80"
                  y="168"
                  width="160"
                  height="164"
                  rx="24"
                  fill={`url(#bodyShade-${theme.id})`}
                />
                <rect x="98" y="186" width="124" height="128" rx="16" fill="#F8FAFC" />
                <text
                  x="160"
                  y="246"
                  textAnchor="middle"
                  fill="#0B0B0F"
                  fontSize="13"
                  fontWeight="800"
                  letterSpacing="2.8"
                >
                  ALCAMIST
                </text>
                <line x1="136" y1="258" x2="184" y2="258" stroke={theme.bg} strokeWidth="2.5" />
                <text
                  x="160"
                  y="278"
                  textAnchor="middle"
                  fill="#0B0B0F"
                  fontSize="8.5"
                  fontWeight="700"
                  letterSpacing="1.6"
                >
                  BODY DEO BAR
                </text>
                <text x="160" y="294" textAnchor="middle" fill="#4B5563" fontSize="7" fontWeight="600">
                  100G
                </text>
              </>
            )}
          </g>
        )}

        {category === 'mouth-paste' && (
          <g>
            {isPackOf2 ? (
              <>
                <g transform="translate(38,-14) rotate(8 160 220)">
                  <path d="M122 106H198L186 298H134L122 106Z" fill={`url(#bodyShade-${theme.id})`} />
                  <rect x="118" y="90" width="84" height="18" rx="3" fill="#E5E7EB" />
                  <rect x="146" y="298" width="28" height="32" rx="6" fill="#F1F5F9" />
                </g>
                <g transform="translate(-28,4) rotate(-6 160 220)">
                  <path d="M118 102H202L188 302H132L118 102Z" fill={`url(#bodyShade-${theme.id})`} />
                  <rect x="114" y="86" width="92" height="18" rx="3" fill="#E5E7EB" />
                  <rect x="144" y="302" width="32" height="32" rx="6" fill="#F1F5F9" />
                  <text
                    x="160"
                    y="194"
                    textAnchor="middle"
                    fill="#0B0B0F"
                    fontSize="11"
                    fontWeight="800"
                    letterSpacing="2.2"
                  >
                    ALCAMIST
                  </text>
                  <line x1="140" y1="206" x2="180" y2="206" stroke={theme.bg} strokeWidth="2.5" />
                  <text
                    x="160"
                    y="224"
                    textAnchor="middle"
                    fill="#0B0B0F"
                    fontSize="8"
                    fontWeight="800"
                    letterSpacing="1.4"
                  >
                    PACK OF 2
                  </text>
                </g>
              </>
            ) : (
              <g>
                <path d="M114 98H206L190 304H130L114 98Z" fill={`url(#bodyShade-${theme.id})`} />
                <rect x="110" y="82" width="100" height="18" rx="4" fill="#E5E7EB" />
                <rect x="142" y="304" width="36" height="34" rx="7" fill="#F1F5F9" />
                <text
                  x="160"
                  y="192"
                  textAnchor="middle"
                  fill="#0B0B0F"
                  fontSize="12"
                  fontWeight="800"
                  letterSpacing="2.4"
                >
                  ALCAMIST
                </text>
                <line x1="138" y1="205" x2="182" y2="205" stroke={theme.bg} strokeWidth="2.5" />
                <text
                  x="160"
                  y="225"
                  textAnchor="middle"
                  fill="#0B0B0F"
                  fontSize="8"
                  fontWeight="700"
                  letterSpacing="1.5"
                >
                  MOUTH PASTE
                </text>
                <text x="160" y="242" textAnchor="middle" fill="#4B5563" fontSize="7" fontWeight="600">
                  100G
                </text>
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
}

export function RawCrystalCutout({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 400"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Raw phitkari crystal"
    >
      <defs>
        <radialGradient id="crystalGlowShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0B0B0F" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#0B0B0F" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="160" cy="352" rx="88" ry="16" fill="url(#crystalGlowShadow)" />
      <polygon points="160,42 252,138 238,290 160,348 76,284 68,144" fill="#F8FAFC" fillOpacity="0.96" />
      <polygon points="160,42 206,158 124,168 68,144" fill="#FFFFFF" />
      <polygon points="160,42 252,138 206,158" fill="#DCE3EC" />
      <polygon points="124,168 206,158 186,302 160,348 134,296" fill="#FFFFFF" fillOpacity="0.9" />
      <polygon points="206,158 252,138 238,290 186,302" fill="#CBD5E1" fillOpacity="0.88" />
      <polygon points="68,144 124,168 134,296 76,284" fill="#E6ECF3" fillOpacity="0.92" />
      <polygon points="86,204 48,238 66,308 106,292" fill="#E2E8F0" fillOpacity="0.9" />
      <polygon points="232,196 274,230 258,298 220,286" fill="#FFFFFF" fillOpacity="0.82" />
      <line x1="138" y1="84" x2="108" y2="144" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
      <line x1="158" y1="186" x2="152" y2="268" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.85" />
    </svg>
  );
}
