/**
 * 端到端冒烟测试(需先启动 API:http://localhost:3001)
 *   node scripts/smoke-test.mjs
 * 覆盖:注册/登录 · 引导 · 周期与日历 · 观察式引擎(症状降档/手动覆盖/重置)·
 *      训练打卡与统计 · 经期记录同步 · 洞察 · 隐私导出与账户删除。
 */
const BASE = process.env.API_URL || 'http://localhost:3001/api';

let passed = 0;
let failed = 0;
function ok(cond, label, extra) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${label}`);
  } else {
    failed++;
    console.error(`  ✗ ${label}${extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 300) : ''}`);
  }
}

async function api(method, path, body, token) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  const text = await res.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

const DAY = 86400000;
function utc(d) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}
const today = utc(new Date());
const fmt = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => new Date(d.getTime() + n * DAY);

async function main() {
  const email = `smoke_${Date.now()}@zhishen.test`;
  const password = 'Zhishen@2026';

  console.log('\n[1] 注册 / 登录 / 鉴权');
  let r = await api('POST', '/auth/register', { email, password, displayName: '冒烟测试', consent: true });
  ok(r.status === 201 && r.data.accessToken, '注册成功并返回 JWT', r.data);
  const token = r.data.accessToken;

  r = await api('POST', '/auth/register', { email: 'x@zhishen.test', password: 'short', consent: true });
  ok(r.status === 400, '弱密码被拒绝(400)', r.data);
  r = await api('POST', '/auth/register', { email: 'y@zhishen.test', password: 'Zhishen@2026', consent: false });
  ok(r.status === 400, '未同意隐私授权被拒绝(400)', r.data);
  r = await api('POST', '/auth/login', { identifier: email, password });
  ok(r.status === 200 && r.data.accessToken, '登录成功', r.data);
  r = await api('POST', '/auth/login', { identifier: email, password: 'wrong-password' });
  ok(r.status === 401, '错误密码被拒绝(401)');
  r = await api('GET', '/auth/me', undefined, token);
  ok(r.status === 200 && r.data.onboardingCompleted === false, 'me 返回未完成引导', r.data);

  console.log('\n[2] 引导前访问推荐 → 409 ONBOARDING_REQUIRED');
  r = await api('GET', '/recommendations/today', undefined, token);
  ok(r.status === 409 && r.data.code === 'ONBOARDING_REQUIRED', '未引导时推荐接口返回 409', r.data);

  console.log('\n[3] Onboarding');
  // 让今天是卵泡期:最近一次经期开始于 10 天前 → 周期第 11 天
  const lastPeriod = addDays(today, -10);
  r = await api(
    'PUT',
    '/profile/onboarding',
    {
      cycleLength: 28,
      periodLength: 5,
      lastPeriodStart: fmt(lastPeriod),
      goal: 'sculpt',
      fitnessLevel: 'intermediate',
      trainingSetting: 'home_small',
      healthConditions: ['dysmenorrhea'],
    },
    token,
  );
  ok(r.status === 200 && r.data.profile.onboardingCompleted === true, '完成引导', r.data);
  r = await api('GET', '/cycles/today', undefined, token);
  ok(r.status === 200 && r.data.cycleDay === 11 && r.data.phase === 'follicular', '今日为周期第 11 天 · 卵泡期', r.data);

  console.log('\n[4] 今日推荐(无状态记录 → 按阶段默认)');
  r = await api('GET', '/recommendations/today', undefined, token);
  ok(r.status === 200, '生成今日推荐成功', r.data);
  const rec0 = r.data;
  ok(rec0.phase === 'follicular' && rec0.cycleDay === 11, '推荐阶段与周期一致', { phase: rec0.phase, cycleDay: rec0.cycleDay });
  ok(rec0.exercises.length >= 4, `模板包含 ${rec0.exercises.length} 个动作(热身+主体+放松)`, rec0.exercises.length);
  ok(rec0.intensityDelta === 0 && rec0.effectiveIntensity === rec0.baseIntensity, '未记录状态时强度不调整', rec0.baseIntensity);
  ok(rec0.reasons.some((x) => x.source === 'default'), '原因中包含「记录状态会更贴合」提示', rec0.reasons);
  ok(rec0.exercises.every((e) => e.adjusted === false), '动作未被缩放');
  ok(rec0.template.goal === 'sculpt' && rec0.template.setting === 'home_small', '模板匹配目标与场景', rec0.template);

  console.log('\n[5] 症状驱动:记录痛经+精力低+睡眠差 → 引擎自动降档(可解释)');
  r = await api(
    'PUT',
    `/symptoms/${fmt(today)}`,
    { energy: 'low', painLevel: 2, sleepQuality: 1, mood: 'low', symptoms: ['腹胀', '腰酸'] },
    token,
  );
  ok(r.status === 200 && r.data.item.energy === 'low', '保存今日状态', r.data);
  r = await api('GET', '/recommendations/today', undefined, token);
  const rec1 = r.data;
  ok(rec1.engineDelta === -2 && rec1.intensityDelta === -2, '引擎下调 2 档(封顶)', { engineDelta: rec1.engineDelta });
  ok(rec1.effectiveIntensity === Math.max(1, rec1.baseIntensity - 2), '有效强度 = 基础强度 - 2', { base: rec1.baseIntensity, eff: rec1.effectiveIntensity });
  ok(rec1.durationMin < rec0.durationMin, `时长缩短(${rec0.durationMin} → ${rec1.durationMin} 分钟)`, { before: rec0.durationMin, after: rec1.durationMin });
  ok(rec1.reasons.filter((x) => x.source === 'symptom').length === 3, '三条可解释原因(痛经/精力/睡眠)', rec1.reasons);
  ok(rec1.exercises.some((e) => e.adjusted === true), '动作组数已缩放');
  ok(rec1.reason.includes('痛经') || rec1.reason.includes('精力'), '主原因文案可读', rec1.reason);

  console.log('\n[6] 用户手动覆盖:升一档 / 重置');
  r = await api('POST', '/recommendations/today/override', { action: 'up' }, token);
  ok(r.status === 201 && r.data.intensityDelta === -1 && r.data.overridden === true, '手动升一档 → delta=-1 · overridden=true', r.data);
  ok(r.data.reasons.some((x) => x.source === 'user'), '覆盖原因被记录为 user 来源', r.data.reasons);
  r = await api('GET', '/recommendations/today', undefined, token);
  ok(r.data.intensityDelta === -1 && r.data.overridden === true, '刷新后保留用户覆盖', r.data.intensityDelta);
  r = await api('POST', '/recommendations/today/override', { action: 'reset' }, token);
  ok(r.status === 201 && r.data.intensityDelta === -2 && r.data.overridden === false, '重置 → 回到引擎默认(-2)', r.data);

  console.log('\n[7] 训练打卡与统计');
  r = await api(
    'POST',
    '/workouts',
    { completed: true, rpe: 8, energyAfter: 'low', durationMin: 18, notes: '按降档后的内容完成' },
    token,
  );
  ok(r.status === 201 && r.data.item.completed === true && r.data.item.templateName, '打卡成功并关联今日推荐', r.data);
  r = await api('POST', '/workouts', { completed: true, rpe: 7, energyAfter: 'medium' }, token);
  ok(r.status === 201 && r.data.item.rpe === 7, '同日重复打卡幂等更新', r.data.item?.rpe);
  r = await api('GET', '/workouts/stats', undefined, token);
  ok(r.data.total === 1 && r.data.completed === 1 && r.data.currentStreak === 1, '统计:1 条记录 · 连续 1 天', r.data);
  r = await api('GET', '/recommendations/today', undefined, token);
  ok(!!r.data.workoutLog && r.data.workoutLog.id, '今日推荐已关联打卡记录', r.data.workoutLog);

  console.log('\n[8] 经期记录与最近一次经期同步');
  r = await api('POST', '/periods', { startDate: fmt(addDays(today, -38)), endDate: fmt(addDays(today, -34)), flow: 'medium' }, token);
  ok(r.status === 201, '补记上一次经期成功', r.data);
  r = await api('GET', '/cycles/today', undefined, token);
  ok(r.data.cycleDay === 11, '补记更早的经期不影响最近一次经期', r.data.cycleDay);
  r = await api('POST', '/periods', { startDate: fmt(today), flow: 'light' }, token);
  ok(r.status === 201, '记录今天来经', r.data);
  r = await api('GET', '/cycles/today', undefined, token);
  ok(r.data.cycleDay === 1 && r.data.phase === 'menstrual', '最近一次经期自动更新为今天 → 周期第 1 天 · 月经期', r.data);
  r = await api('GET', '/recommendations/today?date=' + fmt(addDays(today, 1)), undefined, token);
  ok(r.status === 200 && r.data.phase === 'menstrual' && r.data.effectiveIntensity <= 2, '月经期次日推荐为低强度', { phase: r.data.phase, eff: r.data.effectiveIntensity });
  r = await api('POST', '/cycles/correct', { lastPeriodStart: fmt(lastPeriod) }, token);
  ok(r.status === 201 && r.data.cycleDay === 11 && r.data.phase === 'follicular', '手动修正预测 → 回到第 11 天 · 卵泡期', r.data);
  ok(r.data.removedLaterLogs === 1, '修正后清理了与之矛盾的更晚经期日志', r.data.removedLaterLogs);

  console.log('\n[9] 日历');
  r = await api('GET', `/cycles/calendar?from=${fmt(addDays(today, -12))}&to=${fmt(addDays(today, 20))}`, undefined, token);
  ok(r.status === 200 && r.data.days.length === 33, '日历返回 33 天', r.data.days?.length);
  ok(
    r.data.days.some((d) => d.date === fmt(lastPeriod) && d.periodStatus === 'logged' && d.isPeriodStart),
    '最近一次经期开始日标记为已记录',
  );
  ok(
    r.data.days.some((d) => d.date === fmt(addDays(lastPeriod, 28)) && d.periodStatus === 'predicted'),
    '下一周期经期日标记为预测',
  );
  ok(r.data.summary.cycleLength === 28 && r.data.summary.nextPeriodStart === fmt(addDays(lastPeriod, 28)), '下一次预测经期正确', r.data.summary);
  ok(r.data.days.some((d) => d.date === fmt(today) && d.symptomLogged && d.workoutLogged), '日历标记了状态与训练打卡');

  console.log('\n[10] 洞察:数据不足 → 足够后输出「你的模式」');
  r = await api('GET', '/insights', undefined, token);
  ok(r.status === 200 && r.data.ready === false, '数据不足时 ready=false 且给出进度', r.data.progress);
  // 插入历史数据(相对锚点 lastPeriod = today-10):卵泡期精力高、RPE 低;黄体期精力低、RPE 高
  // k 为相对锚点的天数:k=-20 → 周期第 9 天(卵泡期);k=-12 → 第 17 天(黄体期)…
  await api('POST', '/periods', { startDate: fmt(addDays(lastPeriod, -28)) }, token);
  await api('POST', '/periods', { startDate: fmt(addDays(lastPeriod, -56)) }, token);
  const sym = [
    [-24, 'low'], // 第 5 天 月经期
    [-20, 'high'],
    [-18, 'high'],
    [-12, 'low'],
    [-9, 'low'],
    [-6, 'low'],
    [-4, 'low'],
    [-2, 'low'],
  ];
  for (const [k, energy] of sym) {
    await api('PUT', `/symptoms/${fmt(addDays(lastPeriod, k))}`, { energy, painLevel: energy === 'low' ? 1 : 0 }, token);
  }
  const wk = [
    [-20, 5],
    [-18, 5],
    [-12, 8],
    [-9, 8],
    [-6, 9],
    [-4, 8],
  ];
  for (const [k, rpe] of wk) {
    await api('POST', '/workouts', { date: fmt(addDays(lastPeriod, k)), completed: true, rpe, energyAfter: rpe >= 8 ? 'low' : 'high' }, token);
  }
  r = await api('GET', '/insights', undefined, token);
  ok(r.status === 200, '洞察接口返回 200', r.data);
  const ins = r.data;
  ok(ins.ready === true, '数据足够后 ready=true', ins.progress);
  ok(ins.findings.length > 0, `产出 ${ins.findings.length} 条洞察`, ins.findings);
  ok(ins.findings.every((f) => f.text.startsWith('你的数据显示')), '所有洞察措辞为「你的数据显示…」', ins.findings.map((f) => f.text));
  ok(ins.findings.some((f) => f.type === 'energy_by_phase' && f.phase === 'luteal'), '识别出 黄体期精力偏低', ins.findings.map((f) => f.id));
  ok(ins.findings.some((f) => f.type === 'rpe_by_phase' && f.phase === 'luteal'), '识别出 黄体期 RPE 偏高', ins.findings.map((f) => f.id));
  ok(!/必须/.test(ins.findings.map((f) => f.text).join('')), '措辞中不出现「必须」');
  ok(ins.disclaimer.includes('不构成医疗建议'), '附带免责声明');

  console.log('\n[11] 隐私:导出 & 彻底删除账户');
  r = await api('GET', '/privacy/export', undefined, token);
  ok(r.status === 200 && r.data.periodLogs.length >= 3 && r.data.symptomLogs.length >= 8 && r.data.workoutLogs.length >= 7, '导出包含全部个人数据', { periods: r.data.periodLogs?.length, symptoms: r.data.symptomLogs?.length, workouts: r.data.workoutLogs?.length });
  ok(r.data.insight && r.data.notice, '导出包含洞察与隐私声明');
  r = await api('DELETE', '/privacy/account', undefined, token);
  ok(r.status === 200 && r.data.deleted === true, '账户删除成功', r.data);
  r = await api('GET', '/auth/me', undefined, token);
  ok(r.status === 401, '删除后旧 token 失效(401)', r.status);

  console.log(`\n===== 结果:通过 ${passed} 项,失败 ${failed} 项 =====`);
  if (failed > 0) process.exit(1);
}

main().catch((e) => {
  console.error('冒烟测试异常:', e);
  process.exit(1);
});
