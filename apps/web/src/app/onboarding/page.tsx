'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Check, Loader2, Minus, Plus } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import { Brand } from '@/components/Brand';
import { Splash } from '@/components/Splash';
import { todayStr } from '@/lib/date';
import {
  GOAL_DESC,
  GOAL_LABELS,
  GOAL_ORDER,
  HEALTH_CONDITIONS,
  LEVEL_DESC,
  LEVEL_LABELS,
  LEVEL_ORDER,
  SETTING_DESC,
  SETTING_LABELS,
  SETTING_ORDER,
} from '@/lib/labels';

const TOTAL_STEPS = 5;

function Stepper({
  label,
  value,
  onChange,
  min,
  max,
  unit,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  unit: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-white px-4 py-3.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[15px] font-medium text-ink">{label}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={`减少${label}`}
            disabled={value <= min}
            onClick={() => onChange(Math.max(min, value - 1))}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition hover:border-coral-200 active:scale-95 disabled:opacity-35"
          >
            <Minus size={16} />
          </button>
          <span className="w-[74px] text-center text-[17px] font-semibold tabular-nums text-ink">
            {value}
            <span className="ml-0.5 text-[12px] font-normal text-ink-muted">{unit}</span>
          </span>
          <button
            type="button"
            aria-label={`增加${label}`}
            disabled={value >= max}
            onClick={() => onChange(Math.min(max, value + 1))}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition hover:border-coral-200 active:scale-95 disabled:opacity-35"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      {hint && <p className="mt-2 text-xs leading-relaxed text-ink-muted">{hint}</p>}
    </div>
  );
}

