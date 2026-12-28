import type {
  AirQualityData,
  CityOption,
  LocationProviderId,
  ProviderReading,
  RadarProvider,
  TempUnit,
  WeatherAlert,
  WeatherConditionOverride,
  WeatherData,
  WeatherProviderId,
  WindUnit,
} from '../types/applet';

const WEATHER_CACHE_PREFIX = 'mintweather_cache_v3_';

export function getWeatherDescription(code: number, lang: 'tr' | 'en' = 'tr'): string {
  const tr: Record<number, string> = {
    0: 'Açık',
    1: 'Çoğunlukla açık',
    2: 'Parçalı bulutlu',
    3: 'Kapalı',
    45: 'Sisli',
    48: 'Kırağılı sis',
    51: 'Hafif çisenti',
    53: 'Çisenti',
    55: 'Yoğun çisenti',
    56: 'Dondurucu çisenti',
    57: 'Yoğun dondurucu çisenti',
    61: 'Hafif yağmur',
    63: 'Yağmurlu',
    65: 'Şiddetli yağmur',
    66: 'Dondurucu yağmur',
    67: 'Şiddetli dondurucu yağmur',
    71: 'Hafif kar',
    73: 'Kar yağışlı',
    75: 'Yoğun kar',
    77: 'Kar taneleri',
    80: 'Hafif sağanak',
    81: 'Sağanak yağış',
    82: 'Şiddetli sağanak',
    85: 'Kar sağanağı',
    86: 'Yoğun kar sağanağı',
    95: 'Fırtına',
    96: 'Dolulu fırtına',
    99: 'Şiddetli fırtına',
  };

  const en: Record<number, string> = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Rime fog',
    51: 'Light drizzle',
    53: 'Drizzle',
    55: 'Dense drizzle',
    56: 'Freezing drizzle',
    57: 'Dense freezing drizzle',
    61: 'Slight rain',
    63: 'Rain',
    65: 'Heavy rain',
    66: 'Freezing rain',
    67: 'Heavy freezing rain',
    71: 'Slight snow',
    73: 'Snowfall',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Rain showers',
    81: 'Moderate showers',
    82: 'Violent showers',
    85: 'Snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Hailstorm',
    99: 'Severe hailstorm',
  };

  const map = lang === 'tr' ? tr : en;
  return map[code] ?? (lang === 'tr' ? 'Bilinmiyor' : 'Unknown');
}

export function formatTemp(tempC: number, unit: TempUnit, withUnit = true): string {
  const val = unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
  return withUnit ? `${val}°${unit}` : `${val}°`;
}

export function formatWind(windKmh: number, unit: WindUnit): string {
  if (unit === 'ms') return `${(windKmh / 3.6).toFixed(1)} m/s`;
  if (unit === 'mph') return `${Math.round(windKmh * 0.621371)} mph`;
  return `${Math.round(windKmh)} km/s`;
}

export function getCompassLabel(deg: number, lang: 'tr' | 'en' = 'tr'): string {
  const dirsTr = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
  const dirsEn = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const normalized = ((deg % 360) + 360) % 360;
  const idx = Math.round(normalized / 45) % 8;
  return lang === 'tr' ? dirsTr[idx] : dirsEn[idx];
}

export function getAqiMeta(aqi: number, lang: 'tr' | 'en' = 'tr'): { label: string; color: string } {
  if (aqi <= 20) return { label: lang === 'tr' ? 'Çok iyi' : 'Good', color: '#4ade80' };
  if (aqi <= 40) return { label: lang === 'tr' ? 'İyi' : 'Fair', color: '#a3e635' };
  if (aqi <= 60) return { label: lang === 'tr' ? 'Orta' : 'Moderate', color: '#facc15' };
  if (aqi <= 80) return { label: lang === 'tr' ? 'Kötü' : 'Poor', color: '#fb923c' };
  return { label: lang === 'tr' ? 'Çok kötü' : 'Very poor', color: '#f87171' };
}

