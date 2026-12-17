'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Droplet, Loader2, SlidersHorizontal, Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { addDays, fmtDate, formatMD, formatMDW, monthTitle, parseDate, todayStr } from '@/lib/date';
import { FLOW_LABELS, PHASE_STYLE } from '@/lib/labels';
import type { CalendarDay, CalendarResponse, PeriodLog, Symptom } from '@/lib/types';
import { useAuth } from '@/components/AuthProvider';
import { PageLoading } from '@/components/Splash';
import { PhaseBadge } from '@/components/PhaseBadge';
import { Sheet } from '@/components/Sheet';
import { SymptomEditor } from '@/components/SymptomEditor';

const WEEK_HEAD = ['一', '二', '三', '四', '五', '六', '日'];

function buildGrid(y: number, m: number) {
  const first = new Date(y, m - 1, 1);
  const offset = (first.getDay() + 6) % 7; // 周一为一周的开始
  const daysInMonth = new Date(y, m, 0).getDate();
  const total = Math.ceil((offset + daysInMonth) / 7) * 7;
  const start = addDays(fmtDate(first), -offset);
  const dates = Array.from({ length: total }, (_, i) => addDays(start, i));
  return { dates, start, end: dates[dates.length - 1] };
}

export default function CalendarPage() {
  const { refresh } = useAuth();

  const [today, setToday] = useState<string | null>(null);
  const [cursor, setCursor] = useState<{ y: number; m: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const [cal, setCal] = useState<CalendarResponse | null>(null);
  const [periods, setPeriods] = useState<PeriodLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [symptomOpen, setSymptomOpen] = useState(false);
  const [sheetSymptom, setSheetSymptom] = useState<Symptom | null>(null);

  const [correctOpen, setCorrectOpen] = useState(false);
  const [cLast, setCLast] = useState('');
  const [cLen, setCLen] = useState(28);
  const [cError, setCError] = useState<string | null>(null);

  useEffect(() => {
    const t = todayStr();
    const d = parseDate(t);
    setToday(t);
    setCursor({ y: d.getFullYear(), m: d.getMonth() + 1 });
    setSelected(t);
  }, []);

  const grid = useMemo(() => (cursor ? buildGrid(cursor.y, cursor.m) : null), [cursor]);

  const reload = useCallback(async () => {
    if (!grid) return;
    setError(null);
    try {
      const [c, p] = await Promise.all([
        api<CalendarResponse>(`/cycles/calendar?from=${grid.start}&to=${grid.end}`),
        api<{ items: PeriodLog[] }>('/periods'),
      ]);
      setCal(c);
      setPeriods(p.items);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '加载失败,请稍后重试');
    } finally {
      setLoading(false);
    }
  }, [grid]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    setActionError(null);
    setConfirmDeleteId(null);
  }, [selected]);

  const dayMap = useMemo(() => {
    const map = new Map<string, CalendarDay>();
    cal?.days.forEach((d) => map.set(d.date, d));
    return map;
  }, [cal]);

  const selDay = selected ? dayMap.get(selected) : undefined;
  const selLog = selDay?.periodLogId ? periods.find((p) => p.id === selDay.periodLogId) : undefined;
  const selectedIsFuture = !!selected && !!today && selected > today;

  function shiftMonth(delta: number) {
    setCursor((c) => {
      if (!c) return c;
      const d = new Date(c.y, c.m - 1 + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() + 1 };
    });
  }

  function backToToday() {
    if (!today) return;
    const d = parseDate(today);
    setCursor({ y: d.getFullYear(), m: d.getMonth() + 1 });
    setSelected(today);
  }

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setActionError(null);
    try {
      await fn();
      await reload();
    } catch (e) {
      setActionError(e instanceof ApiError ? e.message : '操作失败,请重试');
    } finally {
      setBusy(null);
    }
  }

  function recordPeriodStart() {
    if (!selected) return;
    void run('start', async () => {
      await api('/periods', { method: 'POST', body: { startDate: selected } });
      await refresh();
    });
  }

  function toggleFlow(flow: string) {
    if (!selLog) return;
    const next = selLog.flow === flow ? null : flow;
    void run('flow', async () => {
      await api(`/periods/${selLog.id}`, { method: 'PATCH', body: { flow: next } });
    });
  }

  function endPeriodHere() {
    if (!selLog || !selected) return;
    void run('end', async () => {
      await api(`/periods/${selLog.id}`, { method: 'PATCH', body: { endDate: selected } });
    });
  }

  function deletePeriod() {
    if (!selLog) return;
    if (confirmDeleteId !== selLog.id) {
      setConfirmDeleteId(selLog.id);
      return;
    }
    void run('delete', async () => {
      await api(`/periods/${selLog.id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      await refresh();
    });
  }

  async function openSymptomSheet() {
    if (!selected || selectedIsFuture) return;
    setActionError(null);
    try {
      const res = await api<{ item: Symptom | null }>(`/symptoms/${selected}`);
      setSheetSymptom(res.item);
      setSymptomOpen(true);
    } catch (e) {
      setActionError(e instanceof ApiError ? e.message : '加载状态失败');
    }
  }

  function openCorrect() {
    setCLast(cal?.summary.lastPeriodStart ?? '');
    setCLen(cal?.summary.cycleLength ?? 28);
    setCError(null);
    setCorrectOpen(true);
  }

  async function submitCorrect() {
    setCError(null);
    if (!cLast) {
      setCError('请选择最近一次经期的开始日');
      return;
    }
    if (cLast > (today ?? '')) {
      setCError('最近一次经期开始日不能晚于今天');
      return;
    }
    setBusy('correct');
    try {
      await api('/cycles/correct', { method: 'POST', body: { lastPeriodStart: cLast, cycleLength: cLen } });
      await refresh();
      setCorrectOpen(false);
      backToToday();
      await reload();
    } catch (e) {
      setCError(e instanceof ApiError ? e.message : '修正失败,请重试');
    } finally {
      setBusy(null);
    }
  }

  if (!today || !cursor || !grid) return <PageLoading text="正在翻开日历…" />;

  const todayDate = parseDate(today);
  const isCurrentMonth = cursor.y === todayDate.getFullYear() && cursor.m === todayDate.getMonth() + 1;
  const canEndHere =
    !!selLog && !!selected && selected >= selLog.startDate && (selLog.endDate == null || selLog.endDate > selected);

  return (
    <div className="space-y-4">
      <header>
        <p className="text-xs text-ink-muted">周期日历</p>
        <h1 className="mt-0.5 text-[24px] font-semibold tracking-wide text-ink">日历</h1>
      </header>

      {loading && !cal ? (
        <PageLoading text="正在翻开日历…" />
      ) : error && !cal ? (
        <div className="card p-6 text-center">
          <p className="text-[15px] text-ink-soft">{error}</p>
          <button
            type="button"
            className="btn-soft mt-4"
            onClick={() => {
              setLoading(true);
              void reload();
            }}
          >
            重新加载
          </button>
        </div>
      ) : cal ? (
        <>
          {/* 今日概览 */}
          <section className="card p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-ink-muted">今天</p>
                <div className="mt-1 flex items-center gap-2">
                  <PhaseBadge phase={cal.summary.todayPhase} />
                  <span className="text-[13px] text-ink-soft">
                    周期第 <b className="text-[15px] font-semibold text-ink">{cal.summary.todayCycleDay}</b> 天
                  </span>
                </div>
              </div>
              <button type="button" className="btn-soft shrink-0" onClick={openCorrect}>
                <SlidersHorizontal size={14} /> 修正预测
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-2xl bg-paper px-3.5 py-2.5 text-[13px] text-ink-soft">
              <span>
                预计下次经期 <b className="font-medium text-ink">{formatMD(cal.summary.nextPeriodStart)}</b>
              </span>
              <span>
                {cal.summary.daysUntilNextPeriod > 0 ? `还有 ${cal.summary.daysUntilNextPeriod} 天` : '就是今天'}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              平均周期 {cal.summary.cycleLength} 天,经期 {cal.summary.periodLength} 天。阶段为日历预测,仅作参考,以你的实际感受为准。
            </p>
          </section>

          {/* 月份切换 */}
          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              aria-label="上个月"
              onClick={() => shiftMonth(-1)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition hover:border-coral-200"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-[17px] font-semibold text-ink">{monthTitle(cursor.y, cursor.m)}</span>
              {(!isCurrentMonth || selected !== today) && (
                <button
                  type="button"
                  onClick={backToToday}
                  className="rounded-full bg-coral-50 px-2.5 py-0.5 text-[11px] font-medium text-coral-700"
                >
                  回到今天
                </button>
              )}
            </div>
            <button
              type="button"
              aria-label="下个月"
              onClick={() => shiftMonth(1)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition hover:border-coral-200"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {/* 月历 */}
          <section className="card p-3.5">
            <div className="grid grid-cols-7 text-center text-[11px] text-ink-muted">
              {WEEK_HEAD.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 justify-items-center gap-y-1">
              {grid.dates.map((d) => {
                const day = dayMap.get(d);
                const inMonth = parseDate(d).getMonth() + 1 === cursor.m;
                const isToday = d === today;
                const isSel = d === selected;
                const st = day ? PHASE_STYLE[day.phase] : null;
                const logged = day?.periodStatus === 'logged';
                const predicted = day?.periodStatus === 'predicted';

                const style: React.CSSProperties = {};
                if (inMonth && st && !logged) {
                  style.backgroundColor = predicted ? '#FDF1EC' : st.soft;
                  style.color = predicted ? '#A63E27' : '#22303C';
                }
                if (logged) {
                  style.backgroundColor = '#E2643F';
                  style.color = '#FFFFFF';
                }

                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelected(d)}
                    aria-label={`${formatMD(d)}${day ? `,${day.phaseLabel},周期第 ${day.cycleDay} 天` : ''}${logged ? ',已记录经期' : predicted ? ',预测经期' : ''}`}
                    aria-pressed={isSel}
                    className={`flex flex-col items-center gap-0.5 ${inMonth ? '' : 'opacity-40'}`}
                  >
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-full text-[14px] tabular-nums transition ${
                        logged ? 'font-semibold' : ''
                      } ${predicted ? 'border border-dashed border-coral-400' : ''} ${
                        isSel ? 'ring-2 ring-coral-500 ring-offset-1 ring-offset-white' : isToday ? 'ring-2 ring-ink ring-offset-1 ring-offset-white' : ''
                      }`}
                      style={style}
                    >
                      {parseDate(d).getDate()}
                    </span>
                    <span className="flex h-1.5 items-center gap-0.5">
                      {day?.symptomLogged && <i className="h-1.5 w-1.5 rounded-full bg-sage" />}
                      {day?.workoutLogged && <i className="h-1.5 w-1.5 rounded-full bg-slate" />}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line/70 px-1 pt-3 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-full bg-coral-500" /> 已记录经期
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-full border border-dashed border-coral-400 bg-coral-50" /> 预测经期
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2 w-2 rounded-full bg-sage" /> 状态记录
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2 w-2 rounded-full bg-slate" /> 训练打卡
              </span>
            </div>
          </section>

          {/* 选中日期详情 */}
          {selected && selDay && (
            <section className="card p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-semibold text-ink">
                  {formatMDW(selected)}
                  {selected === today && (
                    <span className="ml-2 rounded-full bg-coral-50 px-2 py-0.5 text-[11px] font-medium text-coral-700">
                      今天
                    </span>
                  )}
                </h3>
                <PhaseBadge phase={selDay.phase} size="sm" />
              </div>
              <p className="mt-1 text-[13px] text-ink-soft">
                周期第 {selDay.cycleDay} 天
                {selDay.periodStatus === 'predicted' && ' · 预测经期'}
              </p>

              {actionError && (
                <p role="alert" className="mt-3 rounded-2xl bg-coral-50 px-3.5 py-2.5 text-[13px] text-danger">
                  {actionError}
                </p>
              )}

              {/* 经期记录 */}
              <div className="mt-4 rounded-2xl bg-paper p-3.5">
                {selLog ? (
                  <>
                    <div className="flex items-center gap-2 text-[14px] font-medium text-ink">
                      <Droplet size={15} className="text-coral-500" />
                      经期记录:{formatMD(selLog.startDate)} – {selLog.endDate ? formatMD(selLog.endDate) : '尚未结束'}
                    </div>
                    <div className="mt-3">
                      <span className="mb-1.5 block text-xs text-ink-muted">流量</span>
                      <div className="flex gap-2">
                        {(['light', 'medium', 'heavy'] as const).map((f) => {
                          const on = selLog.flow === f;
                          return (
                            <button
                              key={f}
                              type="button"
                              aria-pressed={on}
                              disabled={busy !== null}
                              onClick={() => toggleFlow(f)}
                              className={`chip !px-3.5 !py-1.5 ${on ? 'chip-on' : ''}`}
                            >
                              {FLOW_LABELS[f]}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {canEndHere && (
                        <button type="button" className="btn-soft" disabled={busy !== null} onClick={endPeriodHere}>
                          {busy === 'end' && <Loader2 size={14} className="animate-spin" />}
                          经期到这天结束
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={deletePeriod}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium transition ${
                          confirmDeleteId === selLog.id
                            ? 'bg-danger text-white'
                            : 'border border-line bg-white text-ink-soft hover:text-danger'
                        }`}
                      >
                        <Trash2 size={14} />
                        {confirmDeleteId === selLog.id ? '再点一次,确认删除' : '删除记录'}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-[13px] leading-relaxed text-ink-soft">
                      {selectedIsFuture
                        ? '未来的日期暂时不能记录,等那天到来或者提前记录经期开始即可。'
                        : '这一天还没有经期记录。如果经期在这天开始,可以记一下。'}
                    </p>
                    {!selectedIsFuture && (
                      <button
                        type="button"
                        className="btn-soft mt-3"
                        disabled={busy !== null}
                        onClick={recordPeriodStart}
                      >
                        {busy === 'start' && <Loader2 size={14} className="animate-spin" />}
                        从这天开始记录经期
                      </button>
                    )}
                  </>
                )}
              </div>

              {/* 状态记录 */}
              <div className="mt-3 flex items-center justify-between rounded-2xl bg-paper px-3.5 py-3">
                <div>
                  <div className="text-[14px] font-medium text-ink">每日状态</div>
                  <div className="mt-0.5 text-xs text-ink-muted">
                    {selDay.symptomLogged ? '这一天已经记录过状态' : '精力、情绪、痛经与睡眠'}
                  </div>
                </div>
                <button type="button" className="btn-soft shrink-0" disabled={selectedIsFuture} onClick={openSymptomSheet}>
                  {selDay.symptomLogged ? '修改状态' : '记录状态'}
                </button>
              </div>
            </section>
          )}
        </>
      ) : null}

      {/* 补记状态抽屉 */}
      <Sheet
        open={symptomOpen}
        onClose={() => setSymptomOpen(false)}
        title={selected ? `${formatMDW(selected)} 的状态` : '每日状态'}
        subtitle="点选后立即保存,之后的阶段与洞察都会用上它。"
      >
        {selected && (
          <>
            <SymptomEditor
              key={selected}
              date={selected}
              value={sheetSymptom}
              disabled={selectedIsFuture}
              hint={selected === today ? '今天的状态' : '为过去的一天补记'}
              onSaved={(s) => {
                setSheetSymptom(s);
                void reload();
              }}
            />
            <button type="button" className="btn-primary mt-5 w-full" onClick={() => setSymptomOpen(false)}>
              完成
            </button>
          </>
        )}
      </Sheet>

      {/* 修正预测抽屉 */}
      <Sheet
        open={correctOpen}
        onClose={() => setCorrectOpen(false)}
        title="修正周期预测"
        subtitle="如果最近一次经期或平均周期和实际不符,可以在这里手动修正。"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="cLast" className="label">
              最近一次经期开始日
            </label>
            <input
              id="cLast"
              type="date"
              max={today}
              value={cLast}
              onChange={(e) => setCLast(e.target.value)}
              className="field"
            />
          </div>
          <div className="rounded-2xl border border-line bg-white px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-medium text-ink">平均周期天数</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="减少平均周期天数"
                  onClick={() => setCLen((v) => Math.max(21, v - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft"
                >
                  −
                </button>
                <span className="w-[54px] text-center text-[17px] font-semibold tabular-nums text-ink">
                  {cLen}
                  <span className="ml-0.5 text-[12px] font-normal text-ink-muted">天</span>
                </span>
                <button
                  type="button"
                  aria-label="增加平均周期天数"
                  onClick={() => setCLen((v) => Math.min(45, v + 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft"
                >
                  +
                </button>
              </div>
            </div>
          </div>
          <p className="rounded-2xl bg-paper px-3.5 py-2.5 text-xs leading-relaxed text-ink-muted">
            修正后会以这个日期作为最近一次经期;如果存在晚于它的经期记录,会一并清理,避免前后矛盾。
          </p>
          {cError && (
            <p role="alert" className="rounded-2xl bg-coral-50 px-3.5 py-2.5 text-[13px] text-danger">
              {cError}
            </p>
          )}
          <div className="flex gap-3">
            <button type="button" className="btn-ghost flex-1" onClick={() => setCorrectOpen(false)}>
              取消
            </button>
            <button type="button" className="btn-primary flex-1" disabled={busy !== null} onClick={submitCorrect}>
              {busy === 'correct' && <Loader2 size={16} className="animate-spin" />}
              保存修正
            </button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
