'use client';

import { Check, ChevronDown, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { SYMPTOM_TAGS } from '@/lib/labels';
import type { EnergyLevel, MoodLevel, Symptom } from '@/lib/types';

interface Draft {
  energy: EnergyLevel | null;
  mood: MoodLevel | null;
  painLevel: number | null;
  sleepQuality: number | null;
  symptoms: string[];
}

interface Props {
  date: string;
  value: Symptom | null;
  onSaved: (s: Symptom) => void;
  disabled?: boolean;
  hint?: string;
}

type RowKey = 'energy' | 'mood' | 'painLevel' | 'sleepQuality';

const ROWS: Array<{ key: RowKey; label: string; options: Array<[string | number, string]> }> = [
  { key: 'energy', label: '精力', options: [['high', '不错'], ['medium', '一般'], ['low', '偏低']] },
  { key: 'mood', label: '情绪', options: [['good', '不错'], ['okay', '一般'], ['low', '偏低']] },
  { key: 'painLevel', label: '痛经', options: [[0, '无'], [1, '轻微'], [2, '中度'], [3, '重度']] },
  { key: 'sleepQuality', label: '睡眠', options: [[3, '良好'], [2, '一般'], [1, '较差']] },
];

/**
 * 每日状态点选:每点一下立即保存(PUT /symptoms/:date),
 * 父组件通过 key={date} 切换日期时重置内部状态。
 */
export function SymptomEditor({ date, value, onSaved, disabled, hint }: Props) {
  const [draft, setDraft] = useState<Draft>(() => ({
    energy: value?.energy ?? null,
    mood: value?.mood ?? null,
    painLevel: value?.painLevel ?? null,
    sleepQuality: value?.sleepQuality ?? null,
    symptoms: value?.symptoms ?? [],
  }));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTags, setShowTags] = useState((value?.symptoms?.length ?? 0) > 0);

  async function persist(next: Draft) {
    if (disabled) return;
    setDraft(next);
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await api<{ item: Symptom }>(`/symptoms/${date}`, { method: 'PUT', body: next });
      onSaved(res.item);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '保存失败,请重试');
    } finally {
      setSaving(false);
    }
  }

  function toggleValue(key: RowKey, v: string | number) {
    if (disabled) return;
    const current = draft[key];
    const nextValue = current === v ? null : v;
    void persist({ ...draft, [key]: nextValue } as Draft);
  }

  function toggleTag(tag: string) {
    if (disabled) return;
    const has = draft.symptoms.includes(tag);
    void persist({ ...draft, symptoms: has ? draft.symptoms.filter((t) => t !== tag) : [...draft.symptoms, tag] });
  }

  return (
    <div className="space-y-3">
      {ROWS.map((row) => (
        <div key={row.key} className="flex items-start gap-2">
          <span className="w-9 shrink-0 pt-1.5 text-[13px] text-ink-soft">{row.label}</span>
          <div className="flex flex-1 flex-wrap gap-1.5">
            {row.options.map(([val, label]) => {
              const on = draft[row.key] === val;
              return (
                <button
                  key={String(val)}
                  type="button"
                  disabled={disabled}
                  aria-pressed={on}
                  onClick={() => toggleValue(row.key, val)}
                  className={`chip !px-3 !py-1 ${on ? 'chip-on' : ''}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div className="pt-0.5">
        <button
          type="button"
          onClick={() => setShowTags((s) => !s)}
          className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-soft"
        >
          更多症状标签
          {draft.symptoms.length > 0 && (
            <span className="rounded-full bg-coral-50 px-1.5 text-[11px] font-semibold text-coral-700">
              {draft.symptoms.length}
            </span>
          )}
          <ChevronDown size={15} className={`transition ${showTags ? 'rotate-180' : ''}`} />
        </button>
        {showTags && (
          <div className="mt-2 flex flex-wrap gap-1.5 animate-fade">
            {SYMPTOM_TAGS.map((tag) => {
              const on = draft.symptoms.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  disabled={disabled}
                  aria-pressed={on}
                  onClick={() => toggleTag(tag)}
                  className={`chip !px-3 !py-1 text-xs ${on ? '!border-slate !bg-slate !text-white' : ''}`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex min-h-5 items-center justify-between text-xs">
        <span className="text-ink-muted">{hint}</span>
        <span className="flex items-center gap-1 text-ink-muted" aria-live="polite">
          {saving && (
            <>
              <Loader2 size={13} className="animate-spin" /> 正在保存
            </>
          )}
          {!saving && saved && (
            <span className="flex items-center gap-1 text-sage">
              <Check size={13} /> 已记录
            </span>
          )}
          {!saving && error && <span className="text-danger">{error}</span>}
        </span>
      </div>
    </div>
  );
}