export function getUvMeta(uv: number, lang: 'tr' | 'en' = 'tr'): { label: string; color: string } {
  if (uv < 3) return { label: lang === 'tr' ? 'Düşük' : 'Low', color: '#4ade80' };
  if (uv < 6) return { label: lang === 'tr' ? 'Orta' : 'Moderate', color: '#facc15' };
  if (uv < 8) return { label: lang === 'tr' ? 'Yüksek' : 'High', color: '#fb923c' };
  return { label: lang === 'tr' ? 'Çok yüksek' : 'Very high', color: '#f87171' };
}

export function getRadarUrl(city: CityOption, provider: RadarProvider): string {
  const lat = city.latitude.toFixed(3);
  const lon = city.longitude.toFixed(3);
  if (provider === 'rainviewer') {
    return `https://www.rainviewer.com/map.html?loc=${lat},${lon},9&oFa=0&oC=0&oU=0&oCS=1&oF=0&oAP=1&c=3&o=83&lm=1&layer=radar&sm=1&sn=1`;
  }
  return `https://www.windy.com/${lat}/${lon}?rain,${lat},${lon},9`;
}

export function formatShortTime(isoOrHHMM: string, format: '24h' | '12h'): string {
  const match = isoOrHHMM.match(/(\d{2}):(\d{2})/);
  if (!match) return isoOrHHMM;
  const hour = Number(match[1]);
  const minute = match[2];
  if (format === '24h') return `${String(hour).padStart(2, '0')}:${minute}`;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 || 12;
  return `${h12}:${minute} ${suffix}`;
}

export function buildWeatherAlerts(
  weather: Pick<WeatherData, 'tempC' | 'weatherCode' | 'windKmh' | 'uvIndex' | 'airQuality' | 'hourly'>,
  lang: 'tr' | 'en' = 'tr'
): WeatherAlert[] {
  const alerts: WeatherAlert[] = [];

  if (weather.weatherCode >= 95) {
    alerts.push({
      id: 'storm',
      severity: 'critical',
      title: lang === 'tr' ? 'Gök Gürültülü Fırtına Uyarısı' : 'Thunderstorm Warning',
      detail:
        lang === 'tr'
          ? 'Açık alanda dikkatli olun; ani sağanak ve rüzgar bekleniyor.'
          : 'Expect sudden heavy rain and gusts.',
    });
  } else if ([65, 67, 82].includes(weather.weatherCode)) {
    alerts.push({
      id: 'heavy-rain',
      severity: 'warning',
      title: lang === 'tr' ? 'Şiddetli Yağış' : 'Heavy Rain Alert',
      detail:
        lang === 'tr'
          ? 'Görüş mesafesi düşebilir, su birikintilerine dikkat.'
          : 'Low visibility and possible flooding.',
    });
  } else if ([75, 86].includes(weather.weatherCode)) {
    alerts.push({
      id: 'heavy-snow',
      severity: 'warning',
      title: lang === 'tr' ? 'Yoğun Kar Yağışı' : 'Heavy Snow Alert',
      detail:
        lang === 'tr'
          ? 'Buzlanma ve ulaşım aksaklıklarına karşı tedbir alın.'
          : 'Watch for icy roads and delays.',
    });
  }

  if (weather.tempC <= 1) {
    alerts.push({
      id: 'frost',
      severity: 'warning',
      title: lang === 'tr' ? 'Don ve Buzlanma Riski' : 'Frost Risk',
      detail:
        lang === 'tr'
          ? `Sıcaklık ${Math.round(weather.tempC)}°C civarında.`
          : `Temperature near ${Math.round(weather.tempC)}°C.`,
    });
  } else if (weather.tempC >= 35) {
    alerts.push({
      id: 'heat',
      severity: 'critical',
      title: lang === 'tr' ? 'Aşırı Sıcak Uyarısı' : 'Extreme Heat Warning',
      detail:
        lang === 'tr'
          ? 'Öğle saatlerinde doğrudan güneşten kaçının.'
          : 'Avoid direct sun at midday.',
    });
  }

  if (weather.windKmh >= 45) {
    alerts.push({
      id: 'wind',
      severity: 'warning',
      title: lang === 'tr' ? 'Kuvvetli Rüzgar' : 'Strong Wind Advisory',
      detail: `${Math.round(weather.windKmh)} km/s`,
    });
  }

  if (weather.airQuality && weather.airQuality.europeanAqi >= 65) {
    alerts.push({
      id: 'aqi',
      severity: 'info',
      title: lang === 'tr' ? 'Düşük Hava Kalitesi' : 'Poor Air Quality',
      detail: `AQI ${weather.airQuality.europeanAqi} · PM2.5 ${weather.airQuality.pm25.toFixed(0)} µg/m³`,
    });
  }

  return alerts.slice(0, 2);
}

