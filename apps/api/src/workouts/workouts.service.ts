import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { WorkoutLog } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { parseJson, toJsonString } from '../common/serializers';
import {
  addDays,
  diffDays,
  formatDate,
  isValidDateString,
  toDateOnly,
  todayDate,
} from '../engine/phase';
import { CreateWorkoutDto, UpdateWorkoutDto } from './dto/workout.dto';

function workoutToDto(w: WorkoutLog) {
  return {
    id: w.id,
    date: formatDate(w.date),
    recommendationId: w.recommendationId,
    templateId: w.templateId,
    templateName: w.templateName,
    completed: w.completed,
    durationMin: w.durationMin,
    rpe: w.rpe,
    energyAfter: w.energyAfter,
    notes: w.notes,
    setsReps: parseJson<unknown[]>(w.setsReps, []),
    createdAt: w.createdAt,
    updatedAt: w.updatedAt,
  };
}

@Injectable()
export class WorkoutsService {
  constructor(private readonly prisma: PrismaService) {}

  private parseDate(dateStr: string): Date {
    if (!isValidDateString(dateStr)) throw new BadRequestException('日期格式应为 YYYY-MM-DD');
    return toDateOnly(dateStr);
  }

  /**
   * 创建(或更新)一次训练打卡。
   * 同一天对同一份推荐重复提交时做幂等更新,而不是产生重复记录。
   */
  async create(userId: string, dto: CreateWorkoutDto) {
    const date = dto.date ? this.parseDate(dto.date) : todayDate();
    if (diffDays(date, todayDate()) > 0) throw new BadRequestException('不能为未来的日期打卡');

    let rec: { id: string; templateId: string; durationMin: number; template: { name: string }; workoutLog: WorkoutLog | null } | null =
      null;

    if (dto.recommendationId) {
      rec = await this.prisma.dailyRecommendation.findFirst({
        where: { id: dto.recommendationId, userId },
        include: { template: { select: { name: true } }, workoutLog: true },
      });
      if (!rec) throw new NotFoundException('推荐记录不存在');
    } else {
      rec = await this.prisma.dailyRecommendation.findUnique({
        where: { userId_date: { userId, date } },
        include: { template: { select: { name: true } }, workoutLog: true },
      });
    }

    const payload = {
      date,
      recommendationId: rec?.id ?? null,
      templateId: rec?.templateId ?? null,
      templateName: rec?.template?.name ?? null,
      completed: dto.completed,
      durationMin: dto.durationMin ?? (dto.completed ? rec?.durationMin ?? null : null),
      rpe: dto.rpe ?? null,
      energyAfter: dto.energyAfter ?? null,
      notes: dto.notes ?? null,
      setsReps: dto.setsReps ? toJsonString(dto.setsReps) : null,
    };

    const existing = rec?.workoutLog ?? null;
    const log = existing
      ? await this.prisma.workoutLog.update({ where: { id: existing.id }, data: payload })
      : await this.prisma.workoutLog.create({ data: { userId, ...payload } });

    return { item: workoutToDto(log) };
  }

  async list(userId: string, fromStr?: string, toStr?: string) {
    const where: Record<string, unknown> = { userId };
    if (fromStr || toStr) {
      const range: Record<string, Date> = {};
      if (fromStr) range.gte = this.parseDate(fromStr);
      if (toStr) range.lte = this.parseDate(toStr);
      where.date = range;
    }
    const logs = await this.prisma.workoutLog.findMany({ where, orderBy: { date: 'desc' }, take: 300 });
    return { items: logs.map(workoutToDto) };
  }

  async update(userId: string, id: string, dto: UpdateWorkoutDto) {
    const existing = await this.prisma.workoutLog.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('训练记录不存在');

    const data: Record<string, unknown> = {};
    if (dto.completed != null) data.completed = dto.completed;
    if (dto.durationMin !== undefined) data.durationMin = dto.durationMin;
    if (dto.rpe !== undefined) data.rpe = dto.rpe;
    if (dto.energyAfter !== undefined) data.energyAfter = dto.energyAfter;
    if (dto.notes !== undefined) data.notes = dto.notes;
    if (dto.setsReps !== undefined) data.setsReps = dto.setsReps ? toJsonString(dto.setsReps) : null;

    const log = await this.prisma.workoutLog.update({ where: { id }, data });
    return { item: workoutToDto(log) };
  }

  async remove(userId: string, id: string) {
    const existing = await this.prisma.workoutLog.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('训练记录不存在');
    await this.prisma.workoutLog.delete({ where: { id } });
    return { deleted: true };
  }

  async stats(userId: string) {
    const logs = await this.prisma.workoutLog.findMany({ where: { userId }, orderBy: { date: 'asc' } });
    const today = todayDate();

    const completedLogs = logs.filter((l) => l.completed);
    const completedDates = new Set(completedLogs.map((l) => formatDate(l.date)));
    const total = logs.length;
    const completed = completedLogs.length;

    const rpes = completedLogs.map((l) => l.rpe).filter((v): v is number => v != null);
    const durations = completedLogs.map((l) => l.durationMin).filter((v): v is number => v != null);
    const avg = (arr: number[]) => (arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : null);

    // 当前连续打卡天数(今天未打卡时从昨天往前数)
    let streak = 0;
    let cursor = completedDates.has(formatDate(today)) ? today : addDays(today, -1);
    while (completedDates.has(formatDate(cursor))) {
      streak++;
      cursor = addDays(cursor, -1);
    }

    // 历史最长连续天数
    let longestStreak = 0;
    const sortedDates = [...completedDates].sort();
    let run = 0;
    let prev: Date | null = null;
    for (const ds of sortedDates) {
      const d = toDateOnly(ds);
      if (prev && diffDays(d, prev) === 1) run++;
      else run = 1;
      longestStreak = Math.max(longestStreak, run);
      prev = d;
    }

    // 最近 7 天
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(today, i - 6);
      return { date: formatDate(d), completed: completedDates.has(formatDate(d)) };
    });

    // 本周完成次数(周一开始)
    const jsDay = today.getUTCDay(); // 0=周日
    const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
    const monday = addDays(today, mondayOffset);
    const thisWeek = completedLogs.filter((l) => diffDays(l.date, monday) >= 0).length;

    return {
      total,
      completed,
      completionRate: total ? Math.round((completed / total) * 100) : 0,
      currentStreak: streak,
      longestStreak,
      thisWeekCompleted: thisWeek,
      totalMinutes: durations.reduce((a, b) => a + b, 0),
      avgRpe: avg(rpes),
      avgDurationMin: avg(durations),
      last7Days,
      lastWorkoutDate: sortedDates.length ? sortedDates[sortedDates.length - 1] : null,
    };
  }
}
