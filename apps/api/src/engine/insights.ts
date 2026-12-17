/**
 * 观察式引擎 · 第三层「个人相关性洞察」
 *
 * 只做「你本人数据的相关性观察」:
 *  - 样本不足时如实说明还差多少数据;
 *  - 措辞永远是「你的数据显示…」,绝不出现「你必须…」;
 *  - 每条结论都附数据点数与可信度说明,并明确不代表因果关系。
 */
import { PHASES, PHASE_LABELS, Phase } from './constants';
import { diffDays, getCycleDay, getPhase, toDateOnly } from './phase';

export interface InsightWorkout {
  date: Date;
  rpe: number | null;
  energyAfter: string | null;
  completed: boolean;
}
export interface InsightSymptom {
  date: Date;
  energy: string | null;
  painLevel: number | null;
  sleepQuality: number | null;
}
export interface InsightPeriod {
  startDate: Date;
}

export interface InsightInput {
  cycleLength: number;
  periodLength: number;
  lastPeriodStart: Date;
  workouts: InsightWorkout[];
  symptoms: InsightSymptom[];
  periods: InsightPeriod[];
}

export type Confidence = 'none' | 'low' | 'medium' | 'high';

export interface InsightFinding {
  id: string;
  type: 'energy_by_phase' | 'rpe_by_phase' | 'completion_by_phase' | 'neutral';
  phase: Phase | null;
  text: string;
  confidence: Confidence;
  dataPoints: number;
}

export interface InsightResult {
  ready: boolean;
  message: string;
  progress: {
    cyclesAnalyzed: number;
    requiredCycles: number;
    workoutLogs: number;
    requiredWorkouts: number;
    symptomLogs: number;
  };
  findings: InsightFinding[];
  confidence: Confidence;
  disclaimer: string;
}

const REQUIRED_CYCLES = 2;
const REQUIRED_WORKOUTS = 4;
const ENERGY_SCORE: Record<string, number> = { high: 3, medium: 2, low: 1 };

