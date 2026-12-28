import { useId } from 'react';

interface AnimatedWeatherIconProps {
  code: number;
  isDay: boolean;
  size?: number;
  animated?: boolean;
  className?: string;
}

export type WeatherKind =
  | 'clear-day'
  | 'clear-night'
  | 'partly-day'
  | 'partly-night'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

export function getWeatherKind(code: number, isDay: boolean): WeatherKind {
  if (code === 0 || code === 1) return isDay ? 'clear-day' : 'clear-night';
  if (code === 2) return isDay ? 'partly-day' : 'partly-night';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloudy';
}

export function AnimatedWeatherIcon({
  code,
  isDay,
  size = 48,
  animated = true,
  className = '',
}: AnimatedWeatherIconProps) {
  const uid = useId().replace(/:/g, '');
  const kind = getWeatherKind(code, isDay);

  const sunGrad = `sun-${uid}`;
  const sunGlow = `sg-${uid}`;
  const cloudLight = `cl-${uid}`;
  const cloudDark = `cd-${uid}`;
  const moonGrad = `mn-${uid}`;
  const rainGrad = `rn-${uid}`;
  const boltGrad = `bt-${uid}`;

  const a = (cls: string) => (animated ? cls : '');

  const renderSun = (cx: number, cy: number, r: number) => (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={r * 1.9}
        fill={`url(#${sunGlow})`}
        className={a('mw-pulse-glow')}
      />
      <g className={a('mw-spin-slow')}>
        {Array.from({ length: 8 }).map((_, i) => {
          const angle = (i * 45 * Math.PI) / 180;
          const x1 = cx + Math.cos(angle) * (r * 1.28);
          const y1 = cy + Math.sin(angle) * (r * 1.28);
          const x2 = cx + Math.cos(angle) * (r * 1.68);
          const y2 = cy + Math.sin(angle) * (r * 1.68);
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#fcd34d"
              strokeWidth={r * 0.22}
              strokeLinecap="round"
            />
          );
        })}
      </g>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${sunGrad})`} />
    </g>
  );

  const renderMoon = (cx: number, cy: number, r: number) => (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={r * 1.55}
        fill="#a5b4fc"
        opacity="0.16"
        className={a('mw-pulse-glow')}
      />
      <path
        d={`M ${cx + r * 0.15} ${cy - r * 0.96} A ${r} ${r} 0 1 0 ${cx + r * 0.96} ${
          cy + r * 0.15
        } A ${r * 0.78} ${r * 0.78} 0 1 1 ${cx + r * 0.15} ${cy - r * 0.96} Z`}
        fill={`url(#${moonGrad})`}
      />
      <circle
        cx={cx - r * 1.2}
        cy={cy - r * 0.65}
        r={1.5}
        fill="#e0e7ff"
        className={a('mw-star')}
      />
      <circle
        cx={cx + r * 1.05}
        cy={cy - r * 0.95}
        r={1.2}
        fill="#fef3c7"
        className={a('mw-star')}
        style={{ animationDelay: '0.9s' }}
      />
    </g>
  );

  const renderCloud = (
    fillId: string,
    dx = 0,
    dy = 0,
    scale = 1,
    animClass = 'mw-cloud-front'
  ) => (
    <g className={a(animClass)}>
      <g transform={`translate(${dx}, ${dy}) scale(${scale})`}>
        <path
          d="M 18 44 H 46 C 52.1 44 57 39.2 57 33.2 C 57 27.6 52.8 23 47.3 22.5 C 45.4 15.8 39.2 11 32 11 C 23.2 11 16 18.1 16 26.9 C 16 27.3 16 27.8 16.1 28.2 C 11.4 29.2 8 33.3 8 38.2 C 8 41.5 12.4 44 18 44 Z"
          fill={`url(#${fillId})`}
        />
        <ellipse cx="29" cy="24" rx="10" ry="6" fill="white" opacity="0.2" />
      </g>
    </g>
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`shrink-0 overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={sunGlow} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.65" />
          <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={sunGrad} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id={moonGrad} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="60%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id={cloudLight} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id={cloudDark} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="50%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id={rainGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
        <linearGradient id={boltGrad} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="60%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
      </defs>

      {kind === 'clear-day' && renderSun(32, 32, 13)}

      {kind === 'clear-night' && renderMoon(33, 33, 14)}

      {kind === 'partly-day' && (
        <>
          {renderSun(40, 22, 10)}
          {renderCloud(cloudLight, -2, 8, 0.92, 'mw-cloud-front')}
        </>
      )}

      {kind === 'partly-night' && (
        <>
          {renderMoon(41, 21, 9.5)}
          {renderCloud(cloudLight, -2, 9, 0.9, 'mw-cloud-front')}
        </>
      )}

      {kind === 'cloudy' && (
        <>
          {renderCloud(cloudDark, 10, 4, 0.72, 'mw-cloud-back')}
          {renderCloud(cloudLight, -2, 10, 0.92, 'mw-cloud-front')}
        </>
      )}

      {kind === 'fog' && (
        <>
          {renderCloud(cloudLight, 1, 2, 0.86, 'mw-cloud-back')}
          <g strokeLinecap="round" strokeWidth="3">
            <line
              x1="12"
              y1="44"
              x2="48"
              y2="44"
              stroke="#cbd5e1"
              className={a('mw-fog-line')}
            />
            <line
              x1="16"
              y1="50"
              x2="52"
              y2="50"
              stroke="#94a3b8"
              className={a('mw-fog-line')}
              style={{ animationDelay: '0.8s' }}
            />
            <line
              x1="10"
              y1="56"
              x2="42"
              y2="56"
              stroke="#64748b"
              className={a('mw-fog-line')}
              style={{ animationDelay: '1.5s' }}
            />
          </g>
        </>
      )}

      {kind === 'drizzle' && (
        <>
          {renderCloud(cloudLight, 0, 2, 0.9, 'mw-cloud-front')}
          {[22, 33, 44].map((x, idx) => (
            <line
              key={x}
              x1={x}
              y1={42}
              x2={x - 2}
              y2={47}
              stroke={`url(#${rainGrad})`}
              strokeWidth="2.4"
              strokeLinecap="round"
              className={a('mw-rain-drop')}
              style={{ animationDelay: `${idx * 0.35}s` }}
            />
          ))}
        </>
      )}

      {kind === 'rain' && (
        <>
          {renderCloud(cloudDark, 10, -1, 0.68, 'mw-cloud-back')}
          {renderCloud(cloudLight, -1, 2, 0.92, 'mw-cloud-front')}
          {[19, 28, 37, 46].map((x, idx) => (
            <path
              key={x}
              d={`M ${x} 41 L ${x - 3} 50`}
              stroke={`url(#${rainGrad})`}
              strokeWidth="2.8"
              strokeLinecap="round"
              className={a('mw-rain-drop')}
              style={{ animationDelay: `${idx * 0.25}s`, animationDuration: '0.95s' }}
            />
          ))}
        </>
      )}

      {kind === 'snow' && (
        <>
          {renderCloud(cloudLight, 0, 2, 0.9, 'mw-cloud-front')}
          {[
            { x: 20, y: 44, d: '0s' },
            { x: 32, y: 46, d: '0.7s' },
            { x: 43, y: 43, d: '1.3s' },
          ].map((flake) => (
            <g
              key={flake.x}
              className={a('mw-snow-flake')}
              style={{ animationDelay: flake.d }}
            >
              <circle cx={flake.x} cy={flake.y} r="2.6" fill="#e0f2fe" />
              <circle cx={flake.x} cy={flake.y} r="1.2" fill="#ffffff" />
            </g>
          ))}
        </>
      )}

      {kind === 'storm' && (
        <>
          {renderCloud(cloudDark, 0, 1, 0.94, 'mw-cloud-front')}
          <path
            d="M 34 33 L 24 47 H 32 L 29 59 L 42 42 H 34 L 38 33 Z"
            fill={`url(#${boltGrad})`}
            className={a('mw-bolt')}
          />
          {[19, 44].map((x, idx) => (
            <path
              key={x}
              d={`M ${x} 42 L ${x - 3} 50`}
              stroke={`url(#${rainGrad})`}
              strokeWidth="2.4"
              strokeLinecap="round"
              className={a('mw-rain-drop')}
              style={{ animationDelay: `${idx * 0.45}s`, animationDuration: '0.9s' }}
            />
          ))}
        </>
      )}
    </svg>
  );
}

