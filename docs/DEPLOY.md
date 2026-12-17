# 部署指南(M4 · Docker 一键启动)

本项目的生产/部署形态:**PostgreSQL + NestJS API + Next.js Web**,用 Docker Compose 一键拉起。
本地开发(无 Docker)仍沿用 `apps/api/README.md` 的 SQLite 方案。

## 一、目录说明

| 文件 | 作用 |
|---|---|
| `docker-compose.yml` | 三个服务:postgres / api / web |
| `apps/api/Dockerfile` | API 镜像(NestJS 构建 + 启动时自动跑 PG 迁移) |
| `apps/web/Dockerfile` | Web 镜像(Next.js 构建 + `next start`) |
| `apps/api/prisma/migrations/` | PostgreSQL 迁移(由 schema 生成,`migrate deploy` 自动应用) |
| `.env` | 部署环境变量(从 `.env.example` 复制) |

## 二、一键启动

```bash
cp .env.example .env      # 改 JWT_SECRET、NEXT_PUBLIC_API_URL
docker compose up --build
```

启动后:

- 前端 <http://localhost:3000>
- API <http://localhost:3001/api>(健康检查 `/api/health`)
- PostgreSQL `localhost:5432`(账密见 docker-compose)

> 首次启动 API 容器会自动执行 `prisma migrate deploy` 建表;种子数据(60 个动作 + 432 个模板)用下面命令写入。

## 三、写入种子数据(首次部署)

```bash
docker compose exec api sh -c "npx ts-node --transpile-only prisma/seed.ts"
```

> seed 依赖 `prisma/seed-data/*` 与 `src/engine/constants` 的类型,已打进镜像;若镜像里没有 ts-node,可改为在宿主机 `npm run api:seed`(需 DATABASE_URL 指向该 PG)。

## 四、部署到服务器(需改两处)

1. `.env` 里 `NEXT_PUBLIC_API_URL` 改为 `https://你的域名/api`
2. `.env` 里 `JWT_SECRET` 改为强随机值
3. 反向代理(Nginx 等)把 80/443 转发到 `web:3000` 与 `api:3001`,并处理 `/api` 路由

## 五、把数据与镜像放到 D 盘(本机磁盘空间不足时)

- **PostgreSQL 数据卷**:在 Docker Desktop `Settings → Resources → Advanced → Disk image location` 指向 `D:\docker-data`,之后创建的卷都落到 D 盘。
- **WSL2 数据根**(占大头):`wsl --export` / `--import` 到 D 盘,或 Docker Desktop 装好后在设置里改磁盘镜像位置。

## 六、说明与待办

- 两个 Dockerfile 按标准多阶段模式编写,**未在本机验证**(本机无 Docker);首次在 Docker 环境 `docker compose up --build` 若报错,把错误贴回来即可修。
- 迁移 SQL 由 `prisma migrate diff` 离线生成并已校验(10 张表),与 `schema.prisma` 一致。