function mapMetNoSymbolToWmo(symbolCode: string): number {
  const s = symbolCode.toLowerCase();
  if (s.includes('thunder')) return 95;
  if (s.includes('heavysnow') || s.includes('snowshowers_heavy')) return 75;
  if (s.includes('snow') || s.includes('sleet')) return 73;
  if (s.includes('heavyrain')) return 65;
  if (s.includes('rainshowers') || s.includes('rain')) return 63;
  if (s.includes('drizzle')) return 53;
  if (s.includes('fog')) return 45;
  if (s.includes('cloudy')) return 3;
  if (s.includes('partlycloudy') || s.includes('fair')) return 2;
  if (s.includes('clearsky')) return 0;
  return 2;
}

function mapWttrCodeToWmo(codeStr: string): number {
  const c = Number(codeStr);
  if (c === 113) return 0;
  if (c === 116) return 2;
  if (c === 119 || c === 122) return 3;
  if (c === 143 || c === 248 || c === 260) return 45;
  if ([176, 263, 266, 281, 284].includes(c)) return 51;
  if ([293, 296, 299, 302, 353, 356].includes(c)) return 63;
  if ([305, 308, 359].includes(c)) return 65;
  if ([179, 227, 230, 323, 326, 329, 332, 368, 371].includes(c)) return 73;
  if ([335, 338].includes(c)) return 75;
  if ([200, 386, 389, 392, 395].includes(c)) return 95;
  return 2;
}

const DAY_NAMES_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const DAY_NAMES_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

async function fetchJsonWithTimeout(url: string, timeoutMs = 6500): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

// === ÇEVRİMDIŞI ÖNBELLEK ===
function cacheKeyForCity(city: CityOption): string {
  return `${WEATHER_CACHE_PREFIX}${city.latitude.toFixed(2)}_${city.longitude.toFixed(2)}`;
}

function saveWeatherCache(city: CityOption, data: WeatherData): void {
  try {
    window.localStorage.setItem(cacheKeyForCity(city), JSON.stringify(data));
  } catch {
    // Sessizce geç
  }
}

export function loadWeatherCache(city: CityOption): WeatherData | null {
  try {
    const raw = window.localStorage.getItem(cacheKeyForCity(city));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WeatherData;
    return {
      ...parsed,
      updatedAt: new Date(parsed.updatedAt),
      providersUsed: (parsed.providersUsed || []).map((p) => ({
        ...p,
        fetchedAt: new Date(p.fetchedAt),
      })),
      fromCache: true,
    };
  } catch {
    return null;
  }
}

