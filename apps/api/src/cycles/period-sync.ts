/**
 * 经期数据一致性:保持「画像里的最近一次经期 = 最新一条经期日志的开始日」这一不变量。
 */
import { PrismaService } from '../common/prisma.service';
import { addDays, toDateOnly } from '../engine/phase';

/**
 * 手动修正「最近一次经期开始日」:
 *  - 删除晚于该日期的经期日志(与用户修正相矛盾)
 *  - 若该日期没有日志,则补一条(结束日按经期天数估算)
 */
export async function applyLastPeriodCorrection(
  prisma: PrismaService,
  userId: string,
  startDate: Date,
  periodLength: number,
  note: string,
): Promise<{ removedLaterLogs: number }> {
  const start = toDateOnly(startDate);
  const removed = await prisma.periodLog.deleteMany({
    where: { userId, startDate: { gt: start } },
  });
  const existing = await prisma.periodLog.findFirst({ where: { userId, startDate: start } });
  if (!existing) {
    await prisma.periodLog.create({
      data: {
        userId,
        startDate: start,
        endDate: addDays(start, Math.max(1, periodLength) - 1),
        note,
      },
    });
  }
  return { removedLaterLogs: removed.count };
}
