'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ChevronRight, Clock, Dumbbell, LayoutGrid, Loader2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { formatMD, formatMDW, parseDate, todayStr } from '@/lib/date';
import { intensityTone, rpeLabel } from '@/lib/labels';
import type { EnergyLevel, TodayRecommendation, WorkoutLog, WorkoutStats } from '@/lib/types';
import { PageLoading } from '@/components/Splash';
import { Sheet } from '@/components/Sheet';

const WEEKDAY_SHORT = ['日', '一', '二', '三', '四', '五', '六'];

export default function TrainPage() {
  const [rec, setRec] = useState<TodayRecommendation | null>(null);
  const [stats, setStats] = useState<WorkoutStats | null>(null);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [viewingLog, setViewingLog] = useState<WorkoutLog | null>(null);
  const [editForm, setEditForm] = useState({
    completed: true,
    durationMin: '',
    rpe: 5,
    energyAfter: null as EnergyLevel | null,
    notes: '',
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [r, s, w] = await Promise.all([
        api<TodayRecommendation>('/recommendations/today'),
        api<WorkoutStats>('/workouts/stats'),
        api<{ items: WorkoutLog[] }>('/workouts'),
      ]);
      setRec(r);
      setStats(s);
      setLogs(w.items);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '加载失败,请稍后重试');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openLog(log: WorkoutLog) {
    setViewingLog(log);
    setEditForm({
      completed: log.completed,
      durationMin: log.durationMin != null ? String(log.durationMin) : '',
      rpe: log.rpe ?? 5,
      energyAfter: log.energyAfter ?? null,
      notes: log.notes ?? '',
    });
    setEditError(null);
  }

  async function saveEdit() {
    if (!viewingLog) return;
    setEditSaving(true);
    setEditError(null);
    try {
      await api(`/workouts/${viewingLog.id}`, {
        method: 'PATCH',
        body: {
          completed: editForm.completed,
          durationMin: editForm.durationMin === '' ? undefined : Number(editForm.durationMin),
          rpe: editForm.rpe,
          energyAfter: editForm.energyAfter ?? undefined,
          notes: editForm.notes.trim() || undefined,
        },
      });
      setViewingLog(null);
      await load();
    } catch (e) {
      setEditError(e instanceof ApiError ? e.message : '保存失败,请重试');
    } finally {
      setEditSaving(false);
    }
  }

  if (loading) return <PageLoading text="正在整理你的训练节奏…" />;

  if (error || !stats) {
    return (
      <div className="card mt-10 p-6 text-center">
        <p className="text-[15px] text-ink-soft">{error ?? '加载失败'}</p>
        <button
          type="button"
          className="btn-soft mt-4"
          onClick={() => {
            setLoading(true);
            void load();
          }}
        >
          重新加载
        </button>
      </div>
    );
  }

  const tone = rec ? intensityTone(rec.effectiveIntensity) : null;
  const today = todayStr();

  return (
    <div className="space-y-4">
      <header>
        <p className="text-xs text-ink-muted">{formatMDW(today)}</p>
        <h1 className="mt-0.5 text-[24px] font-semibold tracking-wide text-ink">训练</h1>
      </header>

      {/* 今日训练 */}
      {rec && tone && (
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="section-title">{rec.workoutLog ? '今天的训练已打卡' : '今天练什么'}</h2>
            {rec.workoutLog?.completed ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-sage">
                <CheckCircle2 size={14} /> 已完成
              </span>
            ) : (
              <span
                className="rounded-full px-2.5 py-1 text-xs font-semibold"
                style={{ backgroundColor: tone.bg, color: tone.fg }}
              >
                {rec.effectiveIntensityLabel}
              </span>
            )}
          </div>
          <h3 className="mt-3 text-[19px] font-semibold text-ink">{rec.template.name}</h3>
          <p className="mt-0.5 text-[13px] text-ink-soft">{rec.template.focus}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-soft">
            <span className="inline-flex items-center gap-1">
              <Clock size={14} /> 约 {rec.durationMin} 分钟
            </span>
            <span>{rec.exercises.length} 个动作</span>
            {rec.workoutLog?.rpe ? <span>今日 RPE {rec.workoutLog.rpe}</span> : null}
          </div>
          {!rec.workoutLog && (
            <p className="mt-3 rounded-2xl bg-paper px-3.5 py-2.5 text-[13px] leading-relaxed text-ink-soft">
              {rec.reason}
            </p>
          )}
          <Link href="/train/session" className="btn-primary mt-4 w-full">
            {rec.workoutLog ? '查看或修改今天的打卡' : '开始今天的训练'}
          </Link>
        </section>
      )}

      {/* 节奏统计 */}
      <section className="card p-5">
        <h2 className="section-title">你的节奏</h2>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <StatCell label="连续打卡" value={`${stats.currentStreak}`} unit="天" />
          <StatCell label="本周完成" value={`${stats.thisWeekCompleted}`} unit="次" />
          <StatCell label="打卡完成率" value={`${stats.completionRate}`} unit="%" />
          <StatCell label="平均 RPE" value={stats.avgRpe != null ? `${stats.avgRpe}` : '—'} unit={stats.avgRpe != null ? '/ 10' : ''} />
        </div>

        <div className="mt-5">
          <div className="mb-2 text-xs text-ink-muted">最近 7 天</div>
          <div className="flex items-end justify-between gap-1.5">
            {stats.last7Days.map((d) => {
              const wd = WEEKDAY_SHORT[parseDate(d.date).getDay()];
              const isToday = d.date === today;
              return (
                <div key={d.date} className="flex flex-1 flex-col items-center gap-1.5">
                  <div
                    className={`flex h-9 w-full max-w-[38px] items-center justify-center rounded-xl text-[11px] font-medium transition ${
                      d.completed
                        ? 'bg-sage text-white'
                        : isToday
                          ? 'border border-dashed border-coral-300 bg-coral-50 text-coral-700'
                          : 'bg-paper-deep text-ink-muted'
                    }`}
                    title={`${formatMD(d.date)} ${d.completed ? '已打卡' : '未打卡'}`}
                  >
                    {d.completed ? <CheckCircle2 size={16} /> : isToday ? '今天' : ''}
                  </div>
                  <span className={`text-[11px] ${isToday ? 'font-semibold text-ink' : 'text-ink-muted'}`}>{wd}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 计划库入口 */}
      <Link href="/templates" className="card flex items-center gap-3 p-4 transition hover:border-coral-200">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-coral-50 text-coral-700">
          <LayoutGrid size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold text-ink">计划库</div>
          <p className="text-xs text-ink-muted">浏览全部训练计划,自己挑一个设为今天的计划</p>
        </div>
        <ChevronRight size={18} className="shrink-0 text-ink-muted" />
      </Link>

      {/* 动作库入口 */}
      <Link href="/library" className="card flex items-center gap-3 p-4 transition hover:border-coral-200">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-soft text-slate">
          <Dumbbell size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold text-ink">动作库</div>
          <p className="text-xs text-ink-muted">按部位、器械和周期阶段浏览每个动作的要领与注意事项</p>
        </div>
        <ChevronRight size={18} className="shrink-0 text-ink-muted" />
      </Link>

      {/* 最近打卡 */}
      <section className="card p-5">
        <h2 className="section-title">最近打卡</h2>
        {logs.length === 0 ? (
          <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">
            还没有打卡记录。完成今天的训练后,这里会出现第一条——它不需要很精确,却是「我的模式」的起点。
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-line/70">
            {logs.slice(0, 10).map((log) => (
              <li key={log.id}>
                <button
                  type="button"
                  onClick={() => openLog(log)}
                  className="flex w-full items-center gap-3 py-3 text-left transition hover:bg-paper/50"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      log.completed ? 'bg-sage-soft text-sage' : 'bg-paper-deep text-ink-muted'
                    }`}
                  >
                    {parseDate(log.date).getDate()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-medium text-ink">
                      {log.templateName ?? '训练打卡'}
                    </div>
                    <div className="mt-0.5 text-xs text-ink-muted">
                      {formatMD(log.date)}
                      {log.durationMin ? ` · ${log.durationMin} 分钟` : ''}
                      {log.completed ? '' : ' · 完成了一部分'}
                    </div>
                  </div>
                  {log.rpe != null && (
                    <span className="shrink-0 rounded-full bg-paper-deep px-2 py-0.5 text-[11px] font-medium text-ink-soft">
                      RPE {log.rpe}
                    </span>
                  )}
                  <ChevronRight size={16} className="shrink-0 text-ink-muted" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 训练详情 / 编辑 */}
      <Sheet
        open={!!viewingLog}
        onClose={() => setViewingLog(null)}
        title={viewingLog ? `${formatMD(viewingLog.date)} 的训练` : '训练详情'}
        subtitle={viewingLog?.templateName ?? undefined}
      >
        {viewingLog && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEditForm((f) => ({ ...f, completed: true }))}
                className={`chip justify-center !py-2.5 !text-[14px] ${editForm.completed ? 'chip-on' : ''}`}
              >
                完成了全部
              </button>
              <button
                type="button"
                onClick={() => setEditForm((f) => ({ ...f, completed: false }))}
                className={`chip justify-center !py-2.5 !text-[14px] ${!editForm.completed ? 'chip-on' : ''}`}
              >
                完成了一部分
              </button>
            </div>

            <div>
              <span className="label">
                训练时长 <span className="font-normal text-ink-muted">(分钟,选填)</span>
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={600}
                value={editForm.durationMin}
                placeholder="不填也行"
                onChange={(e) => setEditForm((f) => ({ ...f, durationMin: e.target.value }))}
                className="field"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="label !mb-0">主观用力感(RPE)</span>
                <span className="text-[13px] text-ink-soft">
                  <b className="text-[17px] font-semibold text-ink">{editForm.rpe}</b> / 10 · {rpeLabel(editForm.rpe)}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={editForm.rpe}
                onChange={(e) => setEditForm((f) => ({ ...f, rpe: Number(e.target.value) }))}
                aria-label="主观用力感"
                className="w-full accent-[var(--color-coral-600)]"
              />
            </div>

            <div>
              <span className="label">训练后精力</span>
              <div className="flex gap-2">
                {(
                  [
                    ['high', '不错'],
                    ['medium', '一般'],
                    ['low', '偏低'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setEditForm((f) => ({ ...f, energyAfter: f.energyAfter === val ? null : val }))}
                    className={`chip !px-4 !py-2 !text-[14px] ${editForm.energyAfter === val ? 'chip-on' : ''}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label" htmlFor="edit-notes">
                备注
              </label>
              <textarea
                id="edit-notes"
                rows={2}
                maxLength={500}
                value={editForm.notes}
                onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                className="field resize-none"
                placeholder="比如:后半段有点吃力…"
              />
            </div>

            {editError && (
              <p role="alert" className="rounded-2xl bg-coral-50 px-3.5 py-2.5 text-[13px] text-danger">
                {editError}
              </p>
            )}

            <button type="button" className="btn-primary w-full" onClick={saveEdit} disabled={editSaving}>
              {editSaving && <Loader2 size={17} className="animate-spin" />}
              保存修改
            </button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function StatCell({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="rounded-2xl bg-paper px-3.5 py-3">
      <div className="text-xs text-ink-muted">{label}</div>
      <div className="mt-1 text-[22px] font-semibold leading-none tabular-nums text-ink">
        {value}
        <span className="ml-1 text-[12px] font-normal text-ink-muted">{unit}</span>
      </div>
    </div>
  );
}
