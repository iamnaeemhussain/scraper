import React, { useEffect, useState } from 'react';

export interface SunsetPhaseInfo {
  progress: number;
  phaseIndex: 0 | 1 | 2 | 3;
  city: string;
  landmark: string;
  phaseLabel: string;
  pktTime: string;
  elevationDeg: number;
}

type Rgb = [number, number, number];

const SKY_KEYFRAMES: Array<{
  at: number;
  zenith: Rgb;
  upper: Rgb;
  mid: Rgb;
  horizon: Rgb;
}> = [
  {
    // 0.00: Islamabad Margalla Golden Hour
    at: 0.0,
    zenith: [22, 52, 78],
    upper: [138, 79, 52],
    mid: [219, 132, 62],
    horizon: [255, 208, 122],
  },
  {
    // 0.36: Lahore & River Ravi Crimson-Saffron Sunset
    at: 0.36,
    zenith: [28, 22, 52],
    upper: [128, 39, 53],
    mid: [214, 82, 46],
    horizon: [255, 152, 62],
  },
  {
    // 0.70: Badshahi & Faisal Mosque Maghrib Dusk
    at: 0.7,
    zenith: [10, 16, 38],
    upper: [48, 25, 69],
    mid: [118, 41, 79],
    horizon: [198, 82, 69],
  },
  {
    // 1.00: Hunza & Karakoram Starlit Emerald Night
    at: 1.0,
    zenith: [4, 9, 20],
    upper: [8, 26, 31],
    mid: [14, 45, 40],
    horizon: [36, 33, 54],
  },
];

const STARS = [
  { x: 8, y: 11, s: 2.1, d: '0s' },
  { x: 15, y: 19, s: 1.5, d: '0.8s' },
  { x: 23, y: 8, s: 2.4, d: '1.6s' },
  { x: 31, y: 24, s: 1.4, d: '0.4s' },
  { x: 39, y: 13, s: 1.9, d: '2.1s' },
  { x: 47, y: 7, s: 2.3, d: '1.2s' },
  { x: 54, y: 21, s: 1.5, d: '2.7s' },
  { x: 63, y: 10, s: 2.0, d: '0.6s' },
  { x: 71, y: 17, s: 1.6, d: '1.9s' },
  { x: 78, y: 27, s: 1.4, d: '0.3s' },
  { x: 86, y: 12, s: 2.2, d: '1.4s' },
  { x: 92, y: 22, s: 1.7, d: '2.4s' },
  { x: 19, y: 31, s: 1.3, d: '1.1s' },
  { x: 67, y: 30, s: 1.5, d: '2.0s' },
];

