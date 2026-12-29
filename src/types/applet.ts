export type PanelPosition = 'bottom' | 'top';

export type PanelDisplayMode =
  | 'icon-temp-condition'
  | 'icon-temp'
  | 'city-icon-temp-condition'
  | 'city-icon-temp'
  | 'icon-only'
  | 'temp-only';

export type TempUnit = 'C' | 'F';

export type WindUnit = 'kmh' | 'ms' | 'mph';

export type ClockFormat = '24h' | '12h';

export type WeatherConditionOverride =
  | 'live'
  | 'clear'
  | 'clear-night'
  | 'partly-cloudy'
  | 'cloudy'
  | 'rain'
  | 'snow'
  | 'storm'
  | 'fog';

export type AppletLanguage = 'auto' | 'tr' | 'en' | 'de' | 'fr' | 'es' | 'ru';

export type WeatherProviderId = 'consensus' | 'open-meteo' | 'met-no' | 'wttr';

export type LocationMode = 'auto' | 'manual';

export type LocationProviderId = 'auto-chain' | 'browser-gps' | 'ipwho' | 'geojs';

export type LocationDetailLevel = 'street' | 'neighborhood' | 'city';

export type GlassStyle = 'frosted' | 'tinted' | 'clear';

export type HorizonStyle =
  | 'none'
  | 'istanbul'
  | 'mountains'
  | 'forest'
  | 'coastal'
  | 'desert'
  | 'city'
  | 'countryside';

export type RadarProvider = 'windy' | 'rainviewer';

export interface CityOption {
  id: string;
  name: string;
  street?: string;
  neighborhood?: string;
  district?: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
  source?: string;
}

export interface AppletConfig {
  name: string;
  uuid: string;
  author: string;
  description: string;
  version: string;
  language: AppletLanguage;
  locationMode: LocationMode;
  locationProvider: LocationProviderId;
  locationDetailLevel: LocationDetailLevel;
  weatherProvider: WeatherProviderId;
  radarProvider: RadarProvider;
  city: CityOption;
  favorites: CityOption[];
  glassStyle: GlassStyle;
  darkness: number; // 0 - 100
  blurStrength: number; // 0 - 32 px
  accentColor: string;
  panelPosition: PanelPosition;
  displayMode: PanelDisplayMode;
  panelIconAutoScale: boolean;
  panelIconScale: number; // 50 - 150 %
  animatedIcons: boolean;
  animatedEvents: boolean;
  showRealisticClouds: boolean;
  glassWeatherEffects: boolean;
  horizonStyle: HorizonStyle;
  horizonOpacity: number; // 20 - 100 %
  horizonHeight: number; // 60 - 240 px
  showCelestialArc: boolean;
  celestialSize: number; // 64 - 220 px
  pauseOnFullscreen: boolean;
  enableNotifications: boolean;
  enableOfflineCache: boolean;
  githubRepo: string;
  githubBranch: string;
  autoUpdateEnabled: boolean;
  tempUnit: TempUnit;
  windUnit: WindUnit;
  clockFormat: ClockFormat;
  refreshMinutes: number;
  showFeelsLike: boolean;
  showHumidity: boolean;
  showWind: boolean;
  showPressure: boolean;
  showAirQuality: boolean;
  showUvIndex: boolean;
  showSunTimes: boolean;
  showHourly: boolean;
  showChart: boolean;
  showDaily: boolean;
  showProviderBreakdown: boolean;
  dailyDays: number;
  popupWidth: number;
  popupHeight: number;
  showLocationInPopup: boolean;
  cinnamonVersions: string[];
}

export interface ProviderReading {
  provider: Exclude<WeatherProviderId, 'consensus'>;
  label: string;
  tempC: number;
  feelsLikeC?: number;
  humidity: number;
  windKmh: number;
  windDirDeg?: number;
  pressureHpa?: number;
  weatherCode: number;
  fetchedAt: Date;
}

export interface AirQualityData {
  europeanAqi: number;
  pm25: number;
  pm10: number;
}

export interface WeatherAlert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  detail: string;
}

export interface HourlyForecastItem {
  time: string;
  tempC: number;
  weatherCode: number;
  precipitationProb: number;
  isDay: boolean;
}

export interface DailyForecastItem {
  date: string;
  dayName: string;
  tempMaxC: number;
  tempMinC: number;
  weatherCode: number;
  precipitationProb: number;
  uvMax?: number;
}

