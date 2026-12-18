import { Injectable, NotFoundException } from '@nestjs/common';
import type { Exercise } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { parseJsonArray } from '../common/serializers';
import {
  CATEGORY_LABELS,
  EQUIPMENT_LABELS,
  MUSCLE_GROUP_LABELS,
  PHASE_LABELS,
  TRAINING_SETTING_LABELS,
} from '../engine/constants';

/** 训练场景 → 可用器械 */
export const SETTING_EQUIPMENT: Record<string, string[]> = {
  home_none: ['none'],
  home_small: ['none', 'band', 'dumbbell'],
  gym: ['none', 'band', 'dumbbell', 'gym'],
};

export function exerciseToDto(e: Exercise) {
  return {
    id: e.id,
    slug: e.slug,
    name: e.name,
    muscleGroup: e.muscleGroup,
    category: e.category,
    equipment: e.equipment,
    difficulty: e.difficulty,
    intensity: e.intensity,
    impact: e.impact,
    isTimed: e.isTimed,
    phaseSuitability: parseJsonArray(e.phaseSuitability),
    instructions: e.instructions,
    cautions: e.cautions,
    mediaUrl: e.mediaUrl,
    videoUrl: e.videoUrl,
  };
}

@Injectable()
export class ExercisesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: {
    setting?: string;
    equipment?: string;
    muscleGroup?: string;
    category?: string;
    difficulty?: string;
    phase?: string;
    search?: string;
  }) {
    const where: Record<string, unknown> = {};

    if (query.setting && SETTING_EQUIPMENT[query.setting]) {
      where.equipment = { in: SETTING_EQUIPMENT[query.setting] };
    }
    if (query.equipment) where.equipment = query.equipment;
    if (query.muscleGroup) where.muscleGroup = query.muscleGroup;
    if (query.category) where.category = query.category;
    if (query.difficulty) {
      const d = Number(query.difficulty);
      if (!Number.isNaN(d)) where.difficulty = d;
    }
    if (query.phase) {
      // phaseSuitability 以 JSON 字符串存储,如 ["menstrual","follicular"]
      where.phaseSuitability = { contains: `"${query.phase}"` };
    }
    if (query.search && query.search.trim()) {
      where.OR = [
        { name: { contains: query.search.trim() } },
        { instructions: { contains: query.search.trim() } },
      ];
    }

    const items = await this.prisma.exercise.findMany({
      where,
      orderBy: [{ equipment: 'asc' }, { muscleGroup: 'asc' }, { difficulty: 'asc' }, { name: 'asc' }],
    });

    return {
      items: items.map(exerciseToDto),
      total: items.length,
      filters: {
        equipmentLabels: EQUIPMENT_LABELS,
        muscleGroupLabels: MUSCLE_GROUP_LABELS,
        categoryLabels: CATEGORY_LABELS,
        phaseLabels: PHASE_LABELS,
        settingLabels: TRAINING_SETTING_LABELS,
      },
    };
  }

  async findOne(idOrSlug: string) {
    const e = await this.prisma.exercise.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    });
    if (!e) throw new NotFoundException('动作不存在');
    return exerciseToDto(e);
  }
}
