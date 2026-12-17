/**
 * 周期阶段计算(观察式引擎 · 第二层「周期上下文」的基础)
 *
 * 默认阶段划分(以 28 天周期、5 天经期为例):
 *   月经期 D1–D5 / 卵泡期 D6–D13 / 排卵期 D14–D16 / 黄体期 D17–D28
 * 一般化:排卵窗口 = [C-14, C-12],卵泡期 = [经期结束+1, C-15],黄体期 = [C-11, C]。
 * 注意:这是基于日历的预测,仅作为「背景参考」,不是诊断,也不预测表现。
 */
import { Phase, PHASE_LABELS, PHASE_HINTS } from './constants';

export const DAY_MS = 24 * 60 * 60 * 1000;

/** 把字符串(YYYY-MM-DD)或 Date 规范化为「UTC 零点」的日期,作为全系统统一的日期表示 */
export function toDateOnly(input: string | Date): Date {
  if (typeof input === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(input);
    if (m) return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    const d = new Date(input);
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  }
  return new Date(Date.UTC(input.getUTCFullYear(), input.getUTCMonth(), input.getUTCDate()));
}

export function formatDate(d: Date): string {
  const x = toDateOnly(d);
  const mm = String(x.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(x.getUTCDate()).padStart(2, '0');
  return `${x.getUTCFullYear()}-${mm}-${dd}`;
}

export function addDays(d: Date, n: number): Date {
  return new Date(toDateOnly(d).getTime() + n * DAY_MS);
}

/** a - b 的天数差(以 UTC 零点计) */
export function diffDays(a: Date, b: Date): number {
  return Math.round((toDateOnly(a).getTime() - toDateOnly(b).getTime()) / DAY_MS);
}

/** 服务器本地日期对应的 UTC 零点 */
export function todayDate(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function isValidDateString(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && formatDate(d) === s;
}

/** 周期第几天(1..cycleLength)。支持过去与未来的任意日期(按周期长度循环推算) */
export function getCycleDay(date: Date, lastPeriodStart: Date, cycleLength: number): number {
  const diff = diffDays(date, lastPeriodStart);
  return (((diff % cycleLength) + cycleLength) % cycleLength) + 1;
}

/** 由周期天数与阶段划分得到阶段 */
export function getPhase(cycleDay: number, cycleLength: number, periodLength: number): Phase {
  const ovulationStart = Math.max(periodLength + 1, cycleLength - 14);
  const ovulationEnd = Math.min(cycleLength, ovulationStart + 2);
  if (cycleDay <= periodLength) return 'menstrual';
  if (cycleDay < ovulationStart) return 'follicular';
  if (cycleDay <= ovulationEnd) return 'ovulation';
  return 'luteal';
}

export interface PhaseInfo {
  date: string;
  cycleDay: number;
  phase: Phase;
  phaseLabel: string;
  hint: string;
  cycleLength: number;
  periodLength: number;
  cycleStart: string;
  nextPeriodStart: string;
  daysUntilNextPeriod: number;
  /** 已超过一个预测周期没有记录新经期 → 提醒用户更新/修正预测 */
  needsPeriodUpdate: boolean;
}

export function getPhaseInfo(
  dateInput: string | Date,
  lastPeriodStart: Date,
  cycleLength: number,
  periodLength: number,
): PhaseInfo {
  const date = toDateOnly(dateInput);
  const lps = toDateOnly(lastPeriodStart);
  const diff = diffDays(date, lps);
  const cycleDay = (((diff % cycleLength) + cycleLength) % cycleLength) + 1;
  const phase = getPhase(cycleDay, cycleLength, periodLength);
  const cyclesPassed = Math.floor(diff / cycleLength);
  const cycleStart = addDays(lps, cyclesPassed * cycleLength);
  const nextPeriodStart = addDays(cycleStart, cycleLength);
  return {
    date: formatDate(date),
    cycleDay,
    phase,
    phaseLabel: PHASE_LABELS[phase],
    hint: PHASE_HINTS[phase],
    cycleLength,
    periodLength,
    cycleStart: formatDate(cycleStart),
    nextPeriodStart: formatDate(nextPeriodStart),
    daysUntilNextPeriod: diffDays(nextPeriodStart, date),
    needsPeriodUpdate: diff >= cycleLength,
  };
}