export interface WeatherData {
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  windKmh: number;
  windDirDeg: number;
  pressureHpa: number;
  uvIndex: number;
  weatherCode: number;
  isDay: boolean;
  sunrise: string;
  sunset: string;
  updatedAt: Date;
  hourly: HourlyForecastItem[];
  daily: DailyForecastItem[];
  airQuality?: AirQualityData;
  alerts: WeatherAlert[];
  providersUsed: ProviderReading[];
  activeSourceLabel: string;
  fromCache?: boolean;
}

export interface GeneratedFile {
  filename: string;
  language: 'json' | 'javascript' | 'css' | 'bash' | 'markdown' | 'svg' | 'po' | 'python';
  description: string;
  content: string;
}

export const DEFAULT_CITY: CityOption = {
  id: 'tr-istanbul-kadikoy',
  name: 'İstanbul',
  neighborhood: 'Caferağa',
  street: 'Moda Caddesi',
  district: 'Kadıköy',
  admin1: 'İstanbul',
  country: 'Türkiye',
  latitude: 40.9869,
  longitude: 29.0268,
  timezone: 'Europe/Istanbul',
  source: 'Varsayılan',
};

export const PRESET_CITIES: CityOption[] = [
  DEFAULT_CITY,
  {
    id: 'tr-ankara',
    name: 'Ankara',
    district: 'Çankaya',
    neighborhood: 'Kızılay',
    admin1: 'Ankara',
    country: 'Türkiye',
    latitude: 39.9208,
    longitude: 32.8541,
    timezone: 'Europe/Istanbul',
  },
  {
    id: 'tr-izmir',
    name: 'İzmir',
    district: 'Konak',
    neighborhood: 'Alsancak',
    admin1: 'İzmir',
    country: 'Türkiye',
    latitude: 38.4362,
    longitude: 27.1422,
    timezone: 'Europe/Istanbul',
  },
  {
    id: 'tr-bursa',
    name: 'Bursa',
    district: 'Nilüfer',
    admin1: 'Bursa',
    country: 'Türkiye',
    latitude: 40.2141,
    longitude: 28.9839,
    timezone: 'Europe/Istanbul',
  },
  {
    id: 'tr-antalya',
    name: 'Antalya',
    district: 'Muratpaşa',
    neighborhood: 'Kaleiçi',
    admin1: 'Antalya',
    country: 'Türkiye',
    latitude: 36.8841,
    longitude: 30.7056,
    timezone: 'Europe/Istanbul',
  },
  {
    id: 'tr-trabzon',
    name: 'Trabzon',
    district: 'Ortahisar',
    admin1: 'Trabzon',
    country: 'Türkiye',
    latitude: 41.0027,
    longitude: 39.7168,
    timezone: 'Europe/Istanbul',
  },
];

export const WEATHER_PROVIDERS: {
  id: WeatherProviderId;
  label: string;
  desc: string;
}[] = [
  {
    id: 'consensus',
    label: 'Çoklu Kaynak Ortalaması',
    desc: 'Open-Meteo + MET Norway + wttr.in birleşik yüksek doğruluk',
  },
  {
    id: 'open-meteo',
    label: 'Open-Meteo',
    desc: 'ECMWF/GFS/ICON modelleri · Saatlik, UV & AQI',
  },
  {
    id: 'met-no',
    label: 'MET Norway (yr.no)',
    desc: 'Norveç Meteoroloji Enstitüsü · Yüksek doğruluk',
  },
  {
    id: 'wttr',
    label: 'wttr.in',
    desc: 'Anlık gözlem tabanlı hafif servis',
  },
];

export const LOCATION_PROVIDERS: {
  id: LocationProviderId;
  label: string;
  desc: string;
}[] = [
  {
    id: 'auto-chain',
    label: 'Akıllı Zincir',
    desc: 'ipwho.is → GeoJS → OSM ters geocode',
  },
  {
    id: 'browser-gps',
    label: 'GPS + Nominatim',
    desc: 'Sokak/mahalle hassasiyeti (izin gerekir)',
  },
  {
    id: 'ipwho',
    label: 'ipwho.is',
    desc: 'API anahtarsız hızlı IP konum',
  },
  {
    id: 'geojs',
    label: 'GeoJS',
    desc: 'Hafif ve yedek IP konum servisi',
  },
];

