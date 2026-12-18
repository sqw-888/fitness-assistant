import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { DailyRecommendation, SymptomLog, UserProfile } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { parseJson, parseJsonArray, symptomToDto } from '../common/serializers';
import { CyclesService } from '../cycles/cycles.service';
import { DISCLAIMER, Phase } from '../engine/constants';
import { formatDate, isValidDateString, PhaseInfo, toDateOnly, todayDate } from '../engine/phase';
import {
  adjustBySymptoms,
  clampIntensity,
  intensityLabel,
  Reason,
  scaleExercises,
  SymptomSnapshot,
  TemplateExerciseView,
} from '../engine/recommendation';
import { templateInclude, TemplateWithExercises, TemplatesService } from '../templates/templates.service';
import { OverrideRecommendationDto } from './dto/recommendation.dto';

type RecWithTemplate = DailyRecommendation & {
  template: TemplateWithExercises;
  workoutLog?: { id: string; completed: boolean; rpe: number | null; energyAfter: string | null; durationMin: number | null } | null;
};

const recInclude = { template: { include: templateInclude }, workoutLog: true } as const;

export const DELTA_MIN = -3;
export const DELTA_MAX = 2;

@Injectable()
export class RecommendationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cycles: CyclesService,
    private readonly templates: TemplatesService,
  ) {}

  /** 获取(必要时生成/刷新)某天的每日推荐 */
  async getToday(userId: string, dateStr?: string) {
    const profile = await this.cycles.profileOrThrow(userId);
    const date = this.parseDate(dateStr);
    const info = this.cycles.phaseInfoFor(profile, date);
    const symptom = await this.prisma.symptomLog.findUnique({ where: { userId_date: { userId, date } } });

    let rec = (await this.prisma.dailyRecommendation.findUnique({
      where: { userId_date: { userId, date } },
      include: recInclude,
    })) as RecWithTemplate | null;

    // 未被用户手动覆盖时:按最新的阶段与今日状态重新计算(用户改了症状记录或修正了周期都能即时反映)
    if (!rec || !rec.overridden) {
      rec = await this.generate(profile, userId, date, info, symptom, rec);
    }

    return this.toView(rec, info, symptom);
  }

  private async generate(
    profile: UserProfile,
    userId: string,
    date: Date,
    info: PhaseInfo,
    symptom: SymptomLog | null,
    existing: RecWithTemplate | null,
  ): Promise<RecWithTemplate> {
    const variant = (info.cycleDay - 1) % 2;
    const template = await this.templates.findByKey(
      profile.goal,
      profile.fitnessLevel,
      profile.trainingSetting,
      info.phase,
      variant,
    );

    // 如果已有推荐且模板未变/阶段未变,沿用其模板即可;模板随阶段变化时切换
    const tmpl = existing && existing.templateId === template.id ? existing.template : template;

    const snapshot = this.toSnapshot(symptom);
    const adjustment = adjustBySymptoms(info.phase as Phase, snapshot);
    const effectiveIntensity = clampIntensity(tmpl.intensity + adjustment.delta);
    const durationMin = this.scaledDuration(tmpl, adjustment.delta);
    const reason =
      adjustment.reasons.find((r) => r.source === 'symptom')?.text ??
      adjustment.reasons[0]?.text ??
      '已按当前状态生成今日建议。';

    const data = {
      phase: info.phase,
      cycleDay: info.cycleDay,
      templateId: tmpl.id,
      baseIntensity: tmpl.intensity,
      engineDelta: adjustment.delta,
      intensityDelta: adjustment.delta,
      effectiveIntensity,
      durationMin,
      reason,
      reasons: JSON.stringify(adjustment.reasons),
      overridden: false,
      overrideReason: null,
      symptomSnapshot: symptom ? JSON.stringify(snapshot) : null,
    };

    if (existing) {
      return (await this.prisma.dailyRecommendation.update({
        where: { id: existing.id },
        data,
        include: recInclude,
      })) as RecWithTemplate;
    }
    return (await this.prisma.dailyRecommendation.create({
      data: { userId, date, ...data },
      include: recInclude,
    })) as RecWithTemplate;
  }

  /** 用户手动升档 / 降档 / 重置为引擎默认 */
  async overrideToday(userId: string, dto: OverrideRecommendationDto, dateStr?: string) {
    await this.cycles.profileOrThrow(userId);
    const date = this.parseDate(dateStr);

    // 先确保当天推荐已生成
    await this.getToday(userId, formatDate(date));

    const rec = (await this.prisma.dailyRecommendation.findUnique({
      where: { userId_date: { userId, date } },
      include: recInclude,
    })) as RecWithTemplate;
    if (!rec) throw new NotFoundException('今日推荐尚未生成');

    const symptom = await this.prisma.symptomLog.findUnique({ where: { userId_date: { userId, date } } });
    const snapshot = this.toSnapshot(symptom);
    // 引擎基线始终按当前症状重新计算,保证「重置」回到正确的默认值
    const adjustment = adjustBySymptoms(rec.phase as Phase, snapshot);
    const engineDelta = adjustment.delta;
    const baseReasons: Reason[] = [...adjustment.reasons];

    let newDelta: number;
    let overridden: boolean;
    let overrideReason: string | null = null;
    const reasons: Reason[] = [...baseReasons];

    if (dto.action === 'reset') {
      newDelta = engineDelta;
      overridden = false;
    } else if (dto.action === 'down') {
      newDelta = Math.max(DELTA_MIN, rec.intensityDelta - 1);
      overridden = newDelta !== engineDelta;
      overrideReason = dto.reason?.trim() || '用户手动降档';
      reasons.push({ source: 'user', text: '你手动把今天的强度降了一档。' });
    } else {
      newDelta = Math.min(DELTA_MAX, rec.intensityDelta + 1);
      overridden = newDelta !== engineDelta;
      overrideReason = dto.reason?.trim() || '用户手动升档';
      reasons.push({ source: 'user', text: '你手动把今天的强度升了一档。' });
    }

    if (dto.action !== 'reset' && !overridden) {
      // 例如降档后又回到与引擎默认一致的值
      overrideReason = null;
      reasons.length = baseReasons.length;
    }

    const effectiveIntensity = clampIntensity(rec.template.intensity + newDelta);
    const durationMin = this.scaledDuration(rec.template, newDelta);
    const primaryReason =
      reasons.find((r) => r.source === 'symptom')?.text ?? reasons[0]?.text ?? rec.reason;

    await this.prisma.dailyRecommendation.update({
      where: { id: rec.id },
      data: {
        engineDelta,
        intensityDelta: newDelta,
        effectiveIntensity,
        durationMin,
        reason: primaryReason,
        reasons: JSON.stringify(reasons),
        overridden,
        overrideReason,
        symptomSnapshot: symptom ? JSON.stringify(snapshot) : null,
      },
    });

    return this.getToday(userId, formatDate(date));
  }

  /** 用户自选模板:覆盖今天的推荐(标记 overridden),并按当天症状重新计算强度 */
  async selectTemplate(userId: string, templateId: string) {
    const profile = await this.cycles.profileOrThrow(userId);
    const template = await this.templates.findRawById(templateId);
    const date = todayDate();
    const info = this.cycles.phaseInfoFor(profile, date);
    const symptom = await this.prisma.symptomLog.findUnique({ where: { userId_date: { userId, date } } });
    const snapshot = this.toSnapshot(symptom);
    const adjustment = adjustBySymptoms(info.phase as Phase, snapshot);
    const engineDelta = adjustment.delta;
    const effectiveIntensity = clampIntensity(template.intensity + engineDelta);
    const durationMin = this.scaledDuration(template, engineDelta);
    const reasons: Reason[] = [
      ...adjustment.reasons,
      { source: 'user' as const, text: '你手动选择了这个计划。' },
    ];
    const reason = reasons.find((r) => r.source === 'symptom')?.text ?? reasons[0]?.text ?? '已切换到所选计划。';

    const data = {
      phase: info.phase,
      cycleDay: info.cycleDay,
      templateId: template.id,
      baseIntensity: template.intensity,
      engineDelta,
      intensityDelta: engineDelta,
      effectiveIntensity,
      durationMin,
      reason,
      reasons: JSON.stringify(reasons),
      overridden: true,
      overrideReason: '用户自选模板',
      symptomSnapshot: symptom ? JSON.stringify(snapshot) : null,
    };

    await this.prisma.dailyRecommendation.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, ...data },
      update: data,
    });

    return this.getToday(userId);
  }

  async history(userId: string, fromStr?: string, toStr?: string) {
    await this.cycles.profileOrThrow(userId);
    const where: Record<string, unknown> = { userId };
    const range: Record<string, Date> = {};
    if (fromStr) range.gte = this.parseDate(fromStr);
    if (toStr) range.lte = this.parseDate(toStr);
    if (Object.keys(range).length) where.date = range;

    const items = await this.prisma.dailyRecommendation.findMany({
      where,
      orderBy: { date: 'desc' },
      take: 120,
      include: { template: { select: { name: true, focus: true } }, workoutLog: { select: { id: true, completed: true, rpe: true } } },
    });
    return {
      items: items.map((r) => ({
        date: formatDate(r.date),
        phase: r.phase,
        cycleDay: r.cycleDay,
        templateName: r.template.name,
        focus: r.template.focus,
        effectiveIntensity: r.effectiveIntensity,
        intensityLabel: intensityLabel(r.effectiveIntensity),
        durationMin: r.durationMin,
        overridden: r.overridden,
        reason: r.reason,
        workoutLog: r.workoutLog,
      })),
    };
  }

  // ---------------- helpers ----------------

  private parseDate(dateStr?: string): Date {
    if (!dateStr) return todayDate();
    if (!isValidDateString(dateStr)) throw new BadRequestException('日期格式应为 YYYY-MM-DD');
    return toDateOnly(dateStr);
  }

  private toSnapshot(symptom: SymptomLog | null): SymptomSnapshot | null {
    if (!symptom) return null;
    return {
      energy: symptom.energy,
      mood: symptom.mood,
      painLevel: symptom.painLevel,
      sleepQuality: symptom.sleepQuality,
      symptoms: parseJsonArray(symptom.symptoms),
    };
  }

  private scaledDuration(template: TemplateWithExercises, delta: number): number {
    if (delta === 0) return template.durationMin;
    const factor = delta < 0 ? Math.max(0.5, 1 - 0.3 * Math.abs(delta)) : 1;
    return Math.max(8, Math.round(template.durationMin * factor));
  }

  private toView(rec: RecWithTemplate, info: PhaseInfo, symptom: SymptomLog | null) {
    const items: TemplateExerciseView[] = rec.template.exercises.map((item) => ({
      id: item.id,
      order: item.order,
      exerciseId: item.exerciseId,
      slug: item.exercise.slug,
      name: item.exercise.name,
      muscleGroup: item.exercise.muscleGroup,
      category: item.exercise.category,
      equipment: item.exercise.equipment,
      isTimed: item.exercise.isTimed,
      sets: item.sets,
      reps: item.reps,
      durationSec: item.durationSec,
      restSec: item.restSec,
      note: item.note,
      instructions: item.exercise.instructions,
      cautions: item.exercise.cautions,
      mediaUrl: item.exercise.mediaUrl,
      videoUrl: item.exercise.videoUrl,
      adjusted: false,
    }));
    const scaled = scaleExercises(items, rec.intensityDelta, rec.template.durationMin);

    return {
      date: formatDate(rec.date),
      today: formatDate(todayDate()),
      phase: info.phase,
      phaseLabel: info.phaseLabel,
      cycleDay: info.cycleDay,
      hint: info.hint,
      cycleLength: info.cycleLength,
      periodLength: info.periodLength,
      nextPeriodStart: info.nextPeriodStart,
      daysUntilNextPeriod: info.daysUntilNextPeriod,
      needsPeriodUpdate: info.needsPeriodUpdate,

      template: {
        id: rec.template.id,
        slug: rec.template.slug,
        name: rec.template.name,
        focus: rec.template.focus,
        description: rec.template.description,
        baseDurationMin: rec.template.durationMin,
        level: rec.template.level,
        setting: rec.template.setting,
        goal: rec.template.goal,
        variant: rec.template.variant,
      },
      baseIntensity: rec.baseIntensity,
      engineDelta: rec.engineDelta,
      intensityDelta: rec.intensityDelta,
      effectiveIntensity: rec.effectiveIntensity,
      effectiveIntensityLabel: intensityLabel(rec.effectiveIntensity),
      durationMin: rec.durationMin,
      overridden: rec.overridden,
      overrideReason: rec.overrideReason,
      reason: rec.reason,
      reasons: parseJson<Reason[]>(rec.reasons, []),
      symptom: symptom ? symptomToDto(symptom) : null,
      exercises: scaled.exercises,
      canAdjust: {
        up: rec.effectiveIntensity < 5 && rec.intensityDelta < DELTA_MAX,
        down: rec.effectiveIntensity > 1 && rec.intensityDelta > DELTA_MIN,
      },
      workoutLog: rec.workoutLog ?? null,
      disclaimer: DISCLAIMER,
    };
  }
}
