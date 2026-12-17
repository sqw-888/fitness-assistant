# 本地 PostgreSQL 环境(D 盘 · 免安装版)

为验证真库迁移、并把本地开发从 SQLite 切到真正的 PostgreSQL,本机在 **D 盘**装了一个免安装版 PostgreSQL(无需管理员、不占 C 盘)。

## 安装位置与账号

| 项 | 值 |
|---|---|
| 二进制 | `D:\PostgreSQL\pgsql`(PostgreSQL 16.6) |
| 数据目录 | `D:\PostgreSQL\data` |
| 日志 | `D:\PostgreSQL\pg.log` |
| 端口 | `5432` |
| 超级用户 | `postgres` / 密码 `zhishen` |
| 应用库/用户 | `zhishen` / `zhishen`(DATABASE_URL 用它) |

> 密码均为 `zhishen`,仅用于本地开发;部署环境务必改成强随机值。

## 启停

```powershell
powershell -File scripts/pg.ps1 start    # 启动
powershell -File scripts/pg.ps1 stop     # 停止
powershell -File scripts/pg.ps1 status   # 状态
```

或直接:

```powershell
& D:\PostgreSQL\pgsql\bin\pg_ctl.exe -D D:\PostgreSQL\data -l D:\PostgreSQL\pg.log start
```

> ⚠️ 这是**免安装版**,不是 Windows 服务:**重启电脑后需手动 `start`**(不会开机自启)。

## 应用如何连它

`apps/api/.env`(已 gitignore):

```
DATABASE_URL="postgresql://zhishen:zhishen@localhost:5432/zhishen?schema=public"
```

迁移与种子已在 PG 上跑过(11 张表 / 60 动作 / 432 模板)。

## 切回 SQLite(如需)

SQLite 与 PG 共用 `schema.prisma`,但 Prisma 客户端一次只能面向一个数据源:

```bash
npm run api:local:setup   # 重新生成 SQLite 客户端 + 建 SQLite 库 + 种子
```

切回 PG 则:

```bash
cd apps/api
npx prisma generate --schema=prisma/schema.prisma
npx prisma migrate deploy --schema=prisma/schema.prisma
npm run db:seed
npm run build
```

## 迁移工作流(改动 schema 后)

```bash
cd apps/api
# 生成新迁移(需 PG 在运行)
npx prisma migrate dev --schema=prisma/schema.prisma --name <描述>
# 之后同步一份 SQLite 开发 schema 无需改动(它从 schema.prisma 自动生成)
```
