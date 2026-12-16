const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, VerticalAlign,
} = require("docx");

// ---------- helpers ----------
function runs(text, opts = {}) {
  if (text == null) text = "";
  text = String(text);
  const parts = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0, m;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push({ t: text.slice(last, m.index) });
    const tok = m[0];
    if (tok.startsWith("**")) parts.push({ t: tok.slice(2, -2), bold: true });
    else parts.push({ t: tok.slice(1, -1), code: true });
    last = m.index + tok.length;
  }
  if (last < text.length) parts.push({ t: text.slice(last) });
  return parts.map((p) => new TextRun({
    text: p.t,
    bold: p.bold || !!opts.bold,
    italics: !!opts.italics,
    ...(p.code ? { font: "Consolas", color: "B03A2E" } : {}),
  }));
}

const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: runs(t), spacing: { before: 360, after: 160 } });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: runs(t), spacing: { before: 280, after: 120 } });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: runs(t), spacing: { before: 200, after: 100 } });
const P = (t, o = {}) => new Paragraph({ children: runs(t, o), spacing: { after: 120 }, ...(o.keepNext ? { keepNext: true } : {}) });
const B = (t) => new Paragraph({ children: runs(t), bullet: { level: 0 }, spacing: { after: 60 } });
const META = (t) => new Paragraph({ children: runs(t, { italics: true }), spacing: { after: 40 }, indent: { left: 240 } });
const CODE = (lines) => lines.map((l) => new Paragraph({
  children: [new TextRun({ text: l || " ", font: "Consolas", size: 18, color: "333333" })],
  spacing: { after: 0 }, indent: { left: 240 }, shading: { type: ShadingType.CLEAR, fill: "F7F7F7" },
}));

function mkTable(headers, rows, colWidths) {
  const n = headers.length;
  const total = 9020;
  const widths = colWidths || headers.map(() => Math.floor(total / n));
  const border = { style: BorderStyle.SINGLE, size: 4, color: "CCCCCC" };
  const cell = (text, w, header) => new TableCell({
    width: { size: w, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    borders: { top: border, bottom: border, left: border, right: border },
    shading: header ? { type: ShadingType.CLEAR, fill: "EEF1F4" } : undefined,
    children: [new Paragraph({ children: runs(text, { bold: header }), spacing: { before: 40, after: 40 } })],
  });
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, widths[i], true)) }),
      ...rows.map((r) => new TableRow({ children: r.map((c, i) => cell(c, widths[i], false)) })),
    ],
  });
}
const SPACER = () => new Paragraph({ children: [], spacing: { after: 80 } });

// ---------- document ----------
const children = [];

children.push(new Paragraph({ heading: HeadingLevel.TITLE, children: runs("产品需求文档(PRD)"), spacing: { after: 120 } }));
children.push(META("产品代号:女性周期同步健身助手(品牌名候选见 §14)"));
children.push(META("版本:v0.1(草案)"));
children.push(META("日期:2026-12-16"));
children.push(META("状态:待评审"));
children.push(SPACER());

// 1
children.push(H1("1. 背景与问题"));
children.push(P("当前主流健身应用(Keep、魔训、训记等)的课程与训练逻辑普遍是**性别中立**的,没有把女性身体在生理周期中的变化纳入训练计划的制定。而女性健康类应用(美柚、大姨妈、Flo、Clue 等)只负责“记录经期”,从不触及“如何训练”。"));
children.push(P("结果是一类真实需求长期未被满足:**女性希望训练计划能顺应自己身体周期性的精力、情绪与体能变化,而不是被一套恒定的计划硬套。**"));
children.push(P("本产品填补的正是这个空白——把“经期数据”作为训练计划的一等公民,构建一个**女性专属的周期同步健身助手**。"));

