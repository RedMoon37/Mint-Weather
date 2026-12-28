import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { CodeViewer } from './components/CodeViewer';
import { ConfigSidebar, type ConfigTab } from './components/ConfigSidebar';
import { InstallGuide } from './components/InstallGuide';
import { MintAppletPreview } from './components/MintAppletPreview';
import {
  applyConditionOverride,
  detectCurrentLocation,
  fetchWeatherForCity,
} from './services/weatherApi';
import {
  DEFAULT_CONFIG,
  resolveEffectiveLanguage,
  type AppletConfig,
  type CityOption,
  type WeatherConditionOverride,
  type WeatherData,
} from './types/applet';
import { downloadAppletZip } from './utils/appletGenerator';

type MainView = 'preview' | 'code' | 'guide';

const STORAGE_KEY = 'mintweather_redmoon37_config_v3';

function loadSavedConfig(): AppletConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AppletConfig>;
    const savedVersions = Array.isArray(parsed.cinnamonVersions)
      ? parsed.cinnamonVersions
      : DEFAULT_CONFIG.cinnamonVersions;
    const mergedVersions = Array.from(new Set([...savedVersions, '6.6', '6.8'])).sort();
    const migratedName =
      !parsed.name || parsed.name === 'MintWeather' ? DEFAULT_CONFIG.name : parsed.name;
    const migratedUuid =
      !parsed.uuid ||
      parsed.uuid === 'mintweather@redmoon37' ||
      parsed.uuid === 'Mint-Weather'
        ? DEFAULT_CONFIG.uuid
        : parsed.uuid;
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      name: migratedName,
      uuid: migratedUuid,
      city: parsed.city?.latitude ? parsed.city : DEFAULT_CONFIG.city,
      favorites:
        Array.isArray(parsed.favorites) && parsed.favorites.length > 0
          ? parsed.favorites
          : DEFAULT_CONFIG.favorites,
      cinnamonVersions: mergedVersions,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export default function App() {
  const [config, setConfig] = useState<AppletConfig>(loadSavedConfig);
  const [view, setView] = useState<MainView>('preview');
  const [configTab, setConfigTab] = useState<ConfigTab>('sources');
  const [conditionOverride, setConditionOverride] = useState<WeatherConditionOverride>('live');

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const effectiveLang = useMemo(
    () => resolveEffectiveLanguage(config.language),
    [config.language]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Depolama erişilemiyorsa sessizce geç
    }
  }, [config]);

  const handleSelectCity = useCallback((city: CityOption) => {
    setConfig((prev) => ({ ...prev, city, locationMode: 'manual' }));
  }, []);

  const handleAddFavorite = useCallback((city: CityOption) => {
    setConfig((prev) => {
      const exists = prev.favorites.some(
        (f) =>
          Math.abs(f.latitude - city.latitude) < 0.01 &&
          Math.abs(f.longitude - city.longitude) < 0.01
      );
      if (exists) return prev;
      return { ...prev, favorites: [...prev.favorites, city] };
    });
  }, []);

  const handleRemoveFavorite = useCallback((cityId: string) => {
    setConfig((prev) => {
      const next = prev.favorites.filter((f) => f.id !== cityId);
      return next.length > 0 ? { ...prev, favorites: next } : prev;
    });
  }, []);

  const handleCycleCity = useCallback((direction: 1 | -1) => {
    setConfig((prev) => {
      if (prev.favorites.length < 2) return prev;
      const idx = prev.favorites.findIndex(
        (f) =>
          Math.abs(f.latitude - prev.city.latitude) < 0.01 &&
          Math.abs(f.longitude - prev.city.longitude) < 0.01
      );
      const currentIdx = idx >= 0 ? idx : 0;
      const nextIdx = (currentIdx + direction + prev.favorites.length) % prev.favorites.length;
      return { ...prev, city: prev.favorites[nextIdx] };
    });
  }, []);

  const handleDetectLocation = useCallback(async () => {
    setLocating(true);
    setError(null);
    try {
      const detected = await detectCurrentLocation(config.locationProvider);
      setConfig((prev) => ({ ...prev, city: detected }));
    } catch {
      setError('Otomatik konum alınamadı. Haritadan tıklayarak veya arama yaparak seçebilirsiniz.');
    } finally {
      setLocating(false);
    }
  }, [config.locationProvider]);

  const loadWeather = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchWeatherForCity(
        config.city,
        effectiveLang,
        config.weatherProvider,
        config.enableOfflineCache
      );
      setWeather(data);
    } catch {
      setError('Canlı hava durumu verisi alınamadı. Üstteki simülasyon seçeneklerini deneyin.');
    } finally {
      setLoading(false);
    }
  }, [config.city, config.weatherProvider, config.enableOfflineCache, effectiveLang]);

  useEffect(() => {
    loadWeather();
  }, [loadWeather]);

  const effectiveWeather = useMemo(() => {
    if (!weather) {
      if (conditionOverride === 'live') return null;
      return applyConditionOverride(
        {
          tempC: 18,
          feelsLikeC: 17,
          humidity: 60,
          windKmh: 14,
          windDirDeg: 45,
          pressureHpa: 1014,
          uvIndex: 3.2,
          weatherCode: 2,
          isDay: true,
          sunrise: '07:12',
          sunset: '18:04',
          updatedAt: new Date(),
          hourly: [],
          daily: [],
          alerts: [],
          providersUsed: [],
          activeSourceLabel: 'Simülasyon',
        },
        conditionOverride,
        effectiveLang
      );
    }
    return applyConditionOverride(weather, conditionOverride, effectiveLang);
  }, [weather, conditionOverride, effectiveLang]);

  const handlePatch = useCallback((patch: Partial<AppletConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleReset = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
    setConditionOverride('live');
  }, []);

  const handleDownloadZip = useCallback(async () => {
    setDownloading(true);
    try {
      await downloadAppletZip(config);
    } finally {
      window.setTimeout(() => setDownloading(false), 300);
    }
  }, [config]);

  const handleOpenSettings = useCallback(() => {
    setView('preview');
    setConfigTab('appearance');
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#131619] text-[#e6e9ec]">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-8 border-b border-[#242a32] bg-[#161a1e]/95 px-5 backdrop-blur-md">
        <button
          type="button"
          onClick={() => setView('preview')}
          className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          {config.name || 'Mint-Weather'}
        </button>

        <nav className="flex items-center gap-6 text-sm font-medium text-[#98a2ae]">
          {(
            [
              { id: 'preview', label: 'Önizleme' },
              { id: 'code', label: 'Kaynak Kodlar' },
              { id: 'guide', label: 'Kurulum Rehberi' },
            ] as { id: MainView; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                view === item.id ? 'text-white' : 'hover:text-white'
              }`}
            >
              {item.label}
              {view === item.id && (
                <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#78c94b]" />
              )}
            </button>
          ))}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={downloading}
            className="flex items-center gap-2 rounded-lg bg-[#69b53f] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5ca335] disabled:opacity-70 whitespace-nowrap shrink-0"
          >
            <Download size={14} />
            <span>{downloading ? 'Hazırlanıyor...' : 'ZIP İndir'}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 p-4 sm:p-6">
        {view === 'preview' && (
          <div className="flex flex-1 flex-col gap-5 lg:flex-row lg:items-stretch">
            <MintAppletPreview
              config={config}
              weather={effectiveWeather}
              loading={loading}
              locating={locating}
              error={error}
              conditionOverride={conditionOverride}
              onConditionOverrideChange={setConditionOverride}
              onCycleCity={handleCycleCity}
              onSelectCity={handleSelectCity}
              onRefresh={loadWeather}
              onDetectLocation={handleDetectLocation}
              onOpenSettings={handleOpenSettings}
            />
            <ConfigSidebar
              config={config}
              activeTab={configTab}
              locating={locating}
              onTabChange={setConfigTab}
              onChange={handlePatch}
              onSelectCity={handleSelectCity}
              onAddFavorite={handleAddFavorite}
              onRemoveFavorite={handleRemoveFavorite}
              onDetectLocation={handleDetectLocation}
              onReset={handleReset}
            />
          </div>
        )}

        {view === 'code' && (
          <CodeViewer config={config} onDownloadZip={handleDownloadZip} />
        )}

        {view === 'guide' && (
          <InstallGuide config={config} onDownloadZip={handleDownloadZip} />
        )}
      </main>
    </div>
  );
}
