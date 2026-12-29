import JSZip from 'jszip';
import cloudCumulusUrl from '../assets/images/cloud-cumulus.png';
import cloudStormUrl from '../assets/images/cloud-storm.png';
import moonPhotoUrl from '../assets/images/realistic_full_moon_1798485952290.jpg';
import sunPhotoUrl from '../assets/images/sun.png';
import type { AppletConfig, GeneratedFile } from '../types/applet';
import { buildMapPickerPy } from './cinnamonMapPicker';
import { BUNDLED_WEATHER_ICONS } from './customIcons';
import { HORIZON_IMAGE_URLS } from './horizons';

function sanitizeUuid(uuid: string): string {
  const cleaned = uuid
    .trim()
    .replace(/[^A-Za-z0-9@._-]/g, '-');
  return cleaned || 'Mint-Weather@RedMoon37';
}

function escapeJsString(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, ' ');
}

function buildMetadataJson(config: AppletConfig): string {
  const uuid = sanitizeUuid(config.uuid);
  const metadata = {
    uuid,
    name: config.name.trim() || 'Mint-Weather',
    description:
      config.description.trim() ||
      'Frosted glass tasarımlı, gerçek fotoğraf Ay fazlı, camda yağmur/kar efektli, ufuk silüetli ve harita seçicili Cinnamon hava durumu applet’i.',
    version: config.version.trim() || '3.2.0',
    author: config.author.trim() || 'redmoon37',
    'max-instances': 3,
    'cinnamon-version': config.cinnamonVersions,
    icon: 'weather-few-clouds',
  };
  return JSON.stringify(metadata, null, 2);
}

function buildSettingsSchemaJson(config: AppletConfig): string {
  const favoritesStr = config.favorites
    .map((f) => `${f.name}|${f.latitude}|${f.longitude}`)
    .join(';');

  const schema = {
    layout: {
      type: 'layout',
      pages: ['page-sources', 'page-appearance', 'page-content', 'page-desktop'],
      'page-sources': {
        type: 'page',
        title: 'Konum & Kaynaklar',
        sections: ['section-location', 'section-providers'],
      },
      'page-appearance': {
        type: 'page',
        title: 'Görünüm & Boyut',
        sections: ['section-appearance', 'section-panel'],
      },
      'page-content': {
        type: 'page',
        title: 'İçerik & Birimler',
        sections: ['section-units', 'section-metrics'],
      },
      'page-desktop': {
        type: 'page',
        title: 'Gökyüzü & Ufuk',
        sections: ['section-celestial', 'section-weather-fx', 'section-horizon', 'section-system'],
      },
      'section-location': {
        type: 'section',
        title: 'Konum Seçimi ve Harita',
        keys: [
          'open-map-picker',
          'location-mode',
          'location-detail-level',
          'city-name',
          'latitude',
          'longitude',
          'favorites-list',
        ],
      },
      'section-providers': {
        type: 'section',
        title: 'Ücretsiz Sağlayıcılar (API Anahtarsız)',
        keys: ['weather-provider', 'radar-provider', 'refresh-minutes'],
      },
      'section-appearance': {
        type: 'section',
        title: 'Frosted Glass & Açılır Menü Boyutu',
        keys: ['language-mode', 'glass-style', 'darkness', 'popup-width', 'popup-height'],
      },
      'section-panel': {
        type: 'section',
        title: 'Panel Gösterimi ve Simge Ölçeği',
        keys: ['display-mode', 'panel-icon-auto-scale', 'panel-icon-scale', 'animated-icons'],
      },
      'section-units': {
        type: 'section',
        title: 'Ölçüm Birimleri',
        keys: ['temp-unit', 'wind-unit', 'daily-days'],
      },
      'section-metrics': {
        type: 'section',
        title: 'Açılır Menüde Gösterilecek Bölümler',
        keys: [
          'show-feels-like',
          'show-humidity',
          'show-wind',
          'show-pressure',
          'show-air-quality',
          'show-uv-index',
          'show-sun-times',
          'show-hourly',
          'show-chart',
          'show-daily',
          'show-provider-breakdown',
        ],
      },
      'section-celestial': {
        type: 'section',
        title: 'Gerçekçi Ay & Güneş Yörüngesi',
        keys: ['show-celestial-arc', 'celestial-size'],
      },
      'section-weather-fx': {
        type: 'section',
        title: 'Hava Durumu Efektleri',
        keys: ['show-realistic-clouds', 'glass-weather-effects', 'pause-on-fullscreen'],
      },
      'section-horizon': {
        type: 'section',
        title: 'Ufuk Silüeti',
        keys: ['horizon-style', 'horizon-height', 'horizon-opacity'],
      },
      'section-system': {
        type: 'section',
        title: 'Bildirimler, Önbellek & GitHub Güncelleme',
        keys: [
          'enable-notifications',
          'enable-offline-cache',
          'github-repo',
          'github-branch',
          'auto-update-enabled',
        ],
      },
    },
    'open-map-picker': {
      type: 'button',
      description: 'Haritadan Konum Seç (Sokak / Mahalle / Şehir)',
      callback: 'openMapPicker',
      tooltip: 'Etkileşimli OpenStreetMap haritasını açarak tıklamayla konum seçin.',
    },
    'location-mode': {
      type: 'combobox',
      default: config.locationMode,
      description: 'Konum belirleme modu',
      options: {
        'Otomatik (ipwho.is → GeoJS → OSM)': 'auto',
        'Manuel / Haritadan Seçili': 'manual',
      },
    },
    'location-detail-level': {
      type: 'combobox',
      default: config.locationDetailLevel,
      description: 'Konum etiketi ayrıntı düzeyi',
      options: {
        'Sokak + Mahalle': 'street',
        'Mahalle + İlçe': 'neighborhood',
        Şehir: 'city',
      },
    },
    'city-name': { type: 'entry', default: config.city.name, description: 'Seçili konum adı' },
    latitude: {
      type: 'spinbutton',
      default: config.city.latitude,
      min: -90,
      max: 90,
      step: 0.0001,
      description: 'Enlem',
    },
    longitude: {
      type: 'spinbutton',
      default: config.city.longitude,
      min: -180,
      max: 180,
      step: 0.0001,
      description: 'Boylam',
    },
    'favorites-list': {
      type: 'entry',
      default: favoritesStr,
      description: 'Favori konumlar (İsim|Enlem|Boylam;...)',
    },
    'weather-provider': {
      type: 'combobox',
      default: config.weatherProvider,
      description: 'Hava durumu veri kaynağı',
      options: {
        'Çoklu Kaynak Ortalaması (Open-Meteo + MET Norway + wttr.in)': 'consensus',
        'Open-Meteo': 'open-meteo',
        'MET Norway (yr.no)': 'met-no',
        'wttr.in': 'wttr',
      },
    },
    'radar-provider': {
      type: 'combobox',
      default: config.radarProvider,
      description: 'Canlı radar bağlantısı',
      options: { Windy: 'windy', RainViewer: 'rainviewer' },
    },
    'refresh-minutes': {
      type: 'spinbutton',
      default: config.refreshMinutes,
      min: 5,
      max: 120,
      step: 5,
      units: 'dakika',
      description: 'Otomatik yenileme aralığı',
    },
    'language-mode': {
      type: 'combobox',
      default: config.language,
      description: 'Dil / Language',
      options: {
        'Sistem dili (Otomatik)': 'auto',
        Türkçe: 'tr',
        English: 'en',
        Deutsch: 'de',
        Français: 'fr',
        Español: 'es',
        Русский: 'ru',
      },
    },
    'glass-style': {
      type: 'combobox',
      default: config.glassStyle,
      description: 'Cam teması',
      options: {
        'Buzlu Cam (Frosted Glass)': 'frosted',
        'Koyu Cam': 'tinted',
        Saydam: 'clear',
      },
    },
    darkness: {
      type: 'scale',
      default: config.darkness,
      min: 10,
      max: 96,
      step: 2,
      description: 'Dark sertlik (Koyuluk %)',
    },
    'popup-width': {
      type: 'spinbutton',
      default: config.popupWidth,
      min: 340,
      max: 540,
      step: 10,
      units: 'px',
      description: 'Açılır menü genişliği',
    },
    'popup-height': {
      type: 'spinbutton',
      default: config.popupHeight,
      min: 320,
      max: 860,
      step: 20,
      units: 'px',
      description: 'Açılır menü yüksekliği',
    },
    'display-mode': {
      type: 'combobox',
      default: config.displayMode,
      description: 'Panel gösterim biçimi',
      options: {
        'İkon + Sıcaklık + Yazılı Durum': 'icon-temp-condition',
        'Konum + İkon + Sıcaklık + Yazılı Durum': 'city-icon-temp-condition',
        'İkon + Sıcaklık': 'icon-temp',
        'Konum + İkon + Sıcaklık': 'city-icon-temp',
        'Sadece İkon': 'icon-only',
        'Sadece Sıcaklık': 'temp-only',
      },
    },
    'panel-icon-auto-scale': {
      type: 'switch',
      default: config.panelIconAutoScale,
      description: 'Panel yüksekliğine göre simgeyi otomatik ölçekle',
    },
    'panel-icon-scale': {
      type: 'scale',
      default: config.panelIconScale,
      min: 50,
      max: 150,
      step: 5,
      description: 'Manuel simge ölçeği (%)',
    },
    'animated-icons': {
      type: 'switch',
      default: config.animatedIcons,
      description: 'Animasyonlu simge geçişleri',
    },
    'temp-unit': {
      type: 'combobox',
      default: config.tempUnit,
      description: 'Sıcaklık birimi',
      options: { 'Celsius (°C)': 'C', 'Fahrenheit (°F)': 'F' },
    },
    'wind-unit': {
      type: 'combobox',
      default: config.windUnit,
      description: 'Rüzgar birimi',
      options: { 'km/saat': 'kmh', 'm/s': 'ms', mph: 'mph' },
    },
    'daily-days': {
      type: 'spinbutton',
      default: config.dailyDays,
      min: 3,
      max: 7,
      step: 1,
      units: 'gün',
      description: 'Günlük tahmin sayısı',
    },
    'show-feels-like': { type: 'switch', default: config.showFeelsLike, description: 'Hissedilen sıcaklık' },
    'show-humidity': { type: 'switch', default: config.showHumidity, description: 'Nem oranı' },
    'show-wind': { type: 'switch', default: config.showWind, description: 'Rüzgar hızı ve yönü' },
    'show-pressure': { type: 'switch', default: config.showPressure, description: 'Basınç' },
    'show-air-quality': { type: 'switch', default: config.showAirQuality, description: 'Hava kalitesi (AQI / PM2.5)' },
    'show-uv-index': { type: 'switch', default: config.showUvIndex, description: 'UV indeksi' },
    'show-sun-times': { type: 'switch', default: config.showSunTimes, description: 'Gün doğumu ve batımı' },
    'show-hourly': { type: 'switch', default: config.showHourly, description: 'Saatlik tahmin şeridi' },
    'show-chart': { type: 'switch', default: config.showChart, description: '12 saatlik sıcaklık & yağış grafiği' },
    'show-daily': { type: 'switch', default: config.showDaily, description: 'Günlük tahmin listesi' },
    'show-provider-breakdown': { type: 'switch', default: config.showProviderBreakdown, description: 'Sağlayıcı karşılaştırması' },
    'show-celestial-arc': {
      type: 'switch',
      default: config.showCelestialArc,
      description: 'Gün doğumu/batımına göre Güneş ve gerçek fotoğraf Ay yörüngesi',
    },
    'celestial-size': {
      type: 'scale',
      default: config.celestialSize,
      min: 64,
      max: 220,
      step: 4,
      description: 'Masaüstü Güneş / Ay boyutu (px)',
    },
    'show-realistic-clouds': {
      type: 'switch',
      default: config.showRealisticClouds,
      description: 'Hava durumuna göre gerçekçi bulut katmanları',
    },
    'glass-weather-effects': {
      type: 'switch',
      default: config.glassWeatherEffects,
      description: 'Yağmurda camda damla kayması / karda yapışıp erime',
    },
    'pause-on-fullscreen': {
      type: 'switch',
      default: config.pauseOnFullscreen,
      description: 'Tam ekran uygulama açıkken animasyonları duraklat',
    },
    'horizon-style': {
      type: 'combobox',
      default: config.horizonStyle,
      description: 'Ufuk silüeti seçimi',
      options: {
        'Yok (Sade)': 'none',
        'İstanbul Boğazı': 'istanbul',
        'Dağ Zirveleri (Alpler)': 'mountains',
        'Çam Ormanı & Tepeler': 'forest',
        'Sahil & Deniz Feneri': 'coastal',
        'Çöl Kumulları & Mesa': 'desert',
        'Modern Şehir Ufku': 'city',
        'Kır & Rüzgar Türbinleri': 'countryside',
      },
    },
    'horizon-height': {
      type: 'scale',
      default: config.horizonHeight,
      min: 60,
      max: 240,
      step: 10,
      description: 'Ufuk silüeti yüksekliği (px)',
    },
    'horizon-opacity': {
      type: 'scale',
      default: config.horizonOpacity,
      min: 20,
      max: 100,
      step: 5,
      description: 'Ufuk silüeti opaklığı (%)',
    },
    'enable-notifications': {
      type: 'switch',
      default: config.enableNotifications,
      description: 'Şiddetli hava durumu bildirimleri',
    },
    'enable-offline-cache': {
      type: 'switch',
      default: config.enableOfflineCache,
      description: 'Çevrimdışı önbellek (cache)',
    },
    'github-repo': {
      type: 'entry',
      default: config.githubRepo,
      description: 'GitHub deposu (ör: RedMoon37/Mint-Weather)',
    },
    'github-branch': {
      type: 'entry',
      default: config.githubBranch,
      description: 'GitHub dalı (branch)',
    },
    'auto-update-enabled': {
      type: 'switch',
      default: config.autoUpdateEnabled,
      description: 'Günde bir kez otomatik güncelleme kontrolü',
    },
  };
  return JSON.stringify(schema, null, 2);
}