// 2
children.push(H1("2. 市场与竞品分析(基于调研)"));
children.push(H2("2.1 竞品格局"));
children.push(mkTable(
  ["竞品", "类型", "周期 ↔ 训练", "关键结论"],
  [
    ["美柚 / 大姨妈", "经期健康", "❌ 完全无", "生命周期广、社区强,但零健身;大姨妈 2024–25 年因违规采集个人信息被下架处罚,隐私是软肋"],
    ["Keep", "健身平台", "⚠️ 仅营销标签", "有“女性生理期/产后恢复”课程,但经期数据未进入训练逻辑"],
    ["训记 / 魔训", "训练记录 / 私教", "❌ 完全无", "训记记组次极强(约 ¥88 买断),魔训新手向,均性别中立"],
    ["Wild.AI / FitrWoman / Jennis / 28", "海外周期同步训练", "✅ 强(但过度处方)", "特征丰富,但被 2026 年学术论文点名批评“建立在未经证实的假设上”"],
  ],
  [1200, 1600, 1600, 4620]
));
children.push(H2("2.2 关键发现"));
children.push(P("**① 空白真实存在。** 中国市场没有任何产品把“经期”与“训练”深度耦合,这是本产品的机会窗口。"));
children.push(P("**② “按阶段处方训练”在科学上证据很弱。** 权威 meta 分析(McNulty 2020 等)显示:经期阶段对力量/耐力表现的整体影响接近零;连“排卵期更易受伤”这一流行说法,最新综述(Gilmer 2025,54 项研究)也未能证实。因此,**直接照搬“卵泡期冲强度、黄体期降强度”的处方式产品,在科学上站不住,反而会失去用户信任。**"));
children.push(P("**③ 真正未被满足的空白是“个人相关性洞察”。** 没有竞品能回答“**你的**训练表现在哪些阶段、因哪些症状而波动”。这是诚实的、可验证的差异化。"));

// 3
children.push(H1("3. 产品定位与差异化"));
children.push(P("**一句话定位**:一款面向中国女性的健身助手,把经期与训练真正连起来——**不靠阶段处方,而靠“了解你自己的模式”**。"));
children.push(P("**差异化**:"));
children.push(B("**观察式而非处方式**:以用户自报的症状/精力为安全内核,周期阶段只作上下文,绝不武断地“告诉你今天必须怎么练”。"));
children.push(B("**个人相关性洞察**:积累 2–3 个周期后,自动关联“你记的症状/阶段”与“你的训练表现”,报告“你的模式”——这是全市场的空白。"));
children.push(B("**可解释的建议**:每条建议都说明“为什么”(哪些信号、如何得出),而非黑盒评分。"));
children.push(B("**隐私作为卖点**:数据加密、授权、可导出/删除、永不出售——在经期数据高度敏感且竞品屡屡翻车的中国市场,这是强信任锚点。"));
children.push(B("**科学诚实**:显式的“非医疗建议”声明 + “科学证明了什么/没证明什么”的说明,本身就是对全行业过度承诺的差异化。"));

// 4
children.push(H1("4. 目标用户"));
children.push(H2("4.1 核心画像(Persona)"));
children.push(P("**主画像:规律健身的职场女性,25–35 岁**"));
children.push(B("有健身习惯或想养成,但常被“这几天没状态”打断"));
children.push(B("使用 Keep/美柚,但觉得两者割裂:记经期的不管训练,管训练的不懂经期"));
children.push(B("痛点:不知道“状态差”是身体周期所致还是自己懒,容易自我否定或盲目硬撑"));
children.push(P("**次画像:备孕/产后恢复女性,28–40 岁**"));
children.push(B("更关注身体信号,对隐私与科学性更敏感"));
children.push(P("**边界用户(暂不重点服务)**:服用激素避孕药者(阶段推断意义有限)、围绝经期、专业竞技运动员。"));
children.push(H2("4.2 用户需求优先级"));
children.push(mkTable(
  ["优先级", "需求"],
  [
    ["P0", "记录经期/症状 → 得到顺应当天状态的训练建议 → 完成训练并打卡"],
    ["P1", "看到自己的周期日历与阶段预测"],
    ["P2", "得到“我的模式”相关性洞察(需 2–3 周期数据)"],
    ["P3", "社交/教练共享、营养建议、可穿戴同步"],
  ],
  [1200, 7820]
));

