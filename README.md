# 知身 · 周期同步健身助手

一款面向中国女性的健身助手,把「经期记录」和「训练」真正连在一起:**不靠阶段处方,而靠了解你自己的模式**。

- 先听你今天的感受(精力 / 痛经 / 睡眠),建议只在必要时下调,并告诉你为什么
- 周期阶段只作背景参考,不当作处方
- 积累两三个周期后,输出「你的数据显示…」的个人相关性洞察
- 经期数据加密存储、永不出售、可导出 / 彻底删除

> 完整产品决策见 [PRD.md](./PRD.md)(Word 版 [PRD.docx](./PRD.docx))。

## 技术栈

| 层 | 选型 | 目录 |
|---|---|---|
| 前端 | Next.js 16 + React 19 + Tailwind v4(PWA) | `apps/web` |
| 后端 | NestJS 11 + Prisma 6 | `apps/api` |
| 数据库 | PostgreSQL(本地开发无 PG 时用 SQLite) | — |

## 快速开始(本机 · 无 PostgreSQL / Docker)

```bash
npm install

# 1. 后端:建库 + 种子数据 + 启动(http://localhost:3001/api)
npm run api:local:setup
npm run api:build
npm run api:start

# 2. 前端:启动(http://localhost:3000)
npm run web:dev
```

浏览器打开 <http://localhost:3000>,注册 → 完成引导 → 即可体验完整流程。

## 验证

```bash
npm run api:smoke   # 后端端到端冒烟测试(56 项断言,需 API 已启动)
```

## 目录

```
fitnes_assistant/
├── PRD.md / PRD.docx            # 产品需求文档
├── apps/
│   ├── web/                     # Next.js 前端(见 apps/web/README.md)
│   └── api/                     # NestJS 后端(见 apps/api/README.md)
├── scripts/                     # Word 生成等工具脚本
└── package.json                 # npm workspaces 单仓
```

## 说明

- 动作库与训练模板为种子初稿,上线前需由专业人士逐条审核。
- 所有内容为一般性健身信息,不构成医疗建议。
