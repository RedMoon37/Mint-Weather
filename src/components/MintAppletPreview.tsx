import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  ChevronLeft,
  ChevronRight,
  Droplets,
  ExternalLink,
  Gauge,
  Leaf,
  LocateFixed,
  Maximize2,
  Navigation2,
  Pause,
  RefreshCw,
  Settings2,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  Wifi,
  Wind,
} from 'lucide-react';
import {
  formatShortTime,
  formatTemp,
  formatWind,
  getAqiMeta,
  getCompassLabel,
  getRadarUrl,
  getUvMeta,
  getWeatherDescription,
} from '../services/weatherApi';
import {
  formatCityDisplayLabel,
  formatShortCityLabel,
  resolveEffectiveLanguage,
  type AppletConfig,
  type CityOption,
  type WeatherConditionOverride,
  type WeatherData,
} from '../types/applet';
import {
  AnimatedWeatherIcon,
  WeatherEventBackdrop,
  getWeatherKind,
} from './AnimatedWeatherIcon';
import { ForecastChart } from './ForecastChart';
import { CelestialSkyOverlay, RealisticMoon } from './RealisticCelestial';
import { RealisticWeatherOverlay } from './RealisticWeatherOverlay';
import {
  formatMinutesHHMM,
  getCelestialArcState,
  getMoonPhase,
} from '../utils/astronomy';

interface MintAppletPreviewProps {
  config: AppletConfig;
  weather: WeatherData | null;
  loading: boolean;
  locating: boolean;
  error: string | null;
  conditionOverride: WeatherConditionOverride;
  onConditionOverrideChange: (o: WeatherConditionOverride) => void;
  onCycleCity: (direction: 1 | -1) => void;
  onSelectCity: (city: CityOption) => void;
  onRefresh: () => void;
  onDetectLocation: () => void;
  onOpenSettings: () => void;
}

function MintLogoSvg({ color }: { color: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill={color} />
      <path
        d="M7.2 8.2v6.1a2.6 2.6 0 0 0 2.6 2.6h4.4a2.6 2.6 0 0 0 2.6-2.6v-3.5a2.1 2.1 0 0 0-2.1-2.1c-.9 0-1.7.5-2 1.3a2.1 2.1 0 0 0-3.9.4V8.2H7.2Z"
        fill="white"
      />
    </svg>
  );
}

const OVERRIDE_OPTIONS: { id: WeatherConditionOverride; label: string }[] = [
  { id: 'live', label: 'Canlı' },
  { id: 'clear', label: 'Açık' },
  { id: 'clear-night', label: 'Gece' },
  { id: 'partly-cloudy', label: 'Parçalı' },
  { id: 'rain', label: 'Yağmur' },
  { id: 'snow', label: 'Kar' },
  { id: 'storm', label: 'Fırtına' },
  { id: 'fog', label: 'Sis' },
];

