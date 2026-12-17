import { BadRequestException, Injectable } from '@nestjs/common';
import {
  CATEGORY_LABELS,
  DISCLAIMER,
  ENERGY_LABELS,
  EQUIPMENT_LABELS,
  FITNESS_LEVELS,
  FITNESS_LEVEL_LABELS,
  FLOW_LABELS,
  GOALS,
  GOAL_LABELS,
  HEALTH_CONDITION_OPTIONS,
  INTENSITY_LABELS,
  MOOD_LABELS,
  MUSCLE_GROUP_LABELS,
  PAIN_LABELS,
  PHASES,
  PHASE_LABELS,
  SLEEP_LABELS,
  SYMPTOM_TAGS,
  TRAINING_SETTINGS,
  TRAINING_SETTING_LABELS,
} from '../engine/constants';
import { diffDays, isValidDateString, toDateOnly, todayDate } from '../engine/phase';
import { applyLastPeriodCorrection } from '../cycles/period-sync';
import { profileToDto, toJsonString } from '../common/serializers';
import { PrismaService } from '../common/prisma.service';
import { OnboardingDto, UpdateProfileDto } from './dto/profile.dto';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string) {
    const profile = await this.prisma.userProfile.findUnique({ where: { userId } });
    return { profile: profile ? profileToDto(profile) : null };
  }

  options() {
    return {
      goals: GOALS.map((v) => ({ value: v, label: GOAL_LABELS[v] })),
      fitnessLevels: FITNESS_LEVELS.map((v) => ({ value: v, label: FITNESS_LEVEL_LABELS[v] })),
      trainingSettings: TRAINING_SETTINGS.map((v) => ({ value: v, label: TRAINING_SETTING_LABELS[v] })),
      healthConditions: HEALTH_CONDITION_OPTIONS,
      phases: PHASES.map((v) => ({ value: v, label: PHASE_LABELS[v] })),
      intensityLabels: INTENSITY_LABELS,
      equipmentLabels: EQUIPMENT_LABELS,
      muscleGroupLabels: MUSCLE_GROUP_LABELS,
      categoryLabels: CATEGORY_LABELS,
      energyLabels: ENERGY_LABELS,
      moodLabels: MOOD_LABELS,
      painLabels: PAIN_LABELS,
      sleepLabels: SLEEP_LABELS,
      flowLabels: FLOW_LABELS,
      symptomTags: SYMPTOM_TAGS,
      disclaimer: DISCLAIMER,
    };
  }

  private assertNotFuture(dateStr: string, fieldLabel: string) {
    if (!isValidDateString(dateStr)) {
      throw new BadRequestException(`${fieldLabel}格式应为 YYYY-MM-DD`);
    }
    if (diffDays(toDateOnly(dateStr), todayDate()) > 0) {
      throw new BadRequestException(`${fieldLabel}不能晚于今天`);
    }
  }

  async completeOnboarding(userId: string, dto: OnboardingDto) {
    this.assertNotFuture(dto.lastPeriodStart, '最近一次经期开始日');
    const lastPeriodStart = toDateOnly(dto.lastPeriodStart);
    const now = new Date();
    const existingSaved = await this.prisma.userProfile.findUnique({ where: { userId } });

    const profile = await this.prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        cycleLength: dto.cycleLength,
        periodLength: dto.periodLength,
        lastPeriodStart,
        goal: dto.goal,
        fitnessLevel: dto.fitnessLevel,
        trainingSetting: dto.trainingSetting,
        healthConditions: toJsonString(dto.healthConditions ?? []),
        onboardingCompletedAt: now,
      },
      update: {
        cycleLength: dto.cycleLength,
        periodLength: dto.periodLength,
        lastPeriodStart,
        goal: dto.goal,
        fitnessLevel: dto.fitnessLevel,
        trainingSetting: dto.trainingSetting,
        healthConditions: toJsonString(dto.healthConditions ?? []),
        onboardingCompletedAt: existingSaved?.onboardingCompletedAt ?? now,
      },
    });

    await applyLastPeriodCorrection(this.prisma, userId, lastPeriodStart, dto.periodLength, '来自引导填写');

    return { profile: profileToDto(profile) };
  }

  async update(userId: string, dto: UpdateProfileDto) {
    const existing = await this.prisma.userProfile.findUnique({ where: { userId } });
    if (!existing) {
      throw new BadRequestException('请先完成引导设置');
    }

    const data: Record<string, unknown> = {};
    if (dto.cycleLength != null) data.cycleLength = dto.cycleLength;
    if (dto.periodLength != null) data.periodLength = dto.periodLength;
    if (dto.goal != null) data.goal = dto.goal;
    if (dto.fitnessLevel != null) data.fitnessLevel = dto.fitnessLevel;
    if (dto.trainingSetting != null) data.trainingSetting = dto.trainingSetting;
    if (dto.healthConditions != null) data.healthConditions = toJsonString(dto.healthConditions);

    if (dto.lastPeriodStart != null) {
      this.assertNotFuture(dto.lastPeriodStart, '最近一次经期开始日');
      data.lastPeriodStart = toDateOnly(dto.lastPeriodStart);
      data.manualCorrectionAt = new Date();
    } else if (dto.cycleLength != null) {
      data.manualCorrectionAt = new Date();
    }

    const profile = await this.prisma.userProfile.update({ where: { userId }, data });

    if (dto.lastPeriodStart != null) {
      await applyLastPeriodCorrection(
        this.prisma,
        userId,
        toDateOnly(dto.lastPeriodStart),
        dto.periodLength ?? profile.periodLength,
        '手动修正的最近一次经期',
      );
    }

    if (dto.displayName != null) {
      await this.prisma.user.update({ where: { id: userId }, data: { displayName: dto.displayName.trim() || null } });
    }

    return { profile: profileToDto(profile) };
  }
}

/** 供其他模块使用:读取用户画像;未完成引导时返回 null */
export async function requireProfile(prisma: PrismaService, userId: string) {
  const profile = await prisma.userProfile.findUnique({ where: { userId } });
  if (!profile || !profile.onboardingCompletedAt) return null;
  return profile;
}
