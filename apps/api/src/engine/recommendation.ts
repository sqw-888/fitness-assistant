/**
 * 观察式引擎 · 第一层「症状驱动」(安全内核)+ 强度档位缩放
 *
 * 原则:
 *  - 引擎只会「下调」,不会自动上调(升档永远由用户自己决定)。
 *  - 每一次调整都附带可解释的原因。
 *  - 没有记录症状时使用阶段默认值,并温柔提示记录状态。
 */
import { INTENSITY_LABELS, PHASE_LABELS, Phase } from './constants';

export interface SymptomSnapshot {
  energy?: string | null;
  mood?: string | null;
  painLevel?: number | null;
  sleepQuality?: number | null;
  symptoms?: string[] | null;
}

export interface Reason {
  source: 'symptom' | 'phase' | 'default' | 'user';
  text: string;
}

export interface SymptomAdjustment {
  /** 相对模板强度的档位变化,引擎只会给出 ≤ 0 的值 */
  delta: number;
  reasons: Reason[];
}

export function clampIntensity(v: number): number {
  return Math.max(1, Math.min(5, Math.round(v)));
}

export function intensityLabel(v: number): string {
  return INTENSITY_LABELS[clampIntensity(v)] ?? '中等';
}

export function hasSymptomData(s: SymptomSnapshot | null | undefined): boolean {
  if (!s) return false;
  return s.energy != null || s.painLevel != null || s.sleepQuality != null || s.mood != null;
}

/**
 * 根据当日自报状态计算强度调整
 */
export function adjustBySymptoms(
  phase: Phase,
  symptom: SymptomSnapshot | null | undefined,
): SymptomAdjustment {
  const phaseLabel = PHASE_LABELS[phase];
  const reasons: Reason[] = [];

  if (!hasSymptomData(symptom)) {
    reasons.push({
      source: 'default',
      text: `今天还没有记录状态，先按${phaseLabel}的默认强度给出建议。记录今天的精力或痛经情况后，建议会更贴合你。`,
    });
    return { delta: 0, reasons };
  }

  let delta = 0;
  const pain = symptom!.painLevel ?? 0;

  if (pain >= 3) {
    delta -= 2;
    reasons.push({
      source: 'symptom',
      text: '你今天记录了重度痛经，建议强度下调两档，优先选择舒缓与恢复内容。',
    });
  } else if (pain >= 2) {
    delta -= 1;
    reasons.push({
      source: 'symptom',
      text: '你今天记录了中度痛经，建议强度下调一档，以身体舒适为先。',
    });
  }

  if (symptom!.energy === 'low') {
    delta -= 1;
    reasons.push({
      source: 'symptom',
      text: '你记录了今天的精力偏低，建议强度再下调一档。',
    });
  }

  if (symptom!.sleepQuality === 1) {
    delta -= 1;
    reasons.push({
      source: 'symptom',
      text: '昨晚睡眠质量较差，建议降低一档强度。',
    });
  }

  delta = Math.max(-2, delta);

  if (delta === 0) {
    if (symptom!.energy === 'high' && pain <= 1) {
      reasons.push({
        source: 'symptom',
        text: '你今天精力不错、没有明显不适，可以按计划完成；如果状态很好，也可以手动升一档。',
      });
    } else {
      reasons.push({
        source: 'symptom',
        text: '今天的自报状态平稳，维持原计划强度。',
      });
    }
  }

  reasons.push({
    source: 'phase',
    text: `当前处于${phaseLabel}(按你的周期预测)，阶段信息仅作为背景参考，以你的实际感受为准。`,
  });

  return { delta, reasons };
}

export interface TemplateExerciseView {
  id: string;
  order: number;
  exerciseId: string;
  slug: string;
  name: string;
  muscleGroup: string;
  category: string;
  equipment: string;
  isTimed: boolean;
  sets: number | null;
  reps: string | null;
  durationSec: number | null;
  restSec: number | null;
  note: string | null;
  instructions: string;
  cautions: string | null;
  mediaUrl: string | null;
  videoUrl: string | null;
  adjusted: boolean;
}

/**
 * 按强度档位变化缩放训练内容:
 *  - 降 1 档:时长 ×0.7,力量/核心动作组数 -1(最少 1 组)
 *  - 降 2 档:时长 ×0.5,组数 -1,单组时长缩短
 *  - 升 1 档:组数 +1(最多 5 组)
 */
export function scaleExercises(
  items: TemplateExerciseView[],
  delta: number,
  templateDurationMin: number,
): { exercises: TemplateExerciseView[]; durationMin: number } {
  if (delta === 0) {
    return { exercises: items.map((i) => ({ ...i, adjusted: false })), durationMin: templateDurationMin };
  }

  const factor = delta < 0 ? Math.max(0.5, 1 - 0.3 * Math.abs(delta)) : 1;
  const durationMin = Math.max(8, Math.round(templateDurationMin * factor));

  const exercises = items.map((it) => {
    let sets = it.sets;
    let durationSec = it.durationSec;
    let adjusted = false;

    if (delta < 0) {
      if (sets != null && sets > 1) {
        sets = sets - 1;
        adjusted = true;
      } else if (durationSec != null) {
        durationSec = Math.max(10, Math.round(durationSec * 0.7));
        adjusted = true;
      }
    } else {
      if (sets != null && sets < 5) {
        sets = sets + 1;
        adjusted = true;
      } else if (durationSec != null) {
        durationSec = Math.round(durationSec * 1.25);
        adjusted = true;
      }
    }

    return { ...it, sets, durationSec, adjusted };
  });

  return { exercises, durationMin };
}
