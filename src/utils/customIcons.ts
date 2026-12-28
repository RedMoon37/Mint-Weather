export interface BundledSvgIcon {
  name: string;
  filename: string;
  description: string;
  svg: string;
}

export const BUNDLED_WEATHER_ICONS: BundledSvgIcon[] = [
  {
    name: 'mw-clear',
    filename: 'icons/mw-clear.svg',
    description: 'Açık güneşli SVG ikon',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>
    <radialGradient id="g" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fde047" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="s" x1="15%" y1="10%" x2="85%" y2="90%">
      <stop offset="0%" stop-color="#fef08a"/>
      <stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
  </defs>
  <circle cx="32" cy="32" r="26" fill="url(#g)"/>
  <g stroke="#fcd34d" stroke-width="3" stroke-linecap="round">
    <line x1="32" y1="8" x2="32" y2="14"/><line x1="32" y1="50" x2="32" y2="56"/>
    <line x1="8" y1="32" x2="14" y2="32"/><line x1="50" y1="32" x2="56" y2="32"/>
    <line x1="15" y1="15" x2="19.5" y2="19.5"/><line x1="44.5" y1="44.5" x2="49" y2="49"/>
    <line x1="49" y1="15" x2="44.5" y2="19.5"/><line x1="19.5" y1="44.5" x2="15" y2="49"/>
  </g>
  <circle cx="32" cy="32" r="13" fill="url(#s)"/>
</svg>`,
  },
  {
    name: 'mw-clear-night',
    filename: 'icons/mw-clear-night.svg',
    description: 'Açık gece SVG ikon',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>
    <linearGradient id="m" x1="15%" y1="10%" x2="85%" y2="90%">
      <stop offset="0%" stop-color="#f1f5f9"/><stop offset="100%" stop-color="#94a3b8"/>
    </linearGradient>
  </defs>
  <circle cx="32" cy="32" r="22" fill="#a5b4fc" opacity="0.16"/>
  <path d="M35 19A14 14 0 1 0 46 35A11 11 0 1 1 35 19Z" fill="url(#m)"/>
  <circle cx="17" cy="21" r="1.8" fill="#e0e7ff"/>
  <circle cx="48" cy="18" r="1.4" fill="#fef3c7"/>
</svg>`,
  },
  {
    name: 'mw-partly-cloudy',
    filename: 'icons/mw-partly-cloudy.svg',
    description: 'Parçalı bulutlu SVG ikon',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>
    <linearGradient id="s" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
    <linearGradient id="c" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#cbd5e1"/>
    </linearGradient>
  </defs>
  <circle cx="40" cy="22" r="10" fill="url(#s)"/>
  <path d="M18 48H46C52 48 56 43.5 56 38C56 33 52 28.5 46.8 28C45 21.8 39 17 32 17C23.5 17 17 23.5 17 32C12 33 8.5 37 8.5 42C8.5 45.5 12.5 48 18 48Z" fill="url(#c)"/>
</svg>`,
  },
  {
    name: 'mw-overcast',
    filename: 'icons/mw-overcast.svg',
    description: 'Kapalı bulutlu SVG ikon',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <path d="M26 36H48C53 36 56 32.5 56 28C56 24 53 20.5 49 20C47.5 15 43 11.5 37.5 11.5C31 11.5 26 16.5 26 23C22 23.8 19 27 19 31C19 34 22 36 26 36Z" fill="#64748b"/>
  <path d="M16 49H44C50 49 54 44.5 54 39C54 34 50 29.5 44.8 29C43 22.8 37 18 30 18C21.5 18 15 24.5 15 33C10 34 6.5 38 6.5 43C6.5 46.5 10.5 49 16 49Z" fill="#e2e8f0"/>
</svg>`,
  },
  {
    name: 'mw-rain',
    filename: 'icons/mw-rain.svg',
    description: 'Yağmurlu SVG ikon',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <path d="M16 42H46C51.5 42 56 37.5 56 32C56 27 52 22.5 47 22C45 16 39.5 12 32.5 12C24 12 17.5 18.5 17.5 27C12.5 28 9 32 9 36.5C9 39.8 12 42 16 42Z" fill="#cbd5e1"/>
  <g stroke="#38bdf8" stroke-width="3" stroke-linecap="round">
    <line x1="20" y1="45" x2="17" y2="54"/>
    <line x1="30" y1="45" x2="27" y2="54"/>
    <line x1="40" y1="45" x2="37" y2="54"/>
    <line x1="48" y1="45" x2="45" y2="54"/>
  </g>
</svg>`,
  },
  {
    name: 'mw-snow',
    filename: 'icons/mw-snow.svg',
    description: 'Kar yağışlı SVG ikon',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <path d="M16 41H46C51.5 41 56 36.5 56 31C56 26 52 21.5 47 21C45 15 39.5 11 32.5 11C24 11 17.5 17.5 17.5 26C12.5 27 9 31 9 35.5C9 38.8 12 41 16 41Z" fill="#e2e8f0"/>
  <g fill="#bae6fd">
    <circle cx="20" cy="49" r="3"/><circle cx="32" cy="52" r="3"/><circle cx="44" cy="48" r="3"/>
  </g>
</svg>`,
  },
  {
    name: 'mw-storm',
    filename: 'icons/mw-storm.svg',
    description: 'Gök gürültülü fırtına SVG ikon',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <path d="M16 40H46C51.5 40 56 35.5 56 30C56 25 52 20.5 47 20C45 14 39.5 10 32.5 10C24 10 17.5 16.5 17.5 25C12.5 26 9 30 9 34.5C9 37.8 12 40 16 40Z" fill="#64748b"/>
  <path d="M35 32L24 47H32L29 59L43 41H34L39 32Z" fill="#facc15"/>
</svg>`,
  },
  {
    name: 'mw-fog',
    filename: 'icons/mw-fog.svg',
    description: 'Sisli hava SVG ikon',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <path d="M18 36H46C51 36 55 32 55 27C55 22.5 51.5 18.5 47 18C45 13 40 9.5 34 9.5C26.5 9.5 20.5 15.5 20.5 23C16 24 13 27.5 13 31.5C13 34 15 36 18 36Z" fill="#cbd5e1"/>
  <g stroke="#94a3b8" stroke-width="3.2" stroke-linecap="round">
    <line x1="12" y1="43" x2="49" y2="43"/>
    <line x1="16" y1="50" x2="53" y2="50"/>
    <line x1="10" y1="57" x2="43" y2="57"/>
  </g>
</svg>`,
  },
];
