import React from 'react';
import { formatShortDate } from '../../utils/dateUtils';
import type { ScorePoint } from '../../utils/statsUtils';

interface ScoreTrendChartProps {
  points: ScorePoint[];
  averageScore: number;
  themeColor?: string;
  height?: number;
}

export const ScoreTrendChart: React.FC<ScoreTrendChartProps> = ({
  points,
  averageScore,
  themeColor = '#10b981',
  height = 112,
}) => {
  if (points.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-xs text-[var(--text-muted)]"
        style={{ height }}
      >
        아직 점수 추이 데이터가 없습니다
      </div>
    );
  }

  const width = 320;
  const padX = 18;
  const padY = 14;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? padX + plotW / 2
        : padX + (idx / (points.length - 1)) * plotW;
    const clamped = Math.max(1, Math.min(10, pt.score));
    const y = padY + plotH - ((clamped - 1) / 9) * plotH;
    return { x, y, pt };
  });

  const polylineStr = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaStr =
    coords.length > 1
      ? `${coords[0].x.toFixed(1)},${(padY + plotH).toFixed(1)} ${polylineStr} ${coords[
          coords.length - 1
        ].x.toFixed(1)},${(padY + plotH).toFixed(1)}`
      : '';

  const avgY = padY + plotH - ((Math.max(1, Math.min(10, averageScore)) - 1) / 9) * plotH;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="최근 스스로 점수 변화 추이 차트"
      >
        <defs>
          <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={themeColor} stopOpacity="0.24" />
            <stop offset="100%" stopColor={themeColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Guide lines: 10, 5, 1 */}
        {[10, 5, 1].map((val) => {
          const gy = padY + plotH - ((val - 1) / 9) * plotH;
          return (
            <g key={val}>
              <line
                x1={padX}
                y1={gy}
                x2={width - padX}
                y2={gy}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <text
                x={4}
                y={gy + 3}
                fontSize="9"
                fill="#94a3b8"
                fontWeight="600"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Average dashed line */}
        {averageScore > 0 && (
          <line
            x1={padX}
            y1={avgY}
            x2={width - padX}
            y2={avgY}
            stroke={themeColor}
            strokeOpacity="0.45"
            strokeDasharray="3 3"
            strokeWidth="1.2"
          />
        )}

        {/* Area */}
        {areaStr && <polygon points={areaStr} fill="url(#scoreAreaGrad)" />}

        {/* Line */}
        {coords.length > 1 && (
          <polyline
            fill="none"
            stroke={themeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylineStr}
          />
        )}

        {/* Data points */}
        {coords.map(({ x, y, pt }) => (
          <g key={pt.entryId}>
            <circle
              cx={x}
              cy={y}
              r="4.2"
              fill="#ffffff"
              stroke={themeColor}
              strokeWidth="2.4"
            >
              <title>{`${formatShortDate(pt.date)} · ${pt.piece} : ${pt.score}점`}</title>
            </circle>
          </g>
        ))}
      </svg>

      {/* X-axis dates (first & last) */}
      <div className="mt-1 flex items-center justify-between px-3 text-[10px] font-medium text-[var(--text-muted)]">
        <span>{formatShortDate(points[0].date)}</span>
        {points.length > 1 && <span>{formatShortDate(points[points.length - 1].date)}</span>}
      </div>
    </div>
  );
};