function clamp01(v: number): number {
  if (Number.isNaN(v)) return 0;
  return Math.min(1, Math.max(0, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(c1: Rgb, c2: Rgb, t: number): string {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

function interpolateSky(progress: number) {
  const p = clamp01(progress);
  let i = 0;
  while (i < SKY_KEYFRAMES.length - 2 && p > SKY_KEYFRAMES[i + 1].at) {
    i++;
  }
  const k0 = SKY_KEYFRAMES[i];
  const k1 = SKY_KEYFRAMES[i + 1];
  const localT = clamp01((p - k0.at) / Math.max(0.0001, k1.at - k0.at));
  return {
    zenith: lerpRgb(k0.zenith, k1.zenith, localT),
    upper: lerpRgb(k0.upper, k1.upper, localT),
    mid: lerpRgb(k0.mid, k1.mid, localT),
    horizon: lerpRgb(k0.horizon, k1.horizon, localT),
  };
}

export function computeSunsetPhase(progress: number): SunsetPhaseInfo {
  const p = clamp01(progress);
  const totalMinutes = Math.round(lerp(17 * 60 + 15, 19 * 60 + 25, p));
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  const pktTime = `${hh}:${mm} PKT`;
  const elevationDeg = Math.round(lerp(18, -14, p));

  if (p < 0.27) {
    return {
      progress: p,
      phaseIndex: 0,
      city: 'Islamabad',
      landmark: 'Faisal Mosque & Margalla Hills',
      phaseLabel: 'Golden Hour',
      pktTime,
      elevationDeg,
    };
  }
  if (p < 0.58) {
    return {
      progress: p,
      phaseIndex: 1,
      city: 'Lahore',
      landmark: 'River Ravi & Minar-e-Pakistan',
      phaseLabel: 'Crimson Sunset',
      pktTime,
      elevationDeg,
    };
  }
  if (p < 0.84) {
    return {
      progress: p,
      phaseIndex: 2,
      city: 'Lahore & Islamabad',
      landmark: 'Badshahi & Faisal Illumination',
      phaseLabel: 'Maghrib Dusk',
      pktTime,
      elevationDeg,
    };
  }
  return {
    progress: p,
    phaseIndex: 3,
    city: 'Hunza & Karakoram',
    landmark: 'Northern Peaks Starlight',
    phaseLabel: 'Starlit Night',
    pktTime,
    elevationDeg,
  };
}

export function useSunsetScroll(): SunsetPhaseInfo {
  const [progress, setProgress] = useState<number>(0.04);

  useEffect(() => {
    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      if (maxScroll <= 10) {
        setProgress(0.04);
        return;
      }
      setProgress(clamp01(window.scrollY / maxScroll));
    };

    const onScrollOrResize = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return computeSunsetPhase(progress);
}

export function PakistanSunsetStage({ phase }: { phase: SunsetPhaseInfo }) {
  const p = phase.progress;
  const sky = interpolateSky(p);

  // Smooth cross-fade weights for the 3 photorealistic Pakistani horizon panoramas
  const goldenOpacity = clamp01(1 - p / 0.42);
  const crimsonOpacity =
    p < 0.38 ? clamp01((p - 0.14) / 0.24) : clamp01(1 - (p - 0.38) / 0.34);
  const duskOpacity = clamp01((p - 0.48) / 0.3);
  const nightDeepenOpacity = clamp01((p - 0.78) / 0.22);

  // Solar arc trajectory (descends smoothly along a natural western curve from Golden Hour -> Horizon)
  const sunXPercent = lerp(24, 58, clamp01(p / 0.78));
  const sunYPercent = lerp(22, 86, Math.pow(clamp01(p / 0.76), 0.92));
  const sunVisibility = clamp01(1 - (p - 0.58) / 0.2);
  const sunRedShift = clamp01(p / 0.65);

  // Crescent Moon (Hilal) & Karakoram stars rise during Maghrib -> Night
  const nightSkyVisibility = clamp01((p - 0.54) / 0.34);
  const moonYPercent = lerp(34, 15, nightSkyVisibility);

  // Subtle depth parallax on landscape photography
  const photoTranslateY = -Math.round(p * 42);

  function jumpToProgress(target: number) {
    const doc = document.documentElement;
    const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
    window.scrollTo({ top: maxScroll * target, behavior: 'smooth' });
  }

  return (
    <>
      {/* Fixed Full-Viewport Pakistani Sunset Atmospheric Stage */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
        style={{
          background: `linear-gradient(180deg, ${sky.zenith} 0%, ${sky.upper} 34%, ${sky.mid} 68%, ${sky.horizon} 100%)`,
        }}
      >
        {/* Karakoram Twinkling Stars + Pakistani Hilal Crescent Moon in Dusk/Night */}
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{ opacity: nightSkyVisibility }}
        >
          {STARS.map((st, idx) => (
            <span
              key={idx}
              className="pk-star absolute rounded-full bg-[#fff9eb]"
              style={{
                left: `${st.x}%`,
                top: `${st.y}%`,
                width: `${st.s}px`,
                height: `${st.s}px`,
                animationDelay: st.d,
                boxShadow: '0 0 8px rgba(255, 248, 224, 0.85)',
              }}
            />
          ))}

          {/* Waxing Pakistani Hilal Crescent & Star */}
          <div
            className="absolute right-[13%] transition-transform duration-300"
            style={{
              top: `${moonYPercent}%`,
              opacity: nightSkyVisibility,
            }}
          >
            <svg width="54" height="54" viewBox="0 0 64 64" fill="none">
              <defs>
                <filter id="hilalGlow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <g filter="url(#hilalGlow)">
                <path
                  d="M40.5 45.2C29.8 45.2 21.2 36.6 21.2 25.9C21.2 19.6 24.2 14.0 28.9 10.5C18.5 11.9 10.5 20.8 10.5 31.6C10.5 43.4 20.1 53.0 31.9 53.0C40.6 53.0 48.1 47.8 51.4 40.3C48.2 43.4 44.5 45.2 40.5 45.2Z"
                  fill="#FFF7E2"
                />
                <polygon
                  points="43,19 44.6,23.2 49.1,23.4 45.5,26.1 46.8,30.4 43,27.9 39.2,30.4 40.5,26.1 36.9,23.4 41.4,23.2"
                  fill="#FFE3A3"
                />
              </g>
            </svg>
          </div>
        </div>

        {/* Realistic Descending Sun & Mie Atmospheric Corona */}
        {sunVisibility > 0.01 && (
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{
              left: `${sunXPercent}%`,
              top: `${sunYPercent}%`,
              opacity: sunVisibility,
            }}
          >
            {/* Wide atmospheric golden-crimson bloom */}
            <div
              className="rounded-full"
              style={{
                width: '440px',
                height: '440px',
                background: `radial-gradient(circle, rgba(255, ${Math.round(
                  lerp(225, 130, sunRedShift),
                )}, ${Math.round(lerp(140, 68, sunRedShift))}, 0.42) 0%, rgba(235, 94, 48, 0.16) 42%, transparent 72%)`,
              }}
            />
            {/* Bright Photosphere Solar Disc */}
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                width: `${Math.round(lerp(64, 84, sunRedShift))}px`,
                height: `${Math.round(lerp(64, 76, sunRedShift))}px`,
                background: `radial-gradient(circle, #fffef7 0%, #ffe299 38%, rgb(255, ${Math.round(
                  lerp(182, 98, sunRedShift),
                )}, ${Math.round(lerp(78, 46, sunRedShift))}) 78%, rgba(232, 74, 42, 0) 100%)`,
                boxShadow: `0 0 65px rgba(255, ${Math.round(
                  lerp(195, 105, sunRedShift),
                )}, 68, 0.85)`,
              }}
            />
          </div>
        )}

        {/* Layer 1 Panorama: Islamabad Faisal Mosque & Margalla Hills Golden Hour */}
        <img
          src="/pk-sunset-golden.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center will-change-transform"
          style={{
            opacity: goldenOpacity * 0.72,
            transform: `translate3d(0, ${photoTranslateY}px, 0) scale(1.08)`,
            mixBlendMode: 'screen',
          }}
        />
        <img
          src="/pk-sunset-golden.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center will-change-transform"
          style={{
            opacity: goldenOpacity * 0.55,
            transform: `translate3d(0, ${photoTranslateY}px, 0) scale(1.08)`,
          }}
        />

        {/* Layer 2 Panorama: Lahore River Ravi & Minar-e-Pakistan Crimson Sunset */}
        <img
          src="/pk-sunset-crimson.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center will-change-transform"
          style={{
            opacity: crimsonOpacity * 0.68,
            transform: `translate3d(0, ${Math.round(photoTranslateY * 0.75)}px, 0) scale(1.07)`,
          }}
        />

        {/* Layer 3 Panorama: Badshahi & Faisal Mosque Illuminated Maghrib Dusk */}
        <img
          src="/pk-sunset-dusk.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center will-change-transform"
          style={{
            opacity: duskOpacity * (1 - nightDeepenOpacity * 0.35) * 0.74,
            transform: `translate3d(0, ${Math.round(photoTranslateY * 0.5)}px, 0) scale(1.06)`,
          }}
        />

        {/* Subtle Emerald Northern Glow in Starlit Hunza Night */}
        <div
          className="absolute inset-0"
          style={{
            opacity: nightDeepenOpacity * 0.75,
            background:
              'radial-gradient(ellipse at 50% 18%, rgba(25, 195, 125, 0.14) 0%, rgba(6, 14, 28, 0.72) 65%, rgba(4, 8, 18, 0.92) 100%)',
          }}
        />

        {/* Readability Atmospheric Veil so foreground text/cards pop with effortless clarity */}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, rgba(8, 12, 24, ${lerp(
              0.44,
              0.68,
              p,
            ).toFixed(2)}) 0%, rgba(14, 14, 26, ${lerp(0.26, 0.54, p).toFixed(
              2,
            )}) 46%, rgba(9, 11, 22, ${lerp(0.58, 0.82, p).toFixed(2)}) 100%)`,
          }}
        />

        {/* Bottom Pakistani Architectural Horizon Silhouette (Margalla + Faisal Mosque + Minar-e-Pakistan + Badshahi Domes + 5G Towers) */}
        <svg
          viewBox="0 0 1440 150"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-full h-[68px] sm:h-[92px] opacity-65"
        >
          {/* Distant Karakoram & Margalla Ridge */}
          <path
            d="M0,150 L0,108 L95,82 L175,98 L275,64 L370,94 L470,74 L585,99 L700,68 L815,95 L930,62 L1045,89 L1165,58 L1285,88 L1375,72 L1440,92 L1440,150 Z"
            fill="rgba(8, 11, 22, 0.55)"
          />
          {/* Foreground Pakistani Heritage & 5G Skyline */}
          <path
            d="M0,150 L0,126 L110,126 L114,88 L117,126 L132,126 L160,104 L188,126 L203,126 L206,88 L210,126 L420,126 L426,120 L430,84 L433,75 L436,84 L440,120 L446,126 L670,126 L673,94 L676,126 L690,126 C696,108 712,108 718,126 L724,126 C734,98 758,98 768,126 L774,126 C780,108 796,108 802,126 L816,126 L819,94 L822,126 L1085,126 L1088,92 L1090,126 L1240,126 C1252,102 1280,102 1292,126 L1440,126 L1440,150 Z"
            fill="rgba(5, 8, 17, 0.9)"
          />
          {/* Glowing 5G/LTE Signal Beacons across Pakistan */}
          <circle cx="315" cy="112" r="2.5" fill="#19c37d" />
          <line x1="315" y1="114" x2="315" y2="128" stroke="#19c37d" strokeWidth="1.2" opacity="0.6" />
          <circle cx="965" cy="108" r="2.5" fill="#ffb347" />
          <line x1="965" y1="110" x2="965" y2="128" stroke="#ffb347" strokeWidth="1.2" opacity="0.6" />
          <circle cx="1089" cy="90" r="2.5" fill="#19c37d" />
        </svg>
      </div>

      {/* Interactive Desktop Sunset Horizon Scrubber Rail */}
      <aside
        aria-label="Pakistan Sunset Scroll Timeline"
        className="hidden 2xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-2"
      >
        <div className="rounded-2xl pk-glass-dark px-3 py-3 flex flex-col items-center gap-2.5 text-[10px] font-mono-pt text-white/80">
          <span className="text-[#ffb347] uppercase tracking-wider font-bold">PK Sunset</span>
          {(
            [
              { label: 'ISB', title: 'Islamabad Golden Hour', at: 0.02 },
              { label: 'LHR', title: 'Lahore Crimson Sunset', at: 0.36 },
              { label: 'MGH', title: 'Maghrib Illuminated Dusk', at: 0.68 },
              { label: 'HNZ', title: 'Hunza Starlit Night', at: 0.96 },
            ] as const
          ).map((stop, idx) => {
            const active = phase.phaseIndex === idx;
            return (
              <button
                key={stop.label}
                type="button"
                title={stop.title}
                onClick={() => jumpToProgress(stop.at)}
                className={`w-9 py-1 rounded-lg transition-all text-[10px] font-bold ${
                  active
                    ? 'bg-gradient-to-r from-[#ffd27d] to-[#ffb347] text-[#140d06] shadow-md'
                    : 'text-white/60 hover:text-white hover:bg-white/10'
                }`}
              >
                {stop.label}
              </button>
            );
          })}
          <span className="text-[9px] text-[#19c37d] pt-0.5">{phase.pktTime}</span>
        </div>
      </aside>
    </>
  );
}

export function PakistanOrnamentDivider({ label }: { label?: string }) {
  return (
    <div className="pt-container flex items-center gap-4 py-2 opacity-85" aria-hidden={!label}>
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#ffb347]/45 to-[#19c37d]/40" />
      <div className="inline-flex items-center gap-2.5 font-mono-pt text-[10px] uppercase tracking-[0.16em] text-[#ffe0b2]/80">
        <span className="text-[#ffb347]">❖</span>
        {label && <span>{label}</span>}
        <span className="text-[#19c37d]">❖</span>
      </div>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#ffb347]/45 to-[#19c37d]/40" />
    </div>
  );
}