// === MAHALLE / SOKAK HASSASİYETLİ TERS GEOCODING ===
export async function reverseGeocodeDetailed(
  lat: number,
  lon: number,
  sourceHint = 'Harita'
): Promise<CityOption> {
  const cleanLat = Number(lat.toFixed(5));
  const cleanLon = Number(lon.toFixed(5));

  // 1) OpenStreetMap Nominatim (sokak, mahalle, ilçe desteği)
  try {
    const nom = (await fetchJsonWithTimeout(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${cleanLat}&lon=${cleanLon}&zoom=18&addressdetails=1&accept-language=tr`,
      5500
    )) as {
      address?: {
        road?: string;
        pedestrian?: string;
        street?: string;
        neighbourhood?: string;
        quarter?: string;
        suburb?: string;
        city_district?: string;
        town?: string;
        county?: string;
        city?: string;
        province?: string;
        state?: string;
        country?: string;
      };
    };
    const a = nom.address || {};
    const street = a.road || a.pedestrian || a.street;
    const neighborhood = a.neighbourhood || a.quarter || a.suburb;
    const district = a.city_district || a.town || a.county;
    const cityName = a.city || a.province || a.state || district || neighborhood || street;

    if (cityName) {
      return {
        id: `pin-${cleanLat.toFixed(4)}-${cleanLon.toFixed(4)}`,
        name: cityName,
        street,
        neighborhood,
        district,
        admin1: a.province || a.state || district,
        country: a.country || '',
        latitude: cleanLat,
        longitude: cleanLon,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'auto',
        source: `${sourceHint} · Nominatim`,
      };
    }
  } catch {
    // Yedeğe geç
  }

  // 2) BigDataCloud ücretsiz ters geocode
  try {
    const bdc = (await fetchJsonWithTimeout(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${cleanLat}&longitude=${cleanLon}&localityLanguage=tr`,
      5000
    )) as {
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
    };
    const name = bdc.city || bdc.principalSubdivision || bdc.locality;
    if (name) {
      return {
        id: `pin-${cleanLat.toFixed(4)}-${cleanLon.toFixed(4)}`,
        name,
        neighborhood: bdc.locality !== name ? bdc.locality : undefined,
        admin1: bdc.principalSubdivision,
        country: bdc.countryName || '',
        latitude: cleanLat,
        longitude: cleanLon,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'auto',
        source: `${sourceHint} · BigDataCloud`,
      };
    }
  } catch {
    // Son çare koordinat
  }

  return {
    id: `pin-${cleanLat.toFixed(4)}-${cleanLon.toFixed(4)}`,
    name: `${cleanLat.toFixed(3)}, ${cleanLon.toFixed(3)}`,
    country: '',
    latitude: cleanLat,
    longitude: cleanLon,
    timezone: 'auto',
    source: sourceHint,
  };
}

async function detectViaBrowserGps(): Promise<CityOption> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Tarayıcı konum desteği yok.');
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 7500,
      maximumAge: 60000,
    });
  });

  return reverseGeocodeDetailed(
    position.coords.latitude,
    position.coords.longitude,
    'GPS'
  );
}

async function detectViaIpWho(): Promise<CityOption> {
  const data = (await fetchJsonWithTimeout('https://ipwho.is/', 5000)) as {
    success?: boolean;
    city?: string;
    region?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
    timezone?: { id?: string };
  };
  if (data.success === false || typeof data.latitude !== 'number' || typeof data.longitude !== 'number') {
    throw new Error('ipwho.is yanıt vermedi.');
  }
  const base = await reverseGeocodeDetailed(data.latitude, data.longitude, 'ipwho.is');
  return {
    ...base,
    timezone: data.timezone?.id || base.timezone,
    name: base.name || data.city || data.region || 'Konum',
    country: base.country || data.country || '',
  };
}

async function detectViaGeoJs(): Promise<CityOption> {
  const data = (await fetchJsonWithTimeout('https://get.geojs.io/v1/ip/geo.json', 5000)) as {
    city?: string;
    region?: string;
    country?: string;
    latitude?: string;
    longitude?: string;
    timezone?: string;
  };
  const lat = Number(data.latitude);
  const lon = Number(data.longitude);
  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    throw new Error('GeoJS yanıt vermedi.');
  }
  const base = await reverseGeocodeDetailed(lat, lon, 'GeoJS');
  return {
    ...base,
    timezone: data.timezone || base.timezone,
    name: base.name || data.city || data.region || 'Konum',
    country: base.country || data.country || '',
  };
}

export async function detectCurrentLocation(
  provider: LocationProviderId = 'auto-chain'
): Promise<CityOption> {
  if (provider === 'browser-gps') return detectViaBrowserGps();
  if (provider === 'ipwho') return detectViaIpWho();
  if (provider === 'geojs') return detectViaGeoJs();

  for (const fn of [detectViaIpWho, detectViaGeoJs]) {
    try {
      return await fn();
    } catch {
      // Sonraki sağlayıcı
    }
  }
  throw new Error('Konum servislerinden yanıt alınamadı.');
}