function buildStylesheetCss(config: AppletConfig): string {
  const ratio = Math.max(0.1, Math.min(0.96, config.darkness / 100));
  const isLight = config.darkness < 30 && config.glassStyle !== 'tinted';
  const alpha =
    config.glassStyle === 'clear'
      ? (0.18 + ratio * 0.52).toFixed(2)
      : config.glassStyle === 'tinted'
        ? (0.38 + ratio * 0.54).toFixed(2)
        : (0.28 + ratio * 0.62).toFixed(2);

  const bg = isLight
    ? `rgba(235, 240, 246, ${(0.58 + (1 - ratio) * 0.34).toFixed(2)})`
    : `rgba(14, 18, 24, ${alpha})`;
  const surface = isLight
    ? 'rgba(255, 255, 255, 0.56)'
    : `rgba(255, 255, 255, ${(0.055 + (1 - ratio) * 0.045).toFixed(3)})`;
  const border = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.12)';
  const text = isLight ? '#141a21' : '#f2f5f8';

  /* NOT: Sistem yazı tipi ve boyutu miras alınır (font-family/font-size sabitlenmez). */
  return `/* ${config.name} (${sanitizeUuid(config.uuid)}) — Frosted Glass Stylesheet */
.mintweather-panel-box {
    spacing: 6px;
    padding: 0 6px;
}

.mintweather-panel-label {
    font-weight: 600;
    color: inherit;
    transition-duration: 180ms;
}

.mintweather-panel-condition {
    opacity: 0.82;
}

.mintweather-popup {
    width: ${config.popupWidth}px;
    padding: 14px 15px;
    spacing: 10px;
    border-radius: 14px;
    background-color: ${bg};
    border: 1px solid ${border};
    color: ${text};
    box-shadow: 0 18px 44px rgba(0, 0, 0, 0.45);
}

.mintweather-header {
    spacing: 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid ${border};
}

.mintweather-city {
    font-weight: 700;
}

.mintweather-condition {
    opacity: 0.85;
}

.mintweather-muted {
    opacity: 0.72;
}

.mintweather-temp {
    font-size: 2.15em;
    font-weight: 700;
    color: ${config.accentColor};
}

.mintweather-fav-row {
    spacing: 6px;
}

.mintweather-fav-btn {
    padding: 4px 10px;
    border-radius: 7px;
    background-color: ${surface};
    border: 1px solid ${border};
    color: inherit;
}

.mintweather-fav-btn:hover {
    background-color: rgba(120, 201, 75, 0.22);
    border-color: rgba(120, 201, 75, 0.55);
}

.mintweather-fav-btn-active {
    background-color: rgba(120, 201, 75, 0.28);
    border-color: ${config.accentColor};
    font-weight: 700;
}

.mintweather-alert {
    padding: 7px 10px;
    border-radius: 8px;
    background-color: rgba(245, 158, 11, 0.22);
    border: 1px solid rgba(251, 191, 36, 0.45);
    color: #fef3c7;
    font-weight: 600;
}

.mintweather-grid {
    spacing: 6px;
}

.mintweather-card {
    spacing: 7px;
    padding: 10px 11px;
    border-radius: 10px;
    background-color: ${surface};
    border: 1px solid ${border};
}

.mintweather-metric-tile {
    spacing: 2px;
    padding: 8px 10px;
    border-radius: 9px;
    background-color: ${surface};
    border: 1px solid ${border};
}

.mintweather-metric-value {
    font-weight: 700;
}

.mintweather-section-title {
    font-weight: 700;
    opacity: 0.78;
}

.mintweather-moon-card {
    spacing: 12px;
    padding: 10px 12px;
    border-radius: 10px;
    background-color: rgba(10, 14, 24, 0.48);
    border: 1px solid rgba(180, 200, 235, 0.18);
}

.mintweather-hourly-row {
    spacing: 5px;
}

.mintweather-hourly-item {
    spacing: 4px;
    padding: 7px 4px;
    border-radius: 8px;
    background-color: ${surface};
    border: 1px solid ${border};
}

.mintweather-hourly-rain {
    color: #7dd3fc;
}

.mintweather-daily-row {
    spacing: 8px;
    padding: 5px 2px;
    border-bottom: 1px solid ${border};
}

.mintweather-daily-row:last-child {
    border-bottom: none;
}

.mintweather-bar-track {
    width: 72px;
    height: 6px;
    border-radius: 99px;
    background-color: rgba(255, 255, 255, 0.14);
}

.mintweather-bar-fill {
    height: 6px;
    border-radius: 99px;
    background-gradient-direction: horizontal;
    background-gradient-start: #58b4e3;
    background-gradient-end: ${config.accentColor};
}

.mintweather-provider-row {
    spacing: 8px;
}

.mintweather-footer {
    spacing: 6px;
    padding-top: 6px;
    border-top: 1px solid ${border};
}

.mintweather-action-btn {
    padding: 6px 10px;
    border-radius: 8px;
    font-weight: 600;
    background-color: ${surface};
    border: 1px solid ${border};
    color: inherit;
    text-align: center;
}

.mintweather-action-btn:hover {
    background-color: rgba(120, 201, 75, 0.24);
    border-color: rgba(120, 201, 75, 0.6);
}

.mintweather-action-primary {
    background-color: rgba(105, 181, 63, 0.85);
    border-color: rgba(120, 201, 75, 0.95);
    color: #ffffff;
}

.mintweather-action-primary:hover {
    background-color: #5ca335;
}
`;
}

