import { useEffect, useState } from 'react';
import {
  Check,
  Loader2,
  LocateFixed,
  Plus,
  RotateCcw,
  Search,
  Star,
  X,
} from 'lucide-react';
import { searchCities } from '../services/weatherApi';
import {
  LANGUAGE_OPTIONS,
  LOCATION_PROVIDERS,
  MINT_ACCENTS,
  WEATHER_PROVIDERS,
  formatCityDisplayLabel,
  type AppletConfig,
  type CityOption,
  type GlassStyle,
  type LocationDetailLevel,
  type PanelDisplayMode,
} from '../types/applet';
import { HORIZON_OPTIONS } from '../utils/horizons';
import { LocationMapPicker } from './LocationMapPicker';

export type ConfigTab = 'sources' | 'appearance' | 'content' | 'identity';

interface ConfigSidebarProps {
  config: AppletConfig;
  activeTab: ConfigTab;
  locating: boolean;
  onTabChange: (tab: ConfigTab) => void;
  onChange: (patch: Partial<AppletConfig>) => void;
  onSelectCity: (city: CityOption) => void;
  onAddFavorite: (city: CityOption) => void;
  onRemoveFavorite: (cityId: string) => void;
  onDetectLocation: () => void;
  onReset: () => void;
}

const GLASS_STYLES: { id: GlassStyle; label: string }[] = [
  { id: 'frosted', label: 'Buzlu Cam' },
  { id: 'tinted', label: 'Koyu Cam' },
  { id: 'clear', label: 'Saydam' },
];

const DETAIL_LEVELS: { id: LocationDetailLevel; label: string }[] = [
  { id: 'street', label: 'Sokak' },
  { id: 'neighborhood', label: 'Mahalle' },
  { id: 'city', label: 'Şehir' },
];

const DISPLAY_MODES: { id: PanelDisplayMode; label: string }[] = [
  { id: 'icon-temp-condition', label: 'İkon + Sıcaklık + Durum' },
  { id: 'city-icon-temp-condition', label: 'Konum + İkon + Sıcaklık + Durum' },
  { id: 'icon-temp', label: 'İkon + Sıcaklık' },
  { id: 'city-icon-temp', label: 'Konum + İkon + Sıcaklık' },
  { id: 'icon-only', label: 'Sadece İkon' },
  { id: 'temp-only', label: 'Sadece Sıcaklık' },
];

const CINNAMON_VERSIONS = ['5.2', '5.4', '5.6', '5.8', '6.0', '6.2', '6.4', '6.6', '6.8'];

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-white/5"
    >
      <span className="text-[#dce1e7]">{label}</span>
      <span
        role="switch"
        aria-checked={checked}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-[#78c94b]' : 'bg-[#353b45]'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </span>
    </button>
  );
}

