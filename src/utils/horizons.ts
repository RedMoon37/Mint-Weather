import cityPng from '../assets/images/horizons/city.png';
import coastalPng from '../assets/images/horizons/coastal.png';
import countrysidePng from '../assets/images/horizons/countryside.png';
import desertPng from '../assets/images/horizons/desert.png';
import forestPng from '../assets/images/horizons/forest.png';
import istanbulPng from '../assets/images/horizons/istanbul.png';
import mountainsPng from '../assets/images/horizons/mountains.png';
import type { HorizonStyle } from '../types/applet';

export interface HorizonOption {
  id: HorizonStyle;
  label: string;
  desc: string;
}

export const HORIZON_OPTIONS: HorizonOption[] = [
  { id: 'none', label: 'Yok', desc: 'Sade gökyüzü' },
  { id: 'istanbul', label: 'İstanbul Boğazı', desc: 'Galata, camiler, köprü' },
  { id: 'mountains', label: 'Dağ Zirveleri', desc: 'Katmanlı alp sırtları' },
  { id: 'forest', label: 'Çam Ormanı', desc: 'Sisli ladin ormanı' },
  { id: 'coastal', label: 'Sahil & Fener', desc: 'Kayalıklar ve deniz feneri' },
  { id: 'desert', label: 'Çöl Kumulları', desc: 'Mesa dağı ve kumullar' },
  { id: 'city', label: 'Modern Şehir', desc: 'Gökdelenler ve vinçler' },
  { id: 'countryside', label: 'Kır & Türbin', desc: 'Tepeler, çiftlik ve türbin' },
];

export const HORIZON_IMAGE_URLS: Record<Exclude<HorizonStyle, 'none'>, string> = {
  istanbul: istanbulPng,
  mountains: mountainsPng,
  forest: forestPng,
  coastal: coastalPng,
  desert: desertPng,
  city: cityPng,
  countryside: countrysidePng,
};

export function getHorizonImageUrl(style: HorizonStyle): string | null {
  if (style === 'none') return null;
  return HORIZON_IMAGE_URLS[style] ?? null;
}

export function getHorizonFilterCss(timeOfDay: 'day' | 'golden' | 'night'): string {
  if (timeOfDay === 'night') {
    return 'brightness(0.85) drop-shadow(0 -2px 10px rgba(8, 12, 24, 0.35))';
  }
  if (timeOfDay === 'golden') {
    return 'brightness(1.05) sepia(0.35) hue-rotate(-28deg) saturate(1.25)';
  }
  return 'brightness(1.65) opacity(0.82)';
}
