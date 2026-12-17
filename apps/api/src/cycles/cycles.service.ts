import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { PeriodLog, UserProfile } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { periodToDto, symptomToDto, toJsonString } from '../common/serializers';
import { requireProfile } from '../profile/profile.service';
import {
  addDays,
  diffDays,
  formatDate,
  getPhaseInfo,
  isValidDateString,
  PhaseInfo,
  toDateOnly,
  todayDate,
} from '../engine/phase';
import { CorrectCycleDto, CreatePeriodDto, UpdatePeriodDto, UpsertSymptomDto } from './dto/cycle.dto';
import { applyLastPeriodCorrection } from './period-sync';

@Injectable()
export class CyclesService {
  constructor(private readonly prisma: PrismaService) {}

  async profileOrThrow(userId: string): Promise<UserProfile> {
    const profile = await requireProfile(this.prisma, userId);
    if (!profile) {
      throw new ConflictException({
        code: 'ONBOARDING_REQUIRED',
        message: '请先完成引导设置，才能查看周期信息',
      });
    }
    return profile;
  }

  phaseInfoFor(profile: UserProfile, date: Date | string): PhaseInfo {
    return getPhaseInfo(date, profile.lastPeriodStart, profile.cycleLength, profile.periodLength);
  }

  async today(userId: string, dateStr?: string) {
    const profile = await this.profileOrThrow(userId);
    const date = this.resolveDate(dateStr);
    const info = this.phaseInfoFor(profile, date);
    const symptom = await this.prisma.symptomLog.findUnique({
      where: { userId_date: { userId, date: toDateOnly(date) } },
    });
    return {
      ...info,
      today: formatDate(date),
      symptomLogged: !!symptom,
      symptom: symptom ? symptomToDto(symptom) : null,
    };
  }

  async phase(userId: string, dateStr?: string) {
    const profile = await this.profileOrThrow(userId);
    return this.phaseInfoFor(profile, this.resolveDate(dateStr));
  }

  async calendar(userId: string, fromStr?: string, toStr?: string) {
    const profile = await this.profileOrThrow(userId);
    const today = todayDate();
    const from = fromStr ? this.parseDate(fromStr, '开始日期') : addDays(today, -30);
    const to = toStr ? this.parseDate(toStr, '结束日期') : addDays(today, 60);
    if (diffDays(to, from) < 0) throw new BadRequestException('结束日期不能早于开始日期');
    if (diffDays(to, from) > 366) throw new BadRequestException('日历查询范围不能超过 366 天');

    const [periodLogs, symptomLogs, workoutLogs] = await Promise.all([
      this.prisma.periodLog.findMany({ where: { userId }, orderBy: { startDate: 'asc' } }),
      this.prisma.symptomLog.findMany({ where: { userId, date: { gte: from, lte: to } } }),
      this.prisma.workoutLog.findMany({ where: { userId, date: { gte: from, lte: to } } }),
    ]);

    // dateStr → 经期日志
    const periodDayMap = new Map<string, { id: string; flow: string | null; isStart: boolean; isEnd: boolean }>();
    for (const log of periodLogs) {
      const s = toDateOnly(log.startDate);
      const e = log.endDate ? toDateOnly(log.endDate) : s;
      const start = s.getTime() > from.getTime() ? s : from;
      const end = e.getTime() < to.getTime() ? e : to;
      for (let d = start; d.getTime() <= end.getTime(); d = addDays(d, 1)) {
        periodDayMap.set(formatDate(d), {
          id: log.id,
          flow: log.flow,
          isStart: d.getTime() === s.getTime(),
          isEnd: d.getTime() === e.getTime(),
        });
      }
    }

    const symptomSet = new Set(symptomLogs.map((s) => formatDate(s.date)));
    const workoutSet = new Set(workoutLogs.filter((w) => w.completed).map((w) => formatDate(w.date)));

    const days: Array<{
      date: string;
      cycleDay: number;
      phase: string;
      phaseLabel: string;
      periodStatus: 'logged' | 'predicted' | 'none';
      periodLogId?: string;
      flow?: string | null;
      isPeriodStart?: boolean;
      isPeriodEnd?: boolean;
      symptomLogged: boolean;
      workoutLogged: boolean;
    }> = [];

    const total = diffDays(to, from);
    for (let i = 0; i <= total; i++) {
      const d = addDays(from, i);
      const key = formatDate(d);
      const info = this.phaseInfoFor(profile, d);
      const logged = periodDayMap.get(key);
      days.push({
        date: key,
        cycleDay: info.cycleDay,
        phase: info.phase,
        phaseLabel: info.phaseLabel,
        periodStatus: logged ? 'logged' : info.phase === 'menstrual' ? 'predicted' : 'none',
        periodLogId: logged?.id,
        flow: logged?.flow ?? undefined,
        isPeriodStart: logged?.isStart,
        isPeriodEnd: logged?.isEnd,
        symptomLogged: symptomSet.has(key),
        workoutLogged: workoutSet.has(key),
      });
    }

    const todayInfo = this.phaseInfoFor(profile, today);
    return {
      from: formatDate(from),
      to: formatDate(to),
      today: formatDate(today),
      days,
      summary: {
        cycleLength: profile.cycleLength,
        periodLength: profile.periodLength,
        lastPeriodStart: formatDate(profile.lastPeriodStart),
        nextPeriodStart: todayInfo.nextPeriodStart,
        daysUntilNextPeriod: todayInfo.daysUntilNextPeriod,
        todayCycleDay: todayInfo.cycleDay,
        todayPhase: todayInfo.phase,
        needsPeriodUpdate: todayInfo.needsPeriodUpdate,
      },
    };
  }