export default function OnboardingPage() {
  const { ready, user, onboardingCompleted, refresh } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [cycleLength, setCycleLength] = useState(28);
  const [periodLength, setPeriodLength] = useState(5);
  const [lastPeriodStart, setLastPeriodStart] = useState('');
  const [goal, setGoal] = useState('');
  const [fitnessLevel, setFitnessLevel] = useState('');
  const [trainingSetting, setTrainingSetting] = useState('');
  const [conditions, setConditions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!lastPeriodStart) setLastPeriodStart(todayStr());
  }, [lastPeriodStart]);

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace('/login');
    else if (onboardingCompleted) router.replace('/agent');
  }, [ready, user, onboardingCompleted, router]);

  if (!ready || !user) return <Splash />;

  function toggleCondition(value: string) {
    setConditions((c) => (c.includes(value) ? c.filter((x) => x !== value) : [...c, value]));
  }

  function next() {
    setError(null);
    if (step === 0) {
      if (!lastPeriodStart) {
        setError('请选择最近一次经期的开始日期');
        return;
      }
      if (lastPeriodStart > todayStr()) {
        setError('最近一次经期开始日不能晚于今天');
        return;
      }
    }
    if (step === 1 && !goal) {
      setError('先选一个最接近的目标,之后可以随时改');
      return;
    }
    if (step === 2 && !fitnessLevel) {
      setError('先选一个最接近的训练水平');
      return;
    }
    if (step === 3 && !trainingSetting) {
      setError('先选一个最常用的训练场景');
      return;
    }
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
      return;
    }
    void submit();
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      await api('/profile/onboarding', {
        method: 'PUT',
        body: {
          cycleLength,
          periodLength,
          lastPeriodStart,
          goal,
          fitnessLevel,
          trainingSetting,
          healthConditions: conditions,
        },
      });
      await refresh();
      router.replace('/agent');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '保存失败,请稍后重试');
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-dvh bg-paper">
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-5 pb-8 pt-6">
        <div className="flex items-center justify-between">
          <Brand size="sm" />
          <span className="text-xs text-ink-muted">
            第 {step + 1} 步,共 {TOTAL_STEPS} 步
          </span>
        </div>

        <div className="mt-5 flex gap-1.5" aria-hidden="true">
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition ${i <= step ? 'bg-coral-500' : 'bg-paper-deep'}`}
            />
          ))}
        </div>

        <div key={step} className="mt-8 flex-1 animate-rise">
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-[24px] font-semibold leading-snug text-ink">先认识一下你的周期</h1>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
                  这几个数字用来推算你今天大致处在周期的哪个阶段。它只是基于日历的预测,作为背景参考,不是检测结果。
                </p>
              </div>
              <Stepper
                label="平均周期天数"
                value={cycleLength}
                onChange={setCycleLength}
                min={21}
                max={45}
                unit="天"
                hint="大多数人在 21–35 天之间。不确定的话,先保留 28。"
              />
              <Stepper
                label="经期天数"
                value={periodLength}
                onChange={setPeriodLength}
                min={2}
                max={10}
                unit="天"
              />
              <div className="rounded-2xl border border-line bg-white px-4 py-3.5">
                <label htmlFor="lastPeriodStart" className="text-[15px] font-medium text-ink">
                  最近一次经期开始日
                </label>
                <input
                  id="lastPeriodStart"
                  type="date"
                  max={todayStr()}
                  value={lastPeriodStart}
                  onChange={(e) => setLastPeriodStart(e.target.value)}
                  className="field mt-2.5"
                />
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">从最近一次经期的第一天算起。</p>
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h1 className="text-[24px] font-semibold leading-snug text-ink">你最想让知身帮你达成什么?</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">选一个最接近的。之后随时可以在「我的」里修改。</p>
              <div className="mt-5 grid grid-cols-2 gap-3" role="radiogroup" aria-label="训练目标">
                {GOAL_ORDER.map((g) => {
                  const on = goal === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setGoal(g)}
                      className={`rounded-2xl border p-4 text-left transition active:scale-[0.98] ${
                        on ? 'border-coral-500 bg-coral-50' : 'border-line bg-white hover:border-coral-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[15px] font-semibold text-ink">{GOAL_LABELS[g]}</span>
                        {on && <Check size={16} className="text-coral-600" />}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{GOAL_DESC[g]}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h1 className="text-[24px] font-semibold leading-snug text-ink">你的训练经验更接近哪一档?</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
                没有对错。建议的动作难度、组数和强度会跟着你的选择调整。
              </p>
              <div className="mt-5 space-y-3" role="radiogroup" aria-label="训练水平">
                {LEVEL_ORDER.map((lv) => {
                  const on = fitnessLevel === lv;
                  return (
                    <button
                      key={lv}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setFitnessLevel(lv)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition active:scale-[0.99] ${
                        on ? 'border-coral-500 bg-coral-50' : 'border-line bg-white hover:border-coral-200'
                      }`}
                    >
                      <div>
                        <div className="text-[15px] font-semibold text-ink">{LEVEL_LABELS[lv]}</div>
                        <p className="mt-1 text-xs leading-relaxed text-ink-muted">{LEVEL_DESC[lv]}</p>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          on ? 'border-coral-500 bg-coral-500 text-white' : 'border-line'
                        }`}
                      >
                        {on && <Check size={13} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h1 className="text-[24px] font-semibold leading-snug text-ink">你平时主要在哪里练?</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">我们会只安排你手边有的器械能完成的动作。</p>
              <div className="mt-5 space-y-3" role="radiogroup" aria-label="训练场景">
                {SETTING_ORDER.map((st) => {
                  const on = trainingSetting === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setTrainingSetting(st)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition active:scale-[0.99] ${
                        on ? 'border-coral-500 bg-coral-50' : 'border-line bg-white hover:border-coral-200'
                      }`}
                    >
                      <div>
                        <div className="text-[15px] font-semibold text-ink">{SETTING_LABELS[st]}</div>
                        <p className="mt-1 text-xs leading-relaxed text-ink-muted">{SETTING_DESC[st]}</p>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          on ? 'border-coral-500 bg-coral-500 text-white' : 'border-line'
                        }`}
                      >
                        {on && <Check size={13} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h1 className="text-[24px] font-semibold leading-snug text-ink">有没有需要我多留意的?</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
                选填。这些信息只用来让建议更贴合你,不用于诊断,也不构成医疗建议。
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {HEALTH_CONDITIONS.map((c) => {
                  const on = conditions.includes(c.value);
                  return (
                    <button
                      key={c.value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleCondition(c.value)}
                      className={`chip !px-4 !py-2 !text-[14px] ${on ? 'chip-on' : ''}`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
              <div className="mt-6 rounded-2xl border border-line bg-white p-4 text-[13px] leading-relaxed text-ink-soft">
                <div className="mb-1.5 font-semibold text-ink">接下来你会用到</div>
                <ul className="space-y-1">
                  <li>· 今天的周期阶段,以及一句观察式的小提示</li>
                  <li>· 点选今天的状态(精力、痛经、睡眠等),建议会据此自动调整</li>
                  <li>· 每次训练后打卡;记录两三个周期后,解锁「只属于你的模式」</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="mb-3 mt-4 rounded-2xl bg-coral-50 px-3.5 py-2.5 text-[13px] text-danger">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          {step > 0 && (
            <button type="button" className="btn-ghost flex-1" onClick={() => setStep((s) => s - 1)} disabled={submitting}>
              上一步
            </button>
          )}
          <button type="button" className="btn-primary flex-[1.6]" onClick={next} disabled={submitting}>
            {submitting && <Loader2 size={17} className="animate-spin" />}
            {step === TOTAL_STEPS - 1 ? '完成,开始使用' : '下一步'}
          </button>
        </div>
      </div>
    </div>
  );
}