// 5
children.push(H1("5. 产品原则(所有功能设计的判据)"));
children.push(B("**观察,不诊断**:产品只做“呈现与提醒”,不做医疗判断;所有页面显式标注“非医疗建议”。"));
children.push(B("**数据属于用户**:明确授权、加密存储、可导出/可彻底删除、永不出售、不与第三方共享。"));
children.push(B("**可解释**:任何自动调整都展示依据(“因为你今天记录了精力偏低…”)。"));
children.push(B("**用户永远可覆盖**:所有自动建议默认值都可一键改回,用户是自己身体的主人。"));
children.push(B("**科学诚实**:不夸大周期的作用;涉及证据弱的地方,如实说明。"));
children.push(B("**去刻板印象**:视觉避免“满屏粉色”与性别成见,营造专业、温暖、可信赖的健康感。"));

// 6
children.push(H1("6. 核心功能需求"));
children.push(P("标记:P0 = 首版必做,P1 = 首版做,P2 = 后续迭代。", { italics: true }));
children.push(H2("6.1 账户与登录(P0)"));
children.push(B("邮箱或手机号 + 密码注册/登录;JWT 鉴权"));
children.push(B("微信登录、短信验证码仅预留接口,首版不接第三方"));
children.push(B("忘记密码(预留)"));
children.push(H2("6.2 引导 Onboarding(P0)"));
children.push(P("分步收集个性化输入:"));
children.push(mkTable(
  ["类型", "字段", "必填"],
  [
    ["经期基础", "平均周期天数、经期天数、最近一次经期开始日", "是"],
    ["目标", "减脂 / 增肌塑形 / 体能提升 / 健康维持 / 备孕 / 产后恢复", "是"],
    ["训练水平", "新手 / 进阶 / 规律训练", "是"],
    ["训练场景", "在家无器械 / 在家小器械(弹力带、哑铃)/ 健身房", "是"],
    ["身体情况", "痛经、PCOS、经前综合征(PMS)、其他", "选填(声明“仅用于建议、非诊断”)"],
  ],
  [1600, 6220, 1200]
));
children.push(H2("6.3 周期追踪(P0)"));
children.push(B("记录经期:开始日 / 结束日 / 流量(少量/中等/大量)"));
children.push(B("每日状态点选(选填):精力(高/中/低)、情绪、痛经程度、睡眠质量、症状标签(腹胀、头痛、腰酸…)"));
children.push(B("阶段预测:基于最近经期 + 平均周期,推算四个阶段(月经期 / 卵泡期 / 排卵期 / 黄体期),支持**手动修正预测日期**"));
children.push(H2("6.4 今日首页(P0)"));
children.push(B("今日阶段 + 一句观察式提示(如“很多人这几天容易累,跟随你自己的状态即可”)"));
children.push(B("今日状态快速记录(精力/情绪/痛经,一次点选)"));
children.push(B("今日训练推荐卡片(含“为什么这样推荐”的可解释说明)"));
children.push(B("引导去完成训练"));
children.push(H2("6.5 训练计划(P0)"));
children.push(B("**每日推荐**:按“今日阶段 + 今日自报状态”生成当天训练(见 §7 引擎)"));
children.push(B("背后由**周计划模板**生成:按目标 × 水平 × 场景(在家/健身房)生成 7 天模板"));
children.push(B("动作列表含:动作名、组数×次数/时长、器械、风险提示"));
children.push(B("一键“降一档/升一档”,原因自动记录"));
children.push(H2("6.6 训练记录(P0)"));
children.push(B("简单打卡:完成/未完成 + 训练时长"));
children.push(B("主观感受:强度感(RPE 1–10)、训练后精力"));
children.push(B("可选记录重量/次数(非必填)"));
children.push(B("训练后引导记录“当天状态”(反哺洞察)"));
children.push(H2("6.7 动作库(P0,种子数据)"));
children.push(B("内置 curated 动作库:含健身房器械、无器械、小器械三类"));
children.push(B("每个动作:名称、目标肌群、器械、难度、适合阶段、动作要领、风险提示"));
children.push(B("支持按场景/肌群/难度浏览与搜索"));
children.push(H2("6.8 洞察(P1)"));
children.push(B("积累 ≥2–3 个周期后,输出“周期 × 表现相关性洞察”"));
children.push(B("例如:“数据显示你在黄体后期的平均精力比卵泡期低约 20%,建议那几天优先选择恢复性训练”"));
children.push(B("措辞永远为“你的数据显示…”,从不说“你必须…”"));
children.push(H2("6.9 我的 / 隐私设置(P0)"));
children.push(B("个人信息管理"));
children.push(B("隐私:数据导出(JSON)、彻底删除账户与数据、授权说明"));
children.push(B("免责声明与“科学说明”入口"));