function avg(nums: number[]): number {
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function confidenceFromPoints(points: number): Confidence {
  if (points >= 6) return 'high';
  if (points >= 3) return 'medium';
  return 'low';
}

/** 估算已覆盖的周期数:优先用连续经期记录之间的间隔,其次用数据时间跨度 */
export function countCycles(periods: InsightPeriod[], dataDates: Date[], cycleLength: number): number {
  const starts = periods
    .map((p) => toDateOnly(p.startDate).getTime())
    .sort((a, b) => a - b);

  let fromLogs = 0;
  for (let i = 1; i < starts.length; i++) {
    const gap = Math.round((starts[i] - starts[i - 1]) / 86400000);
    if (gap >= 18 && gap <= 60) fromLogs++;
  }

  let fromSpan = 0;
  if (dataDates.length >= 2) {
    const times = dataDates.map((d) => toDateOnly(d).getTime());
    const spanDays = Math.round((Math.max(...times) - Math.min(...times)) / 86400000);
    fromSpan = Math.floor(spanDays / Math.max(1, cycleLength));
  }

  return Math.max(fromLogs, fromSpan);
}

export function computeInsights(input: InsightInput): InsightResult {
  const { cycleLength, periodLength, lastPeriodStart, workouts, symptoms, periods } = input;

  const allDates = [...workouts.map((w) => w.date), ...symptoms.map((s) => s.date), ...periods.map((p) => p.startDate)];
  const cyclesAnalyzed = countCycles(periods, allDates, cycleLength);
  const symptomEnergyCount = symptoms.filter((s) => s.energy && ENERGY_SCORE[s.energy] != null).length;

  const progress = {
    cyclesAnalyzed,
    requiredCycles: REQUIRED_CYCLES,
    workoutLogs: workouts.length,
    requiredWorkouts: REQUIRED_WORKOUTS,
    symptomLogs: symptoms.length,
  };

  const disclaimer =
    '以上是仅基于你本人记录数据的相关性观察，不代表因果关系，也不构成医疗建议。';

  if (cyclesAnalyzed < REQUIRED_CYCLES || workouts.length < REQUIRED_WORKOUTS) {
    const missing: string[] = [];
    if (cyclesAnalyzed < REQUIRED_CYCLES) missing.push(`再坚持记录 ${REQUIRED_CYCLES - cyclesAnalyzed} 个周期的经期与状态`);
    if (workouts.length < REQUIRED_WORKOUTS) missing.push(`再完成 ${REQUIRED_WORKOUTS - workouts.length} 次训练打卡`);
    return {
      ready: false,
      message: `数据还不太够，${missing.join('、')}，这里就会显示「只属于你的模式」。`,
      progress,
      findings: [],
      confidence: 'none',
      disclaimer,
    };
  }

  const phaseOf = (d: Date): Phase => {
    const day = getCycleDay(d, lastPeriodStart, cycleLength);
    return getPhase(day, cycleLength, periodLength);
  };

  const findings: InsightFinding[] = [];

  // ---------- 1. 各阶段精力(来自每日状态记录) ----------
  const energyByPhase: Record<Phase, number[]> = { menstrual: [], follicular: [], ovulation: [], luteal: [] };
  for (const s of symptoms) {
    const v = s.energy ? ENERGY_SCORE[s.energy] : undefined;
    if (v != null) energyByPhase[phaseOf(s.date)].push(v);
  }
  const allEnergy = PHASES.flatMap((p) => energyByPhase[p]);
  if (allEnergy.length >= 4) {
    const overall = avg(allEnergy);
    for (const phase of PHASES) {
      const arr = energyByPhase[phase];
      if (arr.length < 2) continue;
      const m = avg(arr);
      const diff = m - overall;
      if (diff <= -0.35) {
        findings.push({
          id: `energy-${phase}`,
          type: 'energy_by_phase',
          phase,
          text: `你的数据显示：在${PHASE_LABELS[phase]}，你的平均精力偏低（${round1(m)}/3，你的整体均值为 ${round1(overall)}/3）。这些天可以优先安排轻松或恢复性的内容。`,
          confidence: confidenceFromPoints(arr.length),
          dataPoints: arr.length,
        });
      } else if (diff >= 0.35) {
        findings.push({
          id: `energy-${phase}`,
          type: 'energy_by_phase',
          phase,
          text: `你的数据显示：在${PHASE_LABELS[phase]}，你的平均精力更高（${round1(m)}/3，你的整体均值为 ${round1(overall)}/3）。如果想把更有挑战的训练放在这几天，可以参考这一点。`,
          confidence: confidenceFromPoints(arr.length),
          dataPoints: arr.length,
        });
      }
    }
  }

  // ---------- 2. 各阶段训练主观用力感(RPE) ----------
  const rpeByPhase: Record<Phase, number[]> = { menstrual: [], follicular: [], ovulation: [], luteal: [] };
  for (const w of workouts) {
    if (w.rpe != null && w.completed) rpeByPhase[phaseOf(w.date)].push(w.rpe);
  }
  const allRpe = PHASES.flatMap((p) => rpeByPhase[p]);
  if (allRpe.length >= 4) {
    const overall = avg(allRpe);
    for (const phase of PHASES) {
      const arr = rpeByPhase[phase];
      if (arr.length < 2) continue;
      const m = avg(arr);
      const diff = m - overall;
      if (diff >= 0.8) {
        findings.push({
          id: `rpe-${phase}`,
          type: 'rpe_by_phase',
          phase,
          text: `你的数据显示：在${PHASE_LABELS[phase]}，你训练时的主观用力感（RPE）平均为 ${round1(m)}，高于你的整体均值 ${round1(overall)}——同样强度的训练在这些天可能让你感觉更吃力。`,
          confidence: confidenceFromPoints(arr.length),
          dataPoints: arr.length,
        });
      } else if (diff <= -0.8) {
        findings.push({
          id: `rpe-${phase}`,
          type: 'rpe_by_phase',
          phase,
          text: `你的数据显示：在${PHASE_LABELS[phase]}，你训练时的主观用力感（RPE）平均为 ${round1(m)}，低于你的整体均值 ${round1(overall)}——这些天同样的训练对你来说可能更轻松。`,
          confidence: confidenceFromPoints(arr.length),
          dataPoints: arr.length,
        });
      }
    }
  }

  // ---------- 3. 各阶段训练完成率 ----------
  const logsByPhase: Record<Phase, InsightWorkout[]> = { menstrual: [], follicular: [], ovulation: [], luteal: [] };
  for (const w of workouts) logsByPhase[phaseOf(w.date)].push(w);
  if (workouts.length >= 4) {
    const overallRate = workouts.filter((w) => w.completed).length / workouts.length;
    for (const phase of PHASES) {
      const arr = logsByPhase[phase];
      if (arr.length < 2) continue;
      const rate = arr.filter((w) => w.completed).length / arr.length;
      const diff = rate - overallRate;
      if (diff <= -0.2) {
        findings.push({
          id: `completion-${phase}`,
          type: 'completion_by_phase',
          phase,
          text: `你的数据显示：在${PHASE_LABELS[phase]}，你的训练完成率为 ${Math.round(rate * 100)}%，低于你的整体完成率 ${Math.round(overallRate * 100)}%。这些天不妨主动给自己安排更短、更轻松的训练。`,
          confidence: confidenceFromPoints(arr.length),
          dataPoints: arr.length,
        });
      } else if (diff >= 0.2) {
        findings.push({
          id: `completion-${phase}`,
          type: 'completion_by_phase',
          phase,
          text: `你的数据显示：在${PHASE_LABELS[phase]}，你的训练完成率为 ${Math.round(rate * 100)}%，高于你的整体完成率 ${Math.round(overallRate * 100)}%。`,
          confidence: confidenceFromPoints(arr.length),
          dataPoints: arr.length,
        });
      }
    }
  }

  // 按数据点数从多到少排序
  findings.sort((a, b) => b.dataPoints - a.dataPoints);

  const totalPoints = workouts.length + symptomEnergyCount;
  const confidence: Confidence =
    findings.length === 0
      ? 'low'
      : totalPoints >= 20 && cyclesAnalyzed >= 3
        ? 'high'
        : totalPoints >= 10
          ? 'medium'
          : 'low';

  let message: string;
  if (findings.length === 0) {
    message =
      '目前你的数据在各个阶段之间没有出现明显差异——这完全正常，继续记录，属于你的规律会慢慢浮现。';
  } else {
    message = `基于你最近 ${cyclesAnalyzed} 个周期内记录的数据，我们观察到了下面这些只属于你的模式。`;
  }

  return { ready: true, message, progress, findings, confidence, disclaimer };
}

/** 供调试/单测使用 */
export function _diffDays(a: Date, b: Date): number {
  return diffDays(a, b);
}
