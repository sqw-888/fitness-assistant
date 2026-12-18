'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, PlayCircle, Search } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import {
  CATEGORY_LABELS,
  EQUIPMENT_LABELS,
  intensityTone,
  INTENSITY_LABELS,
  MUSCLE_LABELS,
  MUSCLE_ORDER,
  PHASE_LABELS,
  PHASE_ORDER,
} from '@/lib/labels';
import type { ExerciseItem } from '@/lib/types';
import { ExerciseImage } from '@/components/ExerciseImage';
import { PageLoading } from '@/components/Splash';
import { PhaseBadge } from '@/components/PhaseBadge';
import { tutorialUrl } from '@/lib/tutorial';

const SETTING_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: '全部' },
  { value: 'home_none', label: '在家 · 无器械' },
  { value: 'home_small', label: '在家 · 小器械' },
  { value: 'gym', label: '健身房' },
];

export default function LibraryPage() {
  const [items, setItems] = useState<ExerciseItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [setting, setSetting] = useState('');
  const [muscle, setMuscle] = useState('');
  const [phase, setPhase] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const handle = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      const qs = new URLSearchParams();
      if (setting) qs.set('setting', setting);
      if (muscle) qs.set('muscleGroup', muscle);
      if (phase) qs.set('phase', phase);
      if (search.trim()) qs.set('search', search.trim());
      try {
        const res = await api<{ items: ExerciseItem[]; total: number }>(`/exercises?${qs.toString()}`);
        if (alive) {
          setItems(res.items);
          setTotal(res.total);
        }
      } catch (e) {
        if (alive) setError(e instanceof ApiError ? e.message : '加载失败,请稍后重试');
      } finally {
        if (alive) setLoading(false);
      }
    }, 220);
    return () => {
      alive = false;
      window.clearTimeout(handle);
    };
  }, [setting, muscle, phase, search]);

  const hasFilter = !!(setting || muscle || phase || search.trim());

  return (
    <div className="space-y-4">
      <header>
        <p className="text-xs text-ink-muted">动作库</p>
        <h1 className="mt-0.5 text-[24px] font-semibold tracking-wide text-ink">动作库</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
          按场景、部位和周期阶段看看每个动作的要领与注意事项。内容为种子初稿,将随专业审核持续更新。
        </p>
      </header>

      <div className="relative">
        <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜索动作名称或要领"
          aria-label="搜索动作"
          className="field !pl-10"
        />
      </div>

      <div className="space-y-2">
        <FilterRow
          label="场景"
          options={SETTING_OPTIONS}
          value={setting}
          onChange={(v) => {
            setSetting(v);
          }}
        />
        <FilterRow
          label="部位"
          options={[{ value: '', label: '全部' }, ...MUSCLE_ORDER.map((m) => ({ value: m, label: MUSCLE_LABELS[m] ?? m }))]}
          value={muscle}
          onChange={setMuscle}
        />
        <FilterRow
          label="阶段"
          options={[{ value: '', label: '全部' }, ...PHASE_ORDER.map((p) => ({ value: p, label: PHASE_LABELS[p] }))]}
          value={phase}
          onChange={setPhase}
        />
      </div>

      <div className="flex items-center justify-between px-1 text-xs text-ink-muted">
        <span>
          共 {total} 个动作{loading ? ' · 正在更新' : ''}
        </span>
        {hasFilter && (
          <button
            type="button"
            className="font-medium text-coral-700"
            onClick={() => {
              setSetting('');
              setMuscle('');
              setPhase('');
              setSearch('');
            }}
          >
            清空筛选
          </button>
        )}
      </div>

      {loading && items.length === 0 ? (
        <PageLoading text="正在查找动作…" />
      ) : error ? (
        <div className="card p-6 text-center text-[14px] text-ink-soft">{error}</div>
      ) : items.length === 0 ? (
        <div className="card p-6 text-center">
          <p className="text-[14px] text-ink-soft">没有找到符合条件的动作。</p>
          <button
            type="button"
            className="btn-soft mt-3"
            onClick={() => {
              setSetting('');
              setMuscle('');
              setPhase('');
              setSearch('');
            }}
          >
            清空筛选
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((ex) => {
            const tone = intensityTone(ex.intensity);
            const open = expanded === ex.id;
            return (
              <li key={ex.id} className="card overflow-hidden">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setExpanded(open ? null : ex.id)}
                  className="flex w-full items-start gap-3 p-4 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-semibold text-ink">{ex.name}</span>
                      <span className="rounded-full bg-paper-deep px-2 py-0.5 text-[11px] text-ink-soft">
                        {EQUIPMENT_LABELS[ex.equipment] ?? ex.equipment}
                      </span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                        style={{ backgroundColor: tone.bg, color: tone.fg }}
                      >
                        {INTENSITY_LABELS[ex.intensity] ?? ex.intensity}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                      <span>
                        {MUSCLE_LABELS[ex.muscleGroup] ?? ex.muscleGroup}
                        {CATEGORY_LABELS[ex.category] ? ` · ${CATEGORY_LABELS[ex.category]}` : ''}
                      </span>
                      <span aria-label={`难度 ${ex.difficulty} / 3`}>
                        {'●'.repeat(ex.difficulty)}
                        <span className="opacity-40">{'●'.repeat(3 - ex.difficulty)}</span>
                      </span>
                      {ex.isTimed && <span>计时动作</span>}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {PHASE_ORDER.filter((p) => ex.phaseSuitability.includes(p)).map((p) => (
                        <PhaseBadge key={p} phase={p} size="sm" />
                      ))}
                    </div>
                  </div>
                  <ChevronDown
                    size={18}
                    className={`mt-1 shrink-0 text-ink-muted transition ${open ? 'rotate-180' : ''}`}
                  />
                </button>
                {open && (
                  <div className="animate-fade border-t border-line/70 px-4 pb-4 pt-3">
                    <ExerciseImage mediaUrl={ex.mediaUrl} name={ex.name} className="mb-3 aspect-[3/4] w-full" />
                    <a
                      href={tutorialUrl(ex.name, ex.videoUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-coral-50 px-3.5 py-2 text-[13px] font-medium text-coral-700 transition hover:bg-coral-100"
                    >
                      <PlayCircle size={15} /> 看视频教程
                    </a>
                    <p className="text-[13px] leading-relaxed text-ink-soft">
                      <span className="font-medium text-ink">动作要领:</span>
                      {ex.instructions}
                    </p>
                    {ex.cautions && (
                      <p className="mt-2 rounded-xl bg-amber-soft px-3 py-2 text-xs leading-relaxed text-amber-ink">
                        注意:{ex.cautions}
                      </p>
                    )}
                  </div>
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