// 7
children.push(H1("7. 观察式引擎(核心算法)"));
children.push(P("这是产品的护城河,由三层构成:症状驱动(安全内核)→ 周期上下文(默认值)→ 个人相关性(洞察)。", { italics: true }));
children.push(H2("7.1 阶段模型"));
children.push(P("基于用户自报的平均周期天数 `C` 与最近经期开始日 `L`,按行业惯例划分(示例,默认 28 天):"));
children.push(mkTable(
  ["阶段", "天数区间(相对 L)", "观察式默认偏好"],
  [
    ["月经期", "D1–D5", "低强度 / 舒缓 / 恢复"],
    ["卵泡期", "D6–D13", "中高强度 / 力量 / 挑战"],
    ["排卵期", "D14–D16", "中等强度 / 稳定输出"],
    ["黄体期", "D17–C", "中等强度 / 恢复 / 多休息"],
  ],
  [1600, 2600, 4820]
));
children.push(P("关键:上表是**默认偏好,不是处方**。措辞一律为观察式(“很多人这几天感觉更累”),绝不出现“你必须练”或“别练”。", { italics: true }));
children.push(H2("7.2 第一层:症状驱动(安全内核,最优先)"));
children.push(P("输入:用户当日自报的**精力、情绪、痛经程度、睡眠质量**。规则(示例,可在实现中细化):"));
children.push(mkTable(
  ["触发条件", "调整动作"],
  [
    ["痛经 ≥ 中度 或 精力 = 低", "今日建议强度**降一档**(如高强度→中低强度,或时长缩短 30%),并给出原因"],
    ["状态良好(精力高、无不适)", "维持原强度,可选升档"],
    ["未记录状态", "使用阶段默认值,提示“记录今天的状态以获得更贴合的建议”"],
  ],
  [3600, 5420]
));
children.push(P("**可解释性**:每次调整附说明,如“因为你今天记录了‘精力偏低’,我把今天的强度从‘中等’调成了‘轻松’。”"));
children.push(H2("7.3 第二层:周期上下文(默认值,可覆盖)"));
children.push(B("用预测阶段给“今日推荐”一个**默认模板**(如上表偏好)。"));
children.push(B("展示阶段 + 观察式提示;用户可随时“改强度档位”,系统记录其覆盖原因。"));
children.push(H2("7.4 第三层:个人相关性洞察(差异化)"));
children.push(B("数据:每次训练的 `RPE`、训练后精力、完成度 + 当天自报精力/症状 + 当天所处阶段。"));
children.push(B("当累计 ≥2–3 个完整周期后,计算各阶段的平均精力 / 平均 RPE / 完成率,输出**“你的模式”**。"));
children.push(B("输出约束:只报告统计上可见的个人差异,样本不足时如实提示“数据还不够,继续记录”。"));
children.push(B("措辞:“**你的数据显示…**”,绝不:“**你必须…**”。"));
children.push(B("每条洞察附数据来源与置信度说明。"));
children.push(H2("7.5 非医疗边界"));
children.push(B("不提供任何诊断、治疗、怀孕/避孕判断。"));
children.push(B("不展示“排卵期受伤风险”等证据不足的警告。"));
children.push(B("全局显式声明:“本产品提供的建议不构成医疗建议。”"));

