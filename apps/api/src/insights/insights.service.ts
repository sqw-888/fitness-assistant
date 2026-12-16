import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { computeInsights, InsightResult } from '../engine/insights';
import { formatDate } from '../engine/phase';

@Injectable()
export class InsightsService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string) {
    const profile = await this.prisma.userProfile.findUnique({ where: { userId } });
    if (!profile || !profile.onboardingCompletedAt) {
      throw new ConflictException({
        code: 'ONBOARDING_REQUIRED',
        message: '请先完成引导设置，才能查看属于你的模式',
      });
    }

    const [workouts, symptoms, periods] = await Promise.all([
      this.prisma.workoutLog.findMany({ where: { userId }, select: { date: true, rpe: true, energyAfter: true, completed: true } }),
      this.prisma.symptomLog.findMany({ where: { userId }, select: { date: true, energy: true, painLevel: true, sleepQuality: true } }),
      this.prisma.periodLog.findMany({ where: { userId }, select: { startDate: true } }),
    ]);

    const result: InsightResult = computeInsights({
      cycleLength: profile.cycleLength,
      periodLength: profile.periodLength,
      lastPeriodStart: profile.lastPeriodStart,
      workouts,
      symptoms,
      periods,
    });

    const allDates = [...workouts.map((w) => w.date), ...symptoms.map((s) => s.date), ...periods.map((p) => p.startDate)];
    let rangeStart: Date | null = null;
    let rangeEnd: Date | null = null;
    for (const d of allDates) {
      if (!rangeStart || d < rangeStart) rangeStart = d;
      if (!rangeEnd || d > rangeEnd) rangeEnd = d;
    }

    const now = new Date();
    const snapshot = JSON.stringify(result);
    await this.prisma.insight.upsert({
      where: { userId },
      create: {
        userId,
        generatedAt: now,
        periodRangeStart: rangeStart,
        periodRangeEnd: rangeEnd,
        findings: snapshot,
        confidence: result.confidence,
        cyclesAnalyzed: result.progress.cyclesAnalyzed,
      },
      update: {
        generatedAt: now,
        periodRangeStart: rangeStart,
        periodRangeEnd: rangeEnd,
        findings: snapshot,
        confidence: result.confidence,
        cyclesAnalyzed: result.progress.cyclesAnalyzed,
      },
    });

    return {
      ...result,
      generatedAt: now.toISOString(),
      range: {
        start: rangeStart ? formatDate(rangeStart) : null,
        end: rangeEnd ? formatDate(rangeEnd) : null,
      },
    };
  }
}
