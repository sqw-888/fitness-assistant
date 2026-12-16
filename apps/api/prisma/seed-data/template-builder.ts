/**
 * 训练模板生成器(种子数据)
 *
 * 训练模板 = 目标(goal) × 水平(level) × 场景(setting) × 周期阶段(phase) × 版本(variant A/B)
 * 每个模板:热身 1 个 + 主体 3–4 个 + 放松 1 个动作;强度与组次按阶段 / 水平 / 目标计算。
 */
import {
  FITNESS_LEVEL_LABELS,
  GOAL_LABELS,
  PHASE_DESCRIPTIONS,
  PHASE_LABELS,
  PHASE_HINTS,
  Goal,
  FitnessLevel,
  TrainingSetting,
  Phase,
} from '../../src/engine/constants';
import { EXERCISES, SeedExercise } from './exercises';

export interface BuiltTemplateItem {
  exerciseSlug: string;
  order: number;
  sets: number | null;
  reps: string | null;
  durationSec: number | null;
  restSec: number | null;
  note: string | null;
}

export interface BuiltTemplate {
  slug: string;
  name: string;
  goal: Goal;
  level: FitnessLevel;
  setting: TrainingSetting;
  phase: Phase;
  variant: number;
  focus: string;
  intensity: number;
  durationMin: number;
  description: string;
  items: BuiltTemplateItem[];
}

interface Theme {
  label: string;
  focus: string;
  muscles: string[];
  categories: string[];
}

const GOAL_THEMES: Record<Goal, [Theme, Theme]> = {
  fat_loss: [
    { label: '全身燃脂循环', focus: '全身 + 心肺', muscles: ['full_body', 'cardio', 'legs', 'glutes'], categories: ['cardio', 'strength', 'core'] },
    { label: '下肢核心燃脂', focus: '臀腿 + 核心', muscles: ['glutes', 'legs', 'core', 'cardio'], categories: ['strength', 'core', 'cardio'] },
  ],
  sculpt: [
    { label: '臀腿塑形', focus: '臀肌 + 下肢', muscles: ['glutes', 'legs', 'core'], categories: ['strength', 'core'] },
    { label: '上肢核心塑形', focus: '上肢 + 核心', muscles: ['upper', 'back', 'chest', 'shoulders', 'arms', 'core'], categories: ['strength', 'core'] },
  ],
  fitness: [
    { label: '全身力量体能', focus: '全身力量 + 心肺', muscles: ['full_body', 'legs', 'glutes', 'back', 'chest', 'cardio'], categories: ['strength', 'cardio', 'core'] },
    { label: '核心与心肺', focus: '核心 + 心肺', muscles: ['core', 'cardio', 'full_body'], categories: ['core', 'cardio', 'strength'] },
  ],
  wellness: [
    { label: '全身均衡', focus: '全身均衡激活', muscles: ['full_body', 'legs', 'glutes', 'back', 'core', 'shoulders'], categories: ['strength', 'core', 'cardio'] },
    { label: '核心与柔韧', focus: '核心稳定 + 柔韧', muscles: ['core', 'back', 'glutes', 'full_body'], categories: ['core', 'strength', 'mobility'] },
  ],
  preparing_pregnancy: [
    { label: '温和全身', focus: '温和全身 + 核心稳定', muscles: ['core', 'glutes', 'legs', 'back', 'full_body'], categories: ['core', 'strength', 'mobility'] },
    { label: '核心稳定', focus: '核心稳定 + 体态', muscles: ['core', 'glutes', 'back', 'full_body'], categories: ['core', 'strength', 'mobility'] },
  ],
  postpartum: [
    { label: '温和核心修复', focus: '核心激活 + 骨盆底', muscles: ['core', 'full_body', 'glutes'], categories: ['recovery', 'core', 'strength'] },
    { label: '体态与下肢稳定', focus: '体态 + 下肢稳定', muscles: ['glutes', 'legs', 'back', 'core'], categories: ['strength', 'core', 'mobility'] },
  ],
};

export const BUILD_GOALS = Object.keys(GOAL_THEMES) as Goal[];
export const BUILD_LEVELS = Object.keys(FITNESS_LEVEL_LABELS) as FitnessLevel[];
export const BUILD_SETTINGS = ['home_none', 'home_small', 'gym'] as TrainingSetting[];
export const BUILD_PHASES: Phase[] = ['menstrual', 'follicular', 'ovulation', 'luteal'];
export const BUILD_VARIANTS = [0, 1];

const SETTING_EQUIP: Record<TrainingSetting, SeedExercise['equipment'][]> = {
  home_none: ['none'],
  home_small: ['none', 'band', 'dumbbell'],
  gym: ['none', 'band', 'dumbbell', 'gym'],
};

