/**
 * 种子数据:动作库 + 训练模板
 * 运行:npm run db:seed(或由 local:setup 自动调用)
 * 幂等:可重复执行,按 slug 更新。
 */
import { PrismaClient } from '@prisma/client';
import { EXERCISES } from './seed-data/exercises';
import { buildAllTemplates } from './seed-data/template-builder';

const prisma = new PrismaClient();

async function main() {
  // ---------- 1. 动作库 ----------
  for (const e of EXERCISES) {
    const data = {
      name: e.name,
      muscleGroup: e.muscleGroup,
      category: e.category,
      equipment: e.equipment,
      difficulty: e.difficulty,
      intensity: e.intensity,
      impact: e.impact,
      isTimed: e.isTimed,
      phaseSuitability: JSON.stringify(e.phaseSuitability),
      instructions: e.instructions,
      cautions: e.cautions ?? null,
    };
    await prisma.exercise.upsert({
      where: { slug: e.slug },
      update: data,
      create: { slug: e.slug, ...data },
    });
  }

  const dbExercises = await prisma.exercise.findMany({ select: { id: true, slug: true } });
  const idBySlug = new Map(dbExercises.map((e) => [e.slug, e.id]));

  // ---------- 2. 训练模板 ----------
  const templates = buildAllTemplates();
  const thin: string[] = [];

  for (const t of templates) {
    for (const it of t.items) {
      if (!idBySlug.has(it.exerciseSlug)) {
        throw new Error(`模板 ${t.slug} 引用了不存在的动作:${it.exerciseSlug}`);
      }
    }
    if (t.items.length < 4) thin.push(`${t.slug}(${t.items.length})`);

    const saved = await prisma.workoutTemplate.upsert({
      where: { slug: t.slug },
      update: {
        name: t.name,
        focus: t.focus,
        intensity: t.intensity,
        durationMin: t.durationMin,
        description: t.description,
      },
      create: {
        slug: t.slug,
        name: t.name,
        goal: t.goal,
        level: t.level,
        setting: t.setting,
        phase: t.phase,
        variant: t.variant,
        focus: t.focus,
        intensity: t.intensity,
        durationMin: t.durationMin,
        description: t.description,
      },
    });

    await prisma.workoutTemplateExercise.deleteMany({ where: { templateId: saved.id } });
    await prisma.workoutTemplateExercise.createMany({
      data: t.items.map((it) => ({
        templateId: saved.id,
        exerciseId: idBySlug.get(it.exerciseSlug)!,
        order: it.order,
        sets: it.sets,
        reps: it.reps,
        durationSec: it.durationSec,
        restSec: it.restSec,
        note: it.note,
      })),
    });
  }

  console.log(`[seed] 动作库:${dbExercises.length} 个动作`);
  console.log(`[seed] 训练模板:${templates.length} 个(目标 × 水平 × 场景 × 阶段 × A/B)`);
  if (thin.length) {
    console.warn(`[seed] 警告:${thin.length} 个模板动作数少于 4 个:`, thin.join(', '));
  }
}

main()
  .catch((e) => {
    console.error('[seed] 失败:', e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