function buildAppletJs(config: AppletConfig): string {
  const uuid = sanitizeUuid(config.uuid);

  return `// ${config.name} (${uuid}) — Linux Mint Cinnamon 6.8+ Hava Durumu Applet'i
// Geliştirici: ${config.author || 'redmoon37'}

const Applet = imports.ui.applet;
const PopupMenu = imports.ui.popupMenu;
const Settings = imports.ui.settings;
const Main = imports.ui.main;
const Gettext = imports.gettext;
const GObject = imports.gi.GObject;
const St = imports.gi.St;
const Soup = imports.gi.Soup;
const GLib = imports.gi.GLib;
const Gio = imports.gi.Gio;
const Clutter = imports.gi.Clutter;
const Meta = imports.gi.Meta;
const Gdk = imports.gi.Gdk;
const GdkPixbuf = imports.gi.GdkPixbuf;

const UUID = '${escapeJsString(uuid)}';
const CACHE_DIR = GLib.get_user_cache_dir() + '/' + UUID;
const CACHE_FILE = CACHE_DIR + '/weather-cache.json';

try {
    Gettext.bindtextdomain(UUID, GLib.get_home_dir() + '/.local/share/locale');
} catch (e) {
    global.logError('[' + UUID + '] bindtextdomain: ' + e);
}
function _(str) { return Gettext.dgettext(UUID, str); }

const DIRS = {
    tr: ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'],
    en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
};
const DAYS_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const WMO_LABELS_TR = {
    0: 'Açık', 1: 'Az Bulutlu', 2: 'Parçalı Bulutlu', 3: 'Kapalı',
    45: 'Sisli', 48: 'Kırağılı Sis',
    51: 'Hafif Çisenti', 53: 'Çisenti', 55: 'Yoğun Çisenti',
    61: 'Hafif Yağmur', 63: 'Yağmurlu', 65: 'Kuvvetli Yağmur',
    66: 'Donan Yağmur', 67: 'Yoğun Donan Yağmur',
    71: 'Hafif Kar', 73: 'Kar Yağışlı', 75: 'Yoğun Kar', 77: 'Kar Taneleri',
    80: 'Hafif Sağanak', 81: 'Sağanak', 82: 'Şiddetli Sağanak',
    85: 'Hafif Kar Sağanağı', 86: 'Yoğun Kar Sağanağı',
    95: 'Gökgürültülü Fırtına', 96: 'Dolu Fırtınası', 99: 'Şiddetli Fırtına'
};
const WMO_LABELS_EN = {
    0: 'Clear', 1: 'Mainly Clear', 2: 'Partly Cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Rime Fog',
    51: 'Light Drizzle', 53: 'Drizzle', 55: 'Heavy Drizzle',
    61: 'Light Rain', 63: 'Rain', 65: 'Heavy Rain',
    66: 'Freezing Rain', 67: 'Heavy Freezing Rain',
    71: 'Light Snow', 73: 'Snow', 75: 'Heavy Snow', 77: 'Snow Grains',
    80: 'Light Showers', 81: 'Showers', 82: 'Heavy Showers',
    85: 'Light Snow Showers', 86: 'Heavy Snow Showers',
    95: 'Thunderstorm', 96: 'Hail Storm', 99: 'Severe Storm'
};

function decodeBytes(data) {
    if (!data) return '';
    try { if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(data); } catch (_e) {}
    try { return imports.byteArray.toString(data); } catch (_e2) {}
    return '';
}
function isSoup3Session(session) {
    return session && typeof session.send_and_read_async === 'function';
}
function detectLang() {
    try {
        const names = GLib.get_language_names();
        for (let i = 0; i < names.length; i++) {
            const l = (names[i] || '').toLowerCase();
            if (l.startsWith('tr')) return 'tr';
            if (l.startsWith('de')) return 'de';
            if (l.startsWith('fr')) return 'fr';
            if (l.startsWith('es')) return 'es';
            if (l.startsWith('ru')) return 'ru';
            if (l.startsWith('en')) return 'en';
        }
    } catch (_e) {}
    return 'en';
}
function effectiveLang(mode) {
    return mode && mode !== 'auto' ? mode : detectLang();
}
function weatherLabel(code, lang) {
    const isTr = (lang || '').startsWith('tr');
    return (isTr ? WMO_LABELS_TR : WMO_LABELS_EN)[code] || (isTr ? 'Parçalı Bulutlu' : 'Partly Cloudy');
}
function weatherIconBase(code, isDay) {
    if (code === 0 || code === 1) return isDay ? 'mw-clear' : 'mw-clear-night';
    if (code === 2) return 'mw-partly-cloudy';
    if (code === 3) return 'mw-overcast';
    if (code === 45 || code === 48) return 'mw-fog';
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'mw-rain';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'mw-snow';
    if (code >= 95) return 'mw-storm';
    return 'mw-partly-cloudy';
}
function mapMetNoToWmo(symbol) {
    const s = (symbol || '').toLowerCase();
    if (s.includes('thunder')) return 95;
    if (s.includes('snow') || s.includes('sleet')) return 73;
    if (s.includes('rain')) return 63;
    if (s.includes('drizzle')) return 53;
    if (s.includes('fog')) return 45;
    if (s.includes('cloudy')) return 3;
    if (s.includes('partlycloudy') || s.includes('fair')) return 2;
    if (s.includes('clearsky')) return 0;
    return 2;
}
function mapWttrToWmo(codeStr) {
    const c = parseInt(codeStr, 10) || 116;
    if (c === 113) return 0;
    if (c === 116) return 2;
    if (c === 119 || c === 122) return 3;
    if (c === 143 || c === 248 || c === 260) return 45;
    if (c >= 386) return 95;
    if ([227, 230, 323, 326, 329, 332, 335, 338, 368, 371].includes(c)) return 73;
    if (c >= 176) return 61;
    return 2;
}
function isRainCode(c) { return [51, 53, 55, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(c); }
function isSnowCode(c) { return [71, 73, 75, 77, 85, 86].includes(c); }
function isStormCode(c) { return c >= 95; }

class MintWeatherApplet extends Applet.Applet {
    constructor(metadata, orientation, panelHeight, instanceId) {
        super(orientation, panelHeight, instanceId);
        this.metadata = metadata;
        this._panelHeight = panelHeight || 36;
        try {
            if (typeof this.setAllowedLayout === 'function') this.setAllowedLayout(Applet.AllowedLayout.BOTH);
        } catch (_e) {}

        this.settings = new Settings.AppletSettings(this, UUID, instanceId);
        this._httpSession = new Soup.Session();
        this._timeoutId = null;
        this._overlayTimerId = null;
        this._fsWatchdogId = null;
        this._overlayActor = null;
        this._fxArea = null;
        this._celestialActor = null;
        this._horizonActor = null;
        this._moonPixbuf = null;
        this._sunPixbuf = null;
        this._cloudCumulusPixbuf = null;
        this._cloudStormPixbuf = null;
        this._clouds = [];
        this._drops = [];
        this._lightningAlpha = 0;
        this._lightningCooldown = 160;
        this._fsSignalId = null;
        this._fsSignalObj = null;
        this._isUpdatingLocation = false;
        this._lastFetchEpoch = 0;
        this._lastUpdateCheckEpoch = Math.floor(Date.now() / 1000) - 86340;
        this._lastFetchFailed = false;
        this._weatherData = null;
        this._airQuality = null;
        this._readings = [];
        this._favIndex = 0;
        this._lastAlertKey = '';
        this._mapPickerRunning = false;

        try { if (this._httpSession && 'timeout' in this._httpSession) this._httpSession.timeout = 15; } catch (_e) {}

        try {
            this._bindSettings();
            this._ensureDefaults();
            this._loadTextures();
            this._buildPanelWidget();
            this._buildMenu(orientation);

            this.actor.connect('scroll-event', (_actor, event) => this._onScroll(event));
            this.actor.connect('button-press-event', (_actor, event) => {
                if (this._isPanelEditMode()) return Clutter.EVENT_PROPAGATE;
                if (event.get_button() === 2) { this._fetchAll(); return Clutter.EVENT_STOP; }
                return Clutter.EVENT_PROPAGATE;
            });

            if (this.enableOfflineCache) this._loadCache();
            if (this.locationMode === 'auto') this._detectLocationAndFetch();
            else this._fetchAll();
            this._scheduleTimers();
        } catch (e) {
            global.logError('[' + UUID + '] init error: ' + e);
        }
    }

    _isPanelEditMode() {
        try { return global.settings && global.settings.get_boolean('panel-edit-mode'); } catch (_e) { return false; }
    }

    _ensureDefaults() {
        if (typeof this.latitude !== 'number' || isNaN(this.latitude)) this.latitude = ${config.city.latitude};
        if (typeof this.longitude !== 'number' || isNaN(this.longitude)) this.longitude = ${config.city.longitude};
        if (!this.cityName) this.cityName = '${escapeJsString(config.city.name)}';
        if (!this.tempUnit) this.tempUnit = '${config.tempUnit}';
        if (!this.windUnit) this.windUnit = '${config.windUnit}';
        if (!this.displayMode) this.displayMode = '${config.displayMode}';
        if (!this.weatherProvider) this.weatherProvider = '${config.weatherProvider}';
        if (!this.glassStyle) this.glassStyle = '${config.glassStyle}';
        if (typeof this.darkness !== 'number' || isNaN(this.darkness)) this.darkness = ${config.darkness};
        if (!this.popupWidth || isNaN(this.popupWidth)) this.popupWidth = ${config.popupWidth};
        if (!this.popupHeight || isNaN(this.popupHeight)) this.popupHeight = ${config.popupHeight};
        if (typeof this.panelIconAutoScale !== 'boolean') this.panelIconAutoScale = ${config.panelIconAutoScale};
        if (!this.panelIconScale || isNaN(this.panelIconScale)) this.panelIconScale = ${config.panelIconScale};
        if (!this.refreshMinutes || isNaN(this.refreshMinutes)) this.refreshMinutes = ${config.refreshMinutes};
        if (!this.dailyDays || isNaN(this.dailyDays)) this.dailyDays = ${config.dailyDays};
        if (!this.celestialSize || isNaN(this.celestialSize)) this.celestialSize = ${config.celestialSize};
        if (!this.horizonStyle) this.horizonStyle = '${config.horizonStyle}';
        if (!this.horizonHeight || isNaN(this.horizonHeight)) this.horizonHeight = ${config.horizonHeight};
        if (!this.horizonOpacity || isNaN(this.horizonOpacity)) this.horizonOpacity = ${config.horizonOpacity};
        if (typeof this.githubRepo !== 'string') this.githubRepo = '${escapeJsString(config.githubRepo)}';
        if (!this.githubBranch) this.githubBranch = '${escapeJsString(config.githubBranch || 'main')}';
        if (typeof this.autoUpdateEnabled !== 'boolean') this.autoUpdateEnabled = ${config.autoUpdateEnabled};
    }

    _bindSettings() {
        const bind = (k, p, cb) => {
            try { this.settings.bind(k, p, cb || (() => this._renderAll())); }
            catch (e) { global.logError('[' + UUID + '] bind ' + k + ': ' + e); }
        };
        bind('weather-provider', 'weatherProvider', () => this._fetchAll());
        bind('location-mode', 'locationMode');
        bind('location-detail-level', 'locationDetailLevel', () => { if (!this._isUpdatingLocation) this._resolveAddress(); });
        bind('city-name', 'cityName', () => { if (!this._isUpdatingLocation) this._renderAll(); });
        bind('latitude', 'latitude', () => { if (!this._isUpdatingLocation) { this._resolveAddress(); this._fetchAll(); } });
        bind('longitude', 'longitude', () => { if (!this._isUpdatingLocation) { this._resolveAddress(); this._fetchAll(); } });
        bind('favorites-list', 'favoritesList', () => this._renderPopup());
        bind('radar-provider', 'radarProvider');
        bind('refresh-minutes', 'refreshMinutes', () => this._scheduleTimers());
        bind('language-mode', 'languageMode', () => this._renderAll());
        bind('glass-style', 'glassStyle', () => this._applyGlass());
        bind('darkness', 'darkness', () => this._applyGlass());
        bind('popup-width', 'popupWidth', () => { this._applyGlass(); this._renderPopup(); });
        bind('popup-height', 'popupHeight', () => this._applyGlass());
        bind('display-mode', 'displayMode', () => this._renderPanel());
        bind('panel-icon-auto-scale', 'panelIconAutoScale', () => this._applyPanelIconSize());
        bind('panel-icon-scale', 'panelIconScale', () => this._applyPanelIconSize());
        bind('animated-icons', 'animatedIcons');
        bind('show-celestial-arc', 'showCelestialArc', () => this._syncDesktopOverlay());
        bind('celestial-size', 'celestialSize', () => this._syncDesktopOverlay());
        bind('show-realistic-clouds', 'showRealisticClouds', () => this._syncDesktopOverlay());
        bind('glass-weather-effects', 'glassWeatherEffects', () => this._syncDesktopOverlay());
        bind('horizon-style', 'horizonStyle', () => this._syncDesktopOverlay());
        bind('horizon-height', 'horizonHeight', () => this._syncDesktopOverlay());
        bind('horizon-opacity', 'horizonOpacity', () => this._syncDesktopOverlay());
        bind('pause-on-fullscreen', 'pauseOnFullscreen', () => this._syncDesktopOverlay());
        bind('enable-notifications', 'enableNotifications');
        bind('enable-offline-cache', 'enableOfflineCache');
        bind('github-repo', 'githubRepo');
        bind('github-branch', 'githubBranch');
        bind('auto-update-enabled', 'autoUpdateEnabled');
        bind('temp-unit', 'tempUnit');
        bind('wind-unit', 'windUnit');
        bind('show-air-quality', 'showAirQuality');
        bind('show-uv-index', 'showUvIndex');
        bind('show-feels-like', 'showFeelsLike');
        bind('show-humidity', 'showHumidity');
        bind('show-wind', 'showWind');
        bind('show-pressure', 'showPressure');
        bind('show-sun-times', 'showSunTimes');
        bind('show-hourly', 'showHourly');
        bind('show-chart', 'showChart');
        bind('show-daily', 'showDaily');
        bind('show-provider-breakdown', 'showProviderBreakdown');
        bind('daily-days', 'dailyDays');
    }

    _computePanelIconSize() {
        const base = this.panelIconAutoScale
            ? Math.max(16, Math.round((this._panelHeight || 36) * 0.72))
            : 24;
        const scale = Math.max(0.5, Math.min(1.5, (Number(this.panelIconScale) || 100) / 100));
        return Math.max(12, Math.min(64, Math.round(base * scale)));
    }

    _applyPanelIconSize() {
        if (this._panelIcon) {
            try { this._panelIcon.set_icon_size(this._computePanelIconSize()); } catch (_e) {}
        }
    }

    on_panel_height_changed() {
        try { this._panelHeight = this.panel ? this.panel.height : this._panelHeight; } catch (_e) {}
        this._applyPanelIconSize();
    }

    _loadTextures() {
        const load = (rel) => {
            try {
                const path = this.metadata.path + '/' + rel;
                if (GLib.file_test(path, GLib.FileTest.EXISTS)) {
                    return GdkPixbuf.Pixbuf.new_from_file(path);
                }
            } catch (e) {
                global.logError('[' + UUID + '] texture load ' + rel + ': ' + e);
            }
            return null;
        };
        this._moonPixbuf = load('assets/moon.jpg');
        this._sunPixbuf = load('assets/sun.png');
        this._cloudCumulusPixbuf = load('assets/cloud-cumulus.png');
        this._cloudStormPixbuf = load('assets/cloud-storm.png');
    }

    _createPhotorealisticMoonActor(size, moonInfo) {
        const area = new St.DrawingArea({ width: size, height: size, reactive: false });
        area.connect('repaint', (a) => {
            let cr = null;
            try {
                cr = a.get_context();
                const [aw, ah] = a.get_surface_size();
                const cx = aw / 2;
                const cy = ah / 2;
                const r = Math.min(aw, ah) * 0.43;

                // Hafif ay halesi
                const halo = new imports.cairo.RadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.16);
                halo.addColorStopRGBA(0, 0.82, 0.88, 0.98, 0.28 * (0.3 + moonInfo.illumination / 140));
                halo.addColorStopRGBA(1, 0.65, 0.75, 0.92, 0);
                cr.setSource(halo);
                cr.arc(cx, cy, r * 1.16, 0, Math.PI * 2);
                cr.fill();

                cr.save();
                cr.translate(cx, cy);
                cr.rotate((moonInfo.north ? -0.30 : 2.84));
                cr.arc(0, 0, r, 0, Math.PI * 2);
                cr.clip();

                // Gerçek teleskop Ay fotoğrafı
                if (this._moonPixbuf) {
                    const pw = this._moonPixbuf.get_width();
                    const ph = this._moonPixbuf.get_height();
                    // Fotoğraftaki Ay diski genişliğin ~%84'ünü kaplar -> tam daireye ölçekle
                    const scale = (r * 2) / (Math.min(pw, ph) * 0.845);
                    cr.save();
                    cr.scale(scale, scale);
                    Gdk.cairo_set_source_pixbuf(cr, this._moonPixbuf, -pw / 2, -ph / 2);
                    cr.paint();
                    cr.restore();
                } else {
                    cr.setSourceRGB(0.84, 0.83, 0.80);
                    cr.paint();
                }

                // Astronomik faz gölgesi (terminatör)
                const p = ((moonInfo.phase % 1) + 1) % 1;
                if (!(p > 0.485 && p < 0.515)) {
                    const cosP = Math.cos(p * Math.PI * 2);
                    const isWaxing = p <= 0.5;
                    const steps = 36;

                    cr.newPath();
                    // Dış yay (karanlık yarım)
                    if (isWaxing) {
                        for (let i = 0; i <= steps; i++) {
                            const ang = Math.PI / 2 + (i / steps) * Math.PI;
                            const px = Math.cos(ang) * r;
                            const py = Math.sin(ang) * r;
                            if (i === 0) cr.moveTo(px, py); else cr.lineTo(px, py);
                        }
                        for (let i = steps; i >= 0; i--) {
                            const ang = Math.PI / 2 + (i / steps) * Math.PI;
                            const px = Math.cos(ang) * r * (-cosP);
                            const py = Math.sin(ang) * r;
                            cr.lineTo(px, py);
                        }
                    } else {
                        for (let i = 0; i <= steps; i++) {
                            const ang = -Math.PI / 2 + (i / steps) * Math.PI;
                            const px = Math.cos(ang) * r;
                            const py = Math.sin(ang) * r;
                            if (i === 0) cr.moveTo(px, py); else cr.lineTo(px, py);
                        }
                        for (let i = steps; i >= 0; i--) {
                            const ang = -Math.PI / 2 + (i / steps) * Math.PI;
                            const px = Math.cos(ang) * r * (-cosP);
                            const py = Math.sin(ang) * r;
                            cr.lineTo(px, py);
                        }
                    }
                    cr.closePath();
                    cr.setSourceRGBA(0.03, 0.05, 0.09, 0.88);
                    cr.fill();
                }

                // İnce kenar çizgisi
                cr.setSourceRGBA(0.86, 0.91, 0.98, 0.2);
                cr.setLineWidth(1.0);
                cr.arc(0, 0, r - 0.5, 0, Math.PI * 2);
                cr.stroke();
                cr.restore();
            } catch (e) {
                global.logError('[' + UUID + '] moon draw: ' + e);
            } finally {
                if (cr && typeof cr.$dispose === 'function') cr.$dispose();
            }
        });
        area.queue_repaint();
        return area;
    }

    _createSunActor(size, isWarm) {
        const area = new St.DrawingArea({ width: size, height: size, reactive: false });
        area.connect('repaint', (a) => {
            let cr = null;
            try {
                cr = a.get_context();
                const [aw, ah] = a.get_surface_size();
                const cx = aw / 2, cy = ah / 2;
                const haloR = Math.min(aw, ah) * 0.50;
                const halo = new imports.cairo.RadialGradient(cx, cy, haloR * 0.25, cx, cy, haloR);
                if (isWarm) {
                    halo.addColorStopRGBA(0, 1, 0.72, 0.30, 0.48);
                    halo.addColorStopRGBA(0.55, 0.98, 0.48, 0.16, 0.20);
                    halo.addColorStopRGBA(1, 0.90, 0.30, 0.08, 0);
                } else {
                    halo.addColorStopRGBA(0, 1, 0.92, 0.56, 0.44);
                    halo.addColorStopRGBA(0.52, 0.99, 0.78, 0.28, 0.18);
                    halo.addColorStopRGBA(1, 0.96, 0.65, 0.14, 0);
                }
                cr.setSource(halo);
                cr.arc(cx, cy, haloR, 0, Math.PI * 2);
                cr.fill();

                if (this._sunPixbuf) {
                    const pw = this._sunPixbuf.get_width();
                    const ph = this._sunPixbuf.get_height();
                    const target = Math.min(aw, ah) * 0.96;
                    const scale = target / Math.max(pw, ph);
                    cr.save();
                    cr.translate(cx, cy);
                    cr.scale(scale, scale);
                    Gdk.cairo_set_source_pixbuf(cr, this._sunPixbuf, -pw / 2, -ph / 2);
                    cr.paint();
                    cr.restore();
                } else {
                    cr.setSourceRGBA(1, isWarm ? 0.90 : 0.98, isWarm ? 0.68 : 0.86, 0.98);
                    cr.arc(cx, cy, Math.min(aw, ah) * 0.24, 0, Math.PI * 2);
                    cr.fill();
                }
            } catch (_e) {} finally {
                if (cr && typeof cr.$dispose === 'function') cr.$dispose();
            }
        });
        area.queue_repaint();
        return area;
    }

    _customGIcon(baseName) {
        try {
            if (!this.metadata || !this.metadata.path) return null;
            const path = this.metadata.path + '/icons/' + baseName + '.svg';
            if (!GLib.file_test(path, GLib.FileTest.EXISTS)) return null;
            return Gio.icon_new_for_string(path);
        } catch (_e) { return null; }
    }

    _makeWeatherIcon(baseName, size) {
        const gicon = this._customGIcon(baseName);
        if (gicon) return new St.Icon({ gicon: gicon, icon_size: size });
        return new St.Icon({ icon_name: 'weather-few-clouds', icon_size: size });
    }

    _applyWeatherIcon(iconWidget, baseName) {
        if (!iconWidget) return;
        const gicon = this._customGIcon(baseName);
        if (gicon) iconWidget.set_gicon(gicon);
        else iconWidget.set_icon_name('weather-few-clouds');
    }

    _buildPanelWidget() {
        this._panelBox = new St.BoxLayout({ style_class: 'mintweather-panel-box' });
        this._panelIcon = this._makeWeatherIcon('mw-partly-cloudy', this._computePanelIconSize());
        this._panelLabel = new St.Label({
            text: '--°',
            style_class: 'mintweather-panel-label',
            y_align: Clutter.ActorAlign.CENTER
        });
        this._panelCondition = new St.Label({
            text: '',
            style_class: 'mintweather-panel-condition',
            y_align: Clutter.ActorAlign.CENTER
        });
        this._panelBox.add_child(this._panelIcon);
        this._panelBox.add_child(this._panelLabel);
        this._panelBox.add_child(this._panelCondition);
        this.actor.add_child(this._panelBox);
    }

    _buildMenu(orientation) {
        this.menuManager = new PopupMenu.PopupMenuManager(this);
        this.menu = new Applet.AppletPopupMenu(this, orientation);
        this.menuManager.addMenu(this.menu);

        this._contentSection = new PopupMenu.PopupMenuSection();
        this._scrollView = new St.ScrollView({
            hscrollbar_policy: St.PolicyType.NEVER,
            vscrollbar_policy: St.PolicyType.AUTOMATIC,
            overlay_scrollbars: true
        });
        this._contentBox = new St.BoxLayout({ vertical: true, x_expand: true, style_class: 'mintweather-popup' });
        if (typeof this._scrollView.add_actor === 'function') this._scrollView.add_actor(this._contentBox);
        else this._scrollView.add_child(this._contentBox);

        if (this._contentSection.actor && typeof this._contentSection.actor.add_child === 'function') {
            this._contentSection.actor.add_child(this._scrollView);
        } else if (typeof this._contentSection.addActor === 'function') {
            this._contentSection.addActor(this._scrollView);
        }
        this.menu.addMenuItem(this._contentSection);
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this._updateMenuItem = new PopupMenu.PopupMenuItem("GitHub'dan Güncelle");
        this._updateMenuItem.connect('activate', () => this._updateFromGitHub());
        this.menu.addMenuItem(this._updateMenuItem);
        this._applyGlass();
        this._renderPopup();
    }

    _updateFromGitHub(manual = true) {
        try {
            if (manual) Main.notify('Mint-Weather', 'Güncellemeler kontrol ediliyor...');
            const appletDir = GLib.get_home_dir() + '/.local/share/cinnamon/applets/' + UUID;
            const hasGit = GLib.file_test(appletDir + '/.git', GLib.FileTest.IS_DIR);
            if (hasGit) {
                const proc = Gio.Subprocess.new(
                    ['git', '-C', appletDir, 'pull', '--ff-only'],
                    Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE
                );
                proc.communicate_utf8_async(null, null, (p, res) => {
                    try {
                        const [_ok, stdout, stderr] = p.communicate_utf8_finish(res);
                        const ok = p.get_successful();
                        const out = (stdout || '').trim();
                        if (!ok) {
                            if (manual) Main.notify('Mint-Weather', 'Güncelleme hatası: ' + ((stderr || out).slice(0, 120) || 'git pull başarısız'));
                            return;
                        }
                        if (/already up[- ]to[- ]date|zaten güncel/i.test(out)) {
                            if (manual) Main.notify('Mint-Weather', 'Uygulamacık zaten güncel.');
                            return;
                        }
                        Main.notify('Mint-Weather', 'Yeni sürüm indirildi, yeniden yükleniyor...');
                        const reloadCmd =
                            "sh -c 'dbus-send --session --dest=org.Cinnamon --type=method_call /org/Cinnamon org.Cinnamon.ReloadXlet \\"string:$1\\" string:APPLET' _ " +
                            GLib.shell_quote(UUID);
                        GLib.spawn_command_line_async(reloadCmd);
                    } catch (e2) {
                        global.logError('[' + UUID + '] github update finish: ' + e2);
                    }
                });
                return;
            }

            const repo = (this.githubRepo || '').trim().replace(/^https?:\\/\\/github\\.com\\//i, '').replace(/\\.git$/i, '').replace(/\\/+$/, '');
            const branch = (this.githubBranch || 'main').trim() || 'main';
            if (repo && repo.includes('/')) {
                const metaUrl = 'https://raw.githubusercontent.com/' + repo + '/' + branch + '/metadata.json';
                this._httpGetJson(metaUrl, (err, remote) => {
                    if (err || !remote || !remote.version) {
                        if (manual) Main.notify('Mint-Weather', 'GitHub sürüm bilgisi alınamadı.');
                        return;
                    }
                    const curVer = String(this.metadata.version || '0');
                    const remVer = String(remote.version);
                    if (remVer !== curVer) {
                        Main.notify('Mint-Weather', 'Yeni sürüm mevcut: v' + remVer + ' (mevcut: v' + curVer + '). GitHub’dan güncelleyebilirsiniz.');
                    } else if (manual) {
                        Main.notify('Mint-Weather', 'Uygulamacık zaten güncel (v' + curVer + ').');
                    }
                });
                return;
            }

            if (manual) {
                Main.notify('Mint-Weather', 'Otomatik güncelleme için applet klasörünü GitHub’dan klonlayın veya Yapılandır bölümüne depo adını girin.');
            }
        } catch (e) {
            global.logError('[' + UUID + '] github update: ' + e);
            if (manual) { try { Main.notify('Mint-Weather', 'Güncelleme başlatılamadı: ' + e); } catch (_e) {} }
        }
    }

    _applyGlass() {
        if (!this._contentBox) return;
        const ratio = Math.max(0.1, Math.min(0.96, (this.darkness || 68) / 100));
        const alpha = this.glassStyle === 'clear' ? 0.22 + ratio * 0.52
            : this.glassStyle === 'tinted' ? 0.42 + ratio * 0.52
            : 0.30 + ratio * 0.62;
        const isLight = (this.darkness || 68) < 30 && this.glassStyle !== 'tinted';
        const bg = isLight ? 'rgba(235,240,246,' + (0.62 + (1 - ratio) * 0.3).toFixed(2) + ')'
            : 'rgba(14,18,24,' + alpha.toFixed(2) + ')';
        const fg = isLight ? '#141a21' : '#f2f5f8';
        const width = Math.max(340, Math.min(540, Number(this.popupWidth) || 390));
        const height = Math.max(320, Math.min(860, Number(this.popupHeight) || 580));
        this._contentBox.set_style('width:' + width + 'px;background-color:' + bg + ';color:' + fg + ';');
        if (this._scrollView) this._scrollView.set_style('max-height:' + height + 'px;');
    }

    openMapPicker() {
        if (this._mapPickerRunning) return;
        try {
            const script = this.metadata.path + '/map-picker.py';
            if (!GLib.file_test(script, GLib.FileTest.EXISTS)) { Main.notify(this.metadata.name, 'map-picker.py bulunamadı.'); return; }
            this._mapPickerRunning = true;
            const argv = [
                'python3', script,
                String(Number(this.latitude) || 40.9869),
                String(Number(this.longitude) || 29.0268),
                String(this.locationDetailLevel || 'street'),
                effectiveLang(this.languageMode)
            ];
            const proc = Gio.Subprocess.new(argv, Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_SILENCE);
            proc.communicate_utf8_async(null, null, (p, res) => {
                this._mapPickerRunning = false;
                try {
                    const [_ok, stdout] = p.communicate_utf8_finish(res);
                    if (!stdout) return;
                    const lines = stdout.split('\\n');
                    for (let i = 0; i < lines.length; i++) {
                        if (lines[i].startsWith('MINTWEATHER_RESULT:')) {
                            const data = JSON.parse(lines[i].slice('MINTWEATHER_RESULT:'.length));
                            if (typeof data.lat === 'number' && typeof data.lon === 'number') {
                                this._isUpdatingLocation = true;
                                try {
                                    this.locationMode = 'manual';
                                    this.latitude = Number(data.lat.toFixed(5));
                                    this.longitude = Number(data.lon.toFixed(5));
                                    if (data.name) this.cityName = data.name;
                                } finally { this._isUpdatingLocation = false; }
                                this._resolveAddress();
                                this._fetchAll();
                            }
                            break;
                        }
                    }
                } catch (e) { global.logError('[' + UUID + '] map picker parse: ' + e); }
            });
        } catch (e) {
            this._mapPickerRunning = false;
            global.logError('[' + UUID + '] openMapPicker: ' + e);
        }
    }

    _getFavorites() {
        return (this.favoritesList || '').split(';').map(s => s.trim()).filter(Boolean).map(part => {
            const [name, lat, lon] = part.split('|');
            return { name: (name || '').trim(), lat: Number(lat), lon: Number(lon) };
        }).filter(f => f.name && !isNaN(f.lat) && !isNaN(f.lon));
    }

    _selectFavorite(fav) {
        this._isUpdatingLocation = true;
        try {
            this.locationMode = 'manual';
            this.cityName = fav.name;
            this.latitude = fav.lat;
            this.longitude = fav.lon;
        } finally { this._isUpdatingLocation = false; }
        this._fetchAll();
    }

    _toggleCurrentFavorite() {
        const favs = this._getFavorites();
        const idx = favs.findIndex(f => Math.abs(f.lat - this.latitude) < 0.01 && Math.abs(f.lon - this.longitude) < 0.01);
        if (idx >= 0) { if (favs.length > 1) favs.splice(idx, 1); }
        else favs.push({ name: this.cityName || 'Konum', lat: Number(this.latitude.toFixed(4)), lon: Number(this.longitude.toFixed(4)) });
        this.favoritesList = favs.map(f => f.name + '|' + f.lat + '|' + f.lon).join(';');
        this._renderPopup();
    }

    _onScroll(event) {
        if (this._isPanelEditMode()) return Clutter.EVENT_PROPAGATE;
        const favs = this._getFavorites();
        if (favs.length < 2) return Clutter.EVENT_PROPAGATE;
        const dir = event.get_scroll_direction();
        if (dir === Clutter.ScrollDirection.UP) this._favIndex = (this._favIndex - 1 + favs.length) % favs.length;
        else if (dir === Clutter.ScrollDirection.DOWN) this._favIndex = (this._favIndex + 1) % favs.length;
        else return Clutter.EVENT_PROPAGATE;
        this._selectFavorite(favs[this._favIndex]);
        return Clutter.EVENT_STOP;
    }

    _openRadar() {
        const lat = Number(this.latitude).toFixed(3);
        const lon = Number(this.longitude).toFixed(3);
        const url = this.radarProvider === 'rainviewer'
            ? 'https://www.rainviewer.com/map.html?loc=' + lat + ',' + lon + ',9'
            : 'https://www.windy.com/' + lat + '/' + lon + '?rain,' + lat + ',' + lon + ',9';
        try { Gio.AppInfo.launch_default_for_uri(url, null); } catch (e) { global.logError('[' + UUID + '] openRadar: ' + e); }
    }

    _scheduleTimers() {
        if (this._timeoutId) { GLib.source_remove(this._timeoutId); this._timeoutId = null; }
        if (this._fsWatchdogId) { GLib.source_remove(this._fsWatchdogId); this._fsWatchdogId = null; }
        const refreshSec = Math.max(5, this.refreshMinutes || 10) * 60;
        this._timeoutId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 60, () => {
            try {
                const nowSec = Math.floor(Date.now() / 1000);
                if (nowSec - this._lastFetchEpoch >= refreshSec) this._fetchAll();
                else this._updateCelestialPosition();
                if (this.autoUpdateEnabled && nowSec - this._lastUpdateCheckEpoch >= 86400) {
                    this._lastUpdateCheckEpoch = nowSec;
                    this._updateFromGitHub(false);
                }
            } catch (e) { global.logError('[' + UUID + '] timer: ' + e); }
            return GLib.SOURCE_CONTINUE;
        });

        this._fsWatchdogId = GLib.timeout_add(GLib.PRIORITY_LOW, 1000, () => {
            try {
                const wantsFx = this.showCelestialArc || this.showRealisticClouds || this.glassWeatherEffects || (this.horizonStyle && this.horizonStyle !== 'none');
                const shouldHide = (this.pauseOnFullscreen && this._isFullscreenActive()) || this._isPanelEditMode();
                if (shouldHide && this._overlayActor) this._destroyDesktopOverlay();
                else if (!shouldHide && !this._overlayActor && wantsFx && this._readings.length) this._syncDesktopOverlay();
            } catch (_e) {}
            return GLib.SOURCE_CONTINUE;
        });
    }

    _httpGetJson(url, cb) {
        let msg = null;
        try { msg = Soup.Message.new('GET', url); } catch (e) { return cb(e, null); }
        if (!msg) return cb(new Error('bad url'), null);
        try { if (msg.request_headers) msg.request_headers.append('User-Agent', 'Mint-Weather/' + (this.metadata.version || '3.2') + ' (redmoon37)'); } catch (_e) {}
        if (isSoup3Session(this._httpSession)) {
            this._httpSession.send_and_read_async(msg, GLib.PRIORITY_DEFAULT, null, (s, res) => {
                try {
                    const bytes = s.send_and_read_finish(res);
                    const status = typeof msg.get_status === 'function' ? msg.get_status() : 200;
                    if (status >= 400) return cb(new Error('HTTP ' + status), null);
                    if (!bytes) return cb(new Error('empty body'), null);
                    const text = decodeBytes(bytes.get_data());
                    if (!text) return cb(new Error('decode failed'), null);
                    cb(null, JSON.parse(text));
                } catch (e) { cb(e, null); }
            });
        } else {
            this._httpSession.queue_message(msg, (_s, m) => {
                if (m.status_code !== 200) return cb(new Error('HTTP ' + m.status_code), null);
                try { cb(null, JSON.parse(m.response_body.data)); } catch (e) { cb(e, null); }
            });
        }
    }

    _resolveAddress() {
        const lang = effectiveLang(this.languageMode);
        const url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' +
            encodeURIComponent(this.latitude) + '&lon=' + encodeURIComponent(this.longitude) +
            '&zoom=18&addressdetails=1&accept-language=' + encodeURIComponent(lang);
        this._httpGetJson(url, (err, data) => {
            if (err || !data || !data.address) return;
            const a = data.address;
            const street = a.road || a.pedestrian;
            const neigh = a.neighbourhood || a.quarter || a.suburb;
            const city = a.city || a.town || a.province || a.state;
            this._isUpdatingLocation = true;
            try {
                if (this.locationDetailLevel === 'street' && street) this.cityName = street + (neigh ? ', ' + neigh : '');
                else if (this.locationDetailLevel === 'neighborhood' && neigh) this.cityName = neigh + (city ? ', ' + city : '');
                else if (city) this.cityName = city;
            } finally { this._isUpdatingLocation = false; }
            this._renderAll();
        });
    }

    _detectLocationAndFetch() {
        this._httpGetJson('https://ipwho.is/', (err, data) => {
            if (!err && data && data.success !== false && typeof data.latitude === 'number') {
                this._isUpdatingLocation = true;
                try {
                    this.latitude = data.latitude;
                    this.longitude = data.longitude;
                    this.cityName = data.city || data.region || this.cityName;
                } finally { this._isUpdatingLocation = false; }
                this._resolveAddress();
                this._fetchAll();
            } else {
                this._httpGetJson('https://get.geojs.io/v1/ip/geo.json', (e2, d2) => {
                    if (!e2 && d2 && d2.latitude) {
                        this._isUpdatingLocation = true;
                        try {
                            this.latitude = Number(d2.latitude);
                            this.longitude = Number(d2.longitude);
                            this.cityName = d2.city || this.cityName;
                        } finally { this._isUpdatingLocation = false; }
                        this._resolveAddress();
                    }
                    this._fetchAll();
                });
            }
        });
    }

    _saveCache() {
        try {
            GLib.mkdir_with_parents(CACHE_DIR, 0o755);
            GLib.file_set_contents(CACHE_FILE, JSON.stringify({
                weather: this._weatherData, airQuality: this._airQuality, readings: this._readings, savedAt: Date.now()
            }));
        } catch (_e) {}
    }
    _loadCache() {
        try {
            if (!GLib.file_test(CACHE_FILE, GLib.FileTest.EXISTS)) return;
            const [ok, contents] = GLib.file_get_contents(CACHE_FILE);
            if (!ok) return;
            const text = decodeBytes(contents);
            if (!text) return;
            const parsed = JSON.parse(text);
            this._weatherData = parsed.weather;
            this._airQuality = parsed.airQuality;
            this._readings = parsed.readings || [];
            this._renderAll();
        } catch (_e) {}
    }

    _fetchAll() {
        try {
            this._lastFetchEpoch = Math.floor(Date.now() / 1000);
            const nextReadings = [];
            const lat = encodeURIComponent(this.latitude);
            const lon = encodeURIComponent(this.longitude);
            let pending = 4;
            const done = () => {
                pending--;
                if (pending <= 0) {
                    if (nextReadings.length > 0) {
                        this._readings = nextReadings;
                        this._lastFetchFailed = false;
                        if (this.enableOfflineCache) this._saveCache();
                    } else if (!this._readings.length) {
                        this._lastFetchFailed = true;
                    }
                    this._checkAlerts();
                    this._syncDesktopOverlay();
                    this._renderAll();
                }
            };

            this._httpGetJson(
                'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
                '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m' +
                '&hourly=temperature_2m,weather_code,precipitation_probability,is_day,uv_index' +
                '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=7',
                (err, d) => {
                    if (!err && d && d.current) {
                        this._weatherData = d;
                        nextReadings.push({ label: 'Open-Meteo', tempC: d.current.temperature_2m, humidity: d.current.relative_humidity_2m, windKmh: d.current.wind_speed_10m, pressureHpa: d.current.surface_pressure, code: d.current.weather_code });
                    }
                    done();
                }
            );
            this._httpGetJson(
                'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + lat + '&longitude=' + lon + '&current=european_aqi,pm2_5,pm10',
                (err, aq) => { if (!err && aq && aq.current) this._airQuality = aq.current; done(); }
            );
            if (this.weatherProvider === 'consensus' || this.weatherProvider === 'met-no') {
                this._httpGetJson('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=' + lat + '&lon=' + lon, (err, d) => {
                    try {
                        if (!err && d && d.properties && d.properties.timeseries && d.properties.timeseries[0]) {
                            const first = d.properties.timeseries[0].data;
                            const det = first.instant.details;
                            nextReadings.push({ label: 'MET Norway', tempC: det.air_temperature, humidity: det.relative_humidity, windKmh: det.wind_speed * 3.6, pressureHpa: det.air_pressure_at_sea_level, code: mapMetNoToWmo((first.next_1_hours || first.next_6_hours).summary.symbol_code) });
                        }
                    } catch (_e) {}
                    done();
                });
            } else done();
            if (this.weatherProvider === 'consensus' || this.weatherProvider === 'wttr') {
                this._httpGetJson('https://wttr.in/' + lat + ',' + lon + '?format=j1', (err, d) => {
                    try {
                        if (!err && d && d.current_condition && d.current_condition[0]) {
                            const cc = d.current_condition[0];
                            nextReadings.push({ label: 'wttr.in', tempC: Number(cc.temp_C), humidity: Number(cc.humidity), windKmh: Number(cc.windspeedKmph), pressureHpa: Number(cc.pressure), code: mapWttrToWmo(cc.weatherCode) });
                        }
                    } catch (_e) {}
                    done();
                });
            } else done();
        } catch (e) { global.logError('[' + UUID + '] fetchAll: ' + e); }
    }

    _checkAlerts() {
        if (!this.enableNotifications || !this._readings.length) return;
        const c = this._readings[0];
        let alert = null;
        if (c.code >= 95) alert = _('Thunderstorm Warning') + ' — ' + this.cityName;
        else if (c.tempC <= 1) alert = _('Frost Risk') + ' (' + Math.round(c.tempC) + '°C)';
        else if (c.windKmh >= 45) alert = _('Strong Wind') + ' (' + Math.round(c.windKmh) + ' km/h)';
        if (alert && alert !== this._lastAlertKey) {
            this._lastAlertKey = alert;
            try { Main.notify(this.metadata.name, alert); } catch (_e) {}
        }
    }

    _getMoonPhaseInfo(date, lat) {
        const SYNODIC = 29.530588853;
        const KNOWN_NEW = Date.UTC(2000, 0, 6, 18, 14, 0);
        let phase = (((date.getTime() - KNOWN_NEW) / 86400000) % SYNODIC) / SYNODIC;
        if (phase < 0) phase += 1;
        const illumination = Math.round(((1 - Math.cos(phase * 2 * Math.PI)) / 2) * 100);
        const ageDays = (phase * SYNODIC).toFixed(1);
        const isTr = effectiveLang(this.languageMode).startsWith('tr');
        const name = isTr
            ? (phase < 0.04 || phase > 0.96 ? 'Yeni Ay' : phase < 0.22 ? 'Hilal (Büyüyen)' : phase < 0.28 ? 'İlk Dördün' : phase < 0.46 ? 'Şişkin Ay' : phase < 0.54 ? 'Dolunay' : phase < 0.72 ? 'Şişkin Ay (Küçülen)' : phase < 0.78 ? 'Son Dördün' : 'Hilal (Küçülen)')
            : (phase < 0.04 || phase > 0.96 ? 'New Moon' : phase < 0.22 ? 'Waxing Crescent' : phase < 0.28 ? 'First Quarter' : phase < 0.46 ? 'Waxing Gibbous' : phase < 0.54 ? 'Full Moon' : phase < 0.72 ? 'Waning Gibbous' : phase < 0.78 ? 'Last Quarter' : 'Waning Crescent');
        return { phase, illumination, ageDays, name, north: (lat || 40) >= 0 };
    }

    _getCelestialState() {
        const now = new Date();
        const curMin = now.getHours() * 60 + now.getMinutes();
        let srStr = '07:15', ssStr = '18:05';
        if (this._weatherData && this._weatherData.daily && this._weatherData.daily.sunrise && this._weatherData.daily.sunrise[0]) srStr = this._weatherData.daily.sunrise[0].slice(11, 16);
        if (this._weatherData && this._weatherData.daily && this._weatherData.daily.sunset && this._weatherData.daily.sunset[0]) ssStr = this._weatherData.daily.sunset[0].slice(11, 16);
        const toMin = (s) => { const p = s.split(':').map(Number); return (p[0] || 0) * 60 + (p[1] || 0); };
        const sr = toMin(srStr), ss = toMin(ssStr);
        const isDay = curMin >= sr && curMin <= ss;
        const prog = isDay ? (curMin - sr) / Math.max(180, ss - sr) : ((curMin > ss ? curMin - ss : 1440 - ss + curMin) / Math.max(180, 1440 - (ss - sr)));
        const clamped = Math.min(1, Math.max(0, prog));
        const isWarm = isDay && (Math.abs(curMin - sr) < 48 || Math.abs(ss - curMin) < 55);
        return { isDay, prog: clamped, alt: Math.sin(clamped * Math.PI), srStr, ssStr, isWarm };
    }

    _isFullscreenActive() {
        try {
            const monitors = Main.layoutManager.monitors || [];
            for (let i = 0; i < monitors.length; i++) if (monitors[i] && monitors[i].inFullscreen) return true;
            const primary = Main.layoutManager.primaryMonitor;
            if (primary && primary.inFullscreen) return true;
            const isCovering = (w) => {
                if (!w || !primary) return false;
                if (typeof w.is_fullscreen === 'function' && w.is_fullscreen()) return true;
                if (typeof w.get_window_type === 'function') {
                    const wt = w.get_window_type();
                    if (wt === Meta.WindowType.DESKTOP || wt === Meta.WindowType.DOCK || wt === Meta.WindowType.SPLASHSCREEN) return false;
                }
                if (typeof w.get_frame_rect === 'function' && !w.minimized) {
                    const r = w.get_frame_rect();
                    if (r && r.width >= primary.width * 0.98 && r.height >= primary.height * 0.98) return true;
                }
                return false;
            };
            if (isCovering(global.display.get_focus_window())) return true;
            if (typeof global.get_window_actors === 'function') {
                const actors = global.get_window_actors();
                for (let i = 0; i < actors.length; i++) {
                    const mw = actors[i].meta_window;
                    if (mw && mw.showing_on_its_workspace && mw.showing_on_its_workspace() && isCovering(mw)) return true;
                }
            }
        } catch (_e) {}
        return false;
    }

    _getDesktopLayer() {
        try { if (global.bottom_window_group && typeof global.bottom_window_group.add_child === 'function') return { group: global.bottom_window_group, below: false }; } catch (_e) {}
        try { if (Main.layoutManager && Main.layoutManager._backgroundGroup && typeof Main.layoutManager._backgroundGroup.add_child === 'function') return { group: Main.layoutManager._backgroundGroup, below: false }; } catch (_e) {}
        try { if (Main.uiGroup && global.window_group && typeof Main.uiGroup.insert_child_below === 'function') return { group: Main.uiGroup, below: true }; } catch (_e) {}
        return null;
    }

    _connectFullscreenSignal() {
        if (this._fsSignalId) return;
        const candidates = [];
        try { if (global.screen) candidates.push(global.screen); } catch (_e) {}
        try { if (global.display) candidates.push(global.display); } catch (_e) {}
        for (let i = 0; i < candidates.length; i++) {
            const obj = candidates[i];
            try {
                if (typeof GObject.signal_lookup === 'function' && GObject.signal_lookup('in-fullscreen-changed', obj.constructor) === 0) continue;
                this._fsSignalId = obj.connect('in-fullscreen-changed', () => {
                    if (this.pauseOnFullscreen && this._isFullscreenActive()) this._destroyDesktopOverlay();
                    else this._syncDesktopOverlay();
                });
                this._fsSignalObj = obj;
                return;
            } catch (_e) {}
        }
    }

    _destroyDesktopOverlay() {
        if (this._overlayTimerId) { try { GLib.source_remove(this._overlayTimerId); } catch (_e) {} this._overlayTimerId = null; }
        if (this._overlayActor) { try { this._overlayActor.destroy(); } catch (_e) {} this._overlayActor = null; }
        this._fxArea = null;
        this._celestialActor = null;
        this._horizonActor = null;
    }

    _updateCelestialPosition() {
        if (!this._celestialActor || !this._overlayActor) return;
        const monitor = Main.layoutManager.primaryMonitor;
        if (!monitor) return;
        const cs = this._getCelestialState();
        const size = Math.max(64, Math.min(220, Number(this.celestialSize) || 132));
        this._celestialActor.set_position(monitor.width * (0.10 + cs.prog * 0.80) - size / 2, monitor.height * (0.60 - cs.alt * 0.46) - size / 2);
    }

    _drawCloud(cr, c) {
        const pb = c.storm ? this._cloudStormPixbuf : this._cloudCumulusPixbuf;
        if (!pb) return;
        const pw = pb.get_width();
        const ph = pb.get_height();
        const scale = c.width / Math.max(1, pw);
        cr.save();
        cr.translate(c.x + c.width / 2, c.y);
        cr.scale(c.flip ? -scale : scale, scale);
        Gdk.cairo_set_source_pixbuf(cr, pb, -pw / 2, 0);
        cr.paintWithAlpha(c.alpha);
        cr.restore();
    }

    _drawSnowflake(cr, x, y, r, rot, alpha) {
        cr.save();
        cr.translate(x, y);
        cr.rotate(rot);
        cr.setSourceRGBA(0.95, 0.98, 1.0, alpha);
        cr.setLineWidth(Math.max(0.9, r * 0.15));
        for (let i = 0; i < 6; i++) {
            cr.rotate(Math.PI / 3);
            cr.moveTo(0, 0); cr.lineTo(0, -r);
            cr.moveTo(0, -r * 0.55); cr.lineTo(-r * 0.28, -r * 0.78);
            cr.moveTo(0, -r * 0.55); cr.lineTo(r * 0.28, -r * 0.78);
        }
        cr.stroke();
        cr.restore();
    }

    _drawDroplet(cr, d) {
        if (d.trailLen > 2) {
            cr.setSourceRGBA(0.84, 0.92, 1.0, 0.22);
            cr.setLineWidth(Math.max(1.2, d.r * 0.75));
            cr.moveTo(d.x, d.y - d.trailLen);
            cr.lineTo(d.x, d.y);
            cr.stroke();
        }
        cr.save();
        cr.translate(d.x, d.y);
        cr.scale(1.0, d.state === 'sliding' ? 1.38 : 1.12);
        const g = new imports.cairo.RadialGradient(-d.r * 0.28, -d.r * 0.3, d.r * 0.1, 0, d.r * 0.15, d.r * 1.35);
        g.addColorStopRGBA(0, 1, 1, 1, 0.45);
        g.addColorStopRGBA(0.6, 0.74, 0.85, 0.98, 0.18);
        g.addColorStopRGBA(1, 0.08, 0.14, 0.22, 0.45);
        cr.setSource(g);
        cr.arc(0, 0, d.r, 0, Math.PI * 2);
        cr.fill();
        cr.setSourceRGBA(1, 1, 1, 0.88);
        cr.arc(-d.r * 0.3, -d.r * 0.32, Math.max(0.8, d.r * 0.24), 0, Math.PI * 2);
        cr.fill();
        cr.restore();
    }

    _syncDesktopOverlay() {
        try {
            this._destroyDesktopOverlay();
            if (!this._readings.length) return;
            const hasHorizon = this.horizonStyle && this.horizonStyle !== 'none';
            if (!this.showCelestialArc && !this.showRealisticClouds && !this.glassWeatherEffects && !hasHorizon) return;
            if (this._isPanelEditMode()) return;
            if (this.pauseOnFullscreen && this._isFullscreenActive()) return;

            const monitor = Main.layoutManager.primaryMonitor;
            if (!monitor) return;
            const layer = this._getDesktopLayer();
            if (!layer) return;

            this._connectFullscreenSignal();

            const container = new St.Widget({ reactive: false, x: monitor.x, y: monitor.y, width: monitor.width, height: monitor.height });
            if (layer.below) layer.group.insert_child_below(container, global.window_group);
            else layer.group.add_child(container);
            this._overlayActor = container;

            const code = this._readings[0].code;
            const cs = this._getCelestialState();

            // 1) Gerçek fotoğraf Ay / Güneş yörüngesi
            if (this.showCelestialArc) {
                const moonInfo = this._getMoonPhaseInfo(new Date(), this.latitude);
                const size = Math.max(64, Math.min(220, Number(this.celestialSize) || 132));
                const iconSize = cs.isDay ? Math.round(size * 0.92) : size;
                const actor = cs.isDay ? this._createSunActor(iconSize, cs.isWarm) : this._createPhotorealisticMoonActor(iconSize, moonInfo);
                actor.set_position(monitor.width * (0.10 + cs.prog * 0.80) - iconSize / 2, monitor.height * (0.60 - cs.alt * 0.46) - iconSize / 2);
                container.add_child(actor);
                this._celestialActor = actor;
            }

            // 2) Gerçekçi panoramik ufuk silüeti (transparent PNG)
            if (hasHorizon) {
                const hPathPng = this.metadata.path + '/horizons/' + this.horizonStyle + '.png';
                const hPathSvg = this.metadata.path + '/horizons/' + this.horizonStyle + '.svg';
                const hPath = GLib.file_test(hPathPng, GLib.FileTest.EXISTS) ? hPathPng : hPathSvg;
                if (GLib.file_test(hPath, GLib.FileTest.EXISTS)) {
                    const hh = Math.max(60, Math.min(240, Number(this.horizonHeight) || 140));
                    const op = Math.max(0.2, Math.min(1.0, (Number(this.horizonOpacity) || 85) / 100));
                    let hPixbuf = null;
                    try {
                        hPixbuf = GdkPixbuf.Pixbuf.new_from_file_at_scale(hPath, monitor.width, hh, false);
                    } catch (he) {
                        global.logError('[' + UUID + '] horizon load: ' + he);
                    }
                    if (hPixbuf) {
                        const hActor = new St.DrawingArea({ width: monitor.width, height: hh, reactive: false });
                        hActor.set_position(0, monitor.height - hh);
                        hActor.connect('repaint', (a) => {
                            let cr = null;
                            try {
                                cr = a.get_context();
                                Gdk.cairo_set_source_pixbuf(cr, hPixbuf, 0, 0);
                                cr.paintWithAlpha(op);
                            } catch (_e) {} finally {
                                if (cr && typeof cr.$dispose === 'function') cr.$dispose();
                            }
                        });
                        hActor.queue_repaint();
                        container.add_child(hActor);
                        this._horizonActor = hActor;
                    }
                }
            }

            // 3) Gerçekçi bulutlar + camda yağmur damlası / kar erimesi (Cairo)
            const rainOn = this.glassWeatherEffects && isRainCode(code);
            const snowOn = this.glassWeatherEffects && isSnowCode(code);
            const stormOn = isStormCode(code);
            if (this.showRealisticClouds || rainOn || snowOn) {
                this._clouds = [];
                if (this.showRealisticClouds) {
                    const nClouds = (code === 0 || code === 1) ? 1 : (code === 2 ? 3 : 5);
                    for (let i = 0; i < nClouds; i++) {
                        const useStorm = stormOn || ((isRainCode(code) || code === 3) && i % 2 === 0);
                        this._clouds.push({
                            x: (i / nClouds) * (monitor.width + 520) - 260,
                            y: code === 45 ? monitor.height * (0.42 + (i % 3) * 0.12) : monitor.height * (0.02 + (i % 3) * 0.08),
                            width: code === 45 ? monitor.width * 0.65 : 460 + (i % 3) * 140,
                            speed: stormOn ? 1.8 : 0.6 + (i % 3) * 0.25,
                            alpha: code === 45 ? 0.34 : (code <= 1 ? 0.34 : stormOn ? 0.88 : 0.72),
                            flip: i % 2 === 1,
                            storm: useStorm
                        });
                    }
                }
                this._drops = [];
                if (rainOn) {
                    for (let i = 0; i < 30; i++) {
                        const sliding = i < 12;
                        this._drops.push({ x: Math.random() * monitor.width, y: Math.random() * monitor.height, r: sliding ? 3.8 + Math.random() * 2.5 : 2 + Math.random() * 2, vy: sliding ? 2.2 + Math.random() * 2.8 : 0, wobble: Math.random() * 6, state: sliding ? 'sliding' : 'bead', timer: 30 + Math.random() * 110, trailLen: sliding ? 25 + Math.random() * 55 : 0, rot: 0 });
                    }
                } else if (snowOn) {
                    for (let i = 0; i < 22; i++) {
                        this._drops.push({ x: Math.random() * monitor.width, y: Math.random() * (monitor.height * 0.8), r: 5 + Math.random() * 5, vy: 0, wobble: Math.random() * 6, state: 'flake', timer: 50 + Math.random() * 140, trailLen: 0, rot: Math.random() * Math.PI });
                    }
                }

                const fxArea = new St.DrawingArea({ width: monitor.width, height: monitor.height, reactive: false });
                fxArea.set_position(0, 0);
                fxArea.connect('repaint', (a) => {
                    let cr = null;
                    try {
                        cr = a.get_context();
                        if (stormOn && this._lightningAlpha > 0.01) {
                            cr.setSourceRGBA(0.86, 0.92, 1.0, this._lightningAlpha);
                            cr.rectangle(0, 0, monitor.width, monitor.height);
                            cr.fill();
                        }
                        for (let i = 0; i < this._clouds.length; i++) {
                            this._drawCloud(cr, this._clouds[i]);
                        }
                        for (let i = 0; i < this._drops.length; i++) {
                            const d = this._drops[i];
                            if (d.state === 'flake') this._drawSnowflake(cr, d.x, d.y, d.r, d.rot, 0.85);
                            else this._drawDroplet(cr, d);
                        }
                    } catch (_e) {} finally {
                        if (cr && typeof cr.$dispose === 'function') cr.$dispose();
                    }
                });
                container.add_child(fxArea);
                this._fxArea = fxArea;

                this._overlayTimerId = GLib.timeout_add(GLib.PRIORITY_LOW, 55, () => {
                    try {
                        if (!this._overlayActor || !this._fxArea) { this._overlayTimerId = null; return GLib.SOURCE_REMOVE; }
                        if ((this.pauseOnFullscreen && this._isFullscreenActive()) || this._isPanelEditMode()) {
                            this._destroyDesktopOverlay();
                            return GLib.SOURCE_REMOVE;
                        }
                        if (stormOn) {
                            this._lightningCooldown--;
                            if (this._lightningCooldown <= 0) { this._lightningAlpha = 0.28; this._lightningCooldown = 140 + Math.random() * 220; }
                            this._lightningAlpha *= 0.82;
                        }
                        for (let i = 0; i < this._clouds.length; i++) {
                            this._clouds[i].x += this._clouds[i].speed;
                            if (this._clouds[i].x > monitor.width + this._clouds[i].width * 0.7) this._clouds[i].x = -this._clouds[i].width;
                        }
                        for (let i = 0; i < this._drops.length; i++) {
                            const d = this._drops[i];
                            d.timer--;
                            if (d.state === 'bead' && d.timer <= 0) { d.state = 'sliding'; d.vy = 2.0 + Math.random() * 2.5; d.timer = 140 + Math.random() * 140; }
                            else if (d.state === 'flake' && d.timer <= 0) { d.state = 'sliding'; d.r = Math.max(2.6, d.r * 0.5); d.vy = 1.6 + Math.random() * 1.4; }
                            else if (d.state === 'sliding') {
                                d.y += d.vy;
                                d.x += Math.sin(d.y * 0.04 + d.wobble) * 0.45;
                                d.trailLen = Math.min(86, d.trailLen + d.vy * 0.6);
                                if (d.y > monitor.height + 20) {
                                    d.y = snowOn ? Math.random() * (monitor.height * 0.65) : -10;
                                    d.x = Math.random() * monitor.width;
                                    d.trailLen = 0;
                                    d.state = snowOn ? 'flake' : (Math.random() > 0.4 ? 'sliding' : 'bead');
                                    d.r = snowOn ? 5 + Math.random() * 5 : 2 + Math.random() * 3.5;
                                    d.timer = 45 + Math.random() * 140;
                                }
                            }
                        }
                        this._fxArea.queue_repaint();
                        return GLib.SOURCE_CONTINUE;
                    } catch (_e) {
                        this._overlayTimerId = null;
                        return GLib.SOURCE_REMOVE;
                    }
                });
            }
        } catch (e) { global.logError('[' + UUID + '] overlay: ' + e); }
    }

    _formatTemp(c, withUnit = true) {
        const v = this.tempUnit === 'F' ? Math.round((c * 9) / 5 + 32) : Math.round(c);
        return withUnit ? v + '°' + this.tempUnit : v + '°';
    }
    _formatWind(kmh) {
        if (this.windUnit === 'ms') return Math.round((kmh / 3.6) * 10) / 10 + ' m/s';
        if (this.windUnit === 'mph') return Math.round(kmh * 0.621371) + ' mph';
        return Math.round(kmh) + ' km/s';
    }

    _buildForecastChart(points, w) {
        const h = 96;
        const area = new St.DrawingArea({ width: w, height: h });
        area.connect('repaint', (a) => {
            let cr = null;
            try {
                cr = a.get_context();
                const [aw, ah] = a.get_surface_size();
                if (!points.length || aw < 40 || ah < 40) return;
                const padX = 14, padTop = 18, padBot = 20;
                const plotW = aw - padX * 2, plotH = ah - padTop - padBot;
                const temps = points.map(p => p.tempC);
                const minT = Math.min(...temps), maxT = Math.max(...temps), rangeT = Math.max(2, maxT - minT);
                const xAt = (i) => padX + (i / Math.max(1, points.length - 1)) * plotW;
                const yAt = (t) => padTop + plotH - ((t - minT) / rangeT) * plotH;

                cr.setSourceRGBA(0.35, 0.72, 0.96, 0.34);
                const barW = Math.max(4, plotW / points.length * 0.42);
                for (let i = 0; i < points.length; i++) {
                    const prob = Math.min(100, Math.max(0, points[i].precip || 0));
                    if (prob <= 0) continue;
                    const bh = (prob / 100) * plotH * 0.55;
                    cr.rectangle(xAt(i) - barW / 2, padTop + plotH - bh, barW, bh);
                    cr.fill();
                }

                cr.moveTo(xAt(0), padTop + plotH);
                for (let i = 0; i < points.length; i++) cr.lineTo(xAt(i), yAt(points[i].tempC));
                cr.lineTo(xAt(points.length - 1), padTop + plotH);
                cr.closePath();
                cr.setSourceRGBA(0.47, 0.79, 0.29, 0.18);
                cr.fill();

                cr.setLineWidth(2.2);
                cr.setSourceRGBA(0.47, 0.79, 0.29, 0.96);
                for (let i = 0; i < points.length; i++) { if (i === 0) cr.moveTo(xAt(i), yAt(points[i].tempC)); else cr.lineTo(xAt(i), yAt(points[i].tempC)); }
                cr.stroke();

                cr.setFontSize(10);
                for (let i = 0; i < points.length; i++) {
                    if (i % 2 === 0 || i === points.length - 1) {
                        const x = xAt(i), y = yAt(points[i].tempC);
                        cr.setSourceRGBA(0.47, 0.79, 0.29, 1);
                        cr.arc(x, y, 2.5, 0, Math.PI * 2); cr.fill();
                        cr.setSourceRGBA(0.95, 0.97, 0.99, 0.92);
                        cr.moveTo(x - 10, Math.max(11, y - 6)); cr.showText(this._formatTemp(points[i].tempC, false));
                        cr.setSourceRGBA(0.68, 0.74, 0.80, 0.85);
                        cr.moveTo(x - 12, ah - 5); cr.showText(points[i].label);
                    }
                }
            } catch (_e) {} finally {
                if (cr && typeof cr.$dispose === 'function') cr.$dispose();
            }
        });
        return area;
    }

    _renderAll() {
        try { this._renderPanel(); this._renderPopup(); }
        catch (e) { global.logError('[' + UUID + '] render: ' + e); }
    }

    _renderPanel() {
        if (!this._readings.length || !this._panelIcon) return;
        const avg = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
        const tempC = avg(this._readings.map(r => r.tempC));
        const code = this._readings[0].code;
        const isDay = this._weatherData && this._weatherData.current ? this._weatherData.current.is_day === 1 : true;
        const lang = effectiveLang(this.languageMode);
        this._applyPanelIconSize();
        this._applyWeatherIcon(this._panelIcon, weatherIconBase(code, isDay));

        const showIcon = this.displayMode !== 'temp-only';
        const showTemp = this.displayMode !== 'icon-only';
        const showCity = this.displayMode === 'city-icon-temp' || this.displayMode === 'city-icon-temp-condition';
        const showCond = this.displayMode === 'icon-temp-condition' || this.displayMode === 'city-icon-temp-condition';

        if (showIcon) this._panelIcon.show(); else this._panelIcon.hide();
        if (showTemp) { this._panelLabel.show(); this._panelLabel.text = (showCity ? this.cityName + ' ' : '') + this._formatTemp(tempC); } else this._panelLabel.hide();
        if (showCond) { this._panelCondition.show(); this._panelCondition.text = '· ' + weatherLabel(code, lang); } else this._panelCondition.hide();
    }

    _renderFooter(isTr) {
        const footer = new St.BoxLayout({ style_class: 'mintweather-footer' });
        const mkBtn = (label, primary, onClick) => {
            const b = new St.Button({ label: label, x_expand: true, style_class: 'mintweather-action-btn' + (primary ? ' mintweather-action-primary' : '') });
            b.connect('clicked', () => { if (this.menu) this.menu.close(); onClick(); });
            return b;
        };
        footer.add_child(mkBtn(isTr ? 'Harita' : 'Map', true, () => this.openMapPicker()));
        footer.add_child(mkBtn('Radar', false, () => this._openRadar()));
        footer.add_child(mkBtn(isTr ? 'Ayarlar' : 'Settings', false, () => { if (typeof this.configureApplet === 'function') this.configureApplet(); }));
        footer.add_child(mkBtn(isTr ? 'Yenile' : 'Refresh', false, () => this._fetchAll()));
        this._contentBox.add_child(footer);
    }

    _renderPopup() {
        if (!this._contentBox) return;
        this._contentBox.destroy_all_children();
        const lang = effectiveLang(this.languageMode);
        const isTr = lang.startsWith('tr');

        if (!this._readings.length) {
            const msg = this._lastFetchFailed
                ? (isTr ? 'Hava verisi alınamadı. İnternet bağlantısını kontrol edip Yenile’ye basın.' : _('Unable to load weather data. Click Refresh Now.'))
                : (isTr ? 'Hava durumu yükleniyor...' : _('Loading...'));
            this._contentBox.add_child(new St.Label({ text: msg }));
            this._renderFooter(isTr);
            return;
        }

        const avg = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
        const tempC = avg(this._readings.map(r => r.tempC));
        const humidity = Math.round(avg(this._readings.map(r => r.humidity)));
        const windKmh = avg(this._readings.map(r => r.windKmh));
        const pressure = Math.round(avg(this._readings.map(r => r.pressureHpa || 1013)));
        const code = this._readings[0].code;
        const isDay = this._weatherData && this._weatherData.current ? this._weatherData.current.is_day === 1 : true;
        const feelsC = this._weatherData && this._weatherData.current && typeof this._weatherData.current.apparent_temperature === 'number' ? this._weatherData.current.apparent_temperature : tempC;
        const cs = this._getCelestialState();
        const moonInfo = this._getMoonPhaseInfo(new Date(), this.latitude);

        // Üst başlık (68px büyük simge + sistem yazı tipi)
        const header = new St.BoxLayout({ style_class: 'mintweather-header' });
        header.add_child(this._makeWeatherIcon(weatherIconBase(code, isDay), 68));
        const titleCol = new St.BoxLayout({ vertical: true, x_expand: true, y_align: Clutter.ActorAlign.CENTER });
        titleCol.add_child(new St.Label({ text: this.cityName || 'Konum', style_class: 'mintweather-city' }));
        titleCol.add_child(new St.Label({ text: weatherLabel(code, lang), style_class: 'mintweather-condition' }));
        titleCol.add_child(new St.Label({ text: this._readings.map(r => r.label).join(' · '), style_class: 'mintweather-muted' }));
        header.add_child(titleCol);
        const tempCol = new St.BoxLayout({ vertical: true, y_align: Clutter.ActorAlign.CENTER });
        tempCol.add_child(new St.Label({ text: this._formatTemp(tempC, false), style_class: 'mintweather-temp' }));
        if (this.showFeelsLike) tempCol.add_child(new St.Label({ text: (isTr ? 'Hiss. ' : 'Feels ') + this._formatTemp(feelsC, false), style_class: 'mintweather-muted', x_align: Clutter.ActorAlign.END }));
        header.add_child(tempCol);
        this._contentBox.add_child(header);

        // Favori konumlar
        const favs = this._getFavorites();
        const favRow = new St.BoxLayout({ style_class: 'mintweather-fav-row' });
        favs.slice(0, 4).forEach(f => {
            const active = Math.abs(f.lat - this.latitude) < 0.01 && Math.abs(f.lon - this.longitude) < 0.01;
            const fb = new St.Button({ label: f.name.split(',')[0], style_class: 'mintweather-fav-btn' + (active ? ' mintweather-fav-btn-active' : '') });
            fb.connect('clicked', () => this._selectFavorite(f));
            favRow.add_child(fb);
        });
        const isSaved = favs.some(f => Math.abs(f.lat - this.latitude) < 0.01 && Math.abs(f.lon - this.longitude) < 0.01);
        const starBtn = new St.Button({ label: isSaved ? '★' : '☆', style_class: 'mintweather-fav-btn' });
        starBtn.connect('clicked', () => this._toggleCurrentFavorite());
        favRow.add_child(starBtn);
        this._contentBox.add_child(favRow);

        if (code >= 95 || tempC <= 1 || windKmh >= 45) {
            const alertText = code >= 95 ? (isTr ? '⚠ Gökgürültülü fırtına uyarısı' : '⚠ Thunderstorm warning')
                : tempC <= 1 ? (isTr ? '⚠ Don riski — sıcaklık 1°C altında' : '⚠ Frost risk below 1°C')
                : (isTr ? '⚠ Kuvvetli rüzgar (' + this._formatWind(windKmh) + ')' : '⚠ Strong wind (' + this._formatWind(windKmh) + ')');
            this._contentBox.add_child(new St.Label({ text: alertText, style_class: 'mintweather-alert' }));
        }

        // Metrikler (2 sütun)
        const tiles = [];
        if (this.showHumidity) tiles.push({ l: isTr ? 'Nem' : 'Humidity', v: '%' + humidity, s: isTr ? 'Bağıl nem' : 'Relative' });
        if (this.showWind) {
            const deg = this._weatherData && this._weatherData.current ? (this._weatherData.current.wind_direction_10m || 0) : 0;
            const dArr = isTr ? DIRS.tr : DIRS.en;
            tiles.push({ l: isTr ? 'Rüzgar' : 'Wind', v: this._formatWind(windKmh), s: (isTr ? 'Yön: ' : 'Dir: ') + dArr[Math.round(((deg % 360) + 360) % 360 / 45) % 8] });
        }
        if (this.showPressure) tiles.push({ l: isTr ? 'Basınç' : 'Pressure', v: pressure + ' hPa', s: pressure >= 1018 ? (isTr ? 'Yüksek' : 'High') : pressure <= 1005 ? (isTr ? 'Alçak' : 'Low') : (isTr ? 'Normal' : 'Steady') });
        if (this.showUvIndex && this._weatherData && this._weatherData.hourly && this._weatherData.hourly.uv_index) {
            const uv = Math.round((this._weatherData.hourly.uv_index[new Date().getHours()] || 0) * 10) / 10;
            tiles.push({ l: 'UV', v: String(uv), s: uv >= 8 ? (isTr ? 'Çok yüksek' : 'Very high') : uv >= 6 ? (isTr ? 'Yüksek' : 'High') : uv >= 3 ? (isTr ? 'Orta' : 'Moderate') : (isTr ? 'Düşük' : 'Low') });
        }
        if (this.showAirQuality && this._airQuality) {
            tiles.push({ l: isTr ? 'Hava Kalitesi' : 'Air Quality', v: 'AQI ' + Math.round(this._airQuality.european_aqi || 0), s: 'PM2.5: ' + Math.round((this._airQuality.pm2_5 || 0) * 10) / 10 });
        }
        if (this.showSunTimes) tiles.push({ l: isTr ? 'Gün Doğumu / Batımı' : 'Sunrise / Sunset', v: cs.srStr + ' · ' + cs.ssStr, s: cs.isDay ? (isTr ? 'Gündüz' : 'Daytime') : (isTr ? 'Gece' : 'Night') });
        if (tiles.length) {
            for (let i = 0; i < tiles.length; i += 2) {
                const rowBox = new St.BoxLayout({ style_class: 'mintweather-grid' });
                for (let j = i; j < Math.min(i + 2, tiles.length); j++) {
                    const t = new St.BoxLayout({ vertical: true, x_expand: true, style_class: 'mintweather-metric-tile' });
                    t.add_child(new St.Label({ text: tiles[j].l, style_class: 'mintweather-muted' }));
                    t.add_child(new St.Label({ text: tiles[j].v, style_class: 'mintweather-metric-value' }));
                    t.add_child(new St.Label({ text: tiles[j].s, style_class: 'mintweather-muted' }));
                    rowBox.add_child(t);
                }
                this._contentBox.add_child(rowBox);
            }
        }

        // Gerçek fotoğraf Ay fazı kartı (76px)
        const moonCard = new St.BoxLayout({ style_class: 'mintweather-moon-card' });
        moonCard.add_child(this._createPhotorealisticMoonActor(76, moonInfo));
        const moonTxt = new St.BoxLayout({ vertical: true, x_expand: true, y_align: Clutter.ActorAlign.CENTER });
        moonTxt.add_child(new St.Label({ text: moonInfo.name, style_class: 'mintweather-metric-value' }));
        moonTxt.add_child(new St.Label({ text: (isTr ? 'Aydınlanma: %' : 'Illumination: ') + moonInfo.illumination + ' · ' + moonInfo.ageDays + (isTr ? ' gün' : ' d'), style_class: 'mintweather-muted' }));
        moonTxt.add_child(new St.Label({ text: moonInfo.north ? (isTr ? 'Kuzey yarımküre' : 'Northern hemisphere') : (isTr ? 'Güney yarımküre' : 'Southern hemisphere'), style_class: 'mintweather-muted' }));
        moonCard.add_child(moonTxt);
        this._contentBox.add_child(moonCard);

        const hourlyPoints = [];
        if (this._weatherData && this._weatherData.hourly && this._weatherData.hourly.time) {
            const times = this._weatherData.hourly.time;
            let startIdx = times.findIndex(t => Number((t || '').slice(11, 13)) === new Date().getHours());
            if (startIdx < 0) startIdx = 0;
            for (let k = startIdx; k < Math.min(times.length, startIdx + 12); k++) {
                hourlyPoints.push({
                    label: (times[k] || '').slice(11, 16),
                    tempC: this._weatherData.hourly.temperature_2m[k],
                    code: this._weatherData.hourly.weather_code[k],
                    precip: this._weatherData.hourly.precipitation_probability ? this._weatherData.hourly.precipitation_probability[k] : 0,
                    isDay: this._weatherData.hourly.is_day ? this._weatherData.hourly.is_day[k] === 1 : true
                });
            }
        }

        if (this.showChart && hourlyPoints.length >= 4) {
            const chartCard = new St.BoxLayout({ vertical: true, style_class: 'mintweather-card' });
            chartCard.add_child(new St.Label({ text: isTr ? '12 Saatlik Sıcaklık & Yağış' : '12-Hour Temp & Precip', style_class: 'mintweather-section-title' }));
            chartCard.add_child(this._buildForecastChart(hourlyPoints, Math.max(280, (Number(this.popupWidth) || 390) - 56)));
            this._contentBox.add_child(chartCard);
        }

        if (this.showHourly && hourlyPoints.length) {
            const hRow = new St.BoxLayout({ style_class: 'mintweather-hourly-row' });
            hourlyPoints.slice(0, 6).forEach((hp, idx) => {
                const cell = new St.BoxLayout({ vertical: true, x_expand: true, style_class: 'mintweather-hourly-item' });
                cell.add_child(new St.Label({ text: idx === 0 ? (isTr ? 'Şimdi' : 'Now') : hp.label.slice(0, 2), style_class: 'mintweather-muted', x_align: Clutter.ActorAlign.CENTER }));
                cell.add_child(this._makeWeatherIcon(weatherIconBase(hp.code, hp.isDay), 32));
                cell.add_child(new St.Label({ text: this._formatTemp(hp.tempC, false), style_class: 'mintweather-metric-value', x_align: Clutter.ActorAlign.CENTER }));
                cell.add_child(new St.Label({ text: hp.precip > 0 ? '%' + hp.precip : '—', style_class: 'mintweather-hourly-rain', x_align: Clutter.ActorAlign.CENTER }));
                hRow.add_child(cell);
            });
            this._contentBox.add_child(hRow);
        }

        if (this.showDaily && this._weatherData && this._weatherData.daily && this._weatherData.daily.time) {
            const dCard = new St.BoxLayout({ vertical: true, style_class: 'mintweather-card' });
            dCard.add_child(new St.Label({ text: isTr ? 'Günlük Tahmin' : 'Daily Forecast', style_class: 'mintweather-section-title' }));
            const count = Math.min(Math.max(3, Number(this.dailyDays) || 5), this._weatherData.daily.time.length);
            const gMin = Math.min(...this._weatherData.daily.temperature_2m_min.slice(0, count));
            const gMax = Math.max(...this._weatherData.daily.temperature_2m_max.slice(0, count));
            const gSpan = Math.max(1, gMax - gMin);
            for (let i = 0; i < count; i++) {
                const dt = new Date(this._weatherData.daily.time[i] + 'T12:00:00');
                const dayName = i === 0 ? (isTr ? 'Bugün' : 'Today') : (isTr ? DAYS_TR[dt.getDay()] : DAYS_EN[dt.getDay()]);
                const dMin = this._weatherData.daily.temperature_2m_min[i];
                const dMax = this._weatherData.daily.temperature_2m_max[i];
                const dProb = this._weatherData.daily.precipitation_probability_max ? (this._weatherData.daily.precipitation_probability_max[i] || 0) : 0;

                const row = new St.BoxLayout({ style_class: 'mintweather-daily-row' });
                row.add_child(new St.Label({ text: dayName, width: 52, y_align: Clutter.ActorAlign.CENTER }));
                row.add_child(this._makeWeatherIcon(weatherIconBase(this._weatherData.daily.weather_code[i], true), 28));
                row.add_child(new St.Label({ text: dProb > 0 ? '%' + dProb : '', width: 36, style_class: 'mintweather-hourly-rain', y_align: Clutter.ActorAlign.CENTER }));
                row.add_child(new St.Label({ text: this._formatTemp(dMin, false), width: 32, style_class: 'mintweather-muted', y_align: Clutter.ActorAlign.CENTER }));
                const track = new St.Widget({ style_class: 'mintweather-bar-track', y_align: Clutter.ActorAlign.CENTER });
                const fill = new St.Widget({ style_class: 'mintweather-bar-fill' });
                fill.set_position(Math.round(((dMin - gMin) / gSpan) * 72), 0);
                fill.set_size(Math.max(10, Math.round(((dMax - dMin) / gSpan) * 72)), 6);
                track.add_child(fill);
                row.add_child(track);
                row.add_child(new St.Label({ text: this._formatTemp(dMax, false), width: 32, style_class: 'mintweather-metric-value', x_align: Clutter.ActorAlign.END, y_align: Clutter.ActorAlign.CENTER }));
                dCard.add_child(row);
            }
            this._contentBox.add_child(dCard);
        }

        if (this.showProviderBreakdown && this._readings.length) {
            const pCard = new St.BoxLayout({ vertical: true, style_class: 'mintweather-card' });
            pCard.add_child(new St.Label({ text: isTr ? 'Sağlayıcı Karşılaştırması' : 'Provider Comparison', style_class: 'mintweather-section-title' }));
            this._readings.forEach(r => {
                const pr = new St.BoxLayout({ style_class: 'mintweather-provider-row' });
                pr.add_child(new St.Label({ text: r.label, x_expand: true }));
                pr.add_child(new St.Label({ text: '%' + Math.round(r.humidity) + ' · ' + this._formatWind(r.windKmh), style_class: 'mintweather-muted' }));
                pr.add_child(new St.Label({ text: this._formatTemp(r.tempC), style_class: 'mintweather-metric-value' }));
                pCard.add_child(pr);
            });
            this._contentBox.add_child(pCard);
        }

        this._renderFooter(isTr);
    }

    on_applet_clicked() { if (!this._isPanelEditMode()) this.menu.toggle(); }

    on_applet_removed_from_panel() {
        if (this._fsSignalId && this._fsSignalObj) { try { this._fsSignalObj.disconnect(this._fsSignalId); } catch (_e) {} this._fsSignalId = null; this._fsSignalObj = null; }
        this._destroyDesktopOverlay();
        if (this._timeoutId) { try { GLib.source_remove(this._timeoutId); } catch (_e) {} this._timeoutId = null; }
        if (this._fsWatchdogId) { try { GLib.source_remove(this._fsWatchdogId); } catch (_e) {} this._fsWatchdogId = null; }
        if (this.settings) { try { this.settings.finalize(); } catch (_e) {} }
    }
}

function main(metadata, orientation, panelHeight, instanceId) {
    return new MintWeatherApplet(metadata, orientation, panelHeight, instanceId);
}
`;
}

