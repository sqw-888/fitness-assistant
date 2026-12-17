# 知身 Web — Next.js 16(PWA)
# 构建上下文:仓库根目录  docker build -f apps/web/Dockerfile .
FROM node:20-alpine AS build
WORKDIR /app

# 依赖清单(workspaces 需要全部工作区清单)
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/api/package.json apps/api/package.json

COPY apps/web apps/web

# NEXT_PUBLIC_* 在构建期固化;部署到服务器时改为服务器域名/端口
ARG NEXT_PUBLIC_API_URL=http://localhost:3001/api
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm ci
RUN npm run build -w @zhishen/web

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/web/.next ./apps/web/.next
COPY --from=build /app/apps/web/public ./apps/web/public
COPY --from=build /app/apps/web/package.json ./apps/web/package.json
COPY --from=build /app/apps/web/next.config.ts ./apps/web/next.config.ts

WORKDIR /app/apps/web
EXPOSE 3000
CMD ["npx", "next", "start", "-p", "3000"]