  async correct(userId: string, dto: CorrectCycleDto) {
    const profile = await this.profileOrThrow(userId);
    const data: Record<string, unknown> = { manualCorrectionAt: new Date() };
    if (dto.lastPeriodStart) {
      const date = this.parseDate(dto.lastPeriodStart, '最近一次经期开始日');
      if (diffDays(date, todayDate()) > 0) throw new BadRequestException('最近一次经期开始日不能晚于今天');
      data.lastPeriodStart = date;
    }
    if (dto.cycleLength != null) data.cycleLength = dto.cycleLength;
    if (dto.lastPeriodStart == null && dto.cycleLength == null) {
      throw new BadRequestException('请至少提供最近一次经期开始日或平均周期天数');
    }
    const updated = await this.prisma.userProfile.update({ where: { userId }, data });
    let removedLaterLogs = 0;
    if (dto.lastPeriodStart) {
      const res = await applyLastPeriodCorrection(
        this.prisma,
        userId,
        toDateOnly(dto.lastPeriodStart),
        updated.periodLength,
        '手动修正的最近一次经期',
      );
      removedLaterLogs = res.removedLaterLogs;
    }
    const info = this.phaseInfoFor(updated, todayDate());
    return { corrected: true, ...info, today: formatDate(todayDate()), removedLaterLogs };
  }

  // ---------------- Period logs ----------------

  async listPeriods(userId: string) {
    const logs = await this.prisma.periodLog.findMany({ where: { userId }, orderBy: { startDate: 'desc' } });
    return { items: logs.map(periodToDto) };
  }

  async createPeriod(userId: string, dto: CreatePeriodDto) {
    const start = this.parseDate(dto.startDate, '开始日期');
    let end: Date | null = null;
    if (dto.endDate) {
      end = this.parseDate(dto.endDate, '结束日期');
      if (diffDays(end, start) < 0) throw new BadRequestException('结束日期不能早于开始日期');
      if (diffDays(end, start) > 14) throw new BadRequestException('单次经期记录不能超过 15 天');
    }
    if (diffDays(start, todayDate()) > 0) throw new BadRequestException('开始日期不能晚于今天');

    const duplicate = await this.prisma.periodLog.findFirst({ where: { userId, startDate: start } });
    if (duplicate) throw new ConflictException('该开始日期已存在经期记录，可直接编辑');

    const log = await this.prisma.periodLog.create({
      data: {
        userId,
        startDate: start,
        endDate: end,
        flow: dto.flow ?? null,
        note: dto.note ?? null,
      },
    });
    await this.syncLastPeriod(userId);
    return { item: periodToDto(log) };
  }

  async updatePeriod(userId: string, id: string, dto: UpdatePeriodDto) {
    const existing = await this.findOwnedPeriod(userId, id);
    const data: Record<string, unknown> = {};

    let start = existing.startDate;
    let end = existing.endDate;
    if (dto.startDate != null) {
      start = this.parseDate(dto.startDate, '开始日期');
      if (diffDays(start, todayDate()) > 0) throw new BadRequestException('开始日期不能晚于今天');
      data.startDate = start;
    }
    if (dto.endDate !== undefined) {
      end = dto.endDate ? this.parseDate(dto.endDate, '结束日期') : null;
      data.endDate = end;
    }
    if (end && diffDays(end, start) < 0) throw new BadRequestException('结束日期不能早于开始日期');
    if (end && diffDays(end, start) > 14) throw new BadRequestException('单次经期记录不能超过 15 天');

    if (dto.startDate != null) {
      const duplicate = await this.prisma.periodLog.findFirst({
        where: { userId, startDate: start, id: { not: id } },
      });
      if (duplicate) throw new ConflictException('该开始日期已存在经期记录');
    }
    if (dto.flow !== undefined) data.flow = dto.flow;
    if (dto.note !== undefined) data.note = dto.note;

    const log = await this.prisma.periodLog.update({ where: { id }, data });
    await this.syncLastPeriod(userId);
    return { item: periodToDto(log) };
  }

