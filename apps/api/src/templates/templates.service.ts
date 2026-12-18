import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { parseJsonArray } from '../common/serializers';
import { intensityLabel } from '../engine/recommendation';

export const templateInclude = {
  exercises: { include: { exercise: true }, orderBy: { order: 'asc' } },
} satisfies Prisma.WorkoutTemplateInclude;

export type TemplateWithExercises = Prisma.WorkoutTemplateGetPayload<{ include: typeof templateInclude }>;

export function templateToDto(t: TemplateWithExercises) {
  return {
    id: t.id,
    slug: t.slug,
    name: t.name,
    goal: t.goal,
    level: t.level,
    setting: t.setting,
    phase: t.phase,
    variant: t.variant,
    focus: t.focus,
    intensity: t.intensity,
    intensityLabel: intensityLabel(t.intensity),
    durationMin: t.durationMin,
    description: t.description,
    exercises: t.exercises.map((item) => ({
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
      phaseSuitability: parseJsonArray(item.exercise.phaseSuitability),
    })),
  };
}

@Injectable()
export class TemplatesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: { goal?: string; level?: string; setting?: string; phase?: string }) {
    const where: Record<string, unknown> = {};
    if (query.goal) where.goal = query.goal;
    if (query.level) where.level = query.level;
    if (query.setting) where.setting = query.setting;
    if (query.phase) where.phase = query.phase;

    const items = await this.prisma.workoutTemplate.findMany({
      where,
      include: templateInclude,
      orderBy: [{ goal: 'asc' }, { level: 'asc' }, { setting: 'asc' }, { phase: 'asc' }, { variant: 'asc' }],
    });
    return { items: items.map(templateToDto), total: items.length };
  }

  async findOne(id: string) {
    const t = await this.prisma.workoutTemplate.findUnique({ where: { id }, include: templateInclude });
    if (!t) throw new NotFoundException('训练模板不存在');
    return templateToDto(t);
  }

  /** 返回带动作的原始模板(供内部服务使用),不存在则抛错 */
  async findRawById(id: string): Promise<TemplateWithExercises> {
    const t = await this.prisma.workoutTemplate.findUnique({ where: { id }, include: templateInclude });
    if (!t) throw new NotFoundException('训练模板不存在');
    return t;
  }

  /** 按画像与阶段 + 版本号找到模板;找不到时依次降级 */
  async findByKey(goal: string, level: string, setting: string, phase: string, variant: number) {
    const tries: Array<{ variant?: number; level?: string; setting?: string }> = [
      { variant },
      {},
      { level },
      { setting },
    ];
    for (const t of tries) {
      const found = await this.prisma.workoutTemplate.findFirst({
        where: { goal, phase, level: t.level ?? level, setting: t.setting ?? setting, ...(t.variant != null ? { variant: t.variant } : {}) },
        include: templateInclude,
        orderBy: { variant: 'asc' },
      });
      if (found) return found;
    }
    const anyPhase = await this.prisma.workoutTemplate.findFirst({
      where: { goal, level, setting },
      include: templateInclude,
      orderBy: [{ phase: 'asc' }, { variant: 'asc' }],
    });
    if (!anyPhase) throw new NotFoundException('暂未找到匹配的训练模板,请确认动作库与模板已初始化(seed)');
    return anyPhase;
  }
}
