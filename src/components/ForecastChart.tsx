import { useId } from 'react';
import { formatShortTime, formatTemp } from '../services/weatherApi';
import type { ClockFormat, HourlyForecastItem, TempUnit } from '../types/applet';

interface ForecastChartProps {
  hourly: HourlyForecastItem[];
  tempUnit: TempUnit;
  clockFormat: ClockFormat;
  accentColor: string;
  isLightGlass: boolean;
}

export function ForecastChart({
  hourly,
  tempUnit,
  clockFormat,
  accentColor,
  isLightGlass,
}: ForecastChartProps) {
  const gradId = useId().replace(/:/g, '');
  const slice = hourly.slice(0, 12);
  if (slice.length < 3) return null;

  const width = 320;
  const height = 84;
  const padX = 12;
  const padTop = 18;
  const padBottom = 18;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const temps = slice.map((h) => h.tempC);
  const minT = Math.min(...temps);
  const maxT = Math.max(...temps);
  const range = Math.max(1, maxT - minT);

  const points = slice.map((item, i) => {
    const x = padX + (i / (slice.length - 1)) * innerW;
    const y = padTop + (1 - (item.tempC - minT) / range) * innerH;
    return { x, y, item };
  });

  const linePath = points
    .map((p, i) => {
      if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      const prev = points[i - 1];
      const cx = ((prev.x + p.x) / 2).toFixed(1);
      return `C ${cx} ${prev.y.toFixed(1)}, ${cx} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    })
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
    height - padBottom + 4
  ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(height - padBottom + 4).toFixed(1)} Z`;

  const labelIndices = [0, 3, 6, 9, slice.length - 1];
  const textFill = isLightGlass ? '#334155' : '#94a3b8';
  const tempFill = isLightGlass ? '#0f172a' : '#f1f5f9';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-[88px] w-full overflow-visible"
      role="img"
      aria-label="12 saatlik sıcaklık ve yağış olasılığı grafiği"
    >
      <defs>
        <linearGradient id={`area-${gradId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.34" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Yağış olasılığı barları */}
      {points.map((p, i) => {
        const prob = Math.max(0, Math.min(100, p.item.precipitationProb));
        if (prob <= 0) return null;
        const barH = (prob / 100) * (innerH * 0.65);
        return (
          <rect
            key={`bar-${i}`}
            x={p.x - 4}
            y={height - padBottom + 2 - barH}
            width="8"
            height={barH}
            rx="2"
            fill="#38bdf8"
            opacity="0.26"
          />
        );
      })}

      <path d={areaPath} fill={`url(#area-${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={accentColor}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {labelIndices.map((idx) => {
        const p = points[idx];
        if (!p) return null;
        return (
          <g key={`lbl-${idx}`}>
            <circle cx={p.x} cy={p.y} r="3" fill={accentColor} stroke="#ffffff" strokeWidth="1.2" />
            <text
              x={p.x}
              y={p.y - 7}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="600"
              fill={tempFill}
            >
              {formatTemp(p.item.tempC, tempUnit, false)}
            </text>
            <text
              x={p.x}
              y={height - 2}
              textAnchor="middle"
              fontSize="8.5"
              fill={textFill}
            >
              {idx === 0 ? 'Şimdi' : formatShortTime(p.item.time, clockFormat).replace(' ', '')}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
