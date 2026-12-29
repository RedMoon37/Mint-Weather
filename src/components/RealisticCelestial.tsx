import { useId } from 'react';
import moonPhoto from '../assets/images/realistic_full_moon_1798485952290.jpg';
import sunPhoto from '../assets/images/sun.png';
import type { CelestialArcState, MoonPhaseInfo } from '../utils/astronomy';

export const REALISTIC_MOON_IMAGE_URL = moonPhoto;

interface RealisticMoonProps {
  phaseInfo: MoonPhaseInfo;
  size?: number;
  className?: string;
}

/**
 * Gerçek teleskop fotoğrafı üzerine astronomik faz terminatör gölgesi,
 * yumuşak Dünya yansıması (earthshine) ve yarımküre açısı uygulayan Ay bileşeni.
 */
export function RealisticMoon({
  phaseInfo,
  size = 84,
  className = '',
}: RealisticMoonProps) {
  const uid = useId().replace(/:/g, '');
  const discClipId = `moon-disc-${uid}`;
  const shadowClipId = `moon-shadow-${uid}`;
  const glowGradId = `moon-glow-${uid}`;
  const featherId = `moon-feather-${uid}`;

  const r = 44;
  const cx = 50;
  const cy = 50;

  // phase: 0 = Yeni Ay, 0.25 = İlk Dördün, 0.5 = Dolunay, 0.75 = Son Dördün
  const p = ((phaseInfo.phase % 1) + 1) % 1;
  const cosPhase = Math.cos(p * 2 * Math.PI); // +1 yeni, 0 dördün, -1 dolunay
  const rx = Math.abs(cosPhase) * r;
  const isWaxing = p <= 0.5;
  // Kuzey yarımkürede büyüyen ay sağdan, Güneyde soldan aydınlanır
  const litRight = phaseInfo.isNorthernHemisphere ? isWaxing : !isWaxing;

  // Gölgede kalan tarafın eliptik yolu
  const darkOuterSweep = litRight ? 0 : 1;
  const darkInnerSweep =
    cosPhase > 0
      ? litRight
        ? 1
        : 0 // Hilal (geniş gölge)
      : litRight
        ? 0
        : 1; // Şişkin (dar gölge)

  const shadowPath =
    p > 0.485 && p < 0.515
      ? ''
      : p < 0.015 || p > 0.985
        ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`
        : `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${darkOuterSweep} ${cx} ${cy + r} A ${rx.toFixed(
            2
          )} ${r} 0 0 ${darkInnerSweep} ${cx} ${cy - r} Z`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`overflow-visible shrink-0 ${className}`}
      role="img"
      aria-label={`${phaseInfo.nameTr} · %${phaseInfo.illumination}`}
    >
      <defs>
        <radialGradient id={glowGradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(214,226,246,0.45)" />
          <stop offset="56%" stopColor="rgba(148,174,218,0.16)" />
          <stop offset="100%" stopColor="rgba(148,174,218,0)" />
        </radialGradient>

        <clipPath id={discClipId}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>

        <filter id={featherId} x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="2.1" />
        </filter>

        {shadowPath && (
          <clipPath id={shadowClipId}>
            <circle cx={cx} cy={cy} r={r} />
          </clipPath>
        )}
      </defs>

      {/* Yumuşak atmosferik ay halesi */}
      <circle
        cx={cx}
        cy={cy}
        r={50}
        fill={`url(#${glowGradId})`}
        opacity={0.28 + (phaseInfo.illumination / 100) * 0.72}
      />

      <g transform={`rotate(${phaseInfo.tiltDeg.toFixed(1)} ${cx} ${cy})`}>
        {/* Gerçek teleskop Ay fotoğrafı (siyah kenarlar kırpılır) */}
        <g clipPath={`url(#${discClipId})`}>
          <image
            href={moonPhoto}
            x={-2}
            y={-2}
            width={104}
            height={104}
            preserveAspectRatio="xMidYMid slice"
          />

          {/* Yumuşak terminatör gölge maskesi (karanlık yüzde hafif Earthshine bırakır) */}
          {shadowPath && (
            <g clipPath={`url(#${shadowClipId})`}>
              <path
                d={shadowPath}
                fill="rgba(7, 11, 20, 0.90)"
                filter={`url(#${featherId})`}
              />
              {/* Hafif mavi-gri Dünya yansıması */}
              <path d={shadowPath} fill="rgba(56, 82, 128, 0.14)" />
            </g>
          )}
        </g>

        {/* Çok ince doğal kenar çizgisi */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="rgba(220, 232, 250, 0.22)"
          strokeWidth="0.6"
        />
      </g>
    </svg>
  );
}

export const REALISTIC_SUN_IMAGE_URL = sunPhoto;

interface RealisticSunProps {
  horizonFactor: number;
  size?: number;
  animated?: boolean;
}

export function RealisticSun({
  horizonFactor,
  size = 116,
  animated = true,
}: RealisticSunProps) {
  const glowColor =
    horizonFactor > 0.45
      ? 'rgba(255, 138, 42, 0.58)'
      : 'rgba(255, 224, 128, 0.46)';
  const filterCss =
    horizonFactor > 0.45
      ? 'saturate(1.38) hue-rotate(-14deg) brightness(1.06)'
      : 'saturate(1.12) brightness(1.12)';

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label="Güneş"
    >
      <div
        className={`pointer-events-none absolute inset-[-18%] rounded-full ${
          animated ? 'mw-pulse-glow' : ''
        }`}
        style={{
          background: `radial-gradient(circle, ${glowColor} 0%, rgba(255,190,90,0.16) 44%, rgba(255,160,60,0) 72%)`,
        }}
      />
      <img
        src={sunPhoto}
        alt=""
        draggable={false}
        className="relative h-full w-full select-none object-contain"
        style={{ filter: filterCss }}
      />
    </div>
  );
}

