/**
 * 领域常量与标签(前后端共用语义的唯一来源)
 */

export const GOALS = [
  'fat_loss',
  'sculpt',
  'fitness',
  'wellness',
  'preparing_pregnancy',
  'postpartum',
] as const;
export type Goal = (typeof GOALS)[number];
export const GOAL_LABELS: Record<Goal, string> = {
  fat_loss: '减脂',
  sculpt: '增肌塑形',
  fitness: '体能提升',
  wellness: '健康维持',
  preparing_pregnancy: '备孕',
  postpartum: '产后恢复',
};

export const FITNESS_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export type FitnessLevel = (typeof FITNESS_LEVELS)[number];
export const FITNESS_LEVEL_LABELS: Record<FitnessLevel, string> = {
  beginner: '新手',
  intermediate: '进阶',
  advanced: '规律训练',
};

export const TRAINING_SETTINGS = ['home_none', 'home_small', 'gym'] as const;
export type TrainingSetting = (typeof TRAINING_SETTINGS)[number];
export const TRAINING_SETTING_LABELS: Record<TrainingSetting, string> = {
  home_none: '在家 · 无器械',
  home_small: '在家 · 小器械',
  gym: '健身房',
};

export const PHASES = ['menstrual', 'follicular', 'ovulation', 'luteal'] as const;
export type Phase = (typeof PHASES)[number];
export const PHASE_LABELS: Record<Phase, string> = {
  menstrual: '月经期',
  follicular: '卵泡期',
  ovulation: '排卵期',
  luteal: '黄体期',
};

/** 观察式提示:描述常见感受,而不是下达指令 */
export const PHASE_HINTS: Record<Phase, string> = {
  menstrual: '很多人这几天容易疲惫，跟随自己的感受，累了就休息，不必勉强。',
  follicular: '很多人这几天精力回升，可以试着把更有挑战的训练安排在这几天。',
  ovulation: '这几天状态通常比较平稳，保持规律的中等强度训练即可。',
  luteal: '很多人这几天精力会有波动，留意自己的感受，累了就选轻松一点的内容。',
};

export const PHASE_DESCRIPTIONS: Record<Phase, string> = {
  menstrual: '月经期以舒缓、恢复为主，动作全部选择低冲击、低强度，跟随自己的感受，不舒服时随时休息。',
  follicular: '卵泡期通常是精力回升的阶段，可以安排更有挑战的力量或心肺内容。',
  ovulation: '排卵期以中等强度、稳定输出为主。',
  luteal: '黄体期以中等强度与恢复为主，感到疲惫时可随时降一档。',
};

export const INTENSITY_LABELS: Record<number, string> = {
  1: '恢复',
  2: '轻松',
  3: '中等',
  4: '进阶',
  5: '高强度',
};

export const EQUIPMENT_LABELS: Record<string, string> = {
  none: '徒手',
  band: '弹力带',
  dumbbell: '哑铃',
  gym: '健身房器械',
};

export const MUSCLE_GROUP_LABELS: Record<string, string> = {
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

export const CATEGORY_LABELS: Record<string, string> = {
  strength: '力量',
  cardio: '有氧',
  core: '核心',
  mobility: '柔韧',
  recovery: '恢复',
};

export const ENERGY_LABELS: Record<string, string> = {
  high: '精力不错',
  medium: '精力一般',
  low: '精力偏低',
};

export const MOOD_LABELS: Record<string, string> = {
  good: '不错',
  okay: '一般',
  low: '偏低',
};

export const PAIN_LABELS: Record<number, string> = {
  0: '无',
  1: '轻微',
  2: '中度',
  3: '重度',
};

export const SLEEP_LABELS: Record<number, string> = {
  1: '较差',
  2: '一般',
  3: '良好',
};

export const FLOW_LABELS: Record<string, string> = {
  light: '少量',
  medium: '中等',
  heavy: '大量',
};

/** 每日状态可点选的症状标签 */
export const SYMPTOM_TAGS = [
  '腹胀',
  '头痛',
  '腰酸',
  '乳房胀痛',
  '疲劳',
  '情绪波动',
  '食欲增加',
  '失眠',
  '长痘',
  '便秘',
];

/** 引导页可选的选填身体情况 */
export const HEALTH_CONDITION_OPTIONS = [
  { value: 'dysmenorrhea', label: '痛经' },
  { value: 'pms', label: '经前综合征(PMS)' },
  { value: 'pcos', label: '多囊卵巢综合征(PCOS)' },
  { value: 'irregular', label: '月经不规律' },
  { value: 'other', label: '其他' },
];

export const DISCLAIMER =
  '本产品提供的所有内容均为一般性健身与生活方式信息，不构成医疗建议、诊断或治疗。如有不适或健康顾虑，请咨询医生。';