function buildPoFile(lang: string, entries: Record<string, string>): string {
  const header = `msgid ""
msgstr ""
"Project-Id-Version: Mint-Weather 3.2\\n"
"Language: ${lang}\\n"
"MIME-Version: 1.0\\n"
"Content-Type: text/plain; charset=UTF-8\\n"
"Content-Transfer-Encoding: 8bit\\n"
`;
  const body = Object.entries(entries)
    .map(([k, v]) => `\nmsgid "${k}"\nmsgstr "${v}"`)
    .join('\n');
  return header + body + '\n';
}

function buildInstallScript(config: AppletConfig): string {
  const uuid = sanitizeUuid(config.uuid);
  return `#!/usr/bin/env bash
set -euo pipefail

APPLET_UUID="${uuid}"
TARGET_DIR="$HOME/.local/share/cinnamon/applets/$APPLET_UUID"
SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"

echo "→ $APPLET_UUID kuruluyor..."
mkdir -p "$TARGET_DIR/icons" "$TARGET_DIR/horizons" "$TARGET_DIR/assets" "$TARGET_DIR/po"

cp "$SCRIPT_DIR/metadata.json" "$TARGET_DIR/"
cp "$SCRIPT_DIR/applet.js" "$TARGET_DIR/"
cp "$SCRIPT_DIR/settings-schema.json" "$TARGET_DIR/"
cp "$SCRIPT_DIR/stylesheet.css" "$TARGET_DIR/"
cp "$SCRIPT_DIR/map-picker.py" "$TARGET_DIR/"
chmod +x "$TARGET_DIR/map-picker.py"

if compgen -G "$SCRIPT_DIR/icons/*.svg" > /dev/null; then
  cp "$SCRIPT_DIR/icons/"*.svg "$TARGET_DIR/icons/"
fi
if compgen -G "$SCRIPT_DIR/horizons/*" > /dev/null; then
  cp "$SCRIPT_DIR/horizons/"* "$TARGET_DIR/horizons/"
fi
if compgen -G "$SCRIPT_DIR/assets/*" > /dev/null; then
  cp "$SCRIPT_DIR/assets/"* "$TARGET_DIR/assets/"
fi
if compgen -G "$SCRIPT_DIR/po/*" > /dev/null; then
  cp "$SCRIPT_DIR/po/"* "$TARGET_DIR/po/"
fi

echo "→ Çeviriler derleniyor (msgfmt varsa)..."
if command -v msgfmt >/dev/null 2>&1; then
  for pofile in "$SCRIPT_DIR/po/"*.po; do
    lang="$(basename "$pofile" .po)"
    mkdir -p "$HOME/.local/share/locale/$lang/LC_MESSAGES"
    msgfmt "$pofile" -o "$HOME/.local/share/locale/$lang/LC_MESSAGES/$APPLET_UUID.mo"
  done
fi

echo "✓ Kurulum tamamlandı!"
echo "  1) Cinnamon'u yenilemek için: Alt+F2 → r → Enter"
echo "  2) Etkileşimli harita için (yoksa): sudo apt install gir1.2-webkit2-4.1"
echo "  3) Sorun olursa hata kaydı: grep -i $APPLET_UUID ~/.xsession-errors | tail -n 30"
`;
}

