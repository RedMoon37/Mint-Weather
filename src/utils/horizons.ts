import type { HorizonStyle } from '../types/applet';

export interface HorizonOption {
  id: HorizonStyle;
  label: string;
  desc: string;
}

export const HORIZON_OPTIONS: HorizonOption[] = [
  { id: 'none', label: 'Yok', desc: 'Sade gökyüzü' },
  { id: 'istanbul', label: 'İstanbul Boğazı', desc: 'Galata, cami silüeti, köprü' },
  { id: 'mountains', label: 'Dağ Zirveleri', desc: 'Katmanlı alp sırtları' },
  { id: 'forest', label: 'Çam Ormanı', desc: 'Ladin ağaçları ve tepeler' },
  { id: 'coastal', label: 'Sahil & Fener', desc: 'Deniz feneri ve kayalık' },
  { id: 'desert', label: 'Çöl Kumulları', desc: 'Masa dağı ve kumullar' },
  { id: 'city', label: 'Modern Şehir', desc: 'Gökdelenler ve ışıklar' },
  { id: 'countryside', label: 'Kır & Türbin', desc: 'Tepeler, köy ve rüzgar gülü' },
];

export interface HorizonPalette {
  far: string;
  mid: string;
  near: string;
  windowGlow: string;
  beaconOpacity: number;
}

export function getHorizonPalette(timeOfDay: 'day' | 'golden' | 'night'): HorizonPalette {
  if (timeOfDay === 'night') {
    return {
      far: '#141d2e',
      mid: '#0c1320',
      near: '#060a12',
      windowGlow: '#f9d88b',
      beaconOpacity: 0.85,
    };
  }
  if (timeOfDay === 'golden') {
    return {
      far: '#4c2c3c',
      mid: '#2d1c2b',
      near: '#17111a',
      windowGlow: '#ffcf78',
      beaconOpacity: 0.6,
    };
  }
  return {
    far: '#566d85',
    mid: '#34475a',
    near: '#1b2633',
    windowGlow: '#d7e6f5',
    beaconOpacity: 0.25,
  };
}

function buildCityWindows(color: string, opacity: number): string {
  const coords = [
    [138, 134], [148, 134], [138, 146], [148, 146], [138, 158],
    [226, 118], [238, 118], [250, 118], [226, 132], [250, 132], [238, 146], [226, 160],
    [408, 102], [420, 102], [408, 116], [420, 116], [432, 116], [408, 130], [432, 130], [420, 146],
    [540, 126], [552, 126], [540, 140], [552, 140], [564, 140],
    [742, 92], [754, 92], [766, 92], [742, 108], [766, 108], [754, 124], [742, 140], [766, 140],
    [934, 112], [946, 112], [934, 128], [946, 128], [958, 128],
    [1132, 124], [1144, 124], [1132, 138], [1144, 138], [1156, 138],
    [1298, 106], [1310, 106], [1298, 120], [1310, 120], [1322, 120], [1310, 136],
  ];
  return `<g fill="${color}" opacity="${opacity}">${coords
    .map(([x, y]) => `<rect x="${x}" y="${y}" width="4" height="6" rx="0.5"/>`)
    .join('')}</g>`;
}