export async function searchCities(query: string): Promise<CityOption[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const [openMeteoRes, nominatimRes] = await Promise.allSettled([
    fetchJsonWithTimeout(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        trimmed
      )}&count=5&language=tr&format=json`,
      5000
    ),
    fetchJsonWithTimeout(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        trimmed
      )}&format=jsonv2&addressdetails=1&limit=6&accept-language=tr`,
      5000
    ),
  ]);

  const combined: CityOption[] = [];

  if (nominatimRes.status === 'fulfilled') {
    const list = nominatimRes.value as Array<{
      place_id: number;
      name?: string;
      lat: string;
      lon: string;
      address?: {
        road?: string;
        neighbourhood?: string;
        quarter?: string;
        suburb?: string;
        city_district?: string;
        town?: string;
        city?: string;
        province?: string;
        state?: string;
        country?: string;
      };
    }>;
    for (const item of list || []) {
      const a = item.address || {};
      const lat = Number(Number(item.lat).toFixed(5));
      const lon = Number(Number(item.lon).toFixed(5));
      const name = a.city || a.province || a.state || a.town || item.name || 'Konum';
      combined.push({
        id: `osm-${item.place_id}`,
        name,
        street: a.road,
        neighborhood: a.neighbourhood || a.quarter || a.suburb,
        district: a.city_district || a.town,
        admin1: a.province || a.state,
        country: a.country || '',
        latitude: lat,
        longitude: lon,
        timezone: 'auto',
        source: 'OSM Nominatim',
      });
    }
  }

  if (openMeteoRes.status === 'fulfilled') {
    const data = openMeteoRes.value as {
      results?: Array<{
        id: number;
        name: string;
        admin1?: string;
        country?: string;
        latitude: number;
        longitude: number;
        timezone?: string;
      }>;
    };
    for (const item of data.results || []) {
      const lat = Number(item.latitude.toFixed(4));
      const lon = Number(item.longitude.toFixed(4));
      const dup = combined.some(
        (c) => Math.abs(c.latitude - lat) < 0.08 && Math.abs(c.longitude - lon) < 0.08
      );
      if (!dup) {
        combined.push({
          id: `om-${item.id}`,
          name: item.name,
          admin1: item.admin1,
          country: item.country || '',
          latitude: lat,
          longitude: lon,
          timezone: item.timezone || 'auto',
          source: 'Open-Meteo Geo',
        });
      }
    }
  }

  return combined.slice(0, 8);
}

// === HAVA DURUMU + HAVA KALİTESİ SAĞLAYICILARI ===

interface OpenMeteoBundle {
  reading: ProviderReading;
  isDay: boolean;
  uvIndex: number;
  sunrise: string;
  sunset: string;
  hourly: WeatherData['hourly'];
  daily: WeatherData['daily'];
}

