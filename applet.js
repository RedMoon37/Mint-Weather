try {
    imports.gi.versions.Soup = '3.0';
} catch (_e) {
    // Soup sürümü önceden yüklenmiş olabilir
}

const Applet = imports.ui.applet;
const PopupMenu = imports.ui.popupMenu;
const Settings = imports.ui.settings;
const Main = imports.ui.main;
const St = imports.gi.St;
const GLib = imports.gi.GLib;
const Soup = imports.gi.Soup;
const Pango = imports.gi.Pango;
const Clutter = imports.gi.Clutter;

const UUID = 'Mint-Weather@RedMoon37';
const DEFAULT_REFRESH_MINUTES = 30;
const RETRY_INTERVAL_SECONDS = 120;    // Hata durumunda 2 dakika

const WMO_WEATHER_CODES = {
    0: { text: 'Açık', dayIcon: 'weather-clear-symbolic', nightIcon: 'weather-clear-night-symbolic' },
    1: { text: 'Çoğunlukla Açık', dayIcon: 'weather-few-clouds-symbolic', nightIcon: 'weather-few-clouds-night-symbolic' },
    2: { text: 'Parçalı Bulutlu', dayIcon: 'weather-few-clouds-symbolic', nightIcon: 'weather-few-clouds-night-symbolic' },
    3: { text: 'Kapalı', dayIcon: 'weather-overcast-symbolic', nightIcon: 'weather-overcast-symbolic' },
    45: { text: 'Sisli', dayIcon: 'weather-fog-symbolic', nightIcon: 'weather-fog-symbolic' },
    48: { text: 'Kırağılı Sis', dayIcon: 'weather-fog-symbolic', nightIcon: 'weather-fog-symbolic' },
    51: { text: 'Hafif Çisenti', dayIcon: 'weather-showers-scattered-symbolic', nightIcon: 'weather-showers-scattered-symbolic' },
    53: { text: 'Çisenti', dayIcon: 'weather-showers-scattered-symbolic', nightIcon: 'weather-showers-scattered-symbolic' },
    55: { text: 'Yoğun Çisenti', dayIcon: 'weather-showers-symbolic', nightIcon: 'weather-showers-symbolic' },
    56: { text: 'Hafif Dondurucu Çisenti', dayIcon: 'weather-showers-scattered-symbolic', nightIcon: 'weather-showers-scattered-symbolic' },
    57: { text: 'Dondurucu Çisenti', dayIcon: 'weather-showers-symbolic', nightIcon: 'weather-showers-symbolic' },
    61: { text: 'Hafif Yağmur', dayIcon: 'weather-showers-scattered-symbolic', nightIcon: 'weather-showers-scattered-symbolic' },
    63: { text: 'Yağmurlu', dayIcon: 'weather-showers-symbolic', nightIcon: 'weather-showers-symbolic' },
    65: { text: 'Şiddetli Yağmur', dayIcon: 'weather-showers-symbolic', nightIcon: 'weather-showers-symbolic' },
    66: { text: 'Hafif Dondurucu Yağmur', dayIcon: 'weather-showers-scattered-symbolic', nightIcon: 'weather-showers-scattered-symbolic' },
    67: { text: 'Dondurucu Yağmur', dayIcon: 'weather-showers-symbolic', nightIcon: 'weather-showers-symbolic' },
    71: { text: 'Hafif Kar Yağışı', dayIcon: 'weather-snow-symbolic', nightIcon: 'weather-snow-symbolic' },
    73: { text: 'Kar Yağışlı', dayIcon: 'weather-snow-symbolic', nightIcon: 'weather-snow-symbolic' },
    75: { text: 'Yoğun Kar Yağışı', dayIcon: 'weather-snow-symbolic', nightIcon: 'weather-snow-symbolic' },
    77: { text: 'Kar Taneleri', dayIcon: 'weather-snow-symbolic', nightIcon: 'weather-snow-symbolic' },
    80: { text: 'Hafif Sağanak', dayIcon: 'weather-showers-scattered-symbolic', nightIcon: 'weather-showers-scattered-symbolic' },
    81: { text: 'Sağanak Yağış', dayIcon: 'weather-showers-symbolic', nightIcon: 'weather-showers-symbolic' },
    82: { text: 'Şiddetli Sağanak', dayIcon: 'weather-storm-symbolic', nightIcon: 'weather-storm-symbolic' },
    85: { text: 'Hafif Kar Sağanağı', dayIcon: 'weather-snow-symbolic', nightIcon: 'weather-snow-symbolic' },
    86: { text: 'Yoğun Kar Sağanağı', dayIcon: 'weather-snow-symbolic', nightIcon: 'weather-snow-symbolic' },
    95: { text: 'Gök Gürültülü Fırtına', dayIcon: 'weather-storm-symbolic', nightIcon: 'weather-storm-symbolic' },
    96: { text: 'Dolu ile Fırtına', dayIcon: 'weather-storm-symbolic', nightIcon: 'weather-storm-symbolic' },
    99: { text: 'Şiddetli Dolu Fırtınası', dayIcon: 'weather-storm-symbolic', nightIcon: 'weather-storm-symbolic' }
};