  async deletePeriod(userId: string, id: string) {
    await this.findOwnedPeriod(userId, id);
    await this.prisma.periodLog.delete({ where: { id } });
    await this.syncLastPeriod(userId);
    return { deleted: true };
  }

  private async findOwnedPeriod(userId: string, id: string): Promise<PeriodLog> {
    const log = await this.prisma.periodLog.findFirst({ where: { id, userId } });
    if (!log) throw new NotFoundException('经期记录不存在');
    return log;
  }

  /** 让画像里的「最近一次经期开始日」始终与最新的经期记录保持一致 */
  private async syncLastPeriod(userId: string) {
    const latest = await this.prisma.periodLog.findFirst({ where: { userId }, orderBy: { startDate: 'desc' } });
    if (!latest) return;
    const profile = await this.prisma.userProfile.findUnique({ where: { userId } });
    if (!profile) return;
    if (formatDate(profile.lastPeriodStart) !== formatDate(latest.startDate)) {
      await this.prisma.userProfile.update({
        where: { userId },
        data: { lastPeriodStart: toDateOnly(latest.startDate) },
      });
    }
  }

  // ---------------- Symptom logs ----------------

  async listSymptoms(userId: string, fromStr?: string, toStr?: string) {
    const where: Record<string, unknown> = { userId };
    if (fromStr || toStr) {
      const range: Record<string, Date> = {};
      if (fromStr) range.gte = this.parseDate(fromStr, '开始日期');
      if (toStr) range.lte = this.parseDate(toStr, '结束日期');
      where.date = range;
    }
    const logs = await this.prisma.symptomLog.findMany({ where, orderBy: { date: 'desc' }, take: 400 });
    return { items: logs.map(symptomToDto) };
  }

  async getSymptom(userId: string, dateStr: string) {
    const date = this.parseDate(dateStr, '日期');
    const log = await this.prisma.symptomLog.findUnique({ where: { userId_date: { userId, date } } });
    return { item: log ? symptomToDto(log) : null };
  }

  async upsertSymptom(userId: string, dateStr: string, dto: UpsertSymptomDto) {
    const date = this.parseDate(dateStr, '日期');
    if (diffDays(date, todayDate()) > 0) throw new BadRequestException('不能为未来的日期记录状态');

    const existing = await this.prisma.symptomLog.findUnique({ where: { userId_date: { userId, date } } });
    const pick = <T>(v: T | undefined, fallback: T): T => (v !== undefined ? v : fallback);

    const data = {
      energy: pick(dto.energy, existing?.energy ?? null),
      mood: pick(dto.mood, existing?.mood ?? null),
      painLevel: pick(dto.painLevel, existing?.painLevel ?? null),
      sleepQuality: pick(dto.sleepQuality, existing?.sleepQuality ?? null),
      symptoms: dto.symptoms !== undefined ? toJsonString(dto.symptoms ?? []) : existing?.symptoms ?? null,
      note: pick(dto.note, existing?.note ?? null),
    };

    const log = await this.prisma.symptomLog.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, ...data },
      update: data,
    });
    return { item: symptomToDto(log) };
  }

  async deleteSymptom(userId: string, dateStr: string) {
    const date = this.parseDate(dateStr, '日期');
    const existing = await this.prisma.symptomLog.findUnique({ where: { userId_date: { userId, date } } });
    if (!existing) throw new NotFoundException('该日期没有状态记录');
    await this.prisma.symptomLog.delete({ where: { id: existing.id } });
    return { deleted: true };
  }

  // ---------------- helpers ----------------

  private resolveDate(dateStr?: string): Date {
    if (!dateStr) return todayDate();
    const d = this.parseDate(dateStr, '日期');
    return d;
  }

  private parseDate(s: string, label: string): Date {
    if (!isValidDateString(s)) throw new BadRequestException(`${label}格式应为 YYYY-MM-DD`);
    return toDateOnly(s);
  }
}
