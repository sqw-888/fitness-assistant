'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  HeartPulse,
  Minus,
  PenLine,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  TriangleAlert,
  Waves,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { formatMD, formatMDW, todayStr } from '@/lib/date';
import {
  EQUIPMENT_LABELS,
  INTENSITY_LABELS,
  intensityTone,
  MUSCLE_LABELS,
  PHASE_STYLE,
} from '@/lib/labels';
import type { CycleToday, Reason, Symptom, TodayRecommendation } from '@/lib/types';
import { PageLoading } from '@/components/Splash';
import { PhaseBadge } from '@/components/PhaseBadge';
import { RhythmRibbon } from '@/components/RhythmRibbon';
import { SymptomEditor } from '@/components/SymptomEditor';

const REASON_ICON: Record<Reason['source'], typeof PenLine> = {
  symptom: HeartPulse,
  default: PenLine,
  phase: Waves,
  user: SlidersHorizontal,
};

export default function TodayPage() {
  const [cycle, setCycle] = useState<CycleToday | null>(null);
  const [rec, setRec] = useState<TodayRecommendation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adjusting, setAdjusting] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [c, r] = await Promise.all([
        api<CycleToday>('/cycles/today'),
        api<TodayRecommendation>('/recommendations/today'),
      ]);
      setCycle(c);
      setRec(r);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '加载失败,请稍后重试');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSymptomSaved(s: Symptom) {
    setCycle((c) => (c ? { ...c, symptomLogged: true, symptom: s } : c));
    try {
      const r = await api<TodayRecommendation>('/recommendations/today');
      setRec(r);
    } catch {
      /* 下一次刷新会补齐 */
    }
  }

  async function adjust(action: 'up' | 'down' | 'reset') {
    if (!rec) return;
    setAdjusting(action);
    setNotice(null);
    try {
      const r = await api<TodayRecommendation>('/recommendations/today/override', {
        method: 'POST',
        body: { action },
      });
      setRec(r);
      if (action === 'reset') setNotice('已恢复为按你当前状态给出的建议');
    } catch (e) {
      setNotice(e instanceof ApiError ? e.message : '调整失败,请重试');
    } finally {
      setAdjusting(null);
    }
  }

  if (loading) return <PageLoading text="正在读今天的节律…" />;

  if (error || !cycle || !rec) {
    return (
      <div className="card mt-10 p-6 text-center">
        <p className="text-[15px] text-ink-soft">{error ?? '暂时没有拿到今天的数据'}</p>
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

  const tone = intensityTone(rec.effectiveIntensity);
  const phaseStyle = PHASE_STYLE[cycle.phase];
  const dateKey = cycle.date || todayStr();

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs text-ink-muted">{formatMDW(dateKey)}</p>
          <h1 className="mt-0.5 text-[24px] font-semibold tracking-wide text-ink">今天</h1>
        </div>
        <Link
          href="/calendar"
          aria-label="打开周期日历"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition hover:border-coral-200 hover:text-ink"
        >
          <CalendarDays size={18} />
        </Link>
      </header>

      {/* 周期阶段 · 节律波带 */}
      <section className="card overflow-hidden p-5">
        <div className="flex items-center justify-between gap-2">
          <PhaseBadge phase={cycle.phase} />
          <span className="text-xs text-ink-soft">
            周期第 <span className="text-[15px] font-semibold text-ink">{cycle.cycleDay}</span> 天
          </span>
        </div>
        <h2 className="mt-3 text-[28px] font-semibold leading-tight tracking-wide" style={{ color: phaseStyle.strong }}>
          {cycle.phaseLabel}
        </h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">{cycle.hint}</p>
        <div className="mt-2">
          <RhythmRibbon
            cycleLength={cycle.cycleLength}
            periodLength={cycle.periodLength}
            cycleDay={cycle.cycleDay}
            phase={cycle.phase}
          />
        </div>
        <div className="mt-1 flex items-center justify-between text-xs text-ink-muted">
          <span>预计下次经期 {formatMD(cycle.nextPeriodStart)}</span>
          <span>{cycle.daysUntilNextPeriod > 0 ? `还有 ${cycle.daysUntilNextPeriod} 天` : '就是今天'}</span>
        </div>
        {cycle.needsPeriodUpdate && (
          <Link
            href="/calendar"
            className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-soft px-3.5 py-2.5 text-[13px] leading-relaxed text-amber-ink"
          >
            <TriangleAlert size={16} className="mt-0.5 shrink-0" />
            <span>预测的经期已经过去,但还没有新的记录。去日历记录或修正一下,建议会更贴合你。</span>
          </Link>
        )}
      </section>

      {/* 今日状态点选 */}
      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="section-title">今天的状态</h3>
          <span className="text-xs text-ink-muted">点一下就好</span>
        </div>
        <SymptomEditor
          key={dateKey}
          date={dateKey}
          value={cycle.symptom}
          onSaved={handleSymptomSaved}
          hint="记完会即时调整下面的建议"
        />
      </section>

      {/* 今日建议 */}
      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h3 className="section-title">今天的建议</h3>
          <span
            className="rounded-full px-2.5 py-1 text-xs font-semibold"
            style={{ backgroundColor: tone.bg, color: tone.fg }}
          >
            {rec.effectiveIntensityLabel}
          </span>
        </div>

        {rec.workoutLog?.completed && (
          <div className="mt-3 flex items-center justify-between rounded-2xl bg-sage-soft px-3.5 py-2.5 text-[13px] text-sage">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={15} />
              今天已完成训练{rec.workoutLog.rpe ? `,RPE ${rec.workoutLog.rpe}` : ''}
            </span>
            <Link href="/train/session" className="font-medium underline underline-offset-2">
              修改打卡
            </Link>
          </div>
        )}

        <h4 className="mt-3 text-[19px] font-semibold text-ink">{rec.template.name}</h4>
        <p className="mt-0.5 text-[13px] text-ink-soft">{rec.template.focus}</p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-soft">
          <span className="inline-flex items-center gap-1">
            <Clock size={14} /> 约 {rec.durationMin} 分钟
          </span>
          <span>{rec.exercises.length} 个动作</span>
          <span>
            模板强度 {INTENSITY_LABELS[rec.baseIntensity] ?? '—'}
          </span>
        </div>

        {rec.intensityDelta !== 0 && (
          <p className="mt-2 text-[13px] text-ink-soft">
            已在模板基础上
            {rec.intensityDelta < 0 ? `下调 ${-rec.intensityDelta} 档` : `上调 ${rec.intensityDelta} 档`}
            <span className="text-ink-muted">
              ({rec.overridden ? '你手动调整' : '按你今天的记录自动调整'})
            </span>
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-soft"
            onClick={() => adjust('down')}
            disabled={!rec.canAdjust.down || adjusting !== null}
          >
            <Minus size={14} /> 降一档
          </button>
          <button
            type="button"
            className="btn-soft"
            onClick={() => adjust('up')}
            disabled={!rec.canAdjust.up || adjusting !== null}
          >
            <Plus size={14} /> 升一档
          </button>
          {rec.overridden && (
            <button
              type="button"
              className="btn-ghost !px-4 !py-2 !text-[13px]"
              onClick={() => adjust('reset')}
              disabled={adjusting !== null}
            >
              <RotateCcw size={13} /> 恢复建议
            </button>
          )}
        </div>
        {notice && <p className="mt-2 text-xs text-ink-muted">{notice}</p>}

        <ul className="mt-4 space-y-2.5 rounded-2xl bg-paper px-3.5 py-3.5">
          {rec.reasons.map((r, i) => {
            const Icon = REASON_ICON[r.source] ?? PenLine;
            const emphasize = r.source === 'symptom' || r.source === 'user';
            return (
              <li
                key={i}
                className={`flex gap-2.5 text-[13px] leading-relaxed ${emphasize ? 'text-ink' : 'text-ink-soft'}`}
              >
                <Icon size={15} className="mt-0.5 shrink-0 text-coral-500" />
                <span>{r.text}</span>
              </li>
            );
          })}
        </ul>

        <ol className="mt-3 divide-y divide-line/70">
          {rec.exercises.map((ex) => (
            <li key={ex.id} className="flex items-start gap-3 py-2.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-coral-50 text-[11px] font-semibold text-coral-700">
                {ex.order}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-medium text-ink">{ex.name}</span>
                  {ex.adjusted && (
                    <span className="rounded-full bg-sage-soft px-1.5 py-0.5 text-[10px] font-medium text-sage">
                      已调整
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-xs text-ink-muted">
                  {ex.sets ?? 1} 组 × {ex.reps ?? `${ex.durationSec ?? 30} 秒`}
                  {' · '}
                  {MUSCLE_LABELS[ex.muscleGroup] ?? ex.muscleGroup}
                  {' · '}
                  {EQUIPMENT_LABELS[ex.equipment] ?? ex.equipment}
                </div>
              </div>
            </li>
          ))}
        </ol>

        <Link href="/train/session" className="btn-primary mt-4 w-full">
          {rec.workoutLog ? '查看今天的训练与打卡' : '开始今天的训练'}
        </Link>

        <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">{rec.disclaimer}</p>
      </section>
    </div>
  );
}
