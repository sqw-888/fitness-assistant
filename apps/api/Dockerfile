# 知身 API — NestJS + Prisma(PostgreSQL)
# 构建上下文:仓库根目录  docker build -f apps/api/Dockerfile .
FROM node:20-alpine AS build
WORKDIR /app

# 依赖清单(利用 Docker 层缓存)
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json

# 源码与 Prisma
COPY apps/api/prisma apps/api/prisma
COPY apps/api/tsconfig.json apps/api/tsconfig.build.json apps/api/
COPY apps/api/src apps/api/src

RUN npm ci
RUN npm run db:generate -w @zhishen/api
RUN npm run build -w @zhishen/api

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/apps/api/prisma ./prisma
COPY --from=build /app/apps/api/src ./src
COPY --from=build /app/apps/api/tsconfig.json ./tsconfig.json
COPY --from=build /app/apps/api/package.json ./package.json

EXPOSE 3001
# 启动前先应用 PostgreSQL 迁移,再启动服务
CMD ["sh", "-c", "npx prisma migrate deploy --schema=prisma/schema.prisma && node dist/main.js"]
