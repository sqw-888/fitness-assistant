'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Check, ChevronDown, Clock, Loader2, Plus } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import {
  EQUIPMENT_LABELS,
  GOAL_LABELS,
  GOAL_ORDER,
  INTENSITY_LABELS,
  intensityTone,
  LEVEL_LABELS,
  LEVEL_ORDER,
  PHASE_LABELS,
  PHASE_ORDER,
  SETTING_LABELS,
  SETTING_ORDER,
} from '@/lib/labels';
import type { TemplateItem } from '@/lib/types';
import { PageLoading } from '@/components/Splash';
import { PhaseBadge } from '@/components/PhaseBadge';

export default function TemplatesPage() {
  const [items, setItems] = useState<TemplateItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [goal, setGoal] = useState('');
  const [level, setLevel] = useState('');
  const [setting, setSetting] = useState('');
  const [phase, setPhase] = useState('');

  const [expanded, setExpanded] = useState<string | null>(null);
  const [selecting, setSelecting] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const qs = new URLSearchParams();
    if (goal) qs.set('goal', goal);
    if (level) qs.set('level', level);
    if (setting) qs.set('setting', setting);
    if (phase) qs.set('phase', phase);
    try {
      const res = await api<{ items: TemplateItem[]; total: number }>(`/templates?${qs.toString()}`);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '加载失败,请稍后重试');
    } finally {
      setLoading(false);
    }
  }, [goal, level, setting, phase]);

  useEffect(() => {
    void load();
  }, [load]);

  async function select(id: string) {
    setSelecting(id);
    setNotice(null);
    setSelected(null);
    try {
      await api('/recommendations/select-template', { method: 'POST', body: { templateId: id } });
      setSelected(id);
      setNotice('已设为今天的计划');
    } catch (e) {
      setNotice(e instanceof ApiError ? e.message : '设置失败,请重试');
    } finally {
      setSelecting(null);
    }
  }

  const hasFilter = !!(goal || level || setting || phase);

  return (
    <div className="space-y-4">
      <header>
        <p className="text-xs text-ink-muted">训练计划</p>
        <h1 className="mt-0.5 text-[24px] font-semibold tracking-wide text-ink">计划库</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
          引擎会按你的周期自动推荐,这里也可以自己挑一个设为今天的计划。
        </p>
      </header>

      <div className="space-y-2">
        <FilterRow label="目标" options={[{ value: '', label: '全部' }, ...GOAL_ORDER.map((g) => ({ value: g, label: GOAL_LABELS[g] }))]} value={goal} onChange={setGoal} />
        <FilterRow label="水平" options={[{ value: '', label: '全部' }, ...LEVEL_ORDER.map((l) => ({ value: l, label: LEVEL_LABELS[l] }))]} value={level} onChange={setLevel} />
        <FilterRow label="场景" options={[{ value: '', label: '全部' }, ...SETTING_ORDER.map((s) => ({ value: s, label: SETTING_LABELS[s] }))]} value={setting} onChange={setSetting} />
        <FilterRow label="阶段" options={[{ value: '', label: '全部' }, ...PHASE_ORDER.map((p) => ({ value: p, label: PHASE_LABELS[p] }))]} value={phase} onChange={setPhase} />
      </div>

      <div className="flex items-center justify-between px-1 text-xs text-ink-muted">
        <span>
          共 {total} 个计划{loading ? ' · 正在更新' : ''}
        </span>
        {hasFilter && (
          <button
            type="button"
            className="font-medium text-coral-700"
            onClick={() => {
              setGoal('');
              setLevel('');
              setSetting('');
              setPhase('');
            }}
          >
            清空筛选
          </button>
        )}
      </div>

      {notice && (
        <p className="rounded-2xl bg-sage-soft px-3.5 py-2.5 text-[13px] text-sage">
          {notice}
          {selected && (
            <Link href="/today" className="ml-2 font-medium underline underline-offset-2">
              去今日查看
            </Link>
          )}
        </p>
      )}

      {loading && items.length === 0 ? (
        <PageLoading text="正在加载计划…" />
      ) : error ? (
        <div className="card p-6 text-center text-[14px] text-ink-soft">{error}</div>
      ) : items.length === 0 ? (
        <div className="card p-6 text-center text-[14px] text-ink-soft">没有符合条件的计划。</div>
      ) : (
        <ul className="space-y-3">
          {items.map((t) => {
            const tone = intensityTone(t.intensity);
            const open = expanded === t.id;
            const isSelected = selected === t.id;
            return (
              <li key={t.id} className={`card overflow-hidden ${isSelected ? 'border-sage/50' : ''}`}>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-ink">{t.name}</span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                          style={{ backgroundColor: tone.bg, color: tone.fg }}
                        >
                          {t.intensityLabel}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                        <span>{t.focus}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} /> {t.durationMin} 分钟
                        </span>
                        <span>{t.exercises.length} 个动作</span>
                      </div>
                    </div>
                    <PhaseBadge phase={t.phase} size="sm" />
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={selecting === t.id}
                      onClick={() => select(t.id)}
                      className="btn-primary flex-1 !py-2.5 !text-[14px]"
                    >
                      {selecting === t.id ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : isSelected ? (
                        <Check size={15} />
                      ) : (
                        <Plus size={15} />
                      )}
                      {isSelected ? '已是今天的计划' : '设为今天的计划'}
                    </button>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setExpanded(open ? null : t.id)}
                      className="btn-ghost !px-3 !py-2.5 !text-[13px]"
                    >
                      <ChevronDown size={16} className={`transition ${open ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                </div>

                {open && (
                  <ul className="animate-fade divide-y divide-line/60 border-t border-line/70 px-4 py-2">
                    {t.exercises.map((e) => (
                      <li key={e.id} className="flex items-center gap-2.5 py-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-coral-50 text-[10px] font-semibold text-coral-700">
                          {e.order}
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="text-[13px] font-medium text-ink">{e.name}</span>
                          <span className="ml-2 text-[11px] text-ink-muted">
                            {e.sets ?? 1} 组 × {e.reps ?? `${e.durationSec ?? 30} 秒`}
                          </span>
                        </div>
                        <span className="shrink-0 text-[11px] text-ink-muted">
                          {EQUIPMENT_LABELS[e.equipment] ?? e.equipment}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function FilterRow({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-8 shrink-0 text-xs text-ink-muted">{label}</span>
      <div className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto py-0.5">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button
              key={o.value || 'all'}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.value)}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition ${
                on ? 'border-coral-500 bg-coral-500 text-white' : 'border-line bg-white text-ink-soft'
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
