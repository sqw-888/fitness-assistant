export type Goal = 'fat_loss' | 'sculpt' | 'fitness' | 'wellness' | 'preparing_pregnancy' | 'postpartum';
export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced';
export type TrainingSetting = 'home_none' | 'home_small' | 'gym';
export type Phase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';
export type EnergyLevel = 'high' | 'medium' | 'low';
export type MoodLevel = 'good' | 'okay' | 'low';
export type Flow = 'light' | 'medium' | 'heavy';

export interface User {
  id: string;
  email: string | null;
  phone: string | null;
  displayName: string | null;
  consentAt: string | null;
  consentVersion: string | null;
  createdAt: string;
}

export interface Profile {
  id: string;
  cycleLength: number;
  periodLength: number;
  lastPeriodStart: string;
  goal: Goal;
  fitnessLevel: FitnessLevel;
  trainingSetting: TrainingSetting;
  healthConditions: string[];
  onboardingCompleted: boolean;
  onboardingCompletedAt: string | null;
  manualCorrectionAt: string | null;
  updatedAt: string;
}

export interface MeResponse {
  user: User;
  profile: Profile | null;
  onboardingCompleted: boolean;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface Symptom {
  id: string;
  date: string;
  energy: EnergyLevel | null;
  mood: MoodLevel | null;
  painLevel: number | null;
  sleepQuality: number | null;
  symptoms: string[];
  note: string | null;
  updatedAt: string;
}

export interface CycleToday {
  date: string;
  today: string;
  cycleDay: number;
  phase: Phase;
  phaseLabel: string;
  hint: string;
  cycleLength: number;
  periodLength: number;
  cycleStart: string;
  nextPeriodStart: string;
  daysUntilNextPeriod: number;
  needsPeriodUpdate: boolean;
  symptomLogged: boolean;
  symptom: Symptom | null;
}

export interface PeriodLog {
  id: string;
  startDate: string;
  endDate: string | null;
  flow: Flow | null;
  note: string | null;
}

export interface CalendarDay {
  date: string;
  cycleDay: number;
  phase: Phase;
  phaseLabel: string;
  periodStatus: 'logged' | 'predicted' | 'none';
  periodLogId?: string;
  flow?: string | null;
  isPeriodStart?: boolean;
  isPeriodEnd?: boolean;
  symptomLogged: boolean;
  workoutLogged: boolean;
}

export interface CalendarResponse {
  from: string;
  to: string;
  today: string;
  days: CalendarDay[];
  summary: {
    cycleLength: number;
    periodLength: number;
    lastPeriodStart: string;
    nextPeriodStart: string;
    daysUntilNextPeriod: number;
    todayCycleDay: number;
    todayPhase: Phase;
    needsPeriodUpdate: boolean;
  };
}

export interface Reason {
  source: 'symptom' | 'phase' | 'default' | 'user';
  text: string;
}

export interface RecExercise {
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

export interface WorkoutLog {
  id: string;
  date: string;
  recommendationId: string | null;
  templateId: string | null;
  templateName: string | null;
  completed: boolean;
  durationMin: number | null;
  rpe: number | null;
  energyAfter: EnergyLevel | null;
  notes: string | null;
  setsReps: unknown[];
  createdAt: string;
  updatedAt?: string;
}

export interface TodayRecommendation {
  date: string;
  today: string;
  phase: Phase;
  phaseLabel: string;
  cycleDay: number;
  hint: string;
  cycleLength: number;
  periodLength: number;
  nextPeriodStart: string;
  daysUntilNextPeriod: number;
  needsPeriodUpdate: boolean;
  template: {
    id: string;
    slug: string;
    name: string;
    focus: string;
    description: string | null;
    baseDurationMin: number;
    level: FitnessLevel;
    setting: TrainingSetting;
    goal: Goal;
    variant: number;
  };
  baseIntensity: number;
  engineDelta: number;
  intensityDelta: number;
  effectiveIntensity: number;
  effectiveIntensityLabel: string;
  durationMin: number;
  overridden: boolean;
  overrideReason: string | null;
  reason: string;
  reasons: Reason[];
  symptom: Symptom | null;
  exercises: RecExercise[];
  canAdjust: { up: boolean; down: boolean };
  workoutLog: WorkoutLog | null;
  disclaimer: string;
}

export interface WorkoutStats {
  total: number;
  completed: number;
  completionRate: number;
  currentStreak: number;
  longestStreak: number;
  thisWeekCompleted: number;
  totalMinutes: number;
  avgRpe: number | null;
  avgDurationMin: number | null;
  last7Days: Array<{ date: string; completed: boolean }>;
  lastWorkoutDate: string | null;
}

export type Confidence = 'none' | 'low' | 'medium' | 'high';

export interface InsightFinding {
  id: string;
  type: string;
  phase: Phase | null;
  text: string;
  confidence: Confidence;
  dataPoints: number;
}

export interface InsightResponse {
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
  generatedAt?: string;
  range?: { start: string | null; end: string | null };
}

export interface ExerciseItem {
  id: string;
  slug: string;
  name: string;
  muscleGroup: string;
  category: string;
  equipment: string;
  difficulty: number;
  intensity: number;
  impact: number;
  isTimed: boolean;
  phaseSuitability: Phase[];
  instructions: string;
  cautions: string | null;
  mediaUrl: string | null;
  videoUrl: string | null;
}

export interface AgentAction {
  type: 'train' | 'calendar' | 'stats';
  label: string;
  href: string;
}

export interface ChatResponse {
  reply: string;
  toolCalls: Array<{ name: string; args: unknown }>;
  action: AgentAction | null;
  conversationId: string;
}

export interface ConversationItem {
  id: string;
  title: string;
  updatedAt: string;
  preview: string;
}

export interface StoredMessage {
  role: 'user' | 'assistant';
  content: string;
  synced: string | null;
  action: AgentAction | null;
  createdAt: string;
}

export interface ConversationDetail {
  id: string;
  title: string | null;
  messages: StoredMessage[];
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
  phaseSuitability: Phase[];
}

export interface TemplateItem {
  id: string;
  slug: string;
  name: string;
  goal: string;
  level: string;
  setting: string;
  phase: Phase;
  variant: number;
  focus: string;
  intensity: number;
  intensityLabel: string;
  durationMin: number;
  description: string | null;
  exercises: TemplateExerciseView[];
}