const TR_DAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const WIND_DIRS = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];

function getWeatherInfo(code, isDay) {
    const info = WMO_WEATHER_CODES[code] || {
        text: 'Bilinmiyor',
        dayIcon: 'weather-few-clouds-symbolic',
        nightIcon: 'weather-few-clouds-night-symbolic'
    };
    return {
        text: info.text,
        icon: isDay ? info.dayIcon : info.nightIcon
    };
}

function getWindDirection(degrees) {
    if (typeof degrees !== 'number' || isNaN(degrees)) return '-';
    const idx = Math.round(((degrees % 360) + 360) % 360 / 45) % 8;
    return WIND_DIRS[idx];
}

function formatDayName(dateStr, index) {
    if (index === 0) return 'Bugün';
    if (index === 1) return 'Yarın';
    try {
        const parts = dateStr.split('-').map(n => parseInt(n, 10));
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        return TR_DAYS_SHORT[d.getDay()] || dateStr;
    } catch (_e) {
        return dateStr;
    }
}

function formatTimePart(isoDateTime) {
    if (!isoDateTime || typeof isoDateTime !== 'string') return '--:--';
    const parts = isoDateTime.split('T');
    return parts.length > 1 ? parts[1].slice(0, 5) : '--:--';
}

function formatNowTime() {
    try {
        const dt = GLib.DateTime.new_now_local();
        return dt.format('%H:%M');
    } catch (_e) {
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        return hh + ':' + mm;
    }
}

class MintWeatherApplet extends Applet.TextIconApplet {
    constructor(metadata, orientation, panelHeight, instanceId) {
        super(orientation, panelHeight, instanceId);

        this.metadata = metadata;
        this._destroyed = false;
        this._refreshTimerId = 0;
        this._initTimerId = 0;
        this._settingsTimerId = 0;
        this._isLoading = false;
        this._location = null;
        this._weather = null;
        this._lastError = null;
        this._lastUpdated = null;

        this.autoLocation = true;
        this.cityName = '';
        this.latitudeStr = '';
        this.longitudeStr = '';
        this.temperatureUnit = 'celsius';
        this.refreshIntervalMinutes = DEFAULT_REFRESH_MINUTES;

        this.settings = new Settings.AppletSettings(this, (metadata && metadata.uuid) ? metadata.uuid : UUID, instanceId);
        this.settings.bind('auto-location', 'autoLocation', () => this._onLocationSettingsChanged());
        this.settings.bind('city-name', 'cityName', () => this._onLocationSettingsChanged());
        this.settings.bind('latitude', 'latitudeStr', () => this._onLocationSettingsChanged());
        this.settings.bind('longitude', 'longitudeStr', () => this._onLocationSettingsChanged());
        this.settings.bind('temperature-unit', 'temperatureUnit', () => this._onUnitChanged());
        this.settings.bind('refresh-interval', 'refreshIntervalMinutes', () => this._onIntervalChanged());

        if (typeof this.setAllowedLayout === 'function' && Applet.AllowedLayout) {
            this.setAllowedLayout(Applet.AllowedLayout.BOTH);
        }

        this._httpSession = new Soup.Session();
        this._httpSession.timeout = 20;
        this._textDecoder = new TextDecoder('utf-8');

        this.set_applet_icon_symbolic_name('weather-few-clouds-symbolic');
        this.set_applet_label('--' + this._getUnitSymbol());
        this.set_applet_tooltip('Mint-Weather: Hava durumu yükleniyor...');

        this.menuManager = new PopupMenu.PopupMenuManager(this);
        this.menu = new Applet.AppletPopupMenu(this, orientation);
        this.menuManager.addMenu(this.menu);

        this._buildMenu();
        this._scheduleInitialFetch();
    }

