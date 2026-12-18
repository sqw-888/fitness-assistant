/**
 * 把 images/ 目录下的动作图导入动作库:
 * 1. 按中文名匹配数据库里的动作(slug)
 * 2. 复制到 apps/web/public/exercise-images/<slug>.<ext>
 * 3. 写入 Exercise.mediaUrl = /exercise-images/<slug>.<ext>
 * 运行(需连本地 PG):cd apps/api && DATABASE_URL="postgresql://zhishen:zhishen@localhost:5432/zhishen?schema=public" node ../scripts/import-exercise-images.js
 */
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const ROOT = path.join(__dirname, '..');
const IMAGES_DIR = path.join(ROOT, 'images');
const PUBLIC_DIR = path.join(ROOT, 'apps', 'web', 'public', 'exercise-images');

function normalize(s) {
  return String(s)
    .replace(/[()（）\s·、,，.]/g, '')
    .toLowerCase();
}

async function main() {
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });

  const exercises = await prisma.exercise.findMany({ select: { id: true, slug: true, name: true } });
  const files = fs.readdirSync(IMAGES_DIR).filter((f) => /\.(png|jpe?g|gif|webp)$/i.test(f));

  const byName = new Map();
  for (const f of files) {
    const name = f.replace(/^\d+_/, '').replace(/\.(png|jpe?g|gif|webp)$/i, '');
    byName.set(normalize(name), f);
  }

  let matched = 0;
  const unmatched = [];
  for (const ex of exercises) {
    const file = byName.get(normalize(ex.name));
    if (!file) {
      unmatched.push(ex.name);
      continue;
    }
    const ext = path.extname(file).toLowerCase();
    const destName = `${ex.slug}${ext}`;
    fs.copyFileSync(path.join(IMAGES_DIR, file), path.join(PUBLIC_DIR, destName));
    await prisma.exercise.update({ where: { id: ex.id }, data: { mediaUrl: `/exercise-images/${destName}` } });
    matched++;
  }

  console.log(`导入成功:${matched}/${exercises.length} 个动作`);
  if (unmatched.length) console.log('未匹配:', unmatched);
  const withUrl = await prisma.exercise.count({ where: { mediaUrl: { not: null } } });
  console.log(`数据库中已设置 mediaUrl 的动作数:${withUrl}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
