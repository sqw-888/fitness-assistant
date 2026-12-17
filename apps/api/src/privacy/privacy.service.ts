import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { parseJson, periodToDto, profileToDto, symptomToDto, userToDto } from '../common/serializers';
import { formatDate } from '../engine/phase';

@Injectable()
export class PrivacyService {
  constructor(private readonly prisma: PrismaService) {}

  /** 数据导出(PIPL 可携带权):导出该用户的全部个人数据为 JSON */
  async export(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        periodLogs: { orderBy: { startDate: 'desc' } },
        symptomLogs: { orderBy: { date: 'desc' } },
        workoutLogs: { orderBy: { date: 'desc' } },
        recommendations: {
          orderBy: { date: 'desc' },
          include: { template: { select: { name: true, focus: true } } },
        },
        insight: true,
      },
    });
    if (!user) throw new NotFoundException('用户不存在');

    return {
      exportedAt: new Date().toISOString(),
      formatVersion: '1.0',
      notice:
        '这是你在「知身」中保存的全部个人数据。经期与症状属于敏感个人信息,我们不会出售或与任何第三方共享。',
      user: userToDto(user),
      profile: user.profile ? profileToDto(user.profile) : null,
      periodLogs: user.periodLogs.map(periodToDto),
      symptomLogs: user.symptomLogs.map(symptomToDto),
      recommendations: user.recommendations.map((r) => ({
        date: formatDate(r.date),
        phase: r.phase,
        cycleDay: r.cycleDay,
        templateName: r.template?.name ?? null,
        focus: r.template?.focus ?? null,
        baseIntensity: r.baseIntensity,
        intensityDelta: r.intensityDelta,
        effectiveIntensity: r.effectiveIntensity,
        durationMin: r.durationMin,
        overridden: r.overridden,
        overrideReason: r.overrideReason,
        reason: r.reason,
        reasons: parseJson(r.reasons, []),
        createdAt: r.createdAt,
      })),
      workoutLogs: user.workoutLogs.map((w) => ({
        date: formatDate(w.date),
        templateName: w.templateName,
        completed: w.completed,
        durationMin: w.durationMin,
        rpe: w.rpe,
        energyAfter: w.energyAfter,
        notes: w.notes,
        setsReps: parseJson(w.setsReps, []),
        createdAt: w.createdAt,
      })),
      insight: user.insight
        ? {
            generatedAt: user.insight.generatedAt,
            cyclesAnalyzed: user.insight.cyclesAnalyzed,
            confidence: user.insight.confidence,
            data: parseJson(user.insight.findings, null),
          }
        : null,
      account: {
        consentAt: user.consentAt,
        consentVersion: user.consentVersion,
        createdAt: user.createdAt,
      },
    };
  }

  /** 彻底删除账户及所有关联数据(硬删除,依赖外键级联) */
  async deleteAccount(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) throw new NotFoundException('用户不存在');
    await this.prisma.user.delete({ where: { id: userId } });
    return { deleted: true, message: '账户及全部个人数据已彻底删除' };
  }
}