// 8
children.push(H1("8. 信息架构与页面"));
children.push(CODE([
  "登录/注册",
  "├── Onboarding(分步引导)",
  "└── 主应用",
  "    ├── 今日(首页):阶段 + 状态记录 + 今日推荐",
  "    ├── 日历:周期日历 / 阶段预测 / 经期与症状记录",
  "    ├── 训练:周计划 / 每日推荐 / 训练执行页(动作列表、计时、打卡)",
  "    ├── 动作库:浏览 / 搜索",
  "    ├── 洞察:周期 × 表现相关性",
  "    └── 我的:个人信息 / 隐私 / 数据导出删除 / 免责声明",
]));
children.push(P("移动优先设计:底部 Tab(今日 / 日历 / 训练 / 洞察 / 我的)。"));

// 9
children.push(H1("9. 数据模型(核心实体)"));
children.push(mkTable(
  ["实体", "关键字段", "说明"],
  [
    ["`User`", "id, email/phone, password_hash, created_at", "账户"],
    ["`UserProfile`", "user_id, cycle_length, period_length, last_period_start, goal, fitness_level, training_setting, health_conditions[]", "个性化画像"],
    ["`PeriodLog`", "user_id, start_date, end_date, flow", "经期记录"],
    ["`SymptomLog`", "user_id, date, energy, mood, pain_level, sleep_quality, symptoms[], notes", "每日状态"],
    ["`Exercise`", "id, name, muscle_group, equipment, difficulty, phase_suitability, instructions, cautions", "动作库"],
    ["`WorkoutTemplate`", "id, goal, level, setting, phase, duration, exercises[](含组/次)", "训练模板"],
    ["`DailyRecommendation`", "user_id, date, phase, base_template_id, adjusted_intensity, reason, overridden", "每日推荐"],
    ["`WorkoutLog`", "user_id, date, template_id, completed, duration, rpe, energy_after, notes, sets_reps(可选)", "训练记录"],
    ["`Insight`", "user_id, period_range, findings_json, confidence", "相关性洞察"],
  ],
  [2600, 5000, 1420]
));
children.push(P("完整建表 DDL 与字段约束在**后端开发阶段**产出,本 PRD 仅列核心实体。", { italics: true }));

// 10
children.push(H1("10. 非功能需求"));
children.push(H2("10.1 隐私与合规(PIPL)"));
children.push(B("数据**加密存储**(敏感字段如经期/症状 AES-256),传输全程 TLS"));
children.push(B("首次使用**显式授权**,单独说明健康数据用途"));
children.push(B("支持**数据导出**(JSON)与**账户彻底删除**(含关联数据硬删除)"));
children.push(B("**永不出售、不共享**给任何第三方;无第三方广告/分析 SDK"));
children.push(B("隐私政策与用户协议页面"));
children.push(H2("10.2 安全"));
children.push(B("密码 bcrypt 加盐;JWT 短期有效 + 刷新机制"));
children.push(B("接口鉴权、输入校验、频率限制、SQL 注入防护(ORM 参数化)"));
children.push(H2("10.3 性能"));
children.push(B("PWA 离线可用(Service Worker 缓存静态资源)"));
children.push(B("首页关键路径 < 2s;API 常规响应 < 300ms"));
children.push(H2("10.4 可用性"));
children.push(B("移动优先(320px 起适配);点选式记录,单次记录 ≤ 3 次点击"));

// 11
children.push(H1("11. 技术架构"));
children.push(mkTable(
  ["层", "选型"],
  [
    ["前端", "Next.js(React)+ TypeScript + Tailwind CSS;PWA(next-pwa);移动优先"],
    ["后端", "Node.js + NestJS + TypeScript;REST API"],
    ["数据库", "PostgreSQL;ORM 用 Prisma"],
    ["鉴权", "JWT(bcrypt)"],
    ["部署", "Docker Compose(前端 + 后端 + PostgreSQL 一键启动);预留云部署"],
  ],
  [1600, 7420]
));
children.push(P("目录规划(后续搭建):"));
children.push(CODE([
  "fitnes_assistant/",
  "├── PRD.md",
  "├── apps/",
  "│   ├── web/          # Next.js 前端(PWA)",
  "│   └── api/          # NestJS 后端",
  "├── packages/",
  "│   └── shared/       # 共享类型/常量",
  "├── docker-compose.yml",
  "└── docs/",
]));