async function fetchOpenMeteo(
  city: CityOption,
  lang: 'tr' | 'en'
): Promise<OpenMeteoBundle> {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m',
    hourly: 'temperature_2m,weather_code,precipitation_probability,is_day,uv_index',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max',
    timezone: city.timezone || 'auto',
    forecast_days: '7',
  });

  const data = (await fetchJsonWithTimeout(
    `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
    6500
  )) as {
    current: {
      time: string;
      temperature_2m: number;
      relative_humidity_2m: number;
      apparent_temperature: number;
      is_day: number;
      weather_code: number;
      surface_pressure: number;
      wind_speed_10m: number;
      wind_direction_10m?: number;
    };
    hourly: {
      time: string[];
      temperature_2m: number[];
      weather_code: number[];
      precipitation_probability?: number[];
      is_day?: number[];
      uv_index?: number[];
    };
    daily: {
      time: string[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      weather_code: number[];
      sunrise?: string[];
      sunset?: string[];
      precipitation_probability_max?: number[];
      uv_index_max?: number[];
    };
  };

  const current = data.current;
  const startIdx = Math.max(
    0,
    data.hourly.time.findIndex((t) => t >= current.time)
  );

  const hourly = data.hourly.time.slice(startIdx, startIdx + 12).map((t, i) => ({
    time: t.slice(11, 16),
    tempC: data.hourly.temperature_2m[startIdx + i],
    weatherCode: data.hourly.weather_code[startIdx + i],
    precipitationProb: data.hourly.precipitation_probability?.[startIdx + i] ?? 0,
    isDay: data.hourly.is_day?.[startIdx + i] === 1,
  }));

  const dayNames = lang === 'tr' ? DAY_NAMES_TR : DAY_NAMES_EN;
  const daily = data.daily.time.map((dateStr, i) => {
    const [year, month, day] = dateStr.split('-').map(Number);
    const dt = new Date(year, month - 1, day);
    return {
      date: dateStr,
      dayName: i === 0 ? (lang === 'tr' ? 'Bugün' : 'Today') : dayNames[dt.getDay()],
      tempMaxC: data.daily.temperature_2m_max[i],
      tempMinC: data.daily.temperature_2m_min[i],
      weatherCode: data.daily.weather_code[i],
      precipitationProb: data.daily.precipitation_probability_max?.[i] ?? 0,
      uvMax: data.daily.uv_index_max?.[i],
    };
  });

  const uvNow = data.hourly.uv_index?.[startIdx] ?? data.daily.uv_index_max?.[0] ?? 0;

  return {
    reading: {
      provider: 'open-meteo',
      label: 'Open-Meteo',
      tempC: current.temperature_2m,
      feelsLikeC: current.apparent_temperature,
      humidity: Math.round(current.relative_humidity_2m),
      windKmh: current.wind_speed_10m,
      windDirDeg: current.wind_direction_10m ?? 0,
      pressureHpa: Math.round(current.surface_pressure),
      weatherCode: current.weather_code,
      fetchedAt: new Date(),
    },
    isDay: current.is_day === 1,
    uvIndex: Number((uvNow ?? 0).toFixed(1)),
    sunrise: (data.daily.sunrise?.[0] || '07:15').slice(11, 16),
    sunset: (data.daily.sunset?.[0] || '18:05').slice(11, 16),
    hourly,
    daily,
  };
}

async function fetchAirQuality(city: CityOption): Promise<AirQualityData | undefined> {
  try {
    const data = (await fetchJsonWithTimeout(
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${city.latitude}&longitude=${city.longitude}&current=european_aqi,pm2_5,pm10`,
      5000
    )) as {
      current?: {
        european_aqi?: number;
        pm2_5?: number;
        pm10?: number;
      };
    };
    if (!data.current || typeof data.current.european_aqi !== 'number') return undefined;
    return {
      europeanAqi: Math.round(data.current.european_aqi),
      pm25: Number((data.current.pm2_5 ?? 0).toFixed(1)),
      pm10: Number((data.current.pm10 ?? 0).toFixed(1)),
    };
  } catch {
    return undefined;
  }
}