function buildReadmeMd(config: AppletConfig): string {
  const uuid = sanitizeUuid(config.uuid);
  const repo = config.githubRepo.trim() || 'RedMoon37/Mint-Weather';
  const branch = config.githubBranch.trim() || 'main';
  return `# ${config.name}

Linux Mint Cinnamon 6.8+ için **frosted glass** tasarımlı, sistem yazı tipine uyumlu, gerçek fotoğraf Ay/Güneş ve bulutlu, camda yağmur/kar efektli ve **8 gerçekçi ufuk silüeti** seçenekli hava durumu applet’i.

- **UUID:** \`${uuid}\`
- **Gerçek Fotoğraf Gökyüzü:** \`assets/moon.jpg\`, \`assets/sun.png\`, \`assets/cloud-cumulus.png\`, \`assets/cloud-storm.png\`
- **Ufuk Silüetleri:** \`horizons/*.png\` (İstanbul Boğazı, Dağ Zirveleri, Çam Ormanı, Sahil & Fener, Çöl, Modern Şehir, Kır & Türbin)
- **Otomatik Güncelleme:** Açılır menüdeki **GitHub'dan Güncelle** düğmesi \`git pull\` + D-Bus \`ReloadXlet\` çalıştırır; ayrıca günde bir otomatik kontrol yapar.

## GitHub ile Kurulum

\`\`\`bash
git clone -b ${branch} https://github.com/${repo}.git ~/.local/share/cinnamon/applets/${uuid}
chmod +x ~/.local/share/cinnamon/applets/${uuid}/map-picker.py
\`\`\`
`;
}