export function MintAppletPreview({
  config,
  weather,
  loading,
  locating,
  error,
  conditionOverride,
  onConditionOverrideChange,
  onCycleCity,
  onRefresh,
  onDetectLocation,
  onOpenSettings,
}: MintAppletPreviewProps) {
  const [popupOpen, setPopupOpen] = useState(true);
  const [now, setNow] = useState(() => new Date());
  const [scrubMinutes, setScrubMinutes] = useState<number | null>(null);
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  });
  const [simFullscreen, setSimFullscreen] = useState(false);
  const [browserFullscreen, setBrowserFullscreen] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    const onFsChange = () => setBrowserFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const lang = resolveEffectiveLanguage(config.language);
  const isTr = lang === 'tr';

  const liveMinutes = now.getHours() * 60 + now.getMinutes();
  const activeMinutes = scrubMinutes ?? liveMinutes;
  const isAnimationsPaused = config.pauseOnFullscreen && (simFullscreen || browserFullscreen);

  const selectedDate = (() => {
    const [y, m, d] = selectedDateStr.split('-').map(Number);
    const hh = Math.floor(activeMinutes / 60);
    const mm = activeMinutes % 60;
    return new Date(y, (m || 1) - 1, d || 1, hh, mm);
  })();

  const moonPhase = getMoonPhase(selectedDate, config.city.latitude);
  const celestialArc = getCelestialArcState(
    activeMinutes,
    weather?.sunrise || '07:15',
    weather?.sunset || '18:05'
  );

  const clockString = now.toLocaleTimeString(isTr ? 'tr-TR' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: config.clockFormat === '12h',
  });

  const dateString = now.toLocaleDateString(isTr ? 'tr-TR' : 'en-US', {
    day: 'numeric',
    month: 'short',
  });

  const activeCode = weather?.weatherCode ?? 2;
  const activeIsDay = weather?.isDay ?? true;
  const weatherKind = getWeatherKind(activeCode, activeIsDay);

  const panelTempLabel = weather ? formatTemp(weather.tempC, config.tempUnit, true) : '--°';
  const conditionText = weather
    ? getWeatherDescription(weather.weatherCode, lang)
    : loading
      ? isTr
        ? 'Yükleniyor...'
        : 'Loading...'
      : isTr
        ? 'Veri yok'
        : 'No data';

  const popupLocationTitle = formatCityDisplayLabel(config.city, config.locationDetailLevel);
  const panelLocationTitle = formatShortCityLabel(config.city, config.locationDetailLevel);

  // Frosted Glass & Dark Sertlik
  const darknessRatio = Math.max(0, Math.min(100, config.darkness)) / 100;
  const isLightGlass = config.darkness < 30 && config.glassStyle !== 'tinted';

  const glassAlpha =
    config.glassStyle === 'clear'
      ? 0.14 + darknessRatio * 0.56
      : config.glassStyle === 'tinted'
        ? 0.34 + darknessRatio * 0.58
        : 0.22 + darknessRatio * 0.68;

  const popupBg = isLightGlass
    ? `rgba(232, 238, 245, ${(0.22 + (1 - darknessRatio) * 0.42).toFixed(2)})`
    : `rgba(14, 18, 24, ${glassAlpha.toFixed(2)})`;

  const panelBg = isLightGlass
    ? `rgba(230, 236, 242, ${(0.35 + (1 - darknessRatio) * 0.35).toFixed(2)})`
    : `rgba(12, 16, 21, ${Math.min(0.95, glassAlpha + 0.08).toFixed(2)})`;

  const surfaceBg = isLightGlass
    ? 'rgba(255, 255, 255, 0.36)'
    : `rgba(255, 255, 255, ${(0.04 + (1 - darknessRatio) * 0.05).toFixed(3)})`;

  const borderColor = isLightGlass
    ? 'rgba(255, 255, 255, 0.55)'
    : `rgba(255, 255, 255, ${(0.1 + (1 - darknessRatio) * 0.08).toFixed(2)})`;

  const textPrimary = isLightGlass ? 'text-[#141a21]' : 'text-[#f2f5f8]';
  const textMuted = isLightGlass ? 'text-[#394552]' : 'text-[#a3b0be]';

  const ambientBackdrop: Record<string, string> = {
    'clear-day':
      'radial-gradient(circle at 22% 24%, rgba(251,191,36,0.34), transparent 46%), radial-gradient(circle at 78% 72%, rgba(56,189,248,0.28), transparent 48%), linear-gradient(145deg, #1b2838 0%, #243b55 55%, #16222c 100%)',
    'clear-night':
      'radial-gradient(circle at 75% 22%, rgba(129,140,248,0.28), transparent 44%), radial-gradient(circle at 20% 78%, rgba(30,58,138,0.36), transparent 50%), linear-gradient(145deg, #0b1020 0%, #121a30 58%, #090d16 100%)',
    'partly-day':
      'radial-gradient(circle at 24% 25%, rgba(253,224,71,0.24), transparent 42%), radial-gradient(circle at 75% 65%, rgba(120,201,75,0.2), transparent 50%), linear-gradient(145deg, #1a2430 0%, #23313d 55%, #141c24 100%)',
    'partly-night':
      'radial-gradient(circle at 72% 26%, rgba(148,163,184,0.24), transparent 44%), radial-gradient(circle at 25% 75%, rgba(56,189,248,0.16), transparent 50%), linear-gradient(145deg, #101722 0%, #182330 60%, #0d121a 100%)',
    cloudy:
      'radial-gradient(circle at 50% 20%, rgba(148,163,184,0.26), transparent 48%), radial-gradient(circle at 20% 80%, rgba(100,116,139,0.25), transparent 48%), linear-gradient(145deg, #1d242b 0%, #29323c 55%, #161b21 100%)',
    fog:
      'radial-gradient(circle at 30% 35%, rgba(203,213,225,0.26), transparent 52%), radial-gradient(circle at 72% 68%, rgba(148,163,184,0.28), transparent 52%), linear-gradient(145deg, #212932 0%, #2d3741 55%, #192027 100%)',
    drizzle:
      'radial-gradient(circle at 26% 24%, rgba(56,189,248,0.24), transparent 48%), radial-gradient(circle at 76% 70%, rgba(125,211,252,0.18), transparent 48%), linear-gradient(145deg, #13202c 0%, #1b2f3f 56%, #101820 100%)',
    rain:
      'radial-gradient(circle at 24% 20%, rgba(14,165,233,0.28), transparent 48%), radial-gradient(circle at 78% 72%, rgba(59,130,246,0.22), transparent 50%), linear-gradient(145deg, #0f1a26 0%, #172738 56%, #0c131c 100%)',
    snow:
      'radial-gradient(circle at 26% 22%, rgba(224,242,254,0.3), transparent 46%), radial-gradient(circle at 76% 74%, rgba(147,197,253,0.25), transparent 50%), linear-gradient(145deg, #1f2b38 0%, #2c3e50 56%, #18212c 100%)',
    storm:
      'radial-gradient(circle at 65% 24%, rgba(250,204,21,0.18), transparent 36%), radial-gradient(circle at 28% 72%, rgba(56,189,248,0.22), transparent 52%), linear-gradient(145deg, #0d111a 0%, #192030 56%, #090c12 100%)',
  };

  const blurCss = config.blurStrength > 0 ? `blur(${config.blurStrength}px) saturate(145%)` : 'none';

  const handlePanelWheel = (e: React.WheelEvent<HTMLButtonElement>) => {
    if (config.favorites.length < 2) return;
    e.preventDefault();
    onCycleCity(e.deltaY > 0 ? 1 : -1);
  };

  const handlePanelAuxClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (e.button === 1) {
      e.preventDefault();
      onRefresh();
    }
  };

  const renderPanelContent = () => (
    <div
      className={`relative z-20 flex h-11 w-full items-center justify-between px-2.5 select-none ${textPrimary}`}
      style={{
        backgroundColor: panelBg,
        backdropFilter: blurCss,
        WebkitBackdropFilter: blurCss,
        borderTop: config.panelPosition === 'bottom' ? `1px solid ${borderColor}` : 'none',
        borderBottom: config.panelPosition === 'top' ? `1px solid ${borderColor}` : 'none',
      }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setPopupOpen((v) => !v)}
          className="flex items-center gap-2 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors hover:bg-white/10"
        >
          <MintLogoSvg color={config.accentColor} />
          <span className="hidden sm:inline">{isTr ? 'Menü' : 'Menu'}</span>
        </button>

        <div className="hidden items-center gap-1.5 px-2 text-xs md:flex opacity-75">
          <span className="truncate max-w-[160px] font-medium">{config.name}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div className={`hidden items-center gap-2 px-1 sm:flex ${textMuted}`}>
          <Wifi size={14} />
          <Volume2 size={14} />
          <BatteryCharging size={14} />
        </div>

        {/* Sol tık: menü · Orta tık: yenile · Fare tekerleği: favori şehir değiştir */}
        <button
          type="button"
          onClick={() => setPopupOpen((v) => !v)}
          onAuxClick={handlePanelAuxClick}
          onWheel={handlePanelWheel}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-1"
          style={{
            backgroundColor: popupOpen ? `${config.accentColor}2e` : surfaceBg,
            boxShadow: popupOpen ? `inset 0 -2px 0 ${config.accentColor}` : undefined,
            outlineColor: config.accentColor,
          }}
          title={`${popupLocationTitle} · Sol tık: Menü · Orta tık: Yenile · Tekerlek: Favoriler`}
        >
          {config.displayMode !== 'temp-only' && (
            <AnimatedWeatherIcon
              code={activeCode}
              isDay={activeIsDay}
              size={Math.round(
                (config.panelIconAutoScale ? 22 : 20) * ((config.panelIconScale || 100) / 100)
              )}
              animated={config.animatedIcons}
            />
          )}
          {(config.displayMode === 'city-icon-temp' ||
            config.displayMode === 'city-icon-temp-condition') && (
            <span className="max-w-[110px] truncate font-medium">{panelLocationTitle}</span>
          )}
          {config.displayMode !== 'icon-only' && <span>{panelTempLabel}</span>}
          {(config.displayMode === 'icon-temp-condition' ||
            config.displayMode === 'city-icon-temp-condition') && (
            <span className={`font-medium max-w-[130px] truncate ${textMuted}`}>
              · {conditionText}
            </span>
          )}
        </button>

        <div className="flex flex-col items-end justify-center px-1.5 leading-tight tabular-nums whitespace-nowrap">
          <span className="text-[11px] font-semibold">{clockString}</span>
          <span className={`text-[10px] ${textMuted}`}>{dateString}</span>
        </div>
      </div>
    </div>
  );

  const hasDetailRow =
    config.showFeelsLike ||
    config.showHumidity ||
    config.showWind ||
    config.showPressure ||
    config.showAirQuality ||
    config.showUvIndex ||
    config.showSunTimes;

  const aqiMeta = weather?.airQuality
    ? getAqiMeta(weather.airQuality.europeanAqi, lang)
    : null;
  const uvMeta = weather ? getUvMeta(weather.uvIndex, lang) : null;
  const radarUrl = getRadarUrl(config.city, config.radarProvider);

  return (
    <section className="flex min-w-0 flex-1 flex-col gap-3">
      {/* Araç Çubuğu: Hava olayları + Mevsim seçici + Konumum */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#2c3139] bg-[#1a1e24] p-1">
          {OVERRIDE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onConditionOverrideChange(opt.id)}
              className={`rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                conditionOverride === opt.id
                  ? 'bg-[#78c94b]/20 text-[#a8e284]'
                  : 'text-[#9aa3ae] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDetectLocation}
            disabled={locating}
            className="flex items-center gap-1.5 rounded-lg border border-[#2c3139] bg-[#1a1e24] px-3 py-2 text-xs font-medium text-[#d4dce5] transition-colors hover:border-[#3e4754] hover:text-white disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <LocateFixed size={13} className={locating ? 'animate-pulse text-[#78c94b]' : ''} />
            <span>{locating ? 'Bulunuyor...' : 'Konumum'}</span>
          </button>
        </div>
      </div>

      {/* Saf Applet Önizleme Sahnesi + Gerçekçi Güneş/Ay + Bulutlar + Cam Damlaları + Ufuk Silüeti */}
      <div
        className="relative flex min-h-[650px] flex-1 flex-col overflow-hidden rounded-xl border border-[#2b323b] shadow-xl transition-all duration-500"
        style={{
          background:
            config.showCelestialArc && !celestialArc.isDaytime
              ? 'radial-gradient(circle at 50% 25%, rgba(99,102,241,0.22), transparent 52%), linear-gradient(180deg, #070b17 0%, #0f172a 58%, #151c2e 100%)'
              : config.showCelestialArc && celestialArc.horizonFactor > 0.45
                ? 'radial-gradient(circle at 50% 72%, rgba(251,146,60,0.42), transparent 54%), linear-gradient(180deg, #1d2b44 0%, #3b3754 48%, #5b3b42 100%)'
                : ambientBackdrop[weatherKind] || ambientBackdrop['partly-day'],
        }}
      >
        <div
          className="pointer-events-none absolute right-[12%] top-[18%] h-52 w-52 rounded-full opacity-25 blur-2xl"
          style={{ backgroundColor: config.accentColor }}
          aria-hidden="true"
        />

        {/* Gerçekçi hareket eden Güneş & gerçek fotoğraf Ay */}
        <CelestialSkyOverlay
          arc={celestialArc}
          moonPhase={moonPhase}
          enabled={config.showCelestialArc}
          paused={isAnimationsPaused}
          moonSize={config.celestialSize}
        />

        {/* Gerçekçi bulutlar, camda yağmur/kar damlaları ve seçilebilir ufuk silüeti */}
        <RealisticWeatherOverlay
          kind={weatherKind}
          timeOfDay={
            !celestialArc.isDaytime
              ? 'night'
              : celestialArc.horizonFactor > 0.45
                ? 'golden'
                : 'day'
          }
          showClouds={config.showRealisticClouds}
          glassEffects={config.glassWeatherEffects}
          horizonStyle={config.horizonStyle}
          horizonOpacity={config.horizonOpacity}
          horizonHeight={config.horizonHeight}
          paused={isAnimationsPaused}
        />

        {isAnimationsPaused && (
          <div className="pointer-events-none absolute left-4 top-4 z-30 flex items-center gap-2 rounded-lg border border-amber-400/35 bg-[#12161c]/85 px-3 py-2 text-xs text-amber-200 backdrop-blur-md">
            <Pause size={13} />
            <span>Tam ekran uygulama algılandı · animasyonlar duraklatıldı</span>
          </div>
        )}

        {config.panelPosition === 'top' && renderPanelContent()}

        <div
          className={`relative z-10 flex flex-1 justify-end p-5 ${
            config.panelPosition === 'top' ? 'items-start' : 'items-end'
          }`}
        >
          {popupOpen ? (
            <div
              className={`relative overflow-hidden rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.45)] transition-all duration-200 ${textPrimary}`}
              style={{
                width: `min(100%, ${config.popupWidth}px)`,
                backgroundColor: popupBg,
                backdropFilter: blurCss,
                WebkitBackdropFilter: blurCss,
                border: `1px solid ${borderColor}`,
              }}
            >
              <WeatherEventBackdrop
                code={activeCode}
                isDay={activeIsDay}
                enabled={config.animatedEvents}
              />

              <div
                className="desktop-scrollbar relative z-10 space-y-2.5 overflow-y-auto p-4"
                style={{ maxHeight: `${Math.max(320, Math.min(820, config.popupHeight || 580))}px` }}
              >
                {/* Üst Başlık + Favori Geçiş */}
                <div
                  className="flex items-center justify-between gap-2 pb-2.5"
                  style={{ borderBottom: `1px solid ${borderColor}` }}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <AnimatedWeatherIcon
                      code={activeCode}
                      isDay={activeIsDay}
                      size={64}
                      animated={config.animatedIcons}
                    />
                    <div className="min-w-0">
                      {config.showLocationInPopup && (
                        <div className="flex items-center gap-1">
                          <p className={`truncate text-sm font-semibold ${textPrimary}`}>
                            {popupLocationTitle}
                          </p>
                          {config.favorites.length > 1 && (
                            <div className="flex items-center shrink-0">
                              <button
                                type="button"
                                onClick={() => onCycleCity(-1)}
                                className="rounded p-0.5 hover:bg-white/10"
                                title="Önceki favori konum"
                              >
                                <ChevronLeft size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => onCycleCity(1)}
                                className="rounded p-0.5 hover:bg-white/10"
                                title="Sonraki favori konum"
                              >
                                <ChevronRight size={13} />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                      <p className={`truncate text-xs ${textMuted}`}>{conditionText}</p>
                      <p className={`truncate text-[10.5px] ${textMuted}`}>
                        {weather?.fromCache
                          ? isTr
                            ? 'Çevrimdışı önbellekten gösteriliyor'
                            : 'Offline cache'
                          : conditionOverride !== 'live'
                            ? isTr
                              ? 'Simülasyon önizlemesi'
                              : 'Simulation preview'
                            : weather?.activeSourceLabel || 'Open-Meteo'}
                      </p>
                    </div>
                  </div>
                  <div
                    className="text-4xl font-bold leading-none tabular-nums shrink-0 tracking-tight"
                    style={{ color: config.accentColor }}
                  >
                    {weather ? formatTemp(weather.tempC, config.tempUnit, false) : '--°'}
                  </div>
                </div>

                {/* Şiddetli Hava Uyarıları */}
                {config.enableNotifications && weather && weather.alerts.length > 0 && (
                  <div className="space-y-1.5">
                    {weather.alerts.map((alert) => (
                      <div
                        key={alert.id}
                        className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] ${
                          alert.severity === 'critical'
                            ? 'border-rose-400/40 bg-rose-500/18 text-rose-100'
                            : alert.severity === 'warning'
                              ? 'border-amber-400/40 bg-amber-500/16 text-amber-100'
                              : 'border-sky-400/35 bg-sky-500/14 text-sky-100'
                        }`}
                      >
                        <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold">{alert.title}</p>
                          <p className="opacity-85">{alert.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {error && !weather ? (
                  <div
                    className={`rounded-xl p-3 text-xs ${textMuted}`}
                    style={{ backgroundColor: surfaceBg, border: `1px solid ${borderColor}` }}
                  >
                    {error}
                  </div>
                ) : null}

                {/* Detaylar: Hissedilen, Nem, Rüzgar+Yön Oku, Basınç, AQI, UV, Güneş */}
                {weather && hasDetailRow && (
                  <div
                    className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl p-3 text-xs"
                    style={{ backgroundColor: surfaceBg, border: `1px solid ${borderColor}` }}
                  >
                    {config.showFeelsLike && (
                      <div className="flex items-center justify-between gap-2">
                        <span className={textMuted}>{isTr ? 'Hissedilen' : 'Feels like'}</span>
                        <span className={`font-semibold tabular-nums ${textPrimary}`}>
                          {formatTemp(weather.feelsLikeC, config.tempUnit)}
                        </span>
                      </div>
                    )}
                    {config.showHumidity && (
                      <div className="flex items-center justify-between gap-2">
                        <span className={`flex items-center gap-1 ${textMuted}`}>
                          <Droplets size={12} aria-hidden="true" />
                          {isTr ? 'Nem' : 'Humidity'}
                        </span>
                        <span className={`font-semibold tabular-nums ${textPrimary}`}>
                          %{weather.humidity}
                        </span>
                      </div>
                    )}
                    {config.showWind && (
                      <div className="flex items-center justify-between gap-1.5">
                        <span className={`flex items-center gap-1 ${textMuted}`}>
                          <Wind size={12} aria-hidden="true" />
                          {isTr ? 'Rüzgar' : 'Wind'}
                        </span>
                        <span className={`flex items-center gap-1 font-semibold tabular-nums ${textPrimary}`}>
                          <Navigation2
                            size={11}
                            style={{ transform: `rotate(${weather.windDirDeg}deg)` }}
                            className="opacity-85"
                            aria-hidden="true"
                          />
                          {formatWind(weather.windKmh, config.windUnit)}{' '}
                          <span className={`text-[10px] font-medium ${textMuted}`}>
                            {getCompassLabel(weather.windDirDeg, lang)}
                          </span>
                        </span>
                      </div>
                    )}
                    {config.showPressure && (
                      <div className="flex items-center justify-between gap-2">
                        <span className={`flex items-center gap-1 ${textMuted}`}>
                          <Gauge size={12} aria-hidden="true" />
                          {isTr ? 'Basınç' : 'Pressure'}
                        </span>
                        <span className={`font-semibold tabular-nums ${textPrimary}`}>
                          {weather.pressureHpa} hPa
                        </span>
                      </div>
                    )}
                    {config.showAirQuality && weather.airQuality && aqiMeta && (
                      <div className="flex items-center justify-between gap-2">
                        <span className={`flex items-center gap-1 ${textMuted}`}>
                          <Leaf size={12} aria-hidden="true" />
                          AQI
                        </span>
                        <span className="flex items-center gap-1 font-semibold tabular-nums">
                          <span style={{ color: aqiMeta.color }}>
                            {weather.airQuality.europeanAqi}
                          </span>
                          <span className={`text-[10px] font-normal ${textMuted}`}>
                            {aqiMeta.label}
                          </span>
                        </span>
                      </div>
                    )}
                    {config.showUvIndex && uvMeta && (
                      <div className="flex items-center justify-between gap-2">
                        <span className={`flex items-center gap-1 ${textMuted}`}>
                          <Sun size={12} aria-hidden="true" />
                          UV
                        </span>
                        <span className="flex items-center gap-1 font-semibold tabular-nums">
                          <span style={{ color: uvMeta.color }}>{weather.uvIndex}</span>
                          <span className={`text-[10px] font-normal ${textMuted}`}>
                            {uvMeta.label}
                          </span>
                        </span>
                      </div>
                    )}
                    {config.showSunTimes && (
                      <div
                        className="col-span-2 flex items-center justify-between gap-3 pt-2"
                        style={{ borderTop: `1px solid ${borderColor}` }}
                      >
                        <span className={`flex items-center gap-1.5 ${textMuted}`}>
                          <Sunrise size={12} aria-hidden="true" />
                          <span className={`tabular-nums ${textPrimary}`}>
                            {formatShortTime(weather.sunrise, config.clockFormat)}
                          </span>
                        </span>
                        {config.showAirQuality && weather.airQuality && (
                          <span className={`text-[10.5px] tabular-nums ${textMuted}`}>
                            PM2.5 {weather.airQuality.pm25} µg/m³
                          </span>
                        )}
                        <span className={`flex items-center gap-1.5 ${textMuted}`}>
                          <Sunset size={12} aria-hidden="true" />
                          <span className={`tabular-nums ${textPrimary}`}>
                            {formatShortTime(weather.sunset, config.clockFormat)}
                          </span>
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Ay Evresi ve Gerçekçi Krater Önizlemesi */}
                <div
                  className="flex items-center justify-between gap-3 rounded-xl px-3 py-2"
                  style={{ backgroundColor: surfaceBg, border: `1px solid ${borderColor}` }}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <RealisticMoon phaseInfo={moonPhase} size={62} />
                    <div className="min-w-0">
                      <p className={`truncate text-xs font-semibold ${textPrimary}`}>
                        {isTr ? moonPhase.nameTr : moonPhase.nameEn}
                      </p>
                      <p className={`truncate text-[10.5px] ${textMuted}`}>
                        {moonPhase.isNorthernHemisphere
                          ? isTr
                            ? 'Kuzey Yarımküre'
                            : 'Northern Hemisphere'
                          : isTr
                            ? 'Güney Yarımküre'
                            : 'Southern Hemisphere'}{' '}
                        · {moonPhase.ageDays} {isTr ? 'günlük' : 'days'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <p className={`text-sm font-bold ${textPrimary}`}>
                      %{moonPhase.illumination}
                    </p>
                    <p className={`text-[10px] ${textMuted}`}>
                      {isTr ? 'Aydınlık' : 'Lit'}
                    </p>
                  </div>
                </div>

                {/* 12 Saatlik Sıcaklık & Yağış Grafiği */}
                {weather && config.showChart && weather.hourly.length >= 3 && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={`font-semibold ${textMuted}`}>
                        {isTr ? '12 Saatlik Eğilim & Yağış' : '12-Hour Trend & Rain'}
                      </span>
                      <span className="text-[10px] text-sky-300/80">
                        {isTr ? 'Mavi bar: yağış %' : 'Blue bar: precip %'}
                      </span>
                    </div>
                    <div
                      className="rounded-xl px-2 py-2"
                      style={{ backgroundColor: surfaceBg, border: `1px solid ${borderColor}` }}
                    >
                      <ForecastChart
                        hourly={weather.hourly}
                        tempUnit={config.tempUnit}
                        clockFormat={config.clockFormat}
                        accentColor={config.accentColor}
                        isLightGlass={isLightGlass}
                      />
                    </div>
                  </div>
                )}

                {/* Saatlik Tahmin Şeridi */}
                {weather && config.showHourly && weather.hourly.length > 0 && (
                  <div className="space-y-1">
                    <p className={`text-[11px] font-semibold ${textMuted}`}>
                      {isTr ? 'Saatlik Tahmin' : 'Hourly Forecast'}
                    </p>
                    <div
                      className="grid grid-cols-6 gap-1 rounded-xl p-2 text-center"
                      style={{ backgroundColor: surfaceBg, border: `1px solid ${borderColor}` }}
                    >
                      {weather.hourly.slice(0, 6).map((h, i) => (
                        <div key={`${h.time}-${i}`} className="flex flex-col items-center gap-0.5">
                          <span className={`text-[10px] tabular-nums ${textMuted}`}>
                            {i === 0
                              ? isTr
                                ? 'Şimdi'
                                : 'Now'
                              : formatShortTime(h.time, config.clockFormat).replace(' ', '')}
                          </span>
                          <AnimatedWeatherIcon
                            code={h.weatherCode}
                            isDay={h.isDay}
                            size={28}
                            animated={config.animatedIcons}
                          />
                          <span className={`text-[11px] font-semibold tabular-nums ${textPrimary}`}>
                            {formatTemp(h.tempC, config.tempUnit, false)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Günlük Tahmin */}
                {weather && config.showDaily && weather.daily.length > 0 && (
                  <div className="space-y-1">
                    <p className={`text-[11px] font-semibold ${textMuted}`}>
                      {isTr
                        ? `${config.dailyDays} Günlük Tahmin`
                        : `${config.dailyDays}-Day Forecast`}
                    </p>
                    <div
                      className="rounded-xl px-2.5"
                      style={{ backgroundColor: surfaceBg, border: `1px solid ${borderColor}` }}
                    >
                      {weather.daily.slice(0, config.dailyDays).map((d, idx) => (
                        <div
                          key={d.date}
                          className="flex items-center justify-between gap-2 py-1.5 text-xs"
                          style={{
                            borderTop: idx > 0 ? `1px solid ${borderColor}` : 'none',
                          }}
                        >
                          <span className={`w-12 font-medium ${textPrimary}`}>{d.dayName}</span>
                          <div className="flex items-center gap-2">
                            <AnimatedWeatherIcon
                              code={d.weatherCode}
                              isDay={true}
                              size={26}
                              animated={config.animatedIcons}
                            />
                            <span className={`w-8 text-right text-[11px] tabular-nums ${textMuted}`}>
                              {d.precipitationProb > 0 ? `%${d.precipitationProb}` : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 tabular-nums">
                            <span className={textMuted}>
                              {formatTemp(d.tempMinC, config.tempUnit, false)}
                            </span>
                            <span className={`font-semibold ${textPrimary}`}>
                              {formatTemp(d.tempMaxC, config.tempUnit, false)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sağlayıcı Karşılaştırması */}
                {weather &&
                  config.showProviderBreakdown &&
                  weather.providersUsed.length > 0 &&
                  conditionOverride === 'live' && (
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-[11px]"
                      style={{ backgroundColor: surfaceBg, border: `1px solid ${borderColor}` }}
                    >
                      {weather.providersUsed.map((p) => (
                        <div key={p.provider} className="flex items-center gap-1 tabular-nums">
                          <span className={textMuted}>{p.label}</span>
                          <span className={`font-semibold ${textPrimary}`}>
                            {formatTemp(p.tempC, config.tempUnit, false)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                {/* Alt Çubuk: Radar + Yenile + Ayarlar */}
                <div
                  className={`flex items-center justify-between gap-2 pt-2 text-[11px] ${textMuted}`}
                  style={{ borderTop: `1px solid ${borderColor}` }}
                >
                  <a
                    href={radarUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 rounded-md px-2 py-1 transition-colors hover:bg-white/10"
                  >
                    <ExternalLink size={12} />
                    <span>{config.radarProvider === 'rainviewer' ? 'RainViewer' : 'Windy Radar'}</span>
                  </a>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={onRefresh}
                      disabled={loading}
                      className="flex items-center gap-1 rounded-md px-2 py-1 transition-colors hover:bg-white/10 disabled:opacity-50"
                    >
                      <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
                      <span>{isTr ? 'Yenile' : 'Refresh'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="flex items-center gap-1 rounded-md px-2 py-1 transition-colors hover:bg-white/10"
                    >
                      <Settings2 size={12} />
                      <span>{isTr ? 'Ayarlar' : 'Settings'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setPopupOpen(true)}
              className="rounded-lg border border-white/20 bg-black/45 px-4 py-2 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-black/60"
            >
              Applet menüsünü açmak için paneldeki hava durumu öğesine tıklayın
            </button>
          )}
        </div>

        {config.panelPosition === 'bottom' && renderPanelContent()}
      </div>

      {/* Gün Doğumu / Batımı Zaman & Tarih Simülatörü + Tam Ekran Testi */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2a3038] bg-[#191d22] px-3.5 py-2.5 text-xs">
        <div className="flex flex-1 min-w-[240px] items-center gap-3">
          <span className="font-mono font-semibold text-[#e6e9ec] tabular-nums w-12">
            {formatMinutesHHMM(activeMinutes)}
          </span>
          <input
            type="range"
            min={0}
            max={1439}
            step={5}
            value={activeMinutes}
            onChange={(e) => setScrubMinutes(Number(e.target.value))}
            aria-label="Saat kaydırıcı (gün doğumu ve batımı)"
            className="flex-1 accent-[#78c94b]"
          />
          {scrubMinutes !== null && (
            <button
              type="button"
              onClick={() => setScrubMinutes(null)}
              className="rounded px-2 py-1 text-[11px] text-[#a8e284] hover:bg-white/5 whitespace-nowrap"
            >
              Şimdi
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            type="date"
            value={selectedDateStr}
            onChange={(e) => setSelectedDateStr(e.target.value)}
            aria-label="Ay evresi tarihi"
            className="rounded-lg border border-[#2f3640] bg-[#13161a] px-2.5 py-1.5 font-mono text-[11px] text-[#dce2e8] focus:border-[#78c94b] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSimFullscreen((v) => !v)}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              simFullscreen
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                : 'border-[#2f3640] bg-[#13161a] text-[#c8d0d8] hover:text-white'
            }`}
          >
            <Maximize2 size={12} />
            <span>{simFullscreen ? 'Tam Ekranı Kapat' : 'Tam Ekran Testi'}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8f98a3]">
        <span>
          {config.uuid} · {celestialArc.isDaytime ? 'Gündüz yayı' : `Gece yayı · ${moonPhase.nameTr}`}
        </span>
        <span>
          Panelde orta tık: yenile · Fare tekerleği: favori şehir değiştir
        </span>
      </div>
    </section>
  );
}