async function fetchMetNo(city: CityOption): Promise<ProviderReading> {
  const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${city.latitude.toFixed(
    4
  )}&lon=${city.longitude.toFixed(4)}`;
  const data = (await fetchJsonWithTimeout(url, 6500)) as {
    properties?: {
      timeseries?: Array<{
        data?: {
          instant?: {
            details?: {
              air_temperature?: number;
              relative_humidity?: number;
              wind_speed?: number;
              wind_from_direction?: number;
              air_pressure_at_sea_level?: number;
            };
          };
          next_1_hours?: { summary?: { symbol_code?: string } };
          next_6_hours?: { summary?: { symbol_code?: string } };
        };
      }>;
    };
  };

  const first = data.properties?.timeseries?.[0]?.data;
  const details = first?.instant?.details;
  if (!details || typeof details.air_temperature !== 'number') {
    throw new Error('MET Norway verisi geçersiz.');
  }

  const symbol =
    first?.next_1_hours?.summary?.symbol_code ||
    first?.next_6_hours?.summary?.symbol_code ||
    'partlycloudy_day';

  return {
    provider: 'met-no',
    label: 'MET Norway',
    tempC: details.air_temperature,
    humidity: Math.round(details.relative_humidity ?? 60),
    windKmh: Number(((details.wind_speed ?? 0) * 3.6).toFixed(1)),
    windDirDeg: details.wind_from_direction,
    pressureHpa: details.air_pressure_at_sea_level
      ? Math.round(details.air_pressure_at_sea_level)
      : undefined,
    weatherCode: mapMetNoSymbolToWmo(symbol),
    fetchedAt: new Date(),
  };
}

async function fetchWttr(city: CityOption): Promise<ProviderReading> {
  const url = `https://wttr.in/${city.latitude.toFixed(3)},${city.longitude.toFixed(3)}?format=j1`;
  const data = (await fetchJsonWithTimeout(url, 6500)) as {
    current_condition?: Array<{
      temp_C?: string;
      FeelsLikeC?: string;
      humidity?: string;
      windspeedKmph?: string;
      winddirDegree?: string;
      pressure?: string;
      weatherCode?: string;
    }>;
  };
  const cur = data.current_condition?.[0];
  if (!cur || !cur.temp_C) {
    throw new Error('wttr.in verisi geçersiz.');
  }

  return {
    provider: 'wttr',
    label: 'wttr.in',
    tempC: Number(cur.temp_C),
    feelsLikeC: cur.FeelsLikeC ? Number(cur.FeelsLikeC) : undefined,
    humidity: Math.round(Number(cur.humidity ?? 60)),
    windKmh: Number(cur.windspeedKmph ?? 0),
    windDirDeg: cur.winddirDegree ? Number(cur.winddirDegree) : undefined,
    pressureHpa: cur.pressure ? Math.round(Number(cur.pressure)) : undefined,
    weatherCode: mapWttrCodeToWmo(cur.weatherCode || '116'),
    fetchedAt: new Date(),
  };
}

function average(nums: number[]): number {
  return nums.reduce((acc, n) => acc + n, 0) / nums.length;
}

function pickConsensusWeatherCode(readings: ProviderReading[]): number {
  const counts = new Map<number, number>();
  for (const r of readings) {
    counts.set(r.weatherCode, (counts.get(r.weatherCode) ?? 0) + 1);
  }
  let best = readings[0].weatherCode;
  let maxCount = 0;
  for (const [code, count] of counts.entries()) {
    if (count > maxCount) {
      best = code;
      maxCount = count;
    }
  }
  return best;
}

export async function fetchWeatherForCity(
  city: CityOption,
  lang: 'tr' | 'en' = 'tr',
  provider: WeatherProviderId = 'consensus',
  useOfflineCache = true
): Promise<WeatherData> {
  const [omRes, aqRes, metRes, wttrRes] = await Promise.allSettled([
    fetchOpenMeteo(city, lang),
    fetchAirQuality(city),
    provider === 'met-no' || provider === 'consensus'
      ? fetchMetNo(city)
      : Promise.reject(new Error('skipped')),
    provider === 'wttr' || provider === 'consensus'
      ? fetchWttr(city)
      : Promise.reject(new Error('skipped')),
  ]);

  const omBundle = omRes.status === 'fulfilled' ? omRes.value : null;
  const airQuality = aqRes.status === 'fulfilled' ? aqRes.value : undefined;
  const metReading = metRes.status === 'fulfilled' ? metRes.value : null;
  const wttrReading = wttrRes.status === 'fulfilled' ? wttrRes.value : null;

  const hourNow = new Date().getHours();
  const isDay = omBundle ? omBundle.isDay : hourNow >= 6 && hourNow < 19;

  const readings: ProviderReading[] = [];
  if (provider === 'open-meteo' && omBundle) readings.push(omBundle.reading);
  else if (provider === 'met-no' && metReading) readings.push(metReading);
  else if (provider === 'wttr' && wttrReading) readings.push(wttrReading);
  else {
    if (omBundle) readings.push(omBundle.reading);
    if (metReading) readings.push(metReading);
    if (wttrReading) readings.push(wttrReading);
  }

  if (readings.length === 0) {
    if (useOfflineCache) {
      const cached = loadWeatherCache(city);
      if (cached) return cached;
    }
    throw new Error('Hiçbir hava durumu sağlayıcısına ulaşılamadı.');
  }

  const tempAvg = average(readings.map((r) => r.tempC));
  const feelsVals = readings
    .map((r) => r.feelsLikeC)
    .filter((v): v is number => typeof v === 'number');
  const humidityAvg = average(readings.map((r) => r.humidity));
  const windAvg = average(readings.map((r) => r.windKmh));
  const windDir =
    readings.find((r) => typeof r.windDirDeg === 'number')?.windDirDeg ??
    omBundle?.reading.windDirDeg ??
    0;
  const pressureVals = readings
    .map((r) => r.pressureHpa)
    .filter((v): v is number => typeof v === 'number');

  const baseData: WeatherData = {
    tempC: tempAvg,
    feelsLikeC: feelsVals.length > 0 ? average(feelsVals) : omBundle?.reading.feelsLikeC ?? tempAvg,
    humidity: Math.round(humidityAvg),
    windKmh: windAvg,
    windDirDeg: windDir,
    pressureHpa: pressureVals.length > 0 ? Math.round(average(pressureVals)) : 1013,
    uvIndex: omBundle?.uvIndex ?? 0,
    weatherCode: pickConsensusWeatherCode(readings),
    isDay,
    sunrise: omBundle?.sunrise ?? '07:15',
    sunset: omBundle?.sunset ?? '18:05',
    updatedAt: new Date(),
    hourly: omBundle?.hourly ?? [],
    daily: omBundle?.daily ?? [],
    airQuality,
    alerts: [],
    providersUsed: readings,
    activeSourceLabel:
      readings.length > 1 ? `${readings.length} kaynak ortalaması` : readings[0].label,
    fromCache: false,
  };

  baseData.alerts = buildWeatherAlerts(baseData, lang);
  if (useOfflineCache) saveWeatherCache(city, baseData);
  return baseData;
}