export function generateAppletFiles(config: AppletConfig): GeneratedFile[] {
  const poFiles: GeneratedFile[] = [
    {
      filename: 'po/tr.po',
      language: 'po',
      description: 'Türkçe gettext çevirisi',
      content: buildPoFile('tr', {
        'Open Live Radar': 'Canlı Radarı Aç',
        'Refresh Now': 'Şimdi Yenile',
        'Loading...': 'Yükleniyor...',
        'Thunderstorm Warning': 'Fırtına Uyarısı',
        'Frost Risk': 'Don Riski',
        'Strong Wind': 'Kuvvetli Rüzgar',
        'Unable to load weather data. Click Refresh Now.':
          'Hava verisi alınamadı. Şimdi Yenile’ye tıklayın.',
      }),
    },
    {
      filename: 'po/de.po',
      language: 'po',
      description: 'Almanca gettext çevirisi',
      content: buildPoFile('de', {
        'Loading...': 'Wird geladen...',
        'Thunderstorm Warning': 'Gewitterwarnung',
        'Frost Risk': 'Frostgefahr',
        'Strong Wind': 'Starker Wind',
      }),
    },
    {
      filename: 'po/fr.po',
      language: 'po',
      description: 'Fransızca gettext çevirisi',
      content: buildPoFile('fr', {
        'Loading...': 'Chargement...',
        'Thunderstorm Warning': 'Alerte orage',
        'Frost Risk': 'Risque de gel',
        'Strong Wind': 'Vent fort',
      }),
    },
    {
      filename: 'po/es.po',
      language: 'po',
      description: 'İspanyolca gettext çevirisi',
      content: buildPoFile('es', {
        'Loading...': 'Cargando...',
        'Thunderstorm Warning': 'Alerta de tormenta',
        'Frost Risk': 'Riesgo de helada',
        'Strong Wind': 'Viento fuerte',
      }),
    },
    {
      filename: 'po/ru.po',
      language: 'po',
      description: 'Rusça gettext çevirisi',
      content: buildPoFile('ru', {
        'Loading...': 'Загрузка...',
        'Thunderstorm Warning': 'Гроза',
        'Frost Risk': 'Заморозки',
        'Strong Wind': 'Сильный ветер',
      }),
    },
  ];

  const iconFiles: GeneratedFile[] = BUNDLED_WEATHER_ICONS.map((icon) => ({
    filename: icon.filename,
    language: 'svg',
    description: icon.description,
    content: icon.svg,
  }));

  return [
    { filename: 'metadata.json', language: 'json', description: 'Mint-Weather kimlik ve sürüm bilgileri', content: buildMetadataJson(config) },
    { filename: 'applet.js', language: 'javascript', description: 'Cinnamon 6.8+ tam özellikli applet kodu', content: buildAppletJs(config) },
    { filename: 'settings-schema.json', language: 'json', description: '4 sekmeli yerel Cinnamon ayar şeması', content: buildSettingsSchemaJson(config) },
    { filename: 'map-picker.py', language: 'python', description: 'GTK3 + WebKit2 etkileşimli harita seçici', content: buildMapPickerPy() },
    { filename: 'stylesheet.css', language: 'css', description: 'Sistem yazı tipine uyumlu frosted glass stilleri', content: buildStylesheetCss(config) },
    { filename: 'install.sh', language: 'bash', description: 'Gökyüzü, ufuk silüetleri ve ikonları kuran betik', content: buildInstallScript(config) },
    { filename: 'README.md', language: 'markdown', description: 'Kurulum ve GitHub güncelleme özeti', content: buildReadmeMd(config) },
    ...poFiles,
    ...iconFiles,
  ];
}