export function buildHorizonSvg(
  style: HorizonStyle,
  timeOfDay: 'day' | 'golden' | 'night' = 'night'
): string {
  if (style === 'none') return '';
  const p = getHorizonPalette(timeOfDay);
  const wGlow = timeOfDay === 'night' ? 0.72 : timeOfDay === 'golden' ? 0.42 : 0.08;

  let layers = '';
  switch (style) {
    case 'istanbul':
      layers = `
        <path d="M0,185 Q180,152 380,168 T780,158 T1180,166 T1440,154 L1440,220 L0,220 Z" fill="${p.far}" opacity="0.65"/>
        <!-- Boğaz Köprüsü -->
        <g stroke="${p.mid}" fill="none">
          <rect x="940" y="96" width="8" height="90" fill="${p.mid}" stroke="none"/>
          <rect x="1220" y="96" width="8" height="90" fill="${p.mid}" stroke="none"/>
          <path d="M840,162 Q944,158 944,98 Q1084,158 1224,98 Q1224,158 1340,162" stroke-width="2.4"/>
          <line x1="840" y1="158" x2="1340" y2="158" stroke-width="3.2"/>
          <line x1="990" y1="120" x2="990" y2="158" stroke-width="0.9"/>
          <line x1="1030" y1="133" x2="1030" y2="158" stroke-width="0.9"/>
          <line x1="1070" y1="138" x2="1070" y2="158" stroke-width="0.9"/>
          <line x1="1110" y1="138" x2="1110" y2="158" stroke-width="0.9"/>
          <line x1="1150" y1="133" x2="1150" y2="158" stroke-width="0.9"/>
          <line x1="1190" y1="120" x2="1190" y2="158" stroke-width="0.9"/>
        </g>
        <!-- Galata Kulesi -->
        <path d="M210,188 L210,122 L214,116 L214,108 L224,80 L234,108 L234,116 L238,122 L238,188 Z" fill="${p.near}"/>
        <line x1="224" y1="80" x2="224" y2="68" stroke="${p.near}" stroke-width="1.8"/>
        <!-- Cami Kubbeleri & Minareler -->
        <path d="M430,188 L430,160 Q458,150 472,160 L472,150 Q505,112 538,150 L538,160 Q554,150 580,160 L580,188 Z" fill="${p.near}"/>
        <path d="M412,188 L412,110 L415,96 L418,110 L418,188 Z" fill="${p.near}"/>
        <path d="M592,188 L592,110 L595,96 L598,110 L598,188 Z" fill="${p.near}"/>
        <path d="M454,188 L454,126 L456.5,114 L459,126 L459,188 Z" fill="${p.near}"/>
        <path d="M551,188 L551,126 L553.5,114 L556,126 L556,188 Z" fill="${p.near}"/>
        <path d="M0,186 Q120,174 260,182 T580,180 T900,184 T1220,178 T1440,184 L1440,220 L0,220 Z" fill="${p.near}"/>
        <rect x="0" y="190" width="1440" height="30" fill="${p.near}"/>
        <g fill="${p.windowGlow}" opacity="${wGlow}">
          <rect x="220" y="128" width="3" height="5"/><rect x="226" y="128" width="3" height="5"/>
          <rect x="942" y="102" width="4" height="3"/><rect x="1222" y="102" width="4" height="3"/>
          <circle cx="885" cy="157" r="1.4"/><circle cx="1010" cy="157" r="1.4"/><circle cx="1115" cy="157" r="1.4"/><circle cx="1285" cy="157" r="1.4"/>
        </g>`;
      break;

    case 'mountains':
      layers = `
        <path d="M0,172 L130,108 L240,148 L390,74 L535,136 L675,92 L820,144 L980,62 L1145,128 L1295,84 L1440,138 L1440,220 L0,220 Z" fill="${p.far}" opacity="0.62"/>
        <path d="M0,188 L175,118 L315,164 L495,98 L655,154 L845,104 L1035,156 L1195,96 L1360,148 L1440,132 L1440,220 L0,220 Z" fill="${p.mid}" opacity="0.86"/>
        <path d="M0,196 L120,152 L280,182 L440,142 L620,186 L790,154 L965,184 L1160,146 L1330,178 L1440,162 L1440,220 L0,220 Z" fill="${p.near}"/>
        <g fill="rgba(255,255,255,${timeOfDay === 'night' ? 0.14 : timeOfDay === 'golden' ? 0.24 : 0.42})">
          <path d="M390,74 L356,96 L378,94 L390,104 L404,93 L424,98 Z"/>
          <path d="M980,62 L942,88 L968,85 L980,96 L994,84 L1018,90 Z"/>
          <path d="M1295,84 L1264,104 L1286,102 L1295,110 L1308,100 L1326,105 Z"/>
        </g>`;
      break;

    case 'forest':
      {
        const trees: string[] = [];
        for (let i = 0; i < 42; i++) {
          const x = i * 35 + ((i * 19) % 14);
          const h = 34 + ((i * 23) % 42);
          const base = 188 + ((i * 7) % 12);
          trees.push(
            `<path d="M${x},${base} L${x - 9},${base} L${x - 4},${base - h * 0.45} L${x - 10},${base - h * 0.45} L${x},${base - h} L${x + 10},${base - h * 0.45} L${x + 4},${base - h * 0.45} L${x + 9},${base} Z"/>`
          );
        }
        layers = `
          <path d="M0,170 Q240,126 520,158 T1040,140 T1440,156 L1440,220 L0,220 Z" fill="${p.far}" opacity="0.58"/>
          <path d="M0,182 Q210,148 460,174 T960,162 T1440,170 L1440,220 L0,220 Z" fill="${p.mid}" opacity="0.82"/>
          <g fill="${p.near}">${trees.join('')}</g>
          <rect x="0" y="190" width="1440" height="30" fill="${p.near}"/>`;
      }
      break;

    case 'coastal':
      layers = `
        <path d="M0,176 Q180,150 380,170 L460,176 L0,176 Z" fill="${p.far}" opacity="0.6"/>
        <path d="M980,178 Q1120,148 1280,166 L1440,158 L1440,220 L920,220 Z" fill="${p.mid}" opacity="0.8"/>
        <!-- Kayalık ve Deniz Feneri -->
        <path d="M180,192 Q250,146 340,152 L420,178 L470,196 L150,196 Z" fill="${p.near}"/>
        <path d="M278,154 L284,96 L300,96 L306,154 Z" fill="${p.near}"/>
        <rect x="280" y="88" width="24" height="9" fill="${p.near}"/>
        <path d="M276,88 L292,72 L308,88 Z" fill="${p.near}"/>
        <circle cx="292" cy="92" r="4" fill="#ffe699" opacity="${p.beaconOpacity}"/>
        <path d="M296,92 L620,52 L620,118 Z" fill="#ffe8a8" opacity="${p.beaconOpacity * 0.24}"/>
        <!-- Deniz ve dalga hatları -->
        <path d="M0,188 Q120,182 240,188 T480,188 T720,188 T960,188 T1200,188 T1440,188 L1440,220 L0,220 Z" fill="${p.near}"/>
        <rect x="0" y="192" width="1440" height="28" fill="${p.near}"/>`;
      break;

    case 'desert':
      layers = `
        <!-- Masa Dağları (Mesa) -->
        <path d="M180,172 L220,118 L360,118 L404,172 Z" fill="${p.far}" opacity="0.6"/>
        <path d="M980,176 L1015,108 L1190,108 L1230,176 Z" fill="${p.far}" opacity="0.56"/>
        <!-- Kumul Sırtları -->
        <path d="M0,168 Q260,124 560,166 T1160,148 T1440,166 L1440,220 L0,220 Z" fill="${p.mid}" opacity="0.82"/>
        <path d="M0,184 Q310,146 650,182 T1320,162 T1440,178 L1440,220 L0,220 Z" fill="${p.near}"/>
        <!-- Kaktüs Silüeti -->
        <g stroke="${p.near}" stroke-width="5" stroke-linecap="round" fill="none">
          <line x1="168" y1="186" x2="168" y2="146"/>
          <path d="M168,166 L156,166 L156,154"/>
          <path d="M168,160 L180,160 L180,149"/>
        </g>`;
      break;

    case 'city':
      layers = `
        <path d="M0,192 L0,162 L70,162 L70,136 L110,136 L110,158 L160,158 L160,120 L215,120 L215,162 L270,162 L270,110 L330,110 L330,156 L385,156 L385,92 L455,92 L455,150 L520,150 L520,118 L590,118 L590,160 L660,160 L660,132 L725,132 L725,84 L795,84 L795,148 L865,148 L865,122 L920,122 L920,104 L980,104 L980,152 L1055,152 L1055,128 L1115,128 L1115,114 L1175,114 L1175,160 L1265,160 L1265,98 L1340,98 L1340,148 L1440,148 L1440,220 L0,220 Z" fill="${p.far}" opacity="0.62"/>
        <path d="M0,200 L0,174 L125,174 L125,124 L165,124 L165,168 L215,168 L215,108 L268,108 L268,166 L335,166 L335,138 L398,138 L398,92 L452,92 L452,158 L528,158 L528,116 L584,116 L584,168 L675,168 L675,136 L732,136 L732,78 L784,78 L784,158 L875,158 L875,130 L924,130 L924,102 L972,102 L972,162 L1068,162 L1068,132 L1120,132 L1120,114 L1170,114 L1170,164 L1286,164 L1286,96 L1338,96 L1338,156 L1440,156 L1440,220 L0,220 Z" fill="${p.near}"/>
        <line x1="758" y1="78" x2="758" y2="52" stroke="${p.near}" stroke-width="2.4"/>
        <circle cx="758" cy="52" r="2.2" fill="#f87171" opacity="${p.beaconOpacity}"/>
        <line x1="425" y1="92" x2="425" y2="70" stroke="${p.near}" stroke-width="2"/>
        ${buildCityWindows(p.windowGlow, wGlow)}`;
      break;

    case 'countryside':
      layers = `
        <path d="M0,174 Q260,136 580,168 T1180,148 T1440,166 L1440,220 L0,220 Z" fill="${p.far}" opacity="0.6"/>
        <path d="M0,186 Q340,146 680,182 T1380,164 L1440,170 L1440,220 L0,220 Z" fill="${p.mid}" opacity="0.82"/>
        <!-- Rüzgar Türbinleri -->
        <g stroke="${p.near}" fill="none" stroke-linecap="round">
          <line x1="360" y1="168" x2="360" y2="96" stroke-width="3"/>
          <line x1="360" y1="96" x2="360" y2="66" stroke-width="2.4"/>
          <line x1="360" y1="96" x2="386" y2="112" stroke-width="2.4"/>
          <line x1="360" y1="96" x2="334" y2="112" stroke-width="2.4"/>

          <line x1="1080" y1="166" x2="1080" y2="104" stroke-width="2.8"/>
          <line x1="1080" y1="104" x2="1080" y2="78" stroke-width="2.2"/>
          <line x1="1080" y1="104" x2="1102" y2="118" stroke-width="2.2"/>
          <line x1="1080" y1="104" x2="1058" y2="118" stroke-width="2.2"/>
        </g>
        <!-- Köy Evi & Ağaçlar -->
        <path d="M710,186 L710,162 L732,146 L754,162 L754,186 Z" fill="${p.near}"/>
        <circle cx="688" cy="174" r="14" fill="${p.near}"/><circle cx="776" cy="172" r="12" fill="${p.near}"/>
        <rect x="728" y="164" width="8" height="8" fill="${p.windowGlow}" opacity="${wGlow}"/>
        <path d="M0,192 Q280,172 560,188 T1120,182 T1440,188 L1440,220 L0,220 Z" fill="${p.near}"/>`;
      break;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice">${layers}</svg>`;
}

export function getBundledHorizonFiles(): { filename: string; content: string; description: string }[] {
  return HORIZON_OPTIONS.filter((h) => h.id !== 'none').map((h) => ({
    filename: `horizons/${h.id}.svg`,
    description: `${h.label} ufuk silüeti`,
    content: buildHorizonSvg(h.id, 'night'),
  }));
}
