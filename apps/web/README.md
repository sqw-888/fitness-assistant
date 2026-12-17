# 知身 Web(`@zhishen/web`)

Next.js 16(App Router)+ React 19 + Tailwind CSS v4 的移动优先 PWA。

## 运行

```bash
# 仓库根目录
npm install

# 开发(热更新)
npm run web:dev          # http://localhost:3000

# 生产构建 / 启动
npm run web:build
npm run web:start
```

> 需要后端 API 已启动(`http://localhost:3001/api`,见 `apps/api/README.md`)。
> 前端 API 地址由 `apps/web/.env.local` 的 `NEXT_PUBLIC_API_URL` 配置(默认已指向 3001)。

## 生成 PWA 图标

```bash
npm run icons -w @zhishen/web    # 纯 Node 生成 icon-192/512、apple-touch-icon、favicon
```

## 页面

| 路由 | 说明 |
|---|---|
| `/login` | 登录 / 注册(含隐私政策与健康数据授权) |
| `/onboarding` | 5 步引导:周期 → 目标 → 水平 → 场景 → 选填身体状况 |
| `/today` | 今日:阶段 + 节律波带 + 状态点选 + 可解释推荐 |
| `/train` · `/train/session` | 训练概览 / 执行(勾选、休息计时、重量次数、RPE、打卡) |
| `/calendar` | 月历、经期记录、流量、补记状态、修正预测 |
| `/library` | 动作库(场景 / 部位 / 阶段筛选) |
| `/insights` | 「我的模式」数据不足进度 + 相关性洞察 |
| `/me` · `/about` | 画像编辑、数据导出 / 删除、科学说明与免责声明 |

## 设计要点

- **配色**:暖杏 `#F0A35E` / 珊瑚 `#E2643F` + 米白纸感底 `#FBF7F2` + 深灰蓝 `#2E4A62` 点缀专业感;刻意避开满屏粉色。
- **标志性元素**:`RhythmRibbon`(节律波带)——用一条连续波浪把四个周期阶段画出来,圆点标出「今天」在周期中的位置;贯穿今日页、登录页与桌面侧栏,是品牌的视觉锚点。
- **移动优先**:底部 Tab(今日 / 日历 / 训练 / 洞察 / 我的),桌面端以手机壳样式居中展示。

## 目录

```
apps/web/src/
├── app/
│   ├── (app)/            # 登录后主应用(带 AppShell + 底部导航)
│   │   ├── today/ train/ train/session/ calendar/ library/ insights/ me/ about/
│   │   └── layout.tsx    # 鉴权 + 引导守卫
│   ├── login/ onboarding/  # 认证与引导(无导航壳)
│   ├── layout.tsx        # 根布局 + 元信息 + AuthProvider
│   ├── globals.css       # 设计令牌(Tailwind v4 @theme)
│   └── page.tsx          # 入口分流
├── components/           # AuthProvider、RhythmRibbon、SymptomEditor、Sheet 等
└── lib/                  # api 客户端、类型、标签、日期工具
```