// 12
children.push(H1("12. 里程碑与迭代"));
children.push(mkTable(
  ["里程碑", "内容"],
  [
    ["M0", "PRD 定稿(本阶段)"],
    ["M1", "后端:数据模型 + 鉴权 + 核心 API(用户/周期/训练/记录)"],
    ["M2", "前端:Onboarding、今日首页、日历、训练执行、我的"],
    ["M3", "观察式引擎(三层)实现 + 种子动作库/训练模板"],
    ["M4", "洞察模块 + 隐私(导出/删除)+ 联调"],
    ["M5", "Docker 一键启动 + 演示与验收"],
  ],
  [1600, 7420]
));

// 13
children.push(H1("13. 成功指标(KPI)"));
children.push(B("**激活率**:完成 Onboarding 的新用户占比(目标 > 80%)"));
children.push(B("**周期记录留存**:首周内至少记录 1 次经期/状态的用户占比"));
children.push(B("**训练完成率**:收到每日推荐后实际完成训练的比例"));
children.push(B("**洞察价值**:累计 2–3 周期后查看“我的模式”并复用的用户占比"));
children.push(B("**留存**:D7 / D30 留存"));

// 14
children.push(H1("14. 品牌候选与视觉方向"));
children.push(H2("14.1 候选名(3 选 1,待你拍板)"));
children.push(mkTable(
  ["候选", "含义", "气质"],
  [
    ["**知身**(推荐)", "“认识自己的身体节奏”", "专业、克制、贴切观察式引擎"],
    ["**应期**", "“应期而练,顺其自然”", "雅致、有古意"],
    ["**月律**", "“跟随月度节律”", "简洁、朗朗上口"],
  ],
  [2000, 4200, 2820]
));
children.push(H2("14.2 视觉方向"));
children.push(B("**配色**:柔和暖色调——主色珊瑚橘/暖杏 + 中性米白 + 深灰蓝点缀专业感;**刻意避开满屏粉色**。"));
children.push(B("**字体**:圆润但不失克制的中文正文字体。"));
children.push(B("**插画**:抽象曲线/波浪线条,呼应“周期节律”,避免心形/蝴蝶结等刻板符号。"));
children.push(B("**整体感**:像“女性健康诊所”般专业、温暖、可信赖,而非“粉色美妆店”。"));

// 15
children.push(H1("15. 风险与开放问题"));
children.push(mkTable(
  ["风险", "应对"],
  [
    ["科学措辞不当被视为医疗建议", "全局免责声明 + 观察式措辞 + 可解释说明"],
    ["经期数据敏感性 / 合规", "加密 + 授权 + 可删除 + 永不出售;上线前请法律复核 PIPL"],
    ["动作库内容质量", "内置种子数据需由专业人士审核后再上线"],
    ["洞察冷启动(需 2–3 周期才有“我的模式”)", "首版先以“今日推荐”留存,洞察作为 P1 渐进解锁"],
    ["服用避孕药/不规律用户不适用", "首版不做区分(已确认);后续迭代再补充"],
  ],
  [3800, 5220]
));
children.push(H2("开放问题"));
children.push(B("品牌名三选一(§14.1)"));
children.push(B("动作库与训练模板的具体数量与内容(后端阶段产出后逐条审核)"));
children.push(B("是否需要中文 + 英文双语结构预留(默认预留 i18n 结构)"));

// 附录
children.push(H1("附录:术语"));
children.push(B("**周期同步(cycle-synced)**:让训练计划顺应生理周期的理念;本产品采用“观察式”而非“处方式”实现。"));
children.push(B("**RPE**:Rating of Perceived Exertion,主观用力程度(1–10)。"));
children.push(B("**PIPL**:《个人信息保护法》,中国个人信息保护法规。"));
children.push(B("**PWA**:Progressive Web App,可安装到主屏幕的 Web 应用。"));

const doc = new Document({
  creator: "Claude",
  title: "产品需求文档(PRD)",
  styles: {
    default: { document: { run: { size: 22, font: "Microsoft YaHei" } } },
  },
  sections: [{ properties: {}, children }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync("PRD.docx", buf);
  console.log("OK_DOCX", buf.length, "bytes");
});
