import { useEffect, useMemo, useRef } from 'react';
import cumulusPng from '../assets/images/cloud-cumulus.png';
import stormPng from '../assets/images/cloud-storm.png';
import type { HorizonStyle } from '../types/applet';
import { getHorizonFilterCss, getHorizonImageUrl } from '../utils/horizons';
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

interface CloudSprite {
  x: number;
  y: number;
  width: number;
  speed: number;
  opacity: number;
  flip: boolean;
  variant: 'cumulus' | 'storm';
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

function getCloudFilter(kind: WeatherKind, timeOfDay: 'day' | 'golden' | 'night'): string {
  if (kind === 'storm') return 'brightness(0.72) contrast(1.12)';
  if (kind === 'rain' || kind === 'drizzle' || kind === 'cloudy') {
    return timeOfDay === 'night'
      ? 'brightness(0.45) saturate(0.6)'
      : 'brightness(0.78) saturate(0.75)';
  }
  if (timeOfDay === 'golden') {
    return 'sepia(0.48) saturate(1.65) hue-rotate(-22deg) brightness(0.96)';
  }
  if (timeOfDay === 'night') {
    return 'brightness(0.42) saturate(0.7) hue-rotate(15deg)';
  }
  return 'brightness(1.06)';
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  alpha: number
) {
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
  if (trailLen > 2) {
    const tg = ctx.createLinearGradient(x, y - trailLen, x, y);
    tg.addColorStop(0, 'rgba(205, 228, 255, 0)');
    tg.addColorStop(1, 'rgba(210, 232, 255, 0.28)');
    ctx.strokeStyle = tg;
    ctx.lineWidth = Math.max(1.2, r * 0.78);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - trailLen);
    ctx.lineTo(x, y - r * 0.2);
    ctx.stroke();
  }

  ctx.save();
  ctx.beginPath();
  const stretch = d.state === 'sliding' ? 1.38 : 1.12;
  ctx.ellipse(x, y, r, r * stretch, 0, 0, Math.PI * 2);

  const bodyGrad = ctx.createRadialGradient(
    x - r * 0.28,
    y - r * 0.32,
    r * 0.1,
    x,
    y + r * 0.2,
    r * 1.45
  );
  bodyGrad.addColorStop(0, 'rgba(255, 255, 255, 0.44)');
  bodyGrad.addColorStop(0.55, 'rgba(182, 212, 245, 0.16)');
  bodyGrad.addColorStop(0.88, 'rgba(16, 26, 40, 0.42)');
  bodyGrad.addColorStop(1, 'rgba(255, 255, 255, 0.36)');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 0.7;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.beginPath();
  ctx.ellipse(
    x - r * 0.32,
    y - r * 0.36,
    Math.max(0.8, r * 0.26),
    Math.max(0.6, r * 0.18),
    -0.5,
    0,
    Math.PI * 2
  );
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
  const horizonImgUrl = useMemo(() => getHorizonImageUrl(horizonStyle), [horizonStyle]);
  const horizonFilter = useMemo(() => getHorizonFilterCss(timeOfDay), [timeOfDay]);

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

    // Gerçekçi bulut fotoğraflarını yükle
    const cumulusImg = new Image();
    const stormImg = new Image();
    let active = true;
    const triggerRedraw = () => {
      if (active && paused) drawFrame();
    };
    cumulusImg.onload = triggerRedraw;
    stormImg.onload = triggerRedraw;
    cumulusImg.src = cumulusPng;
    stormImg.src = stormPng;

    const cloudCount = !showClouds
      ? 0
      : kind === 'storm' || kind === 'rain' || kind === 'cloudy'
        ? 5
        : kind === 'partly-day' || kind === 'partly-night'
          ? 3
          : kind === 'fog'
            ? 5
            : kind === 'snow'
              ? 4
              : kind === 'drizzle'
                ? 4
                : 1;

