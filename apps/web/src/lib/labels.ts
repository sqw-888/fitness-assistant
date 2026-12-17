import type { Phase } from './types';

export const GOAL_LABELS: Record<string, string> = {
  fat_loss: '减脂',
  sculpt: '增肌塑形',
  fitness: '体能提升',
  wellness: '健康维持',
  preparing_pregnancy: '备孕',
  postpartum: '产后恢复',
};

export const GOAL_DESC: Record<string, string> = {
  fat_loss: '让日常活动消耗更多,循序渐进地减脂',
  sculpt: '臀腿、上肢与核心的线条塑造',
  fitness: '提升力量、耐力与日常体能',
  wellness: '保持规律运动,维持身心状态',
  preparing_pregnancy: '温和训练,关注核心稳定与体态',
  postpartum: '低强度起步,重核心与体态,循序渐进',
};

export const GOAL_ORDER = ['fat_loss', 'sculpt', 'fitness', 'wellness', 'preparing_pregnancy', 'postpartum'];

export const LEVEL_LABELS: Record<string, string> = {
  beginner: '新手',
  intermediate: '进阶',
  advanced: '规律训练',
};

export const LEVEL_DESC: Record<string, string> = {
  beginner: '刚开始运动,或中断了一段时间',
  intermediate: '能完成基础训练,想更有条理',
  advanced: '长期规律训练,熟悉各种动作',
};

export const LEVEL_ORDER = ['beginner', 'intermediate', 'advanced'];

export const SETTING_LABELS: Record<string, string> = {
  home_none: '在家 · 无器械',
  home_small: '在家 · 小器械',
  gym: '健身房',
};

export const SETTING_DESC: Record<string, string> = {
  home_none: '只需要一块垫子和一点点空间',
  home_small: '有弹力带或哑铃就够',
  gym: '可以使用器械与自由重量',
};

export const SETTING_ORDER = ['home_none', 'home_small', 'gym'];

export const PHASE_LABELS: Record<Phase, string> = {
  menstrual: '月经期',
  follicular: '卵泡期',
  ovulation: '排卵期',
  luteal: '黄体期',
};

export const PHASE_ORDER: Phase[] = ['menstrual', 'follicular', 'ovulation', 'luteal'];

/** 四个阶段的色彩:珊瑚 / 暖杏 / 深灰蓝 / 藕紫灰 */
export const PHASE_STYLE: Record<Phase, { strong: string; soft: string; mid: string }> = {
  menstrual: { strong: '#c24a30', soft: '#fbe1d6', mid: '#e2643f' },
  follicular: { strong: '#b06a22', soft: '#fcebd8', mid: '#efa25c' },
  ovulation: { strong: '#2e4a62', soft: '#e4ebf1', mid: '#3f6a82' },
  luteal: { strong: '#6b5c82', soft: '#efeaf4', mid: '#8e7fa3' },
};

export const MUSCLE_LABELS: Record<string, string> = {
  full_body: '全身',
  cardio: '心肺',
  legs: '下肢',
  glutes: '臀肌',
  chest: '胸部',
  back: '背部',
  shoulders: '肩部',
  arms: '手臂',
  core: '核心',
  mobility: '柔韧',
  recovery: '恢复',
};

export const MUSCLE_ORDER = ['glutes', 'legs', 'core', 'back', 'chest', 'shoulders', 'arms', 'full_body', 'cardio', 'mobility', 'recovery'];

export const EQUIPMENT_LABELS: Record<string, string> = {
  none: '徒手',
  band: '弹力带',
  dumbbell: '哑铃',
  gym: '健身房器械',
};

export const CATEGORY_LABELS: Record<string, string> = {
  strength: '力量',
  cardio: '有氧',
  core: '核心',
  mobility: '柔韧',
  recovery: '恢复',
};

export const INTENSITY_LABELS: Record<number, string> = {
  1: '恢复',
  2: '轻松',
  3: '中等',
  4: '进阶',
  5: '高强度',
};

/** 强度档位对应的徽标配色 */
export function intensityTone(level: number): { bg: string; fg: string } {
  if (level <= 2) return { bg: '#e6f0e7', fg: '#3f6a4c' };
  if (level === 3) return { bg: '#fcebd8', fg: '#8a5a12' };
  return { bg: '#fbe1d6', fg: '#a63e27' };
}

export const ENERGY_LABELS: Record<string, string> = { high: '不错', medium: '一般', low: '偏低' };
export const MOOD_LABELS: Record<string, string> = { good: '不错', okay: '一般', low: '偏低' };
export const PAIN_LABELS: Record<number, string> = { 0: '无', 1: '轻微', 2: '中度', 3: '重度' };
export const SLEEP_LABELS: Record<number, string> = { 1: '较差', 2: '一般', 3: '良好' };
export const FLOW_LABELS: Record<string, string> = { light: '少量', medium: '中等', heavy: '大量' };

export const SYMPTOM_TAGS = ['腹胀', '头痛', '腰酸', '乳房胀痛', '疲劳', '情绪波动', '食欲增加', '失眠', '长痘', '便秘'];

export const HEALTH_CONDITIONS: Array<{ value: string; label: string }> = [
  { value: 'dysmenorrhea', label: '痛经' },
  { value: 'pms', label: '经前综合征(PMS)' },
  { value: 'pcos', label: '多囊卵巢综合征(PCOS)' },
  { value: 'irregular', label: '月经不规律' },
  { value: 'other', label: '其他' },
];

export const CONDITION_LABELS: Record<string, string> = Object.fromEntries(
  HEALTH_CONDITIONS.map((c) => [c.value, c.label]),
);

export const CONFIDENCE_LABELS: Record<string, string> = {
  none: '—',
  low: '较低',
  medium: '中等',
  high: '较高',
};

export const RPE_HINTS: Array<{ max: number; label: string }> = [
  { max: 3, label: '很轻松' },
  { max: 5, label: '适中' },
  { max: 7, label: '有点吃力' },
  { max: 8, label: '吃力' },
  { max: 10, label: '接近极限' },
];

export function rpeLabel(v: number): string {
  return RPE_HINTS.find((h) => v <= h.max)?.label ?? '接近极限';
}
