export function buildMapPickerPy(): string {
  return `#!/usr/bin/env python3
"""Mint-Weather — Linux Mint Cinnamon için haritadan konum seçici (GTK3 + WebKit2/Leaflet).

Kullanım:
    python3 map-picker.py <lat> <lon> <detail_level> <lang>
Onaylandığında stdout'a şu satırı yazar:
    MINTWEATHER_RESULT:{"lat":40.9869,"lon":29.0268,"name":"Moda Caddesi, Caferağa"}
"""

import json
import sys
import urllib.parse
import urllib.request

import gi

gi.require_version("Gtk", "3.0")
from gi.repository import GLib, Gtk

WEBKIT_AVAILABLE = False
for _wk_ver in ("4.1", "4.0"):
    try:
        gi.require_version("WebKit2", _wk_ver)
        from gi.repository import WebKit2  # type: ignore

        WEBKIT_AVAILABLE = True
        break
    except (ValueError, ImportError):
        continue


def parse_args():
    lat = 40.9869
    lon = 29.0268
    detail = "street"
    lang = "tr"
    if len(sys.argv) > 1:
        try:
            lat = float(sys.argv[1])
        except ValueError:
            pass
    if len(sys.argv) > 2:
        try:
            lon = float(sys.argv[2])
        except ValueError:
            pass
    if len(sys.argv) > 3 and sys.argv[3] in ("street", "neighborhood", "city"):
        detail = sys.argv[3]
    if len(sys.argv) > 4 and sys.argv[4]:
        lang = sys.argv[4][:5]
    return lat, lon, detail, lang


def build_html(lat, lon, detail, lang):
    is_tr = lang.lower().startswith("tr")
    t_search = "Sokak, mahalle veya şehir ara..." if is_tr else "Search street, neighborhood or city..."
    t_search_btn = "Ara" if is_tr else "Search"
    t_confirm = "Bu Konumu Seç" if is_tr else "Use This Location"
    t_cancel = "İptal" if is_tr else "Cancel"
    t_hint = "Haritaya tıklayarak veya işareti sürükleyerek konum seçin." if is_tr else "Click on the map or drag the pin to pick a location."
    t_loading = "Adres çözümleniyor..." if is_tr else "Resolving address..."

    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  * {{ box-sizing: border-box; }}
  html, body {{
    margin: 0; padding: 0; height: 100%; overflow: hidden;
    background: #14181d; color: #eef2f6;
    font-family: system-ui, -apple-system, "Ubuntu", sans-serif;
  }}
  .app {{ display: flex; flex-direction: column; height: 100%; }}
  .topbar {{
    display: flex; gap: 8px; padding: 10px 12px;
    background: #191e25; border-bottom: 1px solid #2b333d;
  }}
  input {{
    flex: 1; padding: 8px 11px; border-radius: 8px;
    border: 1px solid #303a46; background: #101419; color: #fff; font-size: 13px;
    outline: none;
  }}
  input:focus {{ border-color: #78c94b; }}
  button {{
    padding: 8px 14px; border-radius: 8px; border: 1px solid #303a46;
    background: #232a33; color: #e8eef4; font-size: 13px; font-weight: 600; cursor: pointer;
  }}
  button:hover {{ background: #2c3540; }}
  button.primary {{ background: #69b53f; border-color: #69b53f; color: #fff; }}
  button.primary:hover {{ background: #5da436; }}
  #map {{ flex: 1; background: #11161c; }}
  .leaflet-tile-pane {{ filter: brightness(0.88) contrast(1.06) saturate(0.82); }}
  .results {{
    position: absolute; top: 54px; left: 12px; right: 86px; z-index: 1200;
    background: #1b2129; border: 1px solid #313b47; border-radius: 8px;
    max-height: 210px; overflow-y: auto; display: none;
    box-shadow: 0 12px 28px rgba(0,0,0,0.45);
  }}
  .result-item {{
    padding: 8px 11px; font-size: 12px; cursor: pointer; border-bottom: 1px solid #262e38;
  }}
  .result-item:last-child {{ border-bottom: none; }}
  .result-item:hover {{ background: #26303b; }}
  .footer {{
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 10px 12px; background: #191e25; border-top: 1px solid #2b333d;
  }}
  .info {{ min-width: 0; flex: 1; }}
  .addr {{ font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }}
  .coords {{ font-size: 11px; color: #95a2b2; font-family: monospace; margin-top: 2px; }}
  .actions {{ display: flex; gap: 8px; flex-shrink: 0; }}
</style>
</head>
<body>
<div class="app">
  <div class="topbar">
    <input id="q" type="text" placeholder="{t_search}" />
    <button id="searchBtn" type="button">{t_search_btn}</button>
  </div>
  <div id="results" class="results"></div>
  <div id="map"></div>
  <div class="footer">
    <div class="info">
      <div id="addr" class="addr">{t_hint}</div>
      <div id="coords" class="coords">{lat:.5f}, {lon:.5f}</div>
    </div>
    <div class="actions">
      <button id="cancelBtn" type="button">{t_cancel}</button>
      <button id="confirmBtn" class="primary" type="button">{t_confirm}</button>
    </div>
  </div>
</div>
<script>
  const DETAIL = {json.dumps(detail)};
  const LANG = {json.dumps(lang)};
  let curLat = {lat};
  let curLon = {lon};
  let curName = "";

  const map = L.map("map", {{ zoomControl: true }}).setView([curLat, curLon], 13);
  L.tileLayer("https://{{s}}.tile.openstreetmap.org/{{z}}/{{x}}/{{y}}.png", {{
    maxZoom: 19,
    attribution: "© OpenStreetMap"
  }}).addTo(map);

  const marker = L.marker([curLat, curLon], {{ draggable: true }}).addTo(map);

  function formatAddress(data) {{
    const a = (data && data.address) || {{}};
    const street = a.road || a.pedestrian || a.footway || "";
    const neigh = a.neighbourhood || a.quarter || a.suburb || "";
    const district = a.city_district || a.town || a.county || "";
    const city = a.city || a.province || a.state || "";
    if (DETAIL === "street" && street) {{
      return [street, neigh || district || city].filter(Boolean).join(", ");
    }}
    if (DETAIL === "neighborhood" && (neigh || district)) {{
      return [neigh || district, city].filter(Boolean).join(", ");
    }}
    return city || district || neigh || street || (data && data.display_name ? data.display_name.split(",")[0] : "");
  }}

  async function reverseGeocode(lat, lon) {{
    curLat = lat;
    curLon = lon;
    document.getElementById("coords").textContent = lat.toFixed(5) + ", " + lon.toFixed(5);
    document.getElementById("addr").textContent = {json.dumps(t_loading)};
    try {{
      const url = "https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=" + lat + "&lon=" + lon + "&zoom=18&addressdetails=1&accept-language=" + encodeURIComponent(LANG);
      const res = await fetch(url);
      const data = await res.json();
      curName = formatAddress(data) || (lat.toFixed(3) + ", " + lon.toFixed(3));
      document.getElementById("addr").textContent = curName;
    }} catch (e) {{
      curName = lat.toFixed(3) + ", " + lon.toFixed(3);
      document.getElementById("addr").textContent = curName;
    }}
  }}

  map.on("click", (e) => {{
    marker.setLatLng(e.latlng);
    reverseGeocode(e.latlng.lat, e.latlng.lng);
  }});
  marker.on("dragend", () => {{
    const p = marker.getLatLng();
    reverseGeocode(p.lat, p.lng);
  }});

  async function doSearch() {{
    const q = document.getElementById("q").value.trim();
    const box = document.getElementById("results");
    if (!q) {{ box.style.display = "none"; return; }}
    try {{
      const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&addressdetails=1&accept-language=" + encodeURIComponent(LANG) + "&q=" + encodeURIComponent(q);
      const res = await fetch(url);
      const items = await res.json();
      box.innerHTML = "";
      if (!items.length) {{ box.style.display = "none"; return; }}
      items.forEach((it) => {{
        const div = document.createElement("div");
        div.className = "result-item";
        div.textContent = it.display_name;
        div.onclick = () => {{
          const lat = Number(it.lat);
          const lon = Number(it.lon);
          box.style.display = "none";
          map.setView([lat, lon], 14);
          marker.setLatLng([lat, lon]);
          curLat = lat;
          curLon = lon;
          curName = formatAddress(it) || it.display_name.split(",")[0];
          document.getElementById("addr").textContent = curName;
          document.getElementById("coords").textContent = lat.toFixed(5) + ", " + lon.toFixed(5);
        }};
        box.appendChild(div);
      }});
      box.style.display = "block";
    }} catch (e) {{
      box.style.display = "none";
    }}
  }}

  document.getElementById("searchBtn").onclick = doSearch;
  document.getElementById("q").addEventListener("keydown", (e) => {{
    if (e.key === "Enter") doSearch();
  }});
  document.getElementById("cancelBtn").onclick = () => {{
    document.title = "MINTWEATHER_CANCEL";
  }};
  document.getElementById("confirmBtn").onclick = () => {{
    const payload = JSON.stringify({{ lat: curLat, lon: curLon, name: curName || (curLat.toFixed(3) + ", " + curLon.toFixed(3)) }});
    document.title = "MINTWEATHER_PICK:" + payload;
  }};

  reverseGeocode(curLat, curLon);
</script>
</body>
</html>
"""


def run_webkit_picker(lat, lon, detail, lang):
    win = Gtk.Window(title="Mint-Weather — Haritadan Konum Seç" if lang.startswith("tr") else "Mint-Weather — Pick Location")
    win.set_default_size(780, 560)
    win.set_position(Gtk.WindowPosition.CENTER)

    webview = WebKit2.WebView()
    settings = webview.get_settings()
    settings.set_enable_javascript(True)

    def on_title_changed(view, _param):
        title = view.get_title() or ""
        if title == "MINTWEATHER_CANCEL":
            Gtk.main_quit()
        elif title.startswith("MINTWEATHER_PICK:"):
            payload = title[len("MINTWEATHER_PICK:"):]
            print("MINTWEATHER_RESULT:" + payload, flush=True)
            Gtk.main_quit()

    webview.connect("notify::title", on_title_changed)
    webview.load_html(build_html(lat, lon, detail, lang), "https://unpkg.com/")

    win.add(webview)
    win.connect("destroy", Gtk.main_quit)
    win.show_all()
    Gtk.main()


def run_fallback_dialog(lat, lon, detail, lang):
    is_tr = lang.startswith("tr")
    win = Gtk.Window(title="Mint-Weather — Konum Ara" if is_tr else "Mint-Weather — Search Location")
    win.set_default_size(440, 220)
    win.set_border_width(14)
    win.set_position(Gtk.WindowPosition.CENTER)

    vbox = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
    note = Gtk.Label(
        label=(
            "Etkileşimli harita için 'gir1.2-webkit2-4.1' paketini kurabilirsiniz.\\n"
            "Şimdilik sokak, mahalle veya şehir arayabilirsiniz:"
            if is_tr
            else "Install 'gir1.2-webkit2-4.1' for the interactive map.\\nSearch street, neighborhood or city:"
        )
    )
    note.set_line_wrap(True)
    note.set_xalign(0)
    vbox.pack_start(note, False, False, 0)

    entry = Gtk.Entry()
    entry.set_placeholder_text("Örn: Moda Caddesi, Kadıköy" if is_tr else "e.g. Kadikoy, Istanbul")
    vbox.pack_start(entry, False, False, 0)

    status = Gtk.Label(label=f"{lat:.4f}, {lon:.4f}")
    status.set_xalign(0)
    vbox.pack_start(status, False, False, 0)

    hbox = Gtk.Box(spacing=8)
    cancel_btn = Gtk.Button(label="İptal" if is_tr else "Cancel")
    cancel_btn.connect("clicked", lambda _b: Gtk.main_quit())
    pick_btn = Gtk.Button(label="Ara ve Seç" if is_tr else "Search & Select")
    pick_btn.get_style_context().add_class("suggested-action")

    def on_search(_b):
        q = entry.get_text().strip()
        if not q:
            return
        try:
            url = (
                "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1"
                + "&accept-language=" + urllib.parse.quote(lang)
                + "&q=" + urllib.parse.quote(q)
            )
            req = urllib.request.Request(url, headers={"User-Agent": "Mint-Weather/3.0 (redmoon37)"})
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            if not data:
                status.set_text("Sonuç bulunamadı." if is_tr else "No results found.")
                return
            item = data[0]
            addr = item.get("address", {})
            name = addr.get("road") or addr.get("neighbourhood") or addr.get("suburb") or addr.get("city") or item.get("display_name", "").split(",")[0]
            out = {"lat": float(item["lat"]), "lon": float(item["lon"]), "name": name}
            print("MINTWEATHER_RESULT:" + json.dumps(out, ensure_ascii=False), flush=True)
            Gtk.main_quit()
        except Exception as exc:
            status.set_text(str(exc))

    pick_btn.connect("clicked", on_search)
    entry.connect("activate", on_search)
    hbox.pack_end(pick_btn, False, False, 0)
    hbox.pack_end(cancel_btn, False, False, 0)
    vbox.pack_end(hbox, False, False, 0)

    win.add(vbox)
    win.connect("destroy", Gtk.main_quit)
    win.show_all()
    Gtk.main()


if __name__ == "__main__":
    _lat, _lon, _detail, _lang = parse_args()
    if WEBKIT_AVAILABLE:
        run_webkit_picker(_lat, _lon, _detail, _lang)
    else:
        run_fallback_dialog(_lat, _lon, _detail, _lang)
`;
}