    const clouds: CloudSprite[] = Array.from({ length: cloudCount }, (_, i) => {
      const useStorm =
        kind === 'storm' ||
        ((kind === 'rain' || kind === 'cloudy') && i % 2 === 0);
      const cw = w();
      const ch = h();
      return {
        x: (i / Math.max(1, cloudCount)) * (cw + 420) - 210,
        y:
          kind === 'fog'
            ? ch * (0.38 + (i % 3) * 0.14)
            : ch * (0.01 + (i % 3) * 0.08),
        width:
          kind === 'fog'
            ? cw * 0.72
            : 290 + (i % 3) * 95 + (kind === 'storm' || kind === 'cloudy' ? 80 : 0),
        speed: kind === 'storm' ? 0.56 + (i % 3) * 0.18 : 0.16 + (i % 3) * 0.09,
        opacity:
          kind === 'fog'
            ? 0.34
            : kind === 'clear-day' || kind === 'clear-night'
              ? 0.34
              : kind === 'storm'
                ? 0.92
                : kind === 'cloudy' || kind === 'rain'
                  ? 0.82
                  : 0.76,
        flip: i % 2 === 1,
        variant: useStorm ? 'storm' : 'cumulus',
      };
    });

    const isRain = glassEffects && (kind === 'rain' || kind === 'drizzle' || kind === 'storm');
    const isSnow = glassEffects && kind === 'snow';
    const drops: GlassDrop[] = [];

    if (isRain) {
      const dropCount = kind === 'drizzle' ? 22 : 36;
      for (let i = 0; i < dropCount; i++) {
        const sliding = i < Math.round(dropCount * 0.4);
        drops.push({
          x: Math.random() * w(),
          y: Math.random() * h(),
          r: sliding ? 3.2 + Math.random() * 2.5 : 1.6 + Math.random() * 2.1,
          vy: sliding ? 0.65 + Math.random() * 1.35 : 0,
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
    const cloudFilter = getCloudFilter(kind, timeOfDay);

    const drawFrame = () => {
      const cw = w();
      const ch = h();
      ctx.clearRect(0, 0, cw, ch);

      if (kind === 'storm' && !paused) {
        lightningCooldown -= 1;
        if (lightningCooldown <= 0) {
          lightningAlpha = 0.3;
          lightningCooldown = 190 + Math.random() * 260;
        }
        if (lightningAlpha > 0.005) {
          ctx.fillStyle = `rgba(218, 232, 255, ${lightningAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, cw, ch);
          lightningAlpha *= 0.86;
        }
      }

      // Gerçek fotoğraf hacimli bulutlar
      for (const c of clouds) {
        if (!paused) {
          c.x += c.speed;
          if (c.x > cw + c.width * 0.65) c.x = -c.width * 0.95;
        }
        const img = c.variant === 'storm' ? stormImg : cumulusImg;
        if (img.complete && img.naturalWidth > 0) {
          const drawH = (img.naturalHeight / img.naturalWidth) * c.width;
          ctx.save();
          ctx.globalAlpha = c.opacity;
          ctx.filter = cloudFilter;
          if (c.flip) {
            ctx.translate(c.x + c.width / 2, c.y);
            ctx.scale(-1, 1);
            ctx.drawImage(img, -c.width / 2, 0, c.width, drawH);
          } else {
            ctx.drawImage(img, c.x, c.y, c.width, drawH);
          }
          ctx.restore();
        }
      }

      // Camda su damlaları / kar tanesi erime efekti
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
      active = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [kind, timeOfDay, showClouds, glassEffects, paused]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {horizonStyle !== 'none' && horizonImgUrl && (
        <img
          src={horizonImgUrl}
          alt=""
          draggable={false}
          className="absolute inset-x-0 bottom-0 w-full select-none transition-[filter,opacity] duration-500"
          style={{
            height: `${Math.max(60, Math.min(240, horizonHeight))}px`,
            objectFit: 'cover',
            objectPosition: 'bottom center',
            opacity: Math.max(0.2, Math.min(1, horizonOpacity / 100)),
            filter: horizonFilter,
          }}
        />
      )}
    </div>
  );
}
