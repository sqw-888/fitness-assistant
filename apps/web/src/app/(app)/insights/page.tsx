'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { formatMD } from '@/lib/date';
import { CONFIDENCE_LABELS, PHASE_STYLE } from '@/lib/labels';
import type { InsightResponse, WorkoutStats } from '@/lib/types';
import { PageLoading } from '@/components/Splash';
import { PhaseBadge } from '@/components/PhaseBadge';

export default function InsightsPage() {
  const [ins, setIns] = useState<InsightResponse | null>(null);
  const [stats, setStats] = useState<WorkoutStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [i, s] = await Promise.all([
        api<InsightResponse>('/insights'),
        api<WorkoutStats>('/workouts/stats'),
      ]);
      setIns(i);
      setStats(s);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '加载失败,请稍后重试');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <PageLoading text="正在回看你的记录…" />;

  if (error || !ins) {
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

  const p = ins.progress;

  return (
    <div className="space-y-4">
      <header>
        <p className="text-xs text-ink-muted">洞察</p>
        <h1 className="mt-0.5 text-[24px] font-semibold tracking-wide text-ink">我的模式</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">只属于你的数据规律,不是规则。</p>
      </header>

      {!ins.ready ? (
        <>
          <section className="card p-5">
            <h2 className="text-[16px] font-semibold text-ink">数据还差一点点</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">{ins.message}</p>

            <div className="mt-5 space-y-4">
              <ProgressRow
                label="经期记录"
                value={p.cyclesAnalyzed}
                max={p.requiredCycles}
                unit="次"
                hint={`记录 ${p.requiredCycles} 次经期后解锁`}
              />
              <ProgressRow
                label="训练打卡"
                value={p.workoutLogs}
                max={p.requiredWorkouts}
                unit="次"
                hint={`需要 ${p.requiredWorkouts} 次`}
              />
              <div>
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-ink-soft">每日状态记录</span>
                  <span className="font-medium tabular-nums text-ink">{p.symptomLogs} 条</span>
                </div>
                <p className="mt-1 text-xs text-ink-muted">状态记录越多,能发现的规律越具体。</p>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <Link href="/today" className="btn-primary flex-1">
                去记录今天的状态
              </Link>
              <Link href="/train/session" className="btn-ghost flex-1">
                去训练
              </Link>
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="card p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-ink-muted">
                最近 {p.cyclesAnalyzed} 个周期 · {p.symptomLogs} 条状态 · {p.workoutLogs} 次打卡
              </span>
              <span className="shrink-0 rounded-full bg-slate-soft px-2.5 py-1 text-[11px] font-medium text-slate">
                可信度 {CONFIDENCE_LABELS[ins.confidence] ?? '—'}
              </span>
            </div>
            <p className="mt-2 text-[15px] font-medium leading-relaxed text-ink">{ins.message}</p>
            {ins.range?.start && ins.range?.end && (
              <p className="mt-1 text-xs text-ink-muted">
                数据范围:{formatMD(ins.range.start)} – {formatMD(ins.range.end)}
              </p>
            )}
          </section>

          {ins.findings.length > 0 ? (
            <ul className="space-y-3">
              {ins.findings.map((f) => (
                <li
                  key={f.id}
                  className="card border-l-4 p-4"
                  style={{ borderLeftColor: f.phase ? PHASE_STYLE[f.phase].mid : '#2E4A62' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {f.phase ? (
                      <PhaseBadge phase={f.phase} size="sm" />
                    ) : (
                      <span className="text-[11px] text-ink-muted">整体观察</span>
                    )}
                    <span className="text-[11px] text-ink-muted">
                      基于 {f.dataPoints} 条记录 · 可信度{CONFIDENCE_LABELS[f.confidence] ?? '—'}
                    </span>
                  </div>
                  <p className="mt-2.5 text-[14px] leading-relaxed text-ink">{f.text}</p>
                </li>
              ))}
            </ul>
          ) : (
            <section className="card p-5">
              <p className="text-[14px] leading-relaxed text-ink-soft">{ins.message}</p>
            </section>
          )}

          <p className="rounded-2xl bg-paper-deep/70 px-4 py-3 text-xs leading-relaxed text-ink-soft">
            {ins.disclaimer}
          </p>
        </>
      )}

      {stats && (
        <section className="card p-5">
          <h2 className="section-title">记录概况</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Cell label="连续打卡" value={`${stats.currentStreak}`} unit="天" />
            <Cell label="最长连续" value={`${stats.longestStreak}`} unit="天" />
            <Cell label="打卡完成率" value={`${stats.completionRate}`} unit="%" />
            <Cell
              label="平均 RPE"
              value={stats.avgRpe != null ? `${stats.avgRpe}` : '—'}
              unit={stats.avgRpe != null ? '/ 10' : ''}
            />
            <Cell
              label="平均时长"
              value={stats.avgDurationMin != null ? `${stats.avgDurationMin}` : '—'}
              unit={stats.avgDurationMin != null ? '分钟' : ''}
            />
            <Cell label="累计训练" value={`${stats.totalMinutes}`} unit="分钟" />
          </div>
        </section>
      )}
    </div>
  );
}

function ProgressRow({
  label,
  value,
  max,
  unit,
  hint,
}: {
  label: string;
  value: number;
  max: number;
  unit: string;
  hint: string;
}) {
  const pct = Math.min(100, Math.round((value / Math.max(1, max)) * 100));
  return (
    <div>
      <div className="flex items-center justify-between text-[13px]">
        <span className="text-ink-soft">{label}</span>
        <span className="font-medium tabular-nums text-ink">
          {value} / {max} {unit}
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper-deep">
        <div className="h-full rounded-full bg-coral-500 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-xs text-ink-muted">{hint}</p>
    </div>
  );
}

function Cell({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="rounded-2xl bg-paper px-3.5 py-3">
      <div className="text-xs text-ink-muted">{label}</div>
      <div className="mt-1 text-[20px] font-semibold leading-none tabular-nums text-ink">
        {value}
        <span className="ml-1 text-[12px] font-normal text-ink-muted">{unit}</span>
      </div>
    </div>
  );
}