export async function downloadAppletZip(config: AppletConfig): Promise<void> {
  const uuid = sanitizeUuid(config.uuid);
  const files = generateAppletFiles(config);
  const zip = new JSZip();
  const folder = zip.folder(uuid);
  if (!folder) return;

  for (const file of files) {
    if (file.filename === 'install.sh' || file.filename === 'map-picker.py') {
      folder.file(file.filename, file.content, { unixPermissions: '755' });
    } else {
      folder.file(file.filename, file.content);
    }
  }

  // Gerçek fotoğraf gökyüzü varlıklarını ve ufuk silüetlerini ZIP paketine ekle
  const binaryAssets: { path: string; url: string }[] = [
    { path: 'assets/moon.jpg', url: moonPhotoUrl },
    { path: 'assets/sun.png', url: sunPhotoUrl },
    { path: 'assets/cloud-cumulus.png', url: cloudCumulusUrl },
    { path: 'assets/cloud-storm.png', url: cloudStormUrl },
    ...Object.entries(HORIZON_IMAGE_URLS).map(([id, url]) => ({
      path: `horizons/${id}.png`,
      url,
    })),
  ];

  await Promise.all(
    binaryAssets.map(async (asset) => {
      try {
        const res = await fetch(asset.url);
        if (res.ok) {
          const buf = await res.arrayBuffer();
          folder.file(asset.path, buf);
        }
      } catch {
        // Tarayıcı ortamı dışında veya ağ hatasında sessizce geç
      }
    })
  );

  const blob = await zip.generateAsync({ type: 'blob', platform: 'UNIX' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${uuid}.zip`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
