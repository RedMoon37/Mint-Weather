export interface MoonPhaseInfo {
  /** 0 = New Moon, 0.25 = First Quarter, 0.5 = Full Moon, 0.75 = Last Quarter */
  phase: number;
  /** 0..100 percent illuminated */
  illumination: number;
  /** Days since last New Moon (0..29.53) */
  ageDays: number;
  /** True when growing toward full moon */
  isWaxing: boolean;
  /** Rotation angle (degrees) based on observer latitude */
  tiltDeg: number;
  /** True if observer is in Northern Hemisphere */
  isNorthernHemisphere: boolean;
  nameTr: string;
  nameEn: string;
}

export interface CelestialArcState {
  isDaytime: boolean;
  /** 0 at sunrise, 0.5 at solar noon, 1 at sunset */
  sunProgress: number;
  /** 0 at sunset, 0.5 at midnight, 1 at sunrise */
  moonProgress: number;
  /** Horizontal percent (0..100) */
  xPct: number;
  /** Vertical percent from top (smaller = higher in sky) */
  yPct: number;
  /** Altitude ratio (0 at horizon, 1 at zenith) */
  altitude: number;
  /** Warm horizon factor (1 at sunrise/sunset, 0 at noon) */
  horizonFactor: number;
}

const SYNODIC_MONTH = 29.530588853;
const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0); // 2000-01-06 18:14 UTC

export function getMoonPhase(date: Date, latitude = 41): MoonPhaseInfo {
  const daysSince = (date.getTime() - KNOWN_NEW_MOON_MS) / 86400000;
  let phase = (daysSince % SYNODIC_MONTH) / SYNODIC_MONTH;
  if (phase < 0) phase += 1;

  const illumination = Math.round(((1 - Math.cos(phase * 2 * Math.PI)) / 2) * 100);
  const ageDays = Number((phase * SYNODIC_MONTH).toFixed(1));
  const isWaxing = phase < 0.5;
  const isNorthernHemisphere = latitude >= 0;

  // Enleme göre ayın görünür eğim açısı (ekvatorda yatay, kutuplarda dikey)
  const absLat = Math.min(85, Math.abs(latitude));
  const baseTilt = ((90 - absLat) / 90) * 32;
  const tiltDeg = isNorthernHemisphere
    ? isWaxing
      ? -baseTilt
      : baseTilt
    : 180 + (isWaxing ? baseTilt : -baseTilt);

  let nameTr = 'Dolunay';
  let nameEn = 'Full Moon';
  if (phase < 0.035 || phase > 0.965) {
    nameTr = 'Yeni Ay';
    nameEn = 'New Moon';
  } else if (phase < 0.215) {
    nameTr = 'Hilal (Büyüyen)';
    nameEn = 'Waxing Crescent';
  } else if (phase < 0.285) {
    nameTr = 'İlk Dördün';
    nameEn = 'First Quarter';
  } else if (phase < 0.465) {
    nameTr = 'Şişkin Ay (Büyüyen)';
    nameEn = 'Waxing Gibbous';
  } else if (phase < 0.535) {
    nameTr = 'Dolunay';
    nameEn = 'Full Moon';
  } else if (phase < 0.715) {
    nameTr = 'Şişkin Ay (Küçülen)';
    nameEn = 'Waning Gibbous';
  } else if (phase < 0.785) {
    nameTr = 'Son Dördün';
    nameEn = 'Last Quarter';
  } else {
    nameTr = 'Hilal (Küçülen)';
    nameEn = 'Waning Crescent';
  }

  return {
    phase,
    illumination,
    ageDays,
    isWaxing,
    tiltDeg,
    isNorthernHemisphere,
    nameTr,
    nameEn,
  };
}

function parseMinutes(hhmm: string, fallback: number): number {
  const match = hhmm.match(/(\d{1,2}):(\d{2})/);
  if (!match) return fallback;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function getCelestialArcState(
  currentMinutes: number,
  sunriseStr: string,
  sunsetStr: string
): CelestialArcState {
  const norm = ((currentMinutes % 1440) + 1440) % 1440;
  const sunrise = parseMinutes(sunriseStr, 435); // 07:15
  const sunset = parseMinutes(sunsetStr, 1085); // 18:05
  const dayLength = Math.max(180, sunset - sunrise);
  const nightLength = 1440 - dayLength;

  if (norm >= sunrise && norm <= sunset) {
    const p = (norm - sunrise) / dayLength; // 0..1
    const altitude = Math.sin(p * Math.PI);
    const xPct = 8 + p * 84;
    const yPct = 76 - altitude * 58;
    return {
      isDaytime: true,
      sunProgress: p,
      moonProgress: 0,
      xPct,
      yPct,
      altitude,
      horizonFactor: Math.max(0, 1 - altitude * 1.8),
    };
  }

  const nightElapsed = norm > sunset ? norm - sunset : 1440 - sunset + norm;
  const mp = Math.min(1, Math.max(0, nightElapsed / nightLength));
  const altitude = Math.sin(mp * Math.PI);
  const xPct = 8 + mp * 84;
  const yPct = 74 - altitude * 56;

  return {
    isDaytime: false,
    sunProgress: 0,
    moonProgress: mp,
    xPct,
    yPct,
    altitude,
    horizonFactor: Math.max(0, 1 - altitude * 1.8),
  };
}

export function formatMinutesHHMM(totalMinutes: number): string {
  const norm = Math.round(((totalMinutes % 1440) + 1440) % 1440);
  const hh = Math.floor(norm / 60);
  const mm = norm % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
