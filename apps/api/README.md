# 知身 API(`@zhishen/api`)

NestJS 11 + Prisma 6 + PostgreSQL 的后端服务(本地开发无 PostgreSQL 时自动使用 SQLite,见下文)。

## 快速开始(本地 · SQLite)

```bash
# 在仓库根目录
npm install
npm run api:local:setup   # 生成 SQLite schema → 建库 → 生成 Prisma Client → 写入种子数据
npm run api:build
npm run api:start         # http://localhost:3001/api
npm run api:smoke         # 端到端冒烟测试(需服务已启动,56 项断言)
```

> `prisma/schema.prisma` 是 **唯一事实来源(PostgreSQL)**;
> `apps/api/scripts/make-sqlite-schema.js` 会从它生成 `prisma/schema.sqlite.prisma`(SQLite 本地开发用),
> 为保证两者可互换,数据模型不使用 enum / 数组 / Json 类型(以 String + JSON 字符串存储,应用层校验)。
> `schema.sqlite.prisma` 与 `prisma/dev.db` 已被 `.gitignore` 忽略。

## 使用 PostgreSQL

```bash
cp apps/api/.env.example apps/api/.env    # 修改 DATABASE_URL、JWT_SECRET
cd apps/api
npx prisma migrate dev --name init        # 或在已有库上 npx prisma db push
npm run db:generate
npm run db:seed
npm run build && npm start
```

## 环境变量(`apps/api/.env`)

| 变量 | 默认 | 说明 |
|---|---|---|
| `PORT` | `3001` | 服务端口(全局前缀 `/api`) |
| `DATABASE_URL` | — | PostgreSQL 连接串(仅 PostgreSQL schema 使用) |
| `JWT_SECRET` | 开发用默认值 | 生产环境务必替换 |
| `CORS_ORIGINS` | `http://localhost:3000` | 允许的跨域来源,逗号分隔 |

## 目录结构

```
apps/api/
├── prisma/
│   ├── schema.prisma            # PostgreSQL 数据模型(事实来源)
│   ├── seed.ts                  # 种子:60 个动作 + 432 个训练模板
│   └── seed-data/
│       ├── exercises.ts         # 动作库(待专业人士逐条审核)
│       └── template-builder.ts  # 模板生成规则(目标×水平×场景×阶段×A/B)
├── scripts/
│   ├── make-sqlite-schema.js    # 生成 SQLite 版 schema
│   └── smoke-test.mjs           # 端到端冒烟测试
└── src/
    ├── engine/                  # ★ 观察式引擎(纯函数,无框架依赖)
    │   ├── constants.ts         # 领域常量与中文标签
    │   ├── phase.ts             # 周期阶段计算(第二层:周期上下文)
    │   ├── recommendation.ts    # 症状驱动降档 + 动作缩放(第一层:安全内核)
    │   └── insights.ts          # 个人相关性洞察(第三层)
    ├── auth/                    # 注册/登录/JWT/授权同意
    ├── profile/                 # 引导与画像
    ├── cycles/                  # 周期、经期记录、每日状态、日历
    ├── exercises/               # 动作库
    ├── templates/               # 训练模板
    ├── recommendations/         # 每日推荐 + 手动升/降档/重置
    ├── workouts/                # 训练打卡与统计
    ├── insights/                # 洞察(读引擎并快照)
    ├── privacy/                 # 数据导出 / 彻底删除账户
    └── health/                  # 健康检查
```

## API 一览(全部以 `/api` 为前缀;除注明外需 `Authorization: Bearer <token>`)

### 认证
| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/auth/register` | `{email?|phone?, password(≥8), displayName?, consent: true, consentVersion?}` |
| POST | `/auth/login` | `{identifier(邮箱或手机号), password}` |
| GET | `/auth/me` | 当前用户 + 画像 + `onboardingCompleted` |

### 画像
| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/profile` | 画像(未引导为 `null`) |
| GET | `/profile/options` | 全部枚举与中文标签(供前端渲染) |
| PUT | `/profile/onboarding` | `{cycleLength 21–45, periodLength 2–10, lastPeriodStart, goal, fitnessLevel, trainingSetting, healthConditions?}` |
| PATCH | `/profile` | 修改画像(改 `lastPeriodStart` 视为手动修正) |

