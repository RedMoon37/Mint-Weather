# Mint-Weather

Linux Mint Cinnamon 6.8+ için **frosted glass** tasarımlı, sistem yazı tipine uyumlu, gerçek fotoğraf Ay fazlı, camda yağmur/kar efektli, gerçekçi bulutlu ve **8 farklı ufuk silüeti** seçenekli yerel hava durumu applet’i.

- **UUID:** `Mint-Weather@RedMoon37`
- **Gerçek Fotoğraf Ay:** `assets/moon.jpg` (Cairo + GdkPixbuf terminatör maskesi)
- **Ufuk Silüetleri:** `horizons/*.svg` (İstanbul Boğazı, Dağ Zirveleri, Çam Ormanı, Sahil & Fener, Çöl, Modern Şehir, Kır & Türbin)
- **Hava Efektleri:** Gerçekçi bulut katmanları, yağmur/çisentide camda kayan su damlaları, karda cama yapışıp eriyen kar taneleri
- **Ücretsiz Sağlayıcılar (API anahtarsız):** Open-Meteo, MET Norway (yr.no), wttr.in + ipwho.is / GeoJS / OSM Nominatim
- **Ölçekleme:** Panel yüksekliğine göre otomatik + manuel (%) simge ölçeği, ayarlanabilir açılır menü genişliği ve yüksekliği
- **Uygulama İçi Güncelleme:** Açılır menüdeki **GitHub'dan Güncelle** düğmesi `git pull` çalıştırıp applet’i D-Bus üzerinden yeniden yükler.

## Kurulum (GitHub üzerinden)

```bash
git clone <GITHUB_REPO_URL> ~/.local/share/cinnamon/applets/Mint-Weather@RedMoon37
chmod +x ~/.local/share/cinnamon/applets/Mint-Weather@RedMoon37/map-picker.py
```

Alternatif olarak `./install.sh` betiğini çalıştırabilir ve çevirileri derleyebilirsiniz.

Etkileşimli harita seçici için gerekirse:

```bash
sudo apt install gir1.2-webkit2-4.1
```

Kurulumdan sonra Cinnamon’u `Alt+F2` → `r` → `Enter` ile yenileyin ve **Sistem Ayarları → Appletler** menüsünden **Mint-Weather**’ı panelinize ekleyin.
