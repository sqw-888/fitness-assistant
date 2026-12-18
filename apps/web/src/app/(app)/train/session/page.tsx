'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Check, CheckCircle2, ChevronLeft, Loader2, Minus, Pause, Play, PlayCircle, Plus, Timer } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { EQUIPMENT_LABELS, intensityTone, rpeLabel } from '@/lib/labels';
import { tutorialUrl } from '@/lib/tutorial';
import type { EnergyLevel, TodayRecommendation, WorkoutLog } from '@/lib/types';
import { PageLoading } from '@/components/Splash';
import { PhaseBadge } from '@/components/PhaseBadge';

interface TimerState {
  total: number;
  remaining: number;
  running: boolean;
}

interface FormState {
  completed: boolean;
  durationMin: number;
  rpe: number;
  energyAfter: EnergyLevel | null;
  notes: string;
}

function mmss(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const REST_PRESETS = [30, 45, 60, 90];

export default function SessionPage() {
  const [rec, setRec] = useState<TodayRecommendation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [done, setDone] = useState<Record<string, boolean>>({});
  const [weights, setWeights] = useState<Record<string, { weight: string; reps: string }>>({});
  const [form, setForm] = useState<FormState>({
    completed: true,
    durationMin: 20,
    rpe: 5,
    energyAfter: null,
    notes: '',
  });
  const [timer, setTimer] = useState<TimerState | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedLog, setSavedLog] = useState<WorkoutLog | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await api<TodayRecommendation>('/recommendations/today');
        if (!alive) return;
        setRec(r);
        if (r.workoutLog) {
          const log = r.workoutLog;
          setForm({
            completed: log.completed,
            durationMin: log.durationMin ?? r.durationMin,
            rpe: log.rpe ?? 5,
            energyAfter: log.energyAfter ?? null,
            notes: log.notes ?? '',
          });
          const d: Record<string, boolean> = {};
          r.exercises.forEach((ex) => {
            d[ex.id] = log.completed;
          });
          const w: Record<string, { weight: string; reps: string }> = {};
          if (Array.isArray(log.setsReps)) {
            for (const raw of log.setsReps as Array<Record<string, unknown>>) {
              const ex = r.exercises.find((e) => e.name === raw.exercise);
              if (!ex) continue;
              w[ex.id] = {
                weight: raw.weightKg != null ? String(raw.weightKg) : '',
                reps: raw.reps != null ? String(raw.reps) : '',
              };
              if (typeof raw.completed === 'boolean') d[ex.id] = raw.completed;
            }
          }
          setDone(d);
          setWeights(w);
        } else {
          setForm((f) => ({ ...f, durationMin: r.durationMin }));
        }
      } catch (e) {
        if (alive) setError(e instanceof ApiError ? e.message : '加载失败,请稍后重试');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!timer?.running) return;
    const id = window.setInterval(() => {
      setTimer((t) => {
        if (!t || !t.running) return t;
        if (t.remaining <= 1) {
          try {
            navigator.vibrate?.(300);
          } catch {
            /* ignore */
          }
          return { ...t, remaining: 0, running: false };
        }
        return { ...t, remaining: t.remaining - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer?.running]);

  const doneCount = useMemo(
    () => (rec ? rec.exercises.filter((e) => done[e.id]).length : 0),
    [rec, done],
  );

  function startTimer(seconds: number) {
    setTimer({ total: seconds, remaining: seconds, running: true });
  }

  async function save() {
    if (!rec) return;
    setSaving(true);
    setSaveError(null);
    try {
      const setsReps = rec.exercises
        .map((ex) => {
          const w = weights[ex.id] ?? { weight: '', reps: '' };
          const weight = w.weight.trim() === '' ? undefined : Number(w.weight);
          const reps = w.reps.trim() === '' ? undefined : Number(w.reps);
          const item: Record<string, unknown> = { exercise: ex.name, completed: !!done[ex.id] };
          if (weight != null && !Number.isNaN(weight)) item.weightKg = weight;
          if (reps != null && !Number.isNaN(reps)) item.reps = reps;
          return item;
        })
        .filter((x) => x.weightKg != null || x.reps != null || x.completed);

      const res = await api<{ item: WorkoutLog }>('/workouts', {
        method: 'POST',
        body: {
          date: rec.date,
          completed: form.completed,
          durationMin: form.durationMin,
          rpe: form.rpe,
          energyAfter: form.energyAfter ?? undefined,
          notes: form.notes.trim() || undefined,
          setsReps,
        },
      });
      setSavedLog(res.item);
    } catch (e) {
      setSaveError(e instanceof ApiError ? e.message : '保存失败,请重试');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <PageLoading text="正在准备今天的训练…" />;

  if (error || !rec) {
    return (
      <div className="card mt-10 p-6 text-center">
        <p className="text-[15px] text-ink-soft">{error ?? '暂时没有拿到今天的训练'}</p>
        <Link href="/today" className="btn-soft mt-4">
          返回今日
        </Link>
      </div>
    );
  }

  const tone = intensityTone(rec.effectiveIntensity);
  const allCount = rec.exercises.length;
  const allDone = doneCount === allCount && allCount > 0;

  return (
    <div className="space-y-4">
      <div>
        <Link href="/today" className="inline-flex items-center gap-0.5 text-[13px] text-ink-soft">
          <ChevronLeft size={16} /> 返回今日
        </Link>
        <div className="mt-2 flex items-start justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-semibold leading-snug text-ink">{rec.template.name}</h1>
            <p className="mt-0.5 text-[13px] text-ink-soft">{rec.template.focus}</p>
          </div>
          <PhaseBadge phase={rec.phase} />
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
          <span className="rounded-full px-2.5 py-1 font-semibold" style={{ backgroundColor: tone.bg, color: tone.fg }}>
            {rec.effectiveIntensityLabel}
          </span>
          <span>约 {rec.durationMin} 分钟</span>
          <span className="text-ink-muted">
            已完成 {doneCount} / {allCount}
          </span>
        </div>
        {rec.intensityDelta !== 0 && (
          <p className="mt-2 rounded-2xl bg-paper px-3.5 py-2.5 text-[12px] leading-relaxed text-ink-soft">
            {rec.reason}
          </p>
        )}
      </div>

      {/* 休息计时 */}
      <section className="rounded-2xl border border-line bg-white px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[13px] font-medium text-ink-soft">
            <Timer size={15} /> 休息计时
          </span>
          <div className="flex gap-1.5">
            {REST_PRESETS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => startTimer(s)}
                className="rounded-full border border-line px-2.5 py-1 text-xs text-ink-soft transition hover:border-coral-300 hover:text-ink"
              >
                {s} 秒
              </button>
            ))}
          </div>
        </div>
      </section>

      {timer && (
        <div className="card sticky top-2 z-20 flex items-center justify-between gap-3 !rounded-2xl px-4 py-3">
          <div>
            <div className="text-xs text-ink-muted">
              {timer.remaining === 0 ? '时间到,可以开始下一组了' : timer.running ? '计时中' : '已暂停'}
            </div>
            <div
              className={`text-[26px] font-semibold leading-tight tabular-nums ${
                timer.remaining === 0 ? 'animate-pulse-soft text-coral-600' : 'text-ink'
              }`}
            >
              {mmss(timer.remaining)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn-soft"
              disabled={timer.remaining === 0}
              onClick={() => setTimer((t) => (t ? { ...t, running: !t.running } : t))}
            >
              {timer.running ? <Pause size={14} /> : <Play size={14} />}
              {timer.running ? '暂停' : '继续'}
            </button>
            <button type="button" className="btn-ghost !px-4 !py-2 !text-[13px]" onClick={() => setTimer(null)}>
              结束
            </button>
          </div>
        </div>
      )}

      {/* 动作列表 */}
      <ul className="space-y-3">
        {rec.exercises.map((ex) => {
          const checked = !!done[ex.id];
          const w = weights[ex.id] ?? { weight: '', reps: '' };
          return (
            <li key={ex.id} className={`card p-4 transition ${checked ? 'border-sage/40 bg-sage-soft/35' : ''}`}>
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  aria-pressed={checked}
                  aria-label={`${checked ? '取消完成' : '标记完成'}:${ex.name}`}
                  onClick={() => setDone((d) => ({ ...d, [ex.id]: !d[ex.id] }))}
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition ${
                    checked
                      ? 'border-sage bg-sage text-white'
                      : 'border-line bg-white text-transparent hover:border-coral-300'
                  }`}
                >
                  <Check size={15} strokeWidth={3} />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={`text-[15px] font-semibold ${checked ? 'text-ink-soft' : 'text-ink'}`}>
                      {ex.order}. {ex.name}
                    </span>
                    {ex.note && (
                      <span className="rounded-full bg-paper-deep px-2 py-0.5 text-[10px] font-medium text-ink-soft">
                        {ex.note}
                      </span>
                    )}
                    {ex.adjusted && (
                      <span className="rounded-full bg-sage-soft px-1.5 py-0.5 text-[10px] font-medium text-sage">
                        已调整
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-soft">
                    <span className="font-medium text-ink">
                      {ex.sets ?? 1} 组 × {ex.reps ?? `${ex.durationSec ?? 30} 秒`}
                    </span>
                    {ex.restSec != null && <span className="text-ink-muted">组间休息 {ex.restSec} 秒</span>}
                    <span className="text-ink-muted">{EQUIPMENT_LABELS[ex.equipment] ?? ex.equipment}</span>
                    <a
                      href={tutorialUrl(ex.name, ex.videoUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-coral-700"
                    >
                      <PlayCircle size={13} /> 看视频教程
                    </a>
                  </div>

                  <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">{ex.instructions}</p>
                  {ex.cautions && (
                    <p className="mt-2 rounded-xl bg-amber-soft px-3 py-2 text-xs leading-relaxed text-amber-ink">
                      注意:{ex.cautions}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {ex.isTimed && (
                      <button
                        type="button"
                        className="btn-soft !px-3 !py-1.5 !text-xs"
                        onClick={() => startTimer(ex.durationSec ?? 30)}
                      >
                        <Timer size={13} /> 计时 {ex.durationSec ?? 30} 秒
                      </button>
                    )}
                    {ex.category === 'strength' && (
                      <>
                        <input
                          aria-label={`${ex.name} 重量(公斤)`}
                          inputMode="decimal"
                          placeholder="重量 kg"
                          value={w.weight}
                          onChange={(e) =>
                            setWeights((prev) => ({ ...prev, [ex.id]: { ...w, weight: e.target.value } }))
                          }
                          className="w-[88px] rounded-xl border border-line bg-white px-2.5 py-1.5 text-xs text-ink outline-none focus:border-coral-300"
                        />
                        <input
                          aria-label={`${ex.name} 次数`}
                          inputMode="numeric"
                          placeholder="次数"
                          value={w.reps}
                          onChange={(e) =>
                            setWeights((prev) => ({ ...prev, [ex.id]: { ...w, reps: e.target.value } }))
                          }
                          className="w-[68px] rounded-xl border border-line bg-white px-2.5 py-1.5 text-xs text-ink outline-none focus:border-coral-300"
                        />
                        <span className="text-[11px] text-ink-muted">选填</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {/* 打卡 */}
      <section className="card p-5">
        {savedLog ? (
          <div className="py-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sage-soft text-sage">
              <CheckCircle2 size={26} />
            </div>
            <h3 className="mt-3 text-[17px] font-semibold text-ink">已记录今天的训练</h3>
            <p className="mt-1 text-[13px] text-ink-soft">
              RPE {savedLog.rpe ?? '—'} · {savedLog.completed ? '全部完成' : '完成了一部分'}
              {savedLog.durationMin ? ` · ${savedLog.durationMin} 分钟` : ''}
            </p>
            <div className="mt-5 flex gap-3">
              <Link href="/today" className="btn-ghost flex-1">
                回到今日
              </Link>
              <Link href="/insights" className="btn-primary flex-1">
                看看我的模式
              </Link>
            </div>
            <button
              type="button"
              className="mt-3 text-xs text-ink-muted underline underline-offset-2"
              onClick={() => setSavedLog(null)}
            >
              继续修改
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h2 className="section-title">训练打卡</h2>
              {allDone && <span className="text-xs text-sage">全部动作已完成</span>}
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <span className="label">完成情况</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={form.completed}
                    onClick={() => setForm((f) => ({ ...f, completed: true }))}
                    className={`chip justify-center !py-2.5 !text-[14px] ${form.completed ? 'chip-on' : ''}`}
                  >
                    完成了全部
                  </button>
                  <button
                    type="button"
                    aria-pressed={!form.completed}
                    onClick={() => setForm((f) => ({ ...f, completed: false }))}
                    className={`chip justify-center !py-2.5 !text-[14px] ${!form.completed ? 'chip-on' : ''}`}
                  >
                    完成了一部分
                  </button>
                </div>
              </div>

              <div>
                <span className="label">训练时长</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="减少时长"
                    onClick={() => setForm((f) => ({ ...f, durationMin: Math.max(1, f.durationMin - 5) }))}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft active:scale-95"
                  >
                    <Minus size={16} />
                  </button>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={600}
                      value={form.durationMin}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          durationMin: Math.max(1, Math.min(600, Math.round(Number(e.target.value) || 1))),
                        }))
                      }
                      aria-label="训练时长(分钟)"
                      className="w-[80px] rounded-xl border border-line bg-white px-2.5 py-2 text-center text-[17px] font-semibold tabular-nums text-ink outline-none focus:border-coral-400"
                    />
                    <span className="text-[12px] text-ink-muted">分钟</span>
                  </div>
                  <button
                    type="button"
                    aria-label="增加时长"
                    onClick={() => setForm((f) => ({ ...f, durationMin: Math.min(300, f.durationMin + 5) }))}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft active:scale-95"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="label !mb-0">主观用力感(RPE)</span>
                  <span className="text-[13px] text-ink-soft">
                    <b className="text-[17px] font-semibold text-ink">{form.rpe}</b> / 10 · {rpeLabel(form.rpe)}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={form.rpe}
                  onChange={(e) => setForm((f) => ({ ...f, rpe: Number(e.target.value) }))}
                  aria-label="主观用力感 1 到 10"
                  className="w-full accent-[var(--color-coral-600)]"
                />
                <div className="mt-1 flex justify-between text-[11px] text-ink-muted">
                  <span>1 很轻松</span>
                  <span>5 适中</span>
                  <span>10 接近极限</span>
                </div>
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
                      aria-pressed={form.energyAfter === val}
                      onClick={() => setForm((f) => ({ ...f, energyAfter: f.energyAfter === val ? null : val }))}
                      className={`chip !px-4 !py-2 !text-[14px] ${form.energyAfter === val ? 'chip-on' : ''}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label" htmlFor="notes">
                  备注 <span className="font-normal text-ink-muted">(选填)</span>
                </label>
                <textarea
                  id="notes"
                  rows={2}
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="比如:后半段有点吃力;某个动作膝盖不太舒服…"
                  className="field resize-none"
                />
              </div>

              {saveError && (
                <p role="alert" className="rounded-2xl bg-coral-50 px-3.5 py-2.5 text-[13px] text-danger">
                  {saveError}
                </p>
              )}

              <button type="button" className="btn-primary w-full" onClick={save} disabled={saving}>
                {saving && <Loader2 size={17} className="animate-spin" />}
                保存打卡
              </button>
              <p className="text-center text-[11px] leading-relaxed text-ink-muted">
                记录不需要很精确,它们只用来给你自己的建议和「我的模式」。
              </p>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