const PHASE_BASE_INTENSITY: Record<Phase, number> = { menstrual: 2, follicular: 4, ovulation: 3, luteal: 3 };
const LEVEL_OFFSET: Record<FitnessLevel, number> = { beginner: -1, intermediate: 0, advanced: 1 };
const GOAL_OFFSET: Record<Goal, number> = {
  fat_loss: 0,
  sculpt: 0,
  fitness: 0,
  wellness: 0,
  preparing_pregnancy: -1,
  postpartum: -1,
};
const MAX_BY_PHASE: Record<Phase, number> = { menstrual: 2, follicular: 5, ovulation: 4, luteal: 4 };

const UNILATERAL_SLUGS = new Set([
  'lunge',
  'dumbbell-lunge',
  'bird-dog',
  'band-kickback',
  'clamshell',
  'cable-glute-kickback',
  'dumbbell-row',
]);

function restFor(e: SeedExercise): number {
  switch (e.category) {
    case 'cardio':
      return 30;
    case 'core':
      return 45;
    case 'mobility':
    case 'recovery':
      return 15;
    default:
      return e.isTimed ? 45 : 60;
  }
}

function repsFor(
  e: SeedExercise,
  level: FitnessLevel,
  gentle: boolean,
): { reps: string | null; durationSec: number | null } {
  if (e.isTimed) {
    if (e.category === 'cardio') {
      const sec = gentle ? 25 : level === 'beginner' ? 25 : level === 'intermediate' ? 35 : 45;
      return { reps: null, durationSec: sec };
    }
    if (e.category === 'core') {
      const sec = level === 'beginner' ? 20 : level === 'intermediate' ? 30 : 40;
      return { reps: null, durationSec: sec };
    }
    if (e.category === 'recovery') return { reps: null, durationSec: 60 };
    if (e.category === 'mobility') return { reps: null, durationSec: 40 };
    // 计时类力量动作(靠墙静蹲、农夫行走)
    const sec = e.slug === 'farmer-carry' ? 40 : level === 'beginner' ? 20 : level === 'intermediate' ? 30 : 40;
    return { reps: null, durationSec: sec };
  }
  if (e.category === 'recovery') return { reps: '10次', durationSec: null };
  if (UNILATERAL_SLUGS.has(e.slug)) {
    return { reps: level === 'beginner' ? '左右各10次' : '左右各12次', durationSec: null };
  }
  if (e.category === 'core') return { reps: '12-15次', durationSec: null };
  if (e.category === 'cardio') return { reps: '30次', durationSec: null };
  const reps =
    level === 'beginner' ? '12-15次' : level === 'intermediate' ? '10-12次' : '8-12次';
  return { reps, durationSec: null };
}

function estimateWorkSec(e: SeedExercise, item: BuiltTemplateItem): number {
  if (e.isTimed) return item.durationSec ?? 30;
  const m = /(\d+)/.exec(item.reps ?? '');
  const reps = m ? Number(m[1]) : 10;
  return reps * 3;
}