### 周期 / 经期 / 每日状态
| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/cycles/today?date=` | 今日周期日、阶段、观察式提示、下次预测经期、今日状态 |
| GET | `/cycles/phase?date=` | 任意日期的阶段信息 |
| GET | `/cycles/calendar?from=&to=` | 日历(≤366 天):每天阶段、经期状态 `logged/predicted/none`、是否记录状态/打卡 |
| POST | `/cycles/correct` | 手动修正:`{lastPeriodStart?, cycleLength?}`;会清理更晚的矛盾经期日志 |
| GET / POST | `/periods` | 经期记录列表 / 新增 `{startDate, endDate?, flow?, note?}` |
| PATCH / DELETE | `/periods/:id` | 修改 / 删除;始终同步画像的 `lastPeriodStart` |
| GET | `/symptoms?from=&to=` | 每日状态列表 |
| GET / PUT / DELETE | `/symptoms/:date` | 某日状态:`{energy?, mood?, painLevel 0–3?, sleepQuality 1–3?, symptoms?[], note?}` |

### 公共内容(无需登录)
| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/exercises?setting=&equipment=&muscleGroup=&category=&difficulty=&phase=&search=` | 动作库 |
| GET | `/exercises/:idOrSlug` | 动作详情 |
| GET | `/templates?goal=&level=&setting=&phase=` | 训练模板(含动作) |
| GET | `/templates/:id` | 模板详情 |

### 每日推荐(观察式引擎)
| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/recommendations/today?date=` | 生成/刷新当日推荐:模板 + 按症状降档后的动作 + 可解释 `reasons[]` |
| POST | `/recommendations/today/override` | `{action: 'up'\|'down'\|'reset', reason?}` 手动升降档 / 重置为引擎默认 |
| GET | `/recommendations?from=&to=` | 历史推荐 |

### 训练 / 洞察 / 隐私
| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/workouts` | `{completed, date?, recommendationId?, durationMin?, rpe? 1–10, energyAfter?, notes?, setsReps?[]}` 同日同推荐幂等更新 |
| GET | `/workouts?from=&to=` | 打卡列表 |
| GET | `/workouts/stats` | 完成率、当前/最长连续天数、近 7 天、平均 RPE 等 |
| PATCH / DELETE | `/workouts/:id` | 修改 / 删除 |
| GET | `/insights` | 个人相关性洞察(数据不足时 `ready:false` + 进度) |
| GET | `/privacy/export` | 导出全部个人数据(JSON) |
| DELETE | `/privacy/account` | 彻底删除账户及全部关联数据 |
| GET | `/health` | 健康检查(无需登录) |

## 观察式引擎要点

- **第一层 · 症状驱动(安全内核)**:`adjustBySymptoms()` 只会下调强度(最多 -2 档):
  重度痛经 -2;中度痛经 -1;精力低 -1;睡眠差 -1(累计封顶 -2)。无记录时使用阶段默认并提示记录。
- **第二层 · 周期上下文**:`getPhaseInfo()` 按 `lastPeriodStart + cycleLength + periodLength` 推算
  月经期 / 卵泡期 / 排卵期 / 黄体期,只作为默认模板与提示,**不是处方**。
- **第三层 · 个人洞察**:`computeInsights()` 需覆盖 ≥2 个周期且 ≥4 次训练打卡;
  输出「你的数据显示…」措辞 + 数据点数 + 置信度 + 免责声明。
- **动作缩放**:降 1 档 → 时长 ×0.7、组数 -1;降 2 档 → 时长 ×0.5;升 1 档 → 组数 +1(用户手动)。
- **模板**:6 目标 × 3 水平 × 3 场景 × 4 阶段 × 2 版本 = 432 个,全部由 `template-builder.ts` 生成。

## 说明

- 动作库与模板为**种子初稿**,上线前需由专业教练/运动医学人士逐条审核。
- 所有建议均为一般性健身信息,不构成医疗建议。