    _getUnitSymbol() {
        return this.temperatureUnit === 'fahrenheit' ? '°F' : '°C';
    }

    _convertTemp(celsiusValue) {
        if (this.temperatureUnit === 'fahrenheit') {
            return Math.round(celsiusValue * 9 / 5 + 32);
        }
        return Math.round(celsiusValue);
    }

    _getRefreshSeconds() {
        const mins = Number(this.refreshIntervalMinutes);
        if (!isFinite(mins) || mins < 5) return DEFAULT_REFRESH_MINUTES * 60;
        return Math.min(180, Math.round(mins)) * 60;
    }

    _onLocationSettingsChanged() {
        this._clearTimer('_settingsTimerId');
        this._settingsTimerId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 800, () => {
            this._settingsTimerId = 0;
            if (!this._destroyed) {
                this._refreshWeather();
            }
            return GLib.SOURCE_REMOVE;
        });
    }

    _onUnitChanged() {
        this._updatePanelDisplay();
        this._renderMenuContent();
    }

    _onIntervalChanged() {
        if (!this._destroyed && !this._isLoading) {
            this._scheduleNextRefresh(this._getRefreshSeconds());
        }
    }

    _updatePanelDisplay() {
        if (!this._weather || !this._weather.current) {
            this.set_applet_label('--' + this._getUnitSymbol());
            return;
        }
        const current = this._weather.current;
        const info = getWeatherInfo(current.weather_code, current.is_day === 1);
        const unit = this._getUnitSymbol();
        const temp = this._convertTemp(current.temperature_2m);
        const feelsLike = this._convertTemp(current.apparent_temperature);
        const cityName = this._location ? this._location.city : 'Mevcut Konum';

        this.set_applet_icon_symbolic_name(info.icon);
        this.set_applet_label(temp + unit);
        this.set_applet_tooltip(
            cityName + ': ' + temp + unit + ', ' + info.text
            + '\nHissedilen: ' + feelsLike + unit
            + ' | Nem: %' + Math.round(current.relative_humidity_2m)
            + ' | Rüzgar: ' + Math.round(current.wind_speed_10m) + ' km/s'
        );
    }

    _scheduleInitialFetch() {
        this._clearTimer('_initTimerId');
        this._initTimerId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => {
            this._initTimerId = 0;
            if (!this._destroyed) {
                this._refreshWeather();
            }
            return GLib.SOURCE_REMOVE;
        });
    }

    _scheduleNextRefresh(delaySeconds) {
        this._clearTimer('_refreshTimerId');
        if (this._destroyed) return;
        this._refreshTimerId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, delaySeconds, () => {
            this._refreshTimerId = 0;
            if (!this._destroyed) {
                this._refreshWeather();
            }
            return GLib.SOURCE_REMOVE;
        });
    }

    _clearTimer(propName) {
        if (this[propName]) {
            GLib.source_remove(this[propName]);
            this[propName] = 0;
        }
    }

    _buildMenu() {
        this.menu.removeAll();

        this._contentSection = new PopupMenu.PopupMenuSection();
        this._contentBox = new St.BoxLayout({
            vertical: true,
            style: 'min-width: 310px; padding: 12px 16px 8px 16px; spacing: 10px;'
        });
        this._contentSection.actor.add_child(this._contentBox);
        this.menu.addMenuItem(this._contentSection);

        this._renderMenuContent();

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        this._refreshMenuItem = new PopupMenu.PopupMenuItem('Hava Durumunu Yenile');
        this._refreshMenuItem.connect('activate', () => {
            this._refreshWeather();
        });
        this.menu.addMenuItem(this._refreshMenuItem);

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        this._updateMenuItem = new PopupMenu.PopupMenuItem("GitHub'dan Güncelle");
        this._updateMenuItem.connect('activate', () => {
            this._updateFromGitHub();
        });
        this.menu.addMenuItem(this._updateMenuItem);
    }

    _renderMenuContent() {
        if (!this._contentBox) return;
        this._contentBox.destroy_all_children();

        if (!this._weather) {
            const stateBox = new St.BoxLayout({
                vertical: true,
                style: 'padding: 16px 6px; spacing: 6px;'
            });
            const title = new St.Label({
                text: this._lastError ? 'Hava durumu alınamadı' : 'Hava durumu yükleniyor...',
                style: 'font-size: 1.05em; font-weight: bold;'
            });
            const sub = new St.Label({
                text: this._lastError || 'Konum ve güncel veriler getiriliyor...',
                style: 'font-size: 0.9em; opacity: 0.78;'
            });
            sub.clutter_text.set_line_wrap(true);
            sub.clutter_text.set_line_wrap_mode(Pango.WrapMode.WORD_CHAR);
            stateBox.add_child(title);
            stateBox.add_child(sub);
            this._contentBox.add_child(stateBox);
            return;
        }

        const current = this._weather.current;
        const daily = this._weather.daily;
        const isDay = current.is_day === 1;
        const info = getWeatherInfo(current.weather_code, isDay);
        const unit = this._getUnitSymbol();
        const temp = this._convertTemp(current.temperature_2m);
        const feelsLike = this._convertTemp(current.apparent_temperature);
        const cityLabel = this._location
            ? (this._location.country ? this._location.city + ', ' + this._location.country : this._location.city)
            : 'Mevcut Konum';

        // Başlık / Konum satırı
        const locRow = new St.BoxLayout({
            vertical: false,
            style: 'spacing: 6px;'
        });
        locRow.add_child(new St.Icon({
            icon_name: 'find-location-symbolic',
            icon_type: St.IconType.SYMBOLIC,
            icon_size: 14,
            style: 'opacity: 0.75;'
        }));
        const locLabel = new St.Label({
            text: cityLabel,
            x_expand: true,
            y_align: Clutter.ActorAlign.CENTER,
            style: 'font-size: 0.98em; font-weight: bold;'
        });
        locRow.add_child(locLabel);

        if (this._lastUpdated) {
            locRow.add_child(new St.Label({
                text: this._lastUpdated,
                y_align: Clutter.ActorAlign.CENTER,
                style: 'font-size: 0.82em; opacity: 0.65;'
            }));
        }
        this._contentBox.add_child(locRow);

        // Ana sıcaklık ve simge alanı
        const heroRow = new St.BoxLayout({
            vertical: false,
            style: 'spacing: 14px; padding: 4px 0 6px 0;'
        });
        heroRow.add_child(new St.Icon({
            icon_name: info.icon,
            icon_type: St.IconType.SYMBOLIC,
            icon_size: 52,
            y_align: Clutter.ActorAlign.CENTER
        }));

        const heroText = new St.BoxLayout({
            vertical: true,
            y_align: Clutter.ActorAlign.CENTER,
            style: 'spacing: 2px;'
        });
        heroText.add_child(new St.Label({
            text: temp + unit,
            style: 'font-size: 2.1em; font-weight: bold;'
        }));
        heroText.add_child(new St.Label({
            text: info.text,
            style: 'font-size: 0.98em; opacity: 0.9;'
        }));
        heroText.add_child(new St.Label({
            text: 'Hissedilen: ' + feelsLike + unit,
            style: 'font-size: 0.86em; opacity: 0.72;'
        }));
        heroRow.add_child(heroText);
        this._contentBox.add_child(heroRow);

        // Detaylı metrikler (2 sütun)
        const detailsBox = new St.BoxLayout({
            vertical: true,
            style: 'padding: 8px 10px; spacing: 5px; border-radius: 8px; background-color: rgba(128, 128, 128, 0.14);'
        });

        const windText = Math.round(current.wind_speed_10m) + ' km/s ' + getWindDirection(current.wind_direction_10m);
        const humidityText = '%' + Math.round(current.relative_humidity_2m);
        const pressureText = Math.round(current.pressure_msl) + ' hPa';
        const cloudText = '%' + Math.round(current.cloud_cover);
        const precipText = (typeof current.precipitation === 'number' ? current.precipitation.toFixed(1) : '0.0') + ' mm';
        const uvVal = (daily && daily.uv_index_max && daily.uv_index_max.length > 0 && daily.uv_index_max[0] !== null)
            ? daily.uv_index_max[0].toFixed(1)
            : '-';

        detailsBox.add_child(this._createDetailPair('Nem', humidityText, 'Rüzgar', windText));
        detailsBox.add_child(this._createDetailPair('Basınç', pressureText, 'Bulutluluk', cloudText));
        detailsBox.add_child(this._createDetailPair('Yağış', precipText, 'Maks. UV', uvVal));

        if (daily && daily.sunrise && daily.sunset && daily.sunrise.length > 0 && daily.sunset.length > 0) {
            detailsBox.add_child(this._createDetailPair(
                'Gündoğumu', formatTimePart(daily.sunrise[0]),
                'Günbatımı', formatTimePart(daily.sunset[0])
            ));
        }

        this._contentBox.add_child(detailsBox);

        // 5 günlük tahmin
        if (daily && Array.isArray(daily.time) && daily.time.length > 0) {
            const forecastBox = new St.BoxLayout({
                vertical: true,
                style: 'padding-top: 4px; spacing: 5px;'
            });
            forecastBox.add_child(new St.Label({
                text: '5 Günlük Tahmin',
                style: 'font-size: 0.85em; font-weight: bold; opacity: 0.72; padding-bottom: 2px;'
            }));

            const count = Math.min(5, daily.time.length);
            for (let i = 0; i < count; i++) {
                const dayInfo = getWeatherInfo(daily.weather_code[i], true);
                const tMin = this._convertTemp(daily.temperature_2m_min[i]);
                const tMax = this._convertTemp(daily.temperature_2m_max[i]);
                const rainProb = (daily.precipitation_probability_max && daily.precipitation_probability_max[i] !== null)
                    ? daily.precipitation_probability_max[i]
                    : null;

                const row = new St.BoxLayout({
                    vertical: false,
                    style: 'spacing: 8px; padding: 2px 0;'
                });

                const dayLabel = new St.Label({
                    text: formatDayName(daily.time[i], i),
                    style: 'width: 52px; font-size: 0.9em; font-weight: bold;',
                    y_align: Clutter.ActorAlign.CENTER
                });
                row.add_child(dayLabel);

                row.add_child(new St.Icon({
                    icon_name: dayInfo.icon,
                    icon_type: St.IconType.SYMBOLIC,
                    icon_size: 16,
                    y_align: Clutter.ActorAlign.CENTER
                }));

                const descLabel = new St.Label({
                    text: dayInfo.text,
                    x_expand: true,
                    style: 'font-size: 0.85em; opacity: 0.82;',
                    y_align: Clutter.ActorAlign.CENTER
                });
                row.add_child(descLabel);

                if (rainProb !== null && rainProb > 0) {
                    row.add_child(new St.Label({
                        text: '%' + Math.round(rainProb),
                        style: 'font-size: 0.8em; opacity: 0.7; width: 34px;',
                        y_align: Clutter.ActorAlign.CENTER
                    }));
                }

                row.add_child(new St.Label({
                    text: tMin + '° / ' + tMax + '°',
                    style: 'font-size: 0.88em; font-weight: bold; width: 64px; text-align: right;',
                    y_align: Clutter.ActorAlign.CENTER
                }));

                forecastBox.add_child(row);
            }

            this._contentBox.add_child(forecastBox);
        }
    }

    _createDetailPair(labelA, valueA, labelB, valueB) {
        const row = new St.BoxLayout({
            vertical: false,
            style: 'spacing: 12px;'
        });

        const colA = new St.BoxLayout({ vertical: false, x_expand: true, style: 'spacing: 4px;' });
        colA.add_child(new St.Label({ text: labelA + ':', style: 'font-size: 0.85em; opacity: 0.72;', x_expand: true }));
        colA.add_child(new St.Label({ text: valueA, style: 'font-size: 0.86em; font-weight: bold;' }));

        const colB = new St.BoxLayout({ vertical: false, x_expand: true, style: 'spacing: 4px;' });
        colB.add_child(new St.Label({ text: labelB + ':', style: 'font-size: 0.85em; opacity: 0.72;', x_expand: true }));
        colB.add_child(new St.Label({ text: valueB, style: 'font-size: 0.86em; font-weight: bold;' }));

        row.add_child(colA);
        row.add_child(colB);
        return row;
    }

    _httpGetJson(url, callback) {
        try {
            const msg = Soup.Message.new('GET', url);
            if (!msg) {
                callback(new Error('Geçersiz URL'), null);
                return;
            }
            const headers = msg.get_request_headers ? msg.get_request_headers() : msg.request_headers;
            if (headers) {
                headers.append('User-Agent', 'Mint-Weather/1.0 (Linux Mint Cinnamon)');
            }

            this._httpSession.send_and_read_async(msg, GLib.PRIORITY_DEFAULT, null, (session, res) => {
                if (this._destroyed) return;
                try {
                    const bytes = session.send_and_read_finish(res);
                    const status = msg.get_status ? msg.get_status() : msg.status_code;
                    if (status < 200 || status >= 300) {
                        callback(new Error('HTTP ' + status), null);
                        return;
                    }
                    const data = bytes ? bytes.get_data() : null;
                    if (!data) {
                        callback(new Error('Boş yanıt'), null);
                        return;
                    }
                    const text = this._textDecoder.decode(data);
                    const json = JSON.parse(text);
                    callback(null, json);
                } catch (e) {
                    callback(e, null);
                }
            });
        } catch (e) {
            callback(e, null);
        }
    }

    _parseCoordinate(value, minVal, maxVal) {
        if (typeof value !== 'string') return NaN;
        const normalized = value.trim().replace(',', '.');
        if (!normalized) return NaN;
        const num = Number(normalized);
        if (!isFinite(num) || num < minVal || num > maxVal) return NaN;
        return num;
    }

    _fetchLocation(callback) {
        if (!this.autoLocation) {
            const lat = this._parseCoordinate(this.latitudeStr, -90, 90);
            const lon = this._parseCoordinate(this.longitudeStr, -180, 180);
            const city = (this.cityName || '').trim();

            if (!isNaN(lat) && !isNaN(lon)) {
                callback(null, {
                    lat: lat,
                    lon: lon,
                    city: city || (lat.toFixed(2) + ', ' + lon.toFixed(2)),
                    country: ''
                });
                return;
            }

            if (city) {
                const geoUrl = 'https://geocoding-api.open-meteo.com/v1/search?name='
                    + encodeURIComponent(city) + '&count=1&language=tr&format=json';
                this._httpGetJson(geoUrl, (gErr, gData) => {
                    if (!gErr && gData && Array.isArray(gData.results) && gData.results.length > 0) {
                        const hit = gData.results[0];
                        callback(null, {
                            lat: hit.latitude,
                            lon: hit.longitude,
                            city: hit.name || city,
                            country: hit.country || ''
                        });
                        return;
                    }
                    callback(new Error('"' + city + '" için konum bulunamadı.'), null);
                });
                return;
            }

            callback(new Error('Otomatik konum kapalı. Ayarlar penceresinden şehir adı veya koordinat girin.'), null);
            return;
        }

        this._httpGetJson('https://ipwho.is/', (err, data) => {
            if (!err && data && data.success !== false && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
                callback(null, {
                    lat: data.latitude,
                    lon: data.longitude,
                    city: data.city || data.region || 'Bilinmeyen Konum',
                    country: data.country || ''
                });
                return;
            }

            this._httpGetJson('https://get.geojs.io/v1/ip/geo.json', (err2, data2) => {
                if (!err2 && data2 && data2.latitude && data2.longitude) {
                    const lat = parseFloat(data2.latitude);
                    const lon = parseFloat(data2.longitude);
                    if (!isNaN(lat) && !isNaN(lon)) {
                        callback(null, {
                            lat: lat,
                            lon: lon,
                            city: data2.city || data2.region || 'Bilinmeyen Konum',
                            country: data2.country || ''
                        });
                        return;
                    }
                }
                callback(err2 || err || new Error('Konum belirlenemedi'), null);
            });
        });
    }

    _refreshWeather() {
        if (this._isLoading || this._destroyed) return;
        this._isLoading = true;

        this._fetchLocation((locErr, loc) => {
            if (this._destroyed) return;
            if (locErr || !loc) {
                this._isLoading = false;
                this._lastError = (locErr && locErr.message)
                    ? locErr.message
                    : 'Konum bilgisi alınamadı. İnternet bağlantınızı kontrol edin.';
                this.set_applet_tooltip('Mint-Weather: Konum alınamadı');
                this._renderMenuContent();
                this._scheduleNextRefresh(RETRY_INTERVAL_SECONDS);
                return;
            }

            this._location = loc;
            const url = 'https://api.open-meteo.com/v1/forecast'
                + '?latitude=' + encodeURIComponent(String(loc.lat))
                + '&longitude=' + encodeURIComponent(String(loc.lon))
                + '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m'
                + '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max'
                + '&timezone=auto&forecast_days=5';

            this._httpGetJson(url, (wErr, data) => {
                this._isLoading = false;
                if (this._destroyed) return;

                if (wErr || !data || !data.current) {
                    this._lastError = 'Open-Meteo servisinden veri alınamadı.';
                    this.set_applet_tooltip('Mint-Weather: Veri alınamadı');
                    this._renderMenuContent();
                    this._scheduleNextRefresh(RETRY_INTERVAL_SECONDS);
                    return;
                }

                this._weather = data;
                this._lastError = null;
                this._lastUpdated = formatNowTime();

                this._updatePanelDisplay();
                this._renderMenuContent();
                this._scheduleNextRefresh(this._getRefreshSeconds());
            });
        });
    }

    _updateFromGitHub() {
        try {
            Main.notify('Mint-Weather', 'Güncellemeler kontrol ediliyor...');
            const appletDir = GLib.get_home_dir() + '/.local/share/cinnamon/applets/' + UUID;
            const cmd =
                "sh -c 'cd \"$1\" && git pull && dbus-send --session --dest=org.Cinnamon --type=method_call /org/Cinnamon org.Cinnamon.ReloadXlet \"string:$2\" \"string:APPLET\"' _ " +
                GLib.shell_quote(appletDir) + ' ' +
                GLib.shell_quote(UUID);
            GLib.spawn_command_line_async(cmd);
        } catch (e) {
            global.logError('[' + UUID + '] GitHub güncelleme hatası: ' + e);
            Main.notify('Mint-Weather', 'Güncelleme başlatılamadı: ' + e);
        }
    }

    on_applet_clicked() {
        this.menu.toggle();
    }

    on_orientation_changed(orientation) {
        if (this.menu && typeof this.menu.setOrientation === 'function') {
            this.menu.setOrientation(orientation);
        }
    }

    on_applet_removed_from_panel() {
        this._destroyed = true;
        this._clearTimer('_initTimerId');
        this._clearTimer('_refreshTimerId');
        this._clearTimer('_settingsTimerId');
        if (this.settings && typeof this.settings.finalize === 'function') {
            this.settings.finalize();
            this.settings = null;
        }
        if (this._httpSession && typeof this._httpSession.abort === 'function') {
            try {
                this._httpSession.abort();
            } catch (_e) {
                // Oturum zaten kapatılmış olabilir
            }
        }
        if (this.menu) {
            this.menu.destroy();
            this.menu = null;
        }
    }
}

function main(metadata, orientation, panelHeight, instanceId) {
    return new MintWeatherApplet(metadata, orientation, panelHeight, instanceId);
}
