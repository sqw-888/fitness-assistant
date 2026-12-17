import { PHASE_LABELS, PHASE_STYLE, PHASE_ORDER } from '@/lib/labels';
import type { Phase } from '@/lib/types';

interface Props {
  cycleLength: number;
  periodLength: number;
  /** 当前周期的第几天(1..cycleLength);不传则不显示标记点 */
  cycleDay?: number | null;
  /** 当前阶段:用于高亮对应波段 */
  phase?: Phase | null;
  /** 是否显示阶段文字 */
  showLabels?: boolean;
  className?: string;
}

const W = 340;
const H = 96;
const PAD = 16;
const BASE_Y = 44;
const AMP = 14;
const L = W - PAD * 2;

/** 节律波的曲线方程 */
function waveY(x: number): number {
  return BASE_Y + AMP * Math.sin((x / L) * Math.PI * 2 * 1.12 + 0.4);
}

function xOfDay(day: number, cycleLength: number): number {
  return PAD + ((day - 1) / cycleLength) * L;
}

function segmentPath(x0: number, x1: number): string {
  const pts: string[] = [];
  for (let x = x0; x <= x1 + 0.01; x += 3) {
    pts.push(`${x.toFixed(1)} ${waveY(x).toFixed(1)}`);
  }
  if (pts.length < 2) pts.push(`${x1.toFixed(1)} ${waveY(x1).toFixed(1)}`);
  return `M ${pts.join(' L ')}`;
}

/** 各阶段的天数区间(与后端引擎 phase.ts 一致) */
function phaseRanges(cycleLength: number, periodLength: number): Record<Phase, [number, number]> {
  const ovStart = Math.max(periodLength + 1, cycleLength - 14);
  const ovEnd = Math.min(cycleLength, ovStart + 2);
  return {
    menstrual: [1, periodLength],
    follicular: [periodLength + 1, Math.max(periodLength + 1, ovStart - 1)],
    ovulation: [ovStart, ovEnd],
    luteal: [ovEnd + 1, cycleLength],
  };
}

/**
 * 节律波带 —— 全站标志性元素:把四个阶段画成一条连续的波,
 * 圆点标出「今天」在周期里的位置。
 */
export function RhythmRibbon({ cycleLength, periodLength, cycleDay, phase, showLabels = true, className }: Props) {
  const ranges = phaseRanges(cycleLength, periodLength);
  const markerDay = cycleDay != null && cycleDay >= 1 && cycleDay <= cycleLength ? cycleDay : null;
  const markerX = markerDay != null ? xOfDay(markerDay, cycleLength) : null;
  const active = phase ?? null;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`w-full ${className ?? ''}`}
      role="img"
      aria-label={
        active
          ? `周期阶段示意:当前${PHASE_LABELS[active]}${markerDay != null ? `,周期第 ${markerDay} 天` : ''}`
          : '周期四阶段示意'
      }
    >
      {PHASE_ORDER.map((p) => {
        const [startDay, endDay] = ranges[p];
        if (endDay < startDay) return null;
        const x0 = xOfDay(startDay, cycleLength) + 3.5;
        const x1 = xOfDay(endDay + 1, cycleLength) - 3.5;
        if (x1 <= x0) return null;
        const d = segmentPath(x0, x1);
        const isActive = active === p;
        return (
          <g key={p}>
            {isActive && (
              <path d={d} fill="none" stroke={PHASE_STYLE[p].mid} strokeWidth={17} strokeLinecap="round" opacity={0.18} />
            )}
            <path
              d={d}
              fill="none"
              stroke={PHASE_STYLE[p].mid}
              strokeWidth={isActive ? 9.5 : 8}
              strokeLinecap="round"
              opacity={active && !isActive ? 0.5 : 1}
            />
          </g>
        );
      })}

      {showLabels &&
        PHASE_ORDER.map((p) => {
          const [startDay, endDay] = ranges[p];
          if (endDay < startDay) return null;
          const midDay = (startDay + endDay) / 2;
          const x = xOfDay(midDay, cycleLength);
          const isActive = active === p;
          return (
            <text
              key={p}
              x={x}
              y={H - 8}
              textAnchor="middle"
              fontSize={10.5}
              fill={isActive ? '#22303C' : '#8A96A3'}
              fontWeight={isActive ? 600 : 400}
            >
              {PHASE_LABELS[p]}
            </text>
          );
        })}

      {markerX != null && active && (
        <g>
          <circle cx={markerX} cy={waveY(markerX)} r={12} fill={PHASE_STYLE[active].mid} opacity={0.22} />
          <circle cx={markerX} cy={waveY(markerX)} r={6.5} fill="#FFFCF8" stroke={PHASE_STYLE[active].strong} strokeWidth={2.6} />
        </g>
      )}
    </svg>
  );
}
