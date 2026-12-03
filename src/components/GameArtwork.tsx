import type { GameId } from '../engine/gameTypes.ts';

export function HeroEditorialComposition() {
  return (
    <div
      aria-hidden="true"
      className="relative hidden select-none lg:flex lg:items-center lg:justify-end"
    >
      <svg
        viewBox="0 0 360 280"
        className="h-auto w-full max-w-[340px] text-[var(--text-primary)]"
        fill="none"
      >
        {/* Outer editorial frame lines */}
        <rect
          x="16"
          y="16"
          width="328"
          height="248"
          rx="16"
          stroke="var(--border-hairline)"
          strokeWidth="1.25"
        />
        <line
          x1="16"
          y1="72"
          x2="344"
          y2="72"
          stroke="var(--border-hairline)"
          strokeWidth="1"
        />
        <line
          x1="16"
          y1="208"
          x2="344"
          y2="208"
          stroke="var(--border-hairline)"
          strokeWidth="1"
        />

        {/* Top typographic glyphs */}
        <text
          x="36"
          y="51"
          fill="var(--text-secondary)"
          fontSize="13"
          fontFamily="var(--font-mono)"
          letterSpacing="0.08em"
        >
          01 / SOUND &amp; SCRIPT
        </text>
        <polygon points="312,38 312,50 323,44" fill="var(--accent)" />

        {/* Central acoustic waveform bars */}
        {[
          { x: 56, h: 28 },
          { x: 74, h: 52 },
          { x: 92, h: 38 },
          { x: 110, h: 76 },
          { x: 128, h: 96 },
          { x: 146, h: 58 },
          { x: 164, h: 88 },
          { x: 182, h: 108, accent: true },
          { x: 200, h: 72 },
          { x: 218, h: 48 },
          { x: 236, h: 84 },
          { x: 254, h: 60 },
          { x: 272, h: 36 },
          { x: 290, h: 44 },
        ].map((bar) => (
          <rect
            key={bar.x}
            x={bar.x}
            y={140 - bar.h / 2}
            width="8"
            height={bar.h}
            rx="4"
            fill={bar.accent ? 'var(--accent)' : 'currentColor'}
            fillOpacity={bar.accent ? 1 : 0.82}
          />
        ))}

        {/* Bottom multilingual specimen strip */}
        <text
          x="36"
          y="238"
          fill="currentColor"
          fontSize="18"
          fontWeight="600"
          fontFamily="var(--font-display)"
        >
          あ · é · ж · 한 · ع · ñ · θ
        </text>
      </svg>
    </div>
  );
}