interface CelestialSkyOverlayProps {
  arc: CelestialArcState;
  moonPhase: MoonPhaseInfo;
  enabled: boolean;
  paused: boolean;
  moonSize?: number;
}

export function CelestialSkyOverlay({
  arc,
  moonPhase,
  enabled,
  paused,
  moonSize = 132,
}: CelestialSkyOverlayProps) {
  if (!enabled) return null;

  const clampedMoon = Math.max(64, Math.min(220, moonSize));
  const clampedSun = Math.round(clampedMoon * 0.92);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full opacity-20"
      >
        <path
          d="M 8 76 Q 50 -36 92 76"
          fill="none"
          stroke={arc.isDaytime ? '#fde68a' : '#cbd5e1'}
          strokeWidth="0.25"
          strokeDasharray="1.4 1.8"
        />
      </svg>

      {!arc.isDaytime &&
        [
          { x: '9%', y: '12%', d: '0s', s: 2 },
          { x: '22%', y: '24%', d: '0.7s', s: 1.4 },
          { x: '35%', y: '9%', d: '1.3s', s: 2 },
          { x: '49%', y: '18%', d: '0.9s', s: 1.2 },
          { x: '61%', y: '11%', d: '0.4s', s: 1.6 },
          { x: '74%', y: '16%', d: '1.8s', s: 2.1 },
          { x: '87%', y: '22%', d: '1.0s', s: 1.5 },
          { x: '16%', y: '34%', d: '1.5s', s: 1.2 },
          { x: '80%', y: '32%', d: '0.2s', s: 1.3 },
        ].map((st, i) => (
          <span
            key={i}
            className={`${paused ? '' : 'mw-star'} absolute rounded-full bg-indigo-100/80`}
            style={{
              left: st.x,
              top: st.y,
              width: `${st.s}px`,
              height: `${st.s}px`,
              animationDelay: st.d,
            }}
          />
        ))}

      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ease-out"
        style={{
          left: `${arc.xPct.toFixed(2)}%`,
          top: `${arc.yPct.toFixed(2)}%`,
        }}
      >
        {arc.isDaytime ? (
          <RealisticSun
            horizonFactor={arc.horizonFactor}
            size={clampedSun}
            animated={!paused}
          />
        ) : (
          <RealisticMoon phaseInfo={moonPhase} size={clampedMoon} />
        )}
      </div>
    </div>
  );
}
