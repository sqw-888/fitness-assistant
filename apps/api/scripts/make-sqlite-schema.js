/**
 * 根据 prisma/schema.prisma(PostgreSQL,唯一事实来源)生成一份 SQLite 版本的 schema,
 * 用于本机无 PostgreSQL 环境时的开发与验证。
 *   node scripts/make-sqlite-schema.js
 */
const fs = require("fs");
const path = require("path");

const prismaDir = path.join(__dirname, "..", "prisma");
const src = path.join(prismaDir, "schema.prisma");
const dst = path.join(prismaDir, "schema.sqlite.prisma");

let text = fs.readFileSync(src, "utf8");
text = text.replace(/provider\s*=\s*"postgresql"/, 'provider = "sqlite"');
text = text.replace(/url\s*=\s*env\("DATABASE_URL"\)/, 'url      = "file:./dev.db"');

const banner = "// 自动生成,请勿手动修改 —— 由 scripts/make-sqlite-schema.js 从 schema.prisma 生成\n";
fs.writeFileSync(dst, banner + text, "utf8");
console.log("已生成 prisma/schema.sqlite.prisma(SQLite 本地开发版)");