export function applyConditionOverride(
  base: WeatherData,
  override: WeatherConditionOverride,
  lang: 'tr' | 'en' = 'tr'
): WeatherData {
  if (override === 'live') return base;

  const presets: Record<
    Exclude<WeatherConditionOverride, 'live'>,
    {
      code: number;
      tempC: number;
      feelsLikeC: number;
      humidity: number;
      windKmh: number;
      windDirDeg: number;
      uvIndex: number;
      isDay: boolean;
    }
  > = {
    clear: { code: 0, tempC: 27, feelsLikeC: 28, humidity: 38, windKmh: 12, windDirDeg: 45, uvIndex: 7.4, isDay: true },
    'clear-night': { code: 0, tempC: 15, feelsLikeC: 14, humidity: 56, windKmh: 8, windDirDeg: 20, uvIndex: 0, isDay: false },
    'partly-cloudy': { code: 2, tempC: 19, feelsLikeC: 18, humidity: 58, windKmh: 16, windDirDeg: 315, uvIndex: 4.2, isDay: true },
    cloudy: { code: 3, tempC: 14, feelsLikeC: 13, humidity: 69, windKmh: 18, windDirDeg: 270, uvIndex: 2.1, isDay: true },
    rain: { code: 63, tempC: 11, feelsLikeC: 9, humidity: 88, windKmh: 26, windDirDeg: 225, uvIndex: 1.0, isDay: true },
    snow: { code: 73, tempC: -2, feelsLikeC: -6, humidity: 89, windKmh: 21, windDirDeg: 0, uvIndex: 0.8, isDay: true },
    storm: { code: 95, tempC: 13, feelsLikeC: 11, humidity: 92, windKmh: 48, windDirDeg: 195, uvIndex: 0.2, isDay: false },
    fog: { code: 45, tempC: 8, feelsLikeC: 7, humidity: 96, windKmh: 5, windDirDeg: 90, uvIndex: 0.5, isDay: true },
  };

  const p = presets[override];
  const merged: WeatherData = {
    ...base,
    weatherCode: p.code,
    tempC: p.tempC,
    feelsLikeC: p.feelsLikeC,
    humidity: p.humidity,
    windKmh: p.windKmh,
    windDirDeg: p.windDirDeg,
    uvIndex: p.uvIndex,
    isDay: p.isDay,
  };
  merged.alerts = buildWeatherAlerts(merged, lang);
  return merged;
}