export function buildTemplate(
  goal: Goal,
  level: FitnessLevel,
  setting: TrainingSetting,
  phase: Phase,
  variant: number,
): BuiltTemplate {
  const theme = GOAL_THEMES[goal][variant % 2];
  const allowedEquip = SETTING_EQUIP[setting];
  const maxDiff = level === 'beginner' ? 2 : 3;
  const gentle = phase === 'menstrual' || goal === 'postpartum';

  const eligible = EXERCISES.filter(
    (e) =>
      allowedEquip.includes(e.equipment) &&
      e.phaseSuitability.includes(phase) &&
      e.difficulty <= maxDiff &&
      (!gentle || (e.intensity <= 2 && e.impact <= 1)),
  );

  const calm = eligible.filter((e) => e.category === 'mobility' || e.category === 'recovery');
  const warmup = calm.find((e) => e.slug === 'cat-cow') ?? calm[0];
  const cooldownOrder =
    variant % 2 === 0
      ? ['child-pose', 'supine-knee-hug', 'diaphragmatic-breathing']
      : ['supine-knee-hug', 'child-pose', 'diaphragmatic-breathing'];
  const cooldown =
    cooldownOrder.map((s) => calm.find((e) => e.slug === s)).find(Boolean) ??
    calm.find((e) => e !== warmup) ??
    warmup;

  const candidates = eligible.filter(
    (e) => e !== warmup && e !== cooldown && e.category !== 'mobility' && e.category !== 'recovery',
  );

  const mainSlots = gentle ? 3 : phase === 'follicular' || phase === 'ovulation' ? 4 : 3;

  const staticScore = (e: SeedExercise): number => {
    let s = 0;
    const mi = theme.muscles.indexOf(e.muscleGroup);
    if (mi >= 0) s += (theme.muscles.length - mi) * 3;
    const ci = theme.categories.indexOf(e.category);
    if (ci >= 0) s += (theme.categories.length - ci) * 2;
    if (phase === 'menstrual' || phase === 'luteal') s += (3 - e.intensity) * 1.5;
    if (phase === 'follicular') s += e.intensity * 1.2;
    if (phase === 'ovulation') s += (4 - Math.abs(e.intensity - 3)) * 1.0;
    if (phase === 'luteal') s -= e.impact * 0.8;
    if (level === 'beginner') s -= e.difficulty * 1.0;
    if (level === 'advanced') s += e.intensity * 0.7;
    return Math.round(s * 100) / 100;
  };

  const picked: SeedExercise[] = [];
  const usedMuscle: Record<string, number> = {};
  const remaining = [...candidates];
  while (picked.length < mainSlots && remaining.length > 0) {
    remaining.sort((a, b) => {
      const sa = staticScore(a) - (usedMuscle[a.muscleGroup] ?? 0) * 4;
      const sb = staticScore(b) - (usedMuscle[b.muscleGroup] ?? 0) * 4;
      if (sb !== sa) return sb - sa;
      return a.slug.localeCompare(b.slug);
    });
    const next = remaining.shift()!;
    picked.push(next);
    usedMuscle[next.muscleGroup] = (usedMuscle[next.muscleGroup] ?? 0) + 1;
  }

  const mainSets = gentle ? 2 : level === 'beginner' ? 2 : 3;
  const items: BuiltTemplateItem[] = [];
  let order = 1;

  const pushCalm = (e: SeedExercise, note: string) => {
    const timed = e.isTimed;
    items.push({
      exerciseSlug: e.slug,
      order: order++,
      sets: 1,
      reps: timed ? null : '10次',
      durationSec: timed ? (e.category === 'recovery' ? 60 : 40) : null,
      restSec: 15,
      note,
    });
  };

  if (warmup) pushCalm(warmup, '热身');
  for (const e of picked) {
    const r = repsFor(e, level, gentle);
    items.push({
      exerciseSlug: e.slug,
      order: order++,
      sets: mainSets,
      reps: r.reps,
      durationSec: r.durationSec,
      restSec: restFor(e),
      note: null,
    });
  }
  if (cooldown) pushCalm(cooldown, '放松');

  // 估算总时长(分钟)
  let totalSec = 0;
  for (const it of items) {
    const e = EXERCISES.find((x) => x.slug === it.exerciseSlug)!;
    totalSec += (it.sets ?? 1) * (estimateWorkSec(e, it) + (it.restSec ?? 0));
  }
  const durationMin = Math.max(10, Math.round(totalSec / 60));

  // 模板强度档位
  let cap = MAX_BY_PHASE[phase];
  if (goal === 'wellness') cap = Math.min(cap, 4);
  if (goal === 'preparing_pregnancy') cap = Math.min(cap, 3);
  if (goal === 'postpartum') cap = Math.min(cap, 2);
  const intensity = Math.max(
    1,
    Math.min(cap, PHASE_BASE_INTENSITY[phase] + LEVEL_OFFSET[level] + GOAL_OFFSET[goal]),
  );

  const name = `${theme.label}${variant % 2 === 0 ? 'A' : 'B'} · ${PHASE_LABELS[phase]}`;
  let description = `${PHASE_DESCRIPTIONS[phase]}${PHASE_HINTS[phase]}`;
  if (goal === 'postpartum') {
    description += ' 产后恢复请在医生许可后循序渐进地进行。';
  }
  if (goal === 'preparing_pregnancy') {
    description += ' 内容为一般性健身建议，不构成医疗或备孕指导。';
  }

  return {
    slug: `${goal}-${level}-${setting}-${phase}-v${variant % 2}`,
    name,
    goal,
    level,
    setting,
    phase,
    variant: variant % 2,
    focus: theme.focus,
    intensity,
    durationMin,
    description,
    items,
  };
}

export function buildAllTemplates(): BuiltTemplate[] {
  const out: BuiltTemplate[] = [];
  for (const goal of BUILD_GOALS) {
    for (const level of BUILD_LEVELS) {
      for (const setting of BUILD_SETTINGS) {
        for (const phase of BUILD_PHASES) {
          for (const variant of BUILD_VARIANTS) {
            out.push(buildTemplate(goal, level, setting, phase, variant));
          }
        }
      }
    }
  }
  return out;
}

export { GOAL_LABELS, PHASE_LABELS, FITNESS_LEVEL_LABELS };