interface WeatherEventBackdropProps {
  code: number;
  isDay: boolean;
  enabled: boolean;
}

const RAIN_STREAKS = Array.from({ length: 18 }).map((_, i) => ({
  left: `${(i * 6.1) % 100}%`,
  height: 16 + (i % 4) * 8,
  duration: `${0.75 + (i % 5) * 0.14}s`,
  delay: `${(i * 0.19) % 1.4}s`,
}));

const SNOW_PARTICLES = Array.from({ length: 16 }).map((_, i) => ({
  left: `${(i * 6.8 + 2) % 98}%`,
  size: 3 + (i % 3) * 1.8,
  duration: `${3.6 + (i % 4) * 0.9}s`,
  delay: `${(i * 0.42) % 3.2}s`,
}));

export function WeatherEventBackdrop({ code, isDay, enabled }: WeatherEventBackdropProps) {
  if (!enabled) return null;
  const kind = getWeatherKind(code, isDay);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl" aria-hidden="true">
      {/* Atmosferik renk katmanı */}
      {kind === 'clear-day' && (
        <div className="mw-pulse-glow absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-300/22 blur-3xl" />
      )}
      {kind === 'clear-night' && (
        <>
          <div className="mw-pulse-glow absolute -right-10 -top-10 h-44 w-44 rounded-full bg-indigo-400/18 blur-3xl" />
          {[
            { top: '12%', left: '16%', d: '0s' },
            { top: '22%', left: '42%', d: '0.8s' },
            { top: '10%', left: '72%', d: '1.4s' },
            { top: '34%', left: '84%', d: '2.0s' },
          ].map((s, idx) => (
            <span
              key={idx}
              className="mw-star absolute h-1 w-1 rounded-full bg-indigo-100/80"
              style={{ top: s.top, left: s.left, animationDelay: s.d }}
            />
          ))}
        </>
      )}
      {(kind === 'partly-day' || kind === 'partly-night') && (
        <div
          className={`mw-pulse-glow absolute -right-12 -top-10 h-44 w-44 rounded-full blur-3xl ${
            kind === 'partly-day' ? 'bg-amber-200/15' : 'bg-sky-300/12'
          }`}
        />
      )}
      {kind === 'fog' && (
        <div className="mw-fog-line absolute inset-x-0 top-1/4 h-36 bg-gradient-to-b from-slate-200/14 via-slate-300/10 to-transparent blur-xl" />
      )}

      {/* Yağmur çizgileri */}
      {(kind === 'rain' || kind === 'drizzle' || kind === 'storm') && (
        <div className="absolute inset-0">
          {RAIN_STREAKS.slice(0, kind === 'drizzle' ? 10 : 18).map((s, idx) => (
            <span
              key={idx}
              className="mw-rain-streak absolute -top-6 w-[1.5px] rounded-full bg-gradient-to-b from-sky-200/0 via-sky-200/55 to-sky-300/80"
              style={{
                left: s.left,
                height: `${kind === 'drizzle' ? s.height * 0.6 : s.height}px`,
                animationDuration: s.duration,
                animationDelay: s.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* Fırtına parıltısı */}
      {kind === 'storm' && (
        <div className="mw-storm-flash absolute inset-0 bg-sky-100" />
      )}

      {/* Kar taneleri */}
      {kind === 'snow' && (
        <div className="absolute inset-0">
          {SNOW_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="mw-snow-particle absolute -top-4 rounded-full bg-white/75 shadow-[0_0_6px_rgba(255,255,255,0.65)]"
              style={{
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDuration: p.duration,
                animationDelay: p.delay,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
