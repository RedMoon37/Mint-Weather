import { useEffect, useMemo, useRef } from 'react';
import type { HorizonStyle } from '../types/applet';
import { buildHorizonSvg } from '../utils/horizons';
import type { WeatherKind } from './AnimatedWeatherIcon';

interface RealisticWeatherOverlayProps {
  kind: WeatherKind;
  timeOfDay: 'day' | 'golden' | 'night';
  showClouds: boolean;
  glassEffects: boolean;
  horizonStyle: HorizonStyle;
  horizonOpacity: number;
  horizonHeight: number;
  paused: boolean;
}

interface CloudPuff {
  x: number;
  y: number;
  scale: number;
  speed: number;
  opacity: number;
  layer: number;
}

interface GlassDrop {
  x: number;
  y: number;
  r: number;
  vy: number;
  wobble: number;
  state: 'bead' | 'sliding' | 'flake' | 'melting';
  timer: number;
  trailLen: number;
  rot: number;
}

function getCloudPalette(kind: WeatherKind, timeOfDay: 'day' | 'golden' | 'night') {
  if (kind === 'storm') {
    return { top: 'rgba(72, 82, 98, 0.92)', bottom: 'rgba(26, 32, 42, 0.96)' };
  }
  if (kind === 'rain' || kind === 'cloudy') {
    return timeOfDay === 'night'
      ? { top: 'rgba(92, 106, 128, 0.72)', bottom: 'rgba(28, 36, 52, 0.85)' }
      : { top: 'rgba(182, 194, 208, 0.78)', bottom: 'rgba(84, 98, 118, 0.82)' };
  }
  if (timeOfDay === 'golden') {
    return { top: 'rgba(255, 214, 170, 0.78)', bottom: 'rgba(156, 88, 108, 0.62)' };
  }
  if (timeOfDay === 'night') {
    return { top: 'rgba(164, 184, 216, 0.42)', bottom: 'rgba(42, 56, 84, 0.56)' };
  }
  return { top: 'rgba(255, 255, 255, 0.82)', bottom: 'rgba(176, 198, 224, 0.52)' };
}

function drawRealisticCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  topColor: string,
  bottomColor: string,
  opacity: number
) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const puffs = [
    { x: -64, y: 12, rx: 48, ry: 26 },
    { x: -24, y: -6, rx: 56, ry: 34 },
    { x: 26, y: -2, rx: 52, ry: 32 },
    { x: 68, y: 14, rx: 44, ry: 24 },
    { x: 0, y: 18, rx: 88, ry: 24 },
  ];

  for (const pf of puffs) {
    const g = ctx.createRadialGradient(pf.x - pf.rx * 0.12, pf.y - pf.ry * 0.35, pf.ry * 0.12, pf.x, pf.y, pf.rx);
    g.addColorStop(0, topColor);
    g.addColorStop(0.68, bottomColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(pf.x, pf.y, pf.rx, pf.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSnowflake(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, alpha: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = 'rgba(240, 248, 255, 0.95)';
  ctx.lineWidth = Math.max(0.8, r * 0.16);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-r * 0.28, -r * 0.78);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.28, -r * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWaterDroplet(ctx: CanvasRenderingContext2D, d: GlassDrop) {
  const { x, y, r, trailLen } = d;
  // Camda ıslak iz
  if (trailLen > 2) {
    const tg = ctx.createLinearGradient(x, y - trailLen, x, y);
    tg.addColorStop(0, 'rgba(205, 228, 255, 0)');
    tg.addColorStop(1, 'rgba(210, 232, 255, 0.26)');
    ctx.strokeStyle = tg;
    ctx.lineWidth = Math.max(1.2, r * 0.78);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - trailLen);
    ctx.lineTo(x, y - r * 0.2);
    ctx.stroke();
  }

  // Damla gövdesi (hafif uzamış gözyaşı formu)
  ctx.save();
  ctx.beginPath();
  const stretch = d.state === 'sliding' ? 1.38 : 1.12;
  ctx.ellipse(x, y, r, r * stretch, 0, 0, Math.PI * 2);

  // Alt kenar gölgesi (cam kırılması hissi)
  const bodyGrad = ctx.createRadialGradient(x - r * 0.28, y - r * 0.32, r * 0.1, x, y + r * 0.2, r * 1.45);
  bodyGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
  bodyGrad.addColorStop(0.55, 'rgba(182, 212, 245, 0.16)');
  bodyGrad.addColorStop(0.88, 'rgba(16, 26, 40, 0.42)');
  bodyGrad.addColorStop(1, 'rgba(255, 255, 255, 0.35)');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // Üst parlak yansıma noktası
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.32, y - r * 0.36, Math.max(0.8, r * 0.26), Math.max(0.6, r * 0.18), -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function RealisticWeatherOverlay({
  kind,
  timeOfDay,
  showClouds,
  glassEffects,
  horizonStyle,
  horizonOpacity,
  horizonHeight,
  paused,
}: RealisticWeatherOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const horizonSvg = useMemo(
    () => buildHorizonSvg(horizonStyle, timeOfDay),
    [horizonStyle, timeOfDay]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(parent.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(parent.clientHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const w = () => canvas.parentElement?.clientWidth || 800;
    const h = () => canvas.parentElement?.clientHeight || 600;

    // Bulutları hazırla
    const cloudCount = !showClouds
      ? 0
      : kind === 'storm' || kind === 'rain' || kind === 'cloudy'
        ? 7
        : kind === 'partly-day' || kind === 'partly-night'
          ? 4
          : kind === 'fog'
            ? 6
            : kind === 'snow'
              ? 5
              : 2;

    const clouds: CloudPuff[] = Array.from({ length: cloudCount }, (_, i) => ({
      x: (i / Math.max(1, cloudCount)) * (w() + 300) - 150,
      y: kind === 'fog' ? h() * (0.48 + (i % 3) * 0.14) : h() * (0.12 + (i % 3) * 0.09),
      scale: kind === 'fog' ? 2.4 + (i % 2) * 0.9 : 1.05 + (i % 3) * 0.35,
      speed: kind === 'storm' ? 0.52 + (i % 3) * 0.18 : 0.16 + (i % 3) * 0.08,
      opacity: kind === 'fog' ? 0.34 : kind === 'clear-day' || kind === 'clear-night' ? 0.32 : 0.72,
      layer: i % 2,
    }));

    // Camda yağmur damlaları veya yapışıp eriyen kar taneleri
    const isRain = glassEffects && (kind === 'rain' || kind === 'drizzle' || kind === 'storm');
    const isSnow = glassEffects && kind === 'snow';
    const drops: GlassDrop[] = [];

    if (isRain) {
      for (let i = 0; i < 36; i++) {
        const sliding = i < 14;
        drops.push({
          x: Math.random() * w(),
          y: Math.random() * h(),
          r: sliding ? 3.2 + Math.random() * 2.6 : 1.6 + Math.random() * 2.2,
          vy: sliding ? 0.65 + Math.random() * 1.4 : 0,
          wobble: Math.random() * Math.PI * 2,
          state: sliding ? 'sliding' : 'bead',
          timer: 40 + Math.random() * 180,
          trailLen: sliding ? 18 + Math.random() * 44 : 0,
          rot: 0,
        });
      }
    } else if (isSnow) {
      for (let i = 0; i < 24; i++) {
        drops.push({
          x: Math.random() * w(),
          y: Math.random() * (h() * 0.85),
          r: 4 + Math.random() * 4.5,
          vy: 0,
          wobble: Math.random() * Math.PI * 2,
          state: 'flake',
          timer: 80 + Math.random() * 200,
          trailLen: 0,
          rot: Math.random() * Math.PI,
        });
      }
    }

    let raf = 0;
    let lightningAlpha = 0;
    let lightningCooldown = 140;
    const cloudPal = getCloudPalette(kind, timeOfDay);

    const drawFrame = () => {
      const cw = w();
      const ch = h();
      ctx.clearRect(0, 0, cw, ch);

      // Fırtınada yumuşak şimşek parlaması
      if (kind === 'storm' && !paused) {
        lightningCooldown -= 1;
        if (lightningCooldown <= 0) {
          lightningAlpha = 0.34;
          lightningCooldown = 190 + Math.random() * 260;
        }
        if (lightningAlpha > 0.005) {
          ctx.fillStyle = `rgba(218, 232, 255, ${lightningAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, cw, ch);
          lightningAlpha *= 0.86;
        }
      }

      // Gerçekçi bulut katmanları
      for (const c of clouds) {
        if (!paused) {
          c.x += c.speed;
          if (c.x > cw + 220) c.x = -220;
        }
        drawRealisticCloud(ctx, c.x, c.y, c.scale, cloudPal.top, cloudPal.bottom, c.opacity);
      }

      // Camda su damlaları / kar tanesi erime simülasyonu
      if (isRain) {
        for (const d of drops) {
          if (!paused) {
            d.timer -= 1;
            if (d.state === 'bead' && d.timer <= 0) {
              d.state = 'sliding';
              d.vy = 0.75 + Math.random() * 1.3;
              d.timer = 220 + Math.random() * 200;
            }
            if (d.state === 'sliding') {
              d.y += d.vy;
              d.x += Math.sin(d.y * 0.05 + d.wobble) * 0.28;
              d.trailLen = Math.min(82, d.trailLen + d.vy * 0.6);
              if (d.y > ch + 18) {
                d.y = -8 - Math.random() * 40;
                d.x = Math.random() * cw;
                d.trailLen = 0;
                d.state = Math.random() > 0.45 ? 'sliding' : 'bead';
                d.timer = 60 + Math.random() * 160;
              }
            }
          }
          drawWaterDroplet(ctx, d);
        }
      } else if (isSnow) {
        for (const d of drops) {
          if (!paused) {
            d.timer -= 1;
            if (d.state === 'flake') {
              if (d.timer <= 0) {
                // Kar tanesi cama yapıştıktan sonra eriyip su damlasına dönüşür
                d.state = 'melting';
                d.timer = 60;
              }
            } else if (d.state === 'melting') {
              if (d.timer <= 0) {
                d.state = 'sliding';
                d.vy = 0.55 + Math.random() * 0.65;
                d.r = Math.max(2.4, d.r * 0.52);
              }
            } else if (d.state === 'sliding') {
              d.y += d.vy;
              d.x += Math.sin(d.y * 0.06 + d.wobble) * 0.22;
              d.trailLen = Math.min(54, d.trailLen + d.vy * 0.5);
              if (d.y > ch + 16) {
                d.state = 'flake';
                d.x = Math.random() * cw;
                d.y = Math.random() * (ch * 0.68);
                d.r = 4 + Math.random() * 4.5;
                d.trailLen = 0;
                d.timer = 110 + Math.random() * 200;
              }
            }
          }

          if (d.state === 'flake') {
            drawSnowflake(ctx, d.x, d.y, d.r, d.rot, 0.85);
          } else if (d.state === 'melting') {
            const meltRatio = 1 - Math.max(0, d.timer) / 60;
            drawSnowflake(ctx, d.x, d.y, d.r * (1 - meltRatio * 0.35), d.rot, 0.85 * (1 - meltRatio));
            drawWaterDroplet(ctx, { ...d, r: Math.max(2.0, d.r * 0.45 * (0.5 + meltRatio * 0.5)) });
          } else {
            drawWaterDroplet(ctx, d);
          }
        }
      }

      if (!paused) {
        raf = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();
    const ro = new ResizeObserver(() => {
      resize();
      if (paused) drawFrame();
    });
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [kind, timeOfDay, showClouds, glassEffects, paused]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {horizonStyle !== 'none' && horizonSvg && (
        <img
          src={`data:image/svg+xml;utf8,${encodeURIComponent(horizonSvg)}`}
          alt=""
          className="absolute inset-x-0 bottom-0 w-full select-none"
          style={{
            height: `${Math.max(60, Math.min(240, horizonHeight))}px`,
            objectFit: 'cover',
            objectPosition: 'bottom center',
            opacity: Math.max(0.2, Math.min(1, horizonOpacity / 100)),
          }}
        />
      )}
    </div>
  );
}
