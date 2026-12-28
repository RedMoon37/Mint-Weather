#!/usr/bin/env bash
set -euo pipefail

APPLET_UUID="Mint-Weather@RedMoon37"
TARGET_DIR="$HOME/.local/share/cinnamon/applets/$APPLET_UUID"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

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
if compgen -G "$SCRIPT_DIR/horizons/*.svg" > /dev/null; then
  cp "$SCRIPT_DIR/horizons/"*.svg "$TARGET_DIR/horizons/"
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