export const MINT_ACCENTS = [
  { id: 'mint', label: 'Mint', color: '#78c94b' },
  { id: 'ice', label: 'Buz', color: '#58b4e3' },
  { id: 'teal', label: 'Turkuaz', color: '#38b2a6' },
  { id: 'amber', label: 'Kehribar', color: '#e0a448' },
  { id: 'coral', label: 'Mercan', color: '#e07a5f' },
  { id: 'silver', label: 'Gümüş', color: '#9fb0c2' },
];

export const LANGUAGE_OPTIONS: { id: AppletLanguage; label: string }[] = [
  { id: 'auto', label: 'Sistem (Oto)' },
  { id: 'tr', label: 'Türkçe' },
  { id: 'en', label: 'English' },
  { id: 'de', label: 'Deutsch' },
  { id: 'fr', label: 'Français' },
  { id: 'es', label: 'Español' },
  { id: 'ru', label: 'Русский' },
];

export const DEFAULT_CONFIG: AppletConfig = {
  name: 'Mint-Weather',
  uuid: 'Mint-Weather@RedMoon37',
  author: 'redmoon37',
  description:
    'Frosted glass tasarımlı, gerçek fotoğraf Ay/Güneş ve bulutlu, 8 gerçekçi ufuk silüetli, camda yağmur/kar efektli ve GitHub otomatik güncellemeli Linux Mint Cinnamon hava durumu applet’i.',
  version: '3.0.0',
  language: 'auto',
  locationMode: 'auto',
  locationProvider: 'auto-chain',
  locationDetailLevel: 'street',
  weatherProvider: 'consensus',
  radarProvider: 'windy',
  city: DEFAULT_CITY,
  favorites: [DEFAULT_CITY, PRESET_CITIES[1], PRESET_CITIES[2]],
  glassStyle: 'frosted',
  darkness: 68,
  blurStrength: 20,
  accentColor: '#78c94b',
  panelPosition: 'bottom',
  displayMode: 'icon-temp-condition',
  panelIconAutoScale: true,
  panelIconScale: 100,
  animatedIcons: true,
  animatedEvents: true,
  showRealisticClouds: true,
  glassWeatherEffects: true,
  horizonStyle: 'istanbul',
  horizonOpacity: 85,
  horizonHeight: 140,
  showCelestialArc: true,
  celestialSize: 132,
  pauseOnFullscreen: true,
  enableNotifications: true,
  enableOfflineCache: true,
  githubRepo: '',
  githubBranch: 'main',
  autoUpdateEnabled: true,
  tempUnit: 'C',
  windUnit: 'kmh',
  clockFormat: '24h',
  refreshMinutes: 10,
  showFeelsLike: true,
  showHumidity: true,
  showWind: true,
  showPressure: true,
  showAirQuality: true,
  showUvIndex: true,
  showSunTimes: true,
  showHourly: true,
  showChart: true,
  showDaily: true,
  showProviderBreakdown: true,
  dailyDays: 5,
  popupWidth: 390,
  popupHeight: 580,
  showLocationInPopup: true,
  cinnamonVersions: ['5.4', '5.6', '5.8', '6.0', '6.2', '6.4', '6.6', '6.8'],
};

export function resolveEffectiveLanguage(lang: AppletLanguage): 'tr' | 'en' {
  if (lang === 'tr') return 'tr';
  if (lang !== 'auto') return 'en';
  if (typeof navigator !== 'undefined' && navigator.language) {
    return navigator.language.toLowerCase().startsWith('tr') ? 'tr' : 'en';
  }
  return 'tr';
}

export function formatCityDisplayLabel(
  city: CityOption,
  level: LocationDetailLevel
): string {
  if (level === 'street') {
    const parts = [city.street, city.neighborhood, city.district || city.name].filter(Boolean);
    if (parts.length > 0) return parts.slice(0, 2).join(', ');
  }
  if (level === 'neighborhood') {
    const parts = [city.neighborhood, city.district || city.name].filter(Boolean);
    if (parts.length > 0) return parts.slice(0, 2).join(', ');
  }
  return city.name;
}

export function formatShortCityLabel(
  city: CityOption,
  level: LocationDetailLevel
): string {
  if (level === 'street' && city.street) return city.street;
  if ((level === 'street' || level === 'neighborhood') && city.neighborhood) {
    return city.neighborhood;
  }
  return city.name;
}