export function GameArtwork({ gameId }: { gameId: GameId }) {
  switch (gameId) {
    case 'language-guess':
      return (
        <div className="flex w-full items-center justify-between gap-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-5 py-4">
          <div className="min-w-0 space-y-2.5">
            <div className="font-mono-tabular text-xs tracking-[0.12em] text-[var(--text-secondary)]">
              あ · ñ · ж · ع · 한 · θ
            </div>
            <svg
              viewBox="0 0 220 44"
              aria-hidden="true"
              className="h-11 w-full max-w-[260px] text-[var(--text-primary)]"
              fill="none"
            >
              {[12, 24, 18, 34, 42, 22, 32, 44, 28, 16, 30, 20, 36, 24, 14].map(
                (height, idx) => (
                  <rect
                    key={idx}
                    x={idx * 14}
                    y={(44 - height) / 2}
                    width="6"
                    height={height}
                    rx="3"
                    fill={idx === 7 || idx === 4 ? 'var(--accent)' : 'currentColor'}
                    fillOpacity={idx === 7 || idx === 4 ? 1 : 0.72}
                  />
                ),
              )}
            </svg>
          </div>
          <svg
            viewBox="0 0 52 52"
            aria-hidden="true"
            className="h-12 w-12 shrink-0"
            fill="none"
          >
            <circle
              cx="26"
              cy="26"
              r="22"
              stroke="var(--accent)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <polygon points="22,18 22,34 35,26" fill="var(--accent)" />
          </svg>
        </div>
      );

    case 'world-pin':
      return (
        <div className="flex w-full items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3.5">
          <svg
            viewBox="0 0 220 56"
            aria-hidden="true"
            className="h-12 min-w-0 flex-1 max-w-[200px] text-[var(--text-primary)]"
            fill="none"
          >
            {/* Subtle cartographic latitude/longitude grid */}
            <line x1="4" y1="28" x2="216" y2="28" stroke="var(--border-hairline)" strokeWidth="1" strokeDasharray="3 3" />
            <path d="M 18 46 Q 68 12, 118 32 T 204 20" stroke="currentColor" strokeOpacity="0.24" strokeWidth="1.5" strokeDasharray="4 4" />
            {/* Three numbered candidate pins: 1, 2, 3 */}
            <g>
              <circle cx="54" cy="24" r="13" fill="#FF6542" />
              <text x="54" y="29" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="var(--font-mono)">1</text>
            </g>
            <g>
              <circle cx="116" cy="34" r="13" fill="#2E5EAA" />
              <text x="116" y="39" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="var(--font-mono)">2</text>
            </g>
            <g>
              <circle cx="176" cy="20" r="13" fill="#2A7B5C" />
              <text x="176" y="25" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="var(--font-mono)">3</text>
            </g>
          </svg>
          <div className="shrink-0 text-right font-mono-tabular text-[11px] leading-tight text-[var(--text-secondary)]">
            <div>CHAT VOTE</div>
            <div className="mt-1 font-semibold text-[var(--text-primary)]">1 · 2 · 3</div>
          </div>
        </div>
      );

    case 'wordle':
      return (
        <div className="flex w-full items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3.5">
          <svg
            viewBox="0 0 216 48"
            aria-hidden="true"
            className="h-12 min-w-0 flex-1 max-w-[196px]"
            fill="none"
          >
            {[
              { letter: 'W', fill: '#2A7B5C', text: '#FFFFFF', border: '#2A7B5C' },
              { letter: 'O', fill: 'var(--bg-surface)', text: 'var(--text-primary)', border: 'var(--border-hairline)' },
              { letter: 'R', fill: '#C87D28', text: '#FFFFFF', border: '#C87D28' },
              { letter: 'D', fill: '#2A7B5C', text: '#FFFFFF', border: '#2A7B5C' },
              { letter: 'S', fill: '#2A7B5C', text: '#FFFFFF', border: '#2A7B5C' },
            ].map((tile, idx) => (
              <g key={tile.letter} transform={`translate(${idx * 42 + 4}, 4)`}>
                <rect
                  width="36"
                  height="38"
                  rx="7"
                  fill={tile.fill}
                  stroke={tile.border}
                  strokeWidth="1.5"
                />
                <text
                  x="18"
                  y="24"
                  textAnchor="middle"
                  fill={tile.text}
                  fontSize="16"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                >
                  {tile.letter}
                </text>
              </g>
            ))}
          </svg>
          <div className="shrink-0 text-right font-mono-tabular text-[11px] leading-tight text-[var(--text-secondary)]">
            <div>6 TRIES</div>
            <div className="mt-1 font-semibold text-[var(--text-primary)]">SOLO</div>
          </div>
        </div>
      );

    case 'accent-guess':
      return (
        <div className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3.5">
          <svg
            viewBox="0 0 240 64"
            aria-hidden="true"
            className="h-16 w-full text-[var(--text-primary)]"
            fill="none"
          >
            <path
              d="M 8 44 Q 54 6, 102 32 T 184 22 T 232 36"
              stroke="currentColor"
              strokeOpacity="0.45"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="56" cy="20" r="4.5" fill="currentColor" fillOpacity="0.55" />
            <circle cx="140" cy="34" r="5" fill="#2E5EAA" />
            <circle cx="206" cy="26" r="4.5" fill="currentColor" fillOpacity="0.55" />
            <text
              x="8"
              y="60"
              fill="var(--text-secondary)"
              fontSize="11"
              fontFamily="var(--font-mono)"
            >
              /ˈæk.sənt/ · REGION
            </text>
          </svg>
        </div>
      );

    case 'country-sounds':
      return (
        <div className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3.5">
          <svg
            viewBox="0 0 240 64"
            aria-hidden="true"
            className="h-16 w-full text-[var(--text-primary)]"
            fill="none"
          >
            <circle cx="40" cy="32" r="9" fill="#2A7B5C" fillOpacity="0.9" />
            <circle cx="40" cy="32" r="18" stroke="#2A7B5C" strokeOpacity="0.5" strokeWidth="1.5" />
            <circle cx="40" cy="32" r="28" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.2" strokeDasharray="3 3" />
            <line x1="92" y1="20" x2="228" y2="20" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.5" />
            <line x1="92" y1="32" x2="198" y2="32" stroke="currentColor" strokeOpacity="0.38" strokeWidth="1.5" />
            <line x1="92" y1="44" x2="174" y2="44" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.5" />
          </svg>
        </div>
      );

    case 'word-detective':
      return (
        <div className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3.5">
          <svg
            viewBox="0 0 240 64"
            aria-hidden="true"
            className="h-16 w-full text-[var(--text-primary)]"
            fill="none"
          >
            <rect x="8" y="12" width="70" height="9" rx="3" fill="currentColor" fillOpacity="0.28" />
            <rect x="8" y="28" width="120" height="7" rx="3" fill="currentColor" fillOpacity="0.16" />
            <rect x="8" y="42" width="94" height="7" rx="3" fill="currentColor" fillOpacity="0.16" />
            <circle cx="196" cy="29" r="16" stroke="#8C4A9E" strokeWidth="2" />
            <line x1="208" y1="41" x2="222" y2="55" stroke="#8C4A9E" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'language-speedrun':
      return (
        <div className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3.5">
          <svg
            viewBox="0 0 240 64"
            aria-hidden="true"
            className="h-16 w-full text-[var(--text-primary)]"
            fill="none"
          >
            <rect x="8" y="10" width="44" height="44" rx="6" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
            <line x1="8" y1="32" x2="52" y2="32" stroke="var(--border-hairline)" strokeWidth="1" />
            <text
              x="16"
              y="39"
              fill="#C87D28"
              fontSize="18"
              fontWeight="600"
              fontFamily="var(--font-mono)"
            >
              60
            </text>
            <rect x="70" y="19" width="158" height="7" rx="3.5" fill="currentColor" fillOpacity="0.14" />
            <rect x="70" y="19" width="106" height="7" rx="3.5" fill="#C87D28" />
            <text
              x="70"
              y="47"
              fill="var(--text-secondary)"
              fontSize="11"
              fontFamily="var(--font-mono)"
            >
              RAPID FIRE · 60S
            </text>
          </svg>
        </div>
      );
  }
}