export function ConfigSidebar({
  config,
  activeTab,
  locating,
  onTabChange,
  onChange,
  onSelectCity,
  onAddFavorite,
  onRemoveFavorite,
  onDetectLocation,
  onReset,
}: ConfigSidebarProps) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<CityOption[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      setSearching(false);
      return;
    }

    const handle = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const items = await searchCities(trimmed);
        setResults(items);
      } catch {
        setSearchError('Şehir/sokak araması yapılamadı. Bağlantınızı kontrol edin.');
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => window.clearTimeout(handle);
  }, [query]);

  const isCurrentFavorite = config.favorites.some(
    (f) =>
      Math.abs(f.latitude - config.city.latitude) < 0.01 &&
      Math.abs(f.longitude - config.city.longitude) < 0.01
  );

  const toggleCinnamonVersion = (ver: string) => {
    const exists = config.cinnamonVersions.includes(ver);
    if (exists && config.cinnamonVersions.length === 1) return;
    const next = exists
      ? config.cinnamonVersions.filter((v) => v !== ver)
      : [...config.cinnamonVersions, ver].sort();
    onChange({ cinnamonVersions: next });
  };

  return (
    <aside className="flex w-full flex-col rounded-xl border border-[#2a3038] bg-[#191d22] lg:w-[368px] lg:shrink-0">
      <div className="grid grid-cols-4 gap-1 border-b border-[#2a3038] p-1.5">
        {(
          [
            { id: 'sources', label: 'Konum' },
            { id: 'appearance', label: 'Görünüm' },
            { id: 'content', label: 'İçerik' },
            { id: 'identity', label: 'Kimlik' },
          ] as { id: ConfigTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`rounded-md px-2 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeTab === tab.id
                ? 'bg-[#2a313a] text-white'
                : 'text-[#8e98a4] hover:text-[#dce1e7]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="desktop-scrollbar flex-1 space-y-5 overflow-y-auto p-4 max-h-[710px]">
        {activeTab === 'sources' && (
          <>
            {/* Küçük Haritadan Konum Seçme */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#c5ccd4]">Haritadan Konum Seç</p>
                <button
                  type="button"
                  onClick={onDetectLocation}
                  disabled={locating}
                  className="flex items-center gap-1 text-[11px] font-medium text-[#9ad975] hover:underline disabled:opacity-60"
                >
                  <LocateFixed size={12} className={locating ? 'animate-pulse' : ''} />
                  {locating ? 'Bulunuyor...' : 'Konumumu Bul'}
                </button>
              </div>
              <LocationMapPicker
                city={config.city}
                accentColor={config.accentColor}
                onSelectLocation={(resolved) => onSelectCity(resolved)}
              />
            </div>

            {/* Konum Etiketi Detay Seviyesi */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#c5ccd4]">Konum Gösterim Detayı</p>
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#2c333c] bg-[#13161a] p-1">
                {DETAIL_LEVELS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChange({ locationDetailLevel: d.id })}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      config.locationDetailLevel === d.id
                        ? 'bg-[#2a313a] text-white'
                        : 'text-[#8e98a4] hover:text-white'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sokak / Mahalle / Şehir Arama */}
            <div className="space-y-2">
              <label htmlFor="city-search" className="block text-xs font-semibold text-[#c5ccd4]">
                Sokak, Mahalle veya Şehir Ara
              </label>
              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7f8995]"
                />
                <input
                  id="city-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Örn: Moda Caddesi, Beşiktaş, Berlin..."
                  className="w-full rounded-lg border border-[#2f3640] bg-[#13161a] py-2 pl-9 pr-8 text-sm text-white placeholder-[#6d7682] focus:border-[#78c94b] focus:outline-none"
                />
                {searching && (
                  <Loader2
                    size={14}
                    className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[#8e98a4]"
                  />
                )}
              </div>

              {searchError && <p className="text-xs text-amber-400">{searchError}</p>}

              {results.length > 0 && (
                <div className="divide-y divide-[#282e36] rounded-lg border border-[#2f3640] bg-[#13161a]">
                  {results.map((city) => (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => {
                        onSelectCity(city);
                        setQuery('');
                        setResults([]);
                      }}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-white/5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-white">
                          {formatCityDisplayLabel(city, 'street')}
                        </p>
                        <p className="truncate text-[#8a94a0]">
                          {[city.name, city.country, city.source].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Favori Konumlar */}
            <div className="space-y-2 border-t border-[#262c34] pt-4">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#c5ccd4]">
                  <Star size={12} className="text-amber-300" />
                  Favori Konumlar ({config.favorites.length})
                </p>
                {!isCurrentFavorite && (
                  <button
                    type="button"
                    onClick={() => onAddFavorite(config.city)}
                    className="flex items-center gap-1 text-[11px] font-medium text-[#9ad975] hover:underline"
                  >
                    <Plus size={12} />
                    Seçiliyi Ekle
                  </button>
                )}
              </div>

              <div className="space-y-1">
                {config.favorites.map((fav) => {
                  const active =
                    Math.abs(fav.latitude - config.city.latitude) < 0.01 &&
                    Math.abs(fav.longitude - config.city.longitude) < 0.01;
                  return (
                    <div
                      key={fav.id}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                        active
                          ? 'border-[#78c94b] bg-[#78c94b]/10 text-white'
                          : 'border-[#2c333c] bg-[#15191e] text-[#c7cdd5]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectCity(fav)}
                        className="min-w-0 flex-1 truncate text-left font-medium hover:text-white"
                      >
                        {formatCityDisplayLabel(fav, config.locationDetailLevel)}
                      </button>
                      {config.favorites.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveFavorite(fav.id)}
                          className="rounded p-0.5 text-[#7f8995] hover:bg-white/10 hover:text-rose-300"
                          title="Favorilerden çıkar"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Hava Durumu Sağlayıcısı */}
            <div className="space-y-2 border-t border-[#262c34] pt-4">
              <p className="text-xs font-semibold text-[#c5ccd4]">Hava Durumu Sağlayıcısı</p>
              <div className="space-y-1.5">
                {WEATHER_PROVIDERS.map((p) => {
                  const active = config.weatherProvider === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onChange({ weatherProvider: p.id })}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#78c94b] bg-[#78c94b]/10 text-white'
                          : 'border-[#2c333c] bg-[#15191e] text-[#c7cdd5] hover:border-[#3d4652]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold">{p.label}</p>
                        <p className="text-[11px] text-[#8a94a0]">{p.desc}</p>
                      </div>
                      {active && <Check size={14} className="text-[#78c94b] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Otomatik Konum Sağlayıcısı */}
            <div className="space-y-2 border-t border-[#262c34] pt-4">
              <p className="text-xs font-semibold text-[#c5ccd4]">Otomatik Konum Sağlayıcısı</p>
              <div className="grid grid-cols-2 gap-1.5">
                {LOCATION_PROVIDERS.map((lp) => {
                  const active = config.locationProvider === lp.id;
                  return (
                    <button
                      key={lp.id}
                      type="button"
                      onClick={() => onChange({ locationProvider: lp.id })}
                      className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#78c94b] bg-[#78c94b]/10 text-white'
                          : 'border-[#2c333c] bg-[#15191e] text-[#c4cbd4] hover:border-[#3d4652]'
                      }`}
                    >
                      <p className="text-[11.5px] font-semibold">{lp.label}</p>
                      <p className="mt-0.5 text-[10px] leading-snug text-[#8a94a0]">{lp.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dil Seçimi (.po uyumlu 7 seçenek) */}
            <div className="space-y-2 border-t border-[#262c34] pt-4">
              <label htmlFor="lang-select" className="block text-xs font-semibold text-[#c5ccd4]">
                Dil (Otomatik .po Çeviri Paketi)
              </label>
              <select
                id="lang-select"
                value={config.language}
                onChange={(e) => onChange({ language: e.target.value as AppletConfig['language'] })}
                className="w-full rounded-lg border border-[#2f3640] bg-[#13161a] px-3 py-2 text-xs text-white focus:border-[#78c94b] focus:outline-none"
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {activeTab === 'appearance' && (
          <>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#c5ccd4]">Buzlu Cam Stili</p>
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#2c333c] bg-[#13161a] p-1">
                {GLASS_STYLES.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onChange({ glassStyle: g.id })}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      config.glassStyle === g.id
                        ? 'bg-[#2a313a] text-white'
                        : 'text-[#8e98a4] hover:text-white'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="darkness-range" className="text-xs font-semibold text-[#c5ccd4]">
                  Dark Sertlik (Koyuluk)
                </label>
                <span className="font-mono text-xs text-[#9ad975] tabular-nums">
                  %{config.darkness}
                </span>
              </div>
              <input
                id="darkness-range"
                type="range"
                min={10}
                max={96}
                step={2}
                value={config.darkness}
                onChange={(e) => onChange({ darkness: Number(e.target.value) })}
                className="w-full accent-[#78c94b]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="blur-range" className="text-xs font-semibold text-[#c5ccd4]">
                  Cam Bulanıklığı (Blur)
                </label>
                <span className="font-mono text-xs text-[#9ad975] tabular-nums">
                  {config.blurStrength}px
                </span>
              </div>
              <input
                id="blur-range"
                type="range"
                min={0}
                max={32}
                step={2}
                value={config.blurStrength}
                onChange={(e) => onChange({ blurStrength: Number(e.target.value) })}
                className="w-full accent-[#78c94b]"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#c5ccd4]">Vurgu Rengi</p>
              <div className="grid grid-cols-6 gap-2">
                {MINT_ACCENTS.map((accent) => {
                  const active = config.accentColor === accent.color;
                  return (
                    <button
                      key={accent.id}
                      type="button"
                      onClick={() => onChange({ accentColor: accent.color })}
                      className={`flex h-9 w-full items-center justify-center rounded-lg border transition-transform hover:scale-105 ${
                        active ? 'border-white ring-2 ring-white/30' : 'border-white/10'
                      }`}
                      style={{ backgroundColor: accent.color }}
                      title={accent.label}
                      aria-label={accent.label}
                    >
                      {active && <Check size={14} className="text-white drop-shadow" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#c5ccd4]">Panel Konumu</p>
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#2c333c] bg-[#13161a] p-1">
                {(
                  [
                    { id: 'bottom', label: 'Alt Panel' },
                    { id: 'top', label: 'Üst Panel' },
                  ] as const
                ).map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => onChange({ panelPosition: pos.id })}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      config.panelPosition === pos.id
                        ? 'bg-[#2a313a] text-white'
                        : 'text-[#8e98a4] hover:text-white'
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#c5ccd4]">Panel Gösterim Biçimi</p>
              <div className="space-y-1.5">
                {DISPLAY_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChange({ displayMode: m.id })}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                      config.displayMode === m.id
                        ? 'border-[#78c94b] bg-[#78c94b]/12 text-[#b6e699]'
                        : 'border-[#2c333c] bg-[#15191e] text-[#c4cbd4] hover:border-[#3d4652]'
                    }`}
                  >
                    <span>{m.label}</span>
                    {config.displayMode === m.id && <Check size={13} className="shrink-0" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-[#252b33] rounded-lg border border-[#2a3038] bg-[#15191e] px-2 py-1">
              <ToggleRow
                label="Panel simgesini otomatik ölçekle"
                checked={config.panelIconAutoScale}
                onChange={(v) => onChange({ panelIconAutoScale: v })}
              />
              <ToggleRow
                label="Animasyonlu hava simgeleri"
                checked={config.animatedIcons}
                onChange={(v) => onChange({ animatedIcons: v })}
              />
              <ToggleRow
                label="Gerçekçi bulut animasyonları"
                checked={config.showRealisticClouds}
                onChange={(v) => onChange({ showRealisticClouds: v })}
              />
              <ToggleRow
                label="Camda yağmur damlası / kar erimesi"
                checked={config.glassWeatherEffects}
                onChange={(v) => onChange({ glassWeatherEffects: v })}
              />
              <ToggleRow
                label="Güneş ve gerçekçi Ay yörüngesi"
                checked={config.showCelestialArc}
                onChange={(v) => onChange({ showCelestialArc: v })}
              />
              <ToggleRow
                label="Tam ekran uygulamada duraklat"
                checked={config.pauseOnFullscreen}
                onChange={(v) => onChange({ pauseOnFullscreen: v })}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="panel-icon-scale" className="text-xs font-semibold text-[#c5ccd4]">
                  Panel Simge Ölçeği
                </label>
                <span className="font-mono text-xs text-[#9ad975] tabular-nums">
                  %{config.panelIconScale}
                </span>
              </div>
              <input
                id="panel-icon-scale"
                type="range"
                min={50}
                max={150}
                step={5}
                value={config.panelIconScale}
                onChange={(e) => onChange({ panelIconScale: Number(e.target.value) })}
                className="w-full accent-[#78c94b]"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#c5ccd4]">Ufuk Silüeti</p>
              <div className="grid grid-cols-2 gap-1.5">
                {HORIZON_OPTIONS.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => onChange({ horizonStyle: h.id })}
                    className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                      config.horizonStyle === h.id
                        ? 'border-[#78c94b] bg-[#78c94b]/12 text-[#b6e699]'
                        : 'border-[#2c333c] bg-[#15191e] text-[#c4cbd4] hover:border-[#3d4652]'
                    }`}
                  >
                    <p className="text-xs font-medium leading-tight">{h.label}</p>
                    <p className="mt-0.5 truncate text-[10px] text-[#838e9a]">{h.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="horizon-height" className="text-[11px] font-semibold text-[#c5ccd4]">
                    Ufuk Yüksekliği
                  </label>
                  <span className="font-mono text-[11px] text-[#9ad975] tabular-nums">
                    {config.horizonHeight}px
                  </span>
                </div>
                <input
                  id="horizon-height"
                  type="range"
                  min={60}
                  max={240}
                  step={10}
                  value={config.horizonHeight}
                  onChange={(e) => onChange({ horizonHeight: Number(e.target.value) })}
                  className="w-full accent-[#78c94b]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="celestial-size" className="text-[11px] font-semibold text-[#c5ccd4]">
                    Ay / Güneş Boyutu
                  </label>
                  <span className="font-mono text-[11px] text-[#9ad975] tabular-nums">
                    {config.celestialSize}px
                  </span>
                </div>
                <input
                  id="celestial-size"
                  type="range"
                  min={64}
                  max={220}
                  step={4}
                  value={config.celestialSize}
                  onChange={(e) => onChange({ celestialSize: Number(e.target.value) })}
                  className="w-full accent-[#78c94b]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="popup-width" className="text-[11px] font-semibold text-[#c5ccd4]">
                    Menü Genişliği
                  </label>
                  <span className="font-mono text-[11px] text-[#9ad975] tabular-nums">
                    {config.popupWidth}px
                  </span>
                </div>
                <input
                  id="popup-width"
                  type="range"
                  min={340}
                  max={520}
                  step={10}
                  value={config.popupWidth}
                  onChange={(e) => onChange({ popupWidth: Number(e.target.value) })}
                  className="w-full accent-[#78c94b]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="popup-height" className="text-[11px] font-semibold text-[#c5ccd4]">
                    Menü Yüksekliği
                  </label>
                  <span className="font-mono text-[11px] text-[#9ad975] tabular-nums">
                    {config.popupHeight}px
                  </span>
                </div>
                <input
                  id="popup-height"
                  type="range"
                  min={320}
                  max={820}
                  step={20}
                  value={config.popupHeight}
                  onChange={(e) => onChange({ popupHeight: Number(e.target.value) })}
                  className="w-full accent-[#78c94b]"
                />
              </div>
            </div>
          </>
        )}

        {activeTab === 'content' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#c5ccd4]">Sıcaklık</p>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#2c333c] bg-[#13161a] p-1">
                  {(['C', 'F'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => onChange({ tempUnit: u })}
                      className={`rounded-md py-1 text-xs font-medium ${
                        config.tempUnit === u
                          ? 'bg-[#2a313a] text-white'
                          : 'text-[#8e98a4] hover:text-white'
                      }`}
                    >
                      °{u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#c5ccd4]">Radar</p>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#2c333c] bg-[#13161a] p-1">
                  {(
                    [
                      { id: 'windy', label: 'Windy' },
                      { id: 'rainviewer', label: 'RainV.' },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onChange({ radarProvider: r.id })}
                      className={`rounded-md py-1 text-xs font-medium ${
                        config.radarProvider === r.id
                          ? 'bg-[#2a313a] text-white'
                          : 'text-[#8e98a4] hover:text-white'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#c5ccd4]">Saat Formatı</p>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#2c333c] bg-[#13161a] p-1">
                  {(['24h', '12h'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => onChange({ clockFormat: f })}
                      className={`rounded-md py-1 text-xs font-medium ${
                        config.clockFormat === f
                          ? 'bg-[#2a313a] text-white'
                          : 'text-[#8e98a4] hover:text-white'
                      }`}
                    >
                      {f === '24h' ? '24s' : '12s'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#c5ccd4]">Rüzgar</p>
                <div className="grid grid-cols-3 gap-0.5 rounded-lg border border-[#2c333c] bg-[#13161a] p-1">
                  {(
                    [
                      { id: 'kmh', label: 'km/s' },
                      { id: 'ms', label: 'm/s' },
                      { id: 'mph', label: 'mph' },
                    ] as const
                  ).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onChange({ windUnit: u.id })}
                      className={`rounded-md py-1 text-[11px] font-medium ${
                        config.windUnit === u.id
                          ? 'bg-[#2a313a] text-white'
                          : 'text-[#8e98a4] hover:text-white'
                      }`}
                    >
                      {u.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="refresh-range" className="text-xs font-semibold text-[#c5ccd4]">
                  Yenileme Aralığı
                </label>
                <span className="font-mono text-xs text-[#9ad975] tabular-nums">
                  {config.refreshMinutes} dk
                </span>
              </div>
              <input
                id="refresh-range"
                type="range"
                min={5}
                max={60}
                step={5}
                value={config.refreshMinutes}
                onChange={(e) => onChange({ refreshMinutes: Number(e.target.value) })}
                className="w-full accent-[#78c94b]"
              />
            </div>

            <div className="divide-y divide-[#252b33] rounded-lg border border-[#2a3038] bg-[#15191e] px-2 py-1">
              <ToggleRow
                label="Şiddetli hava bildirimleri"
                checked={config.enableNotifications}
                onChange={(v) => onChange({ enableNotifications: v })}
              />
              <ToggleRow
                label="Çevrimdışı önbellek (cache)"
                checked={config.enableOfflineCache}
                onChange={(v) => onChange({ enableOfflineCache: v })}
              />
              <ToggleRow
                label="12 saatlik sıcaklık & yağış grafiği"
                checked={config.showChart}
                onChange={(v) => onChange({ showChart: v })}
              />
              <ToggleRow
                label="Hava kalitesi (AQI / PM2.5)"
                checked={config.showAirQuality}
                onChange={(v) => onChange({ showAirQuality: v })}
              />
              <ToggleRow
                label="UV indeksi"
                checked={config.showUvIndex}
                onChange={(v) => onChange({ showUvIndex: v })}
              />
              <ToggleRow
                label="Rüzgar yönü ve hızı"
                checked={config.showWind}
                onChange={(v) => onChange({ showWind: v })}
              />
              <ToggleRow
                label="Hissedilen sıcaklık"
                checked={config.showFeelsLike}
                onChange={(v) => onChange({ showFeelsLike: v })}
              />
              <ToggleRow
                label="Nem oranı"
                checked={config.showHumidity}
                onChange={(v) => onChange({ showHumidity: v })}
              />
              <ToggleRow
                label="Atmosfer basıncı"
                checked={config.showPressure}
                onChange={(v) => onChange({ showPressure: v })}
              />
              <ToggleRow
                label="Gün doğumu ve batımı"
                checked={config.showSunTimes}
                onChange={(v) => onChange({ showSunTimes: v })}
              />
              <ToggleRow
                label="Saatlik tahmin şeridi"
                checked={config.showHourly}
                onChange={(v) => onChange({ showHourly: v })}
              />
              <ToggleRow
                label="Günlük tahmin listesi"
                checked={config.showDaily}
                onChange={(v) => onChange({ showDaily: v })}
              />
              <ToggleRow
                label="Sağlayıcı karşılaştırması"
                checked={config.showProviderBreakdown}
                onChange={(v) => onChange({ showProviderBreakdown: v })}
              />
            </div>

            {config.showDaily && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="daily-days" className="text-xs font-semibold text-[#c5ccd4]">
                    Günlük Tahmin Süresi
                  </label>
                  <span className="font-mono text-xs text-[#9ad975] tabular-nums">
                    {config.dailyDays} gün
                  </span>
                </div>
                <input
                  id="daily-days"
                  type="range"
                  min={3}
                  max={7}
                  step={1}
                  value={config.dailyDays}
                  onChange={(e) => onChange({ dailyDays: Number(e.target.value) })}
                  className="w-full accent-[#78c94b]"
                />
              </div>
            )}
          </>
        )}

        {activeTab === 'identity' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="applet-name" className="block text-xs font-semibold text-[#c5ccd4]">
                Applet Adı
              </label>
              <input
                id="applet-name"
                type="text"
                value={config.name}
                onChange={(e) => onChange({ name: e.target.value })}
                className="w-full rounded-lg border border-[#2f3640] bg-[#13161a] px-3 py-2 text-sm text-white focus:border-[#78c94b] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="applet-uuid" className="block text-xs font-semibold text-[#c5ccd4]">
                UUID (Klasör Adı)
              </label>
              <input
                id="applet-uuid"
                type="text"
                value={config.uuid}
                onChange={(e) => onChange({ uuid: e.target.value })}
                className="w-full rounded-lg border border-[#2f3640] bg-[#13161a] px-3 py-2 font-mono text-xs text-white focus:border-[#78c94b] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="applet-author" className="block text-xs font-semibold text-[#c5ccd4]">
                  Geliştirici
                </label>
                <input
                  id="applet-author"
                  type="text"
                  value={config.author}
                  onChange={(e) => onChange({ author: e.target.value })}
                  className="w-full rounded-lg border border-[#2f3640] bg-[#13161a] px-3 py-2 text-xs text-white focus:border-[#78c94b] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="applet-version" className="block text-xs font-semibold text-[#c5ccd4]">
                  Sürüm
                </label>
                <input
                  id="applet-version"
                  type="text"
                  value={config.version}
                  onChange={(e) => onChange({ version: e.target.value })}
                  className="w-full rounded-lg border border-[#2f3640] bg-[#13161a] px-3 py-2 font-mono text-xs text-white focus:border-[#78c94b] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="applet-desc" className="block text-xs font-semibold text-[#c5ccd4]">
                Açıklama
              </label>
              <textarea
                id="applet-desc"
                rows={3}
                value={config.description}
                onChange={(e) => onChange({ description: e.target.value })}
                className="w-full resize-none rounded-lg border border-[#2f3640] bg-[#13161a] px-3 py-2 text-xs leading-relaxed text-white focus:border-[#78c94b] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#c5ccd4]">Cinnamon Sürümleri</p>
              <div className="flex flex-wrap gap-1.5">
                {CINNAMON_VERSIONS.map((ver) => {
                  const active = config.cinnamonVersions.includes(ver);
                  return (
                    <button
                      key={ver}
                      type="button"
                      onClick={() => toggleCinnamonVersion(ver)}
                      className={`rounded-md border px-2.5 py-1 font-mono text-xs transition-colors ${
                        active
                          ? 'border-[#78c94b] bg-[#78c94b]/15 text-[#b6e699]'
                          : 'border-[#2c333c] bg-[#15191e] text-[#8a94a0] hover:text-white'
                      }`}
                    >
                      {ver}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 border-t border-[#262c34] pt-4">
              <p className="text-xs font-semibold text-[#c5ccd4]">GitHub & Otomatik Güncelleme</p>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 space-y-1">
                  <label htmlFor="github-repo" className="block text-[11px] text-[#8e98a4]">
                    Depo (kullanici/depo)
                  </label>
                  <input
                    id="github-repo"
                    type="text"
                    value={config.githubRepo}
                    onChange={(e) => onChange({ githubRepo: e.target.value })}
                    placeholder="RedMoon37/Mint-Weather"
                    className="w-full rounded-lg border border-[#2f3640] bg-[#13161a] px-2.5 py-1.5 font-mono text-xs text-white placeholder-[#5e6772] focus:border-[#78c94b] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="github-branch" className="block text-[11px] text-[#8e98a4]">
                    Dal
                  </label>
                  <input
                    id="github-branch"
                    type="text"
                    value={config.githubBranch}
                    onChange={(e) => onChange({ githubBranch: e.target.value })}
                    placeholder="main"
                    className="w-full rounded-lg border border-[#2f3640] bg-[#13161a] px-2.5 py-1.5 font-mono text-xs text-white placeholder-[#5e6772] focus:border-[#78c94b] focus:outline-none"
                  />
                </div>
              </div>
              <ToggleRow
                label="Otomatik güncelleme kontrolü (günde 1)"
                checked={config.autoUpdateEnabled}
                onChange={(v) => onChange({ autoUpdateEnabled: v })}
              />
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-[#2a3038] p-3">
        <button
          type="button"
          onClick={onReset}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#2f3640] bg-[#15191e] px-3 py-2 text-xs font-medium text-[#b5bec8] transition-colors hover:border-[#404956] hover:text-white"
        >
          <RotateCcw size={13} />
          Varsayılan Ayarlara Dön
        </button>
      </div>
    </aside>
  );
}
