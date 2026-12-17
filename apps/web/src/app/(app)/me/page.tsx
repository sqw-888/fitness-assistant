'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Download,
  Dumbbell,
  Loader2,
  LogOut,
  Pencil,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { formatDateTime, formatMD } from '@/lib/date';
import {
  CONDITION_LABELS,
  GOAL_LABELS,
  GOAL_ORDER,
  LEVEL_LABELS,
  LEVEL_ORDER,
  SETTING_LABELS,
  SETTING_ORDER,
} from '@/lib/labels';
import type { Profile } from '@/lib/types';
import { useAuth } from '@/components/AuthProvider';
import { Sheet } from '@/components/Sheet';
import { PageLoading } from '@/components/Splash';

export default function MePage() {
  const { user, profile, refresh, logout } = useAuth();
  const router = useRouter();

  const [editOpen, setEditOpen] = useState(false);
  const [eName, setEName] = useState('');
  const [eGoal, setEGoal] = useState('');
  const [eLevel, setELevel] = useState('');
  const [eSetting, setESetting] = useState('');
  const [eCycle, setECycle] = useState(28);
  const [ePeriod, setEPeriod] = useState(5);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [exportBusy, setExportBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (!profile) return <PageLoading text="正在读取你的资料…" />;

  const p: Profile = profile;

  function openEdit() {
    setEName(user?.displayName ?? '');
    setEGoal(p.goal);
    setELevel(p.fitnessLevel);
    setESetting(p.trainingSetting);
    setECycle(p.cycleLength);
    setEPeriod(p.periodLength);
    setEditError(null);
    setEditOpen(true);
  }

  async function submitEdit() {
    setEditSaving(true);
    setEditError(null);
    try {
      await api('/profile', {
        method: 'PATCH',
        body: {
          displayName: eName.trim(),
          goal: eGoal,
          fitnessLevel: eLevel,
          trainingSetting: eSetting,
          cycleLength: eCycle,
          periodLength: ePeriod,
        },
      });
      await refresh();
      setEditOpen(false);
    } catch (e) {
      setEditError(e instanceof ApiError ? e.message : '保存失败,请重试');
    } finally {
      setEditSaving(false);
    }
  }

  async function handleExport() {
    setExportBusy(true);
    setNotice(null);
    try {
      const data = await api<unknown>('/privacy/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `zhishen-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setNotice('已开始下载你的数据文件(JSON)');
    } catch (e) {
      setNotice(e instanceof ApiError ? e.message : '导出失败,请重试');
    } finally {
      setExportBusy(false);
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await api('/privacy/account', { method: 'DELETE' });
      logout();
      router.replace('/login');
    } catch (e) {
      setDeleteError(e instanceof ApiError ? e.message : '删除失败,请重试');
      setDeleting(false);
    }
  }

  function handleLogout() {
    logout();
    router.replace('/login');
  }

  return (
    <div className="space-y-4">
      <header>
        <p className="text-xs text-ink-muted">我的</p>
        <h1 className="mt-0.5 text-[24px] font-semibold tracking-wide text-ink">我的</h1>
      </header>

      {/* 画像 */}
      <section className="card p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-coral-100 text-[22px] font-semibold text-coral-700">
            {(user?.displayName || '知').slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[17px] font-semibold text-ink">{user?.displayName || '未设置昵称'}</div>
            <div className="mt-0.5 truncate text-xs text-ink-muted">{user?.email ?? user?.phone}</div>
          </div>
          <button type="button" className="btn-soft shrink-0" onClick={openEdit}>
            <Pencil size={13} /> 编辑
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-coral-50 px-2.5 py-1 text-xs font-medium text-coral-700">
            {GOAL_LABELS[p.goal] ?? p.goal}
          </span>
          <span className="rounded-full bg-slate-soft px-2.5 py-1 text-xs font-medium text-slate">
            {LEVEL_LABELS[p.fitnessLevel] ?? p.fitnessLevel}
          </span>
          <span className="rounded-full bg-sage-soft px-2.5 py-1 text-xs font-medium text-sage">
            {SETTING_LABELS[p.trainingSetting] ?? p.trainingSetting}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-paper px-3 py-3 text-center">
          <div>
            <div className="text-[16px] font-semibold tabular-nums text-ink">{p.cycleLength} 天</div>
            <div className="text-[11px] text-ink-muted">平均周期</div>
          </div>
          <div>
            <div className="text-[16px] font-semibold tabular-nums text-ink">{p.periodLength} 天</div>
            <div className="text-[11px] text-ink-muted">经期天数</div>
          </div>
          <div>
            <div className="text-[16px] font-semibold tabular-nums text-ink">{formatMD(p.lastPeriodStart)}</div>
            <div className="text-[11px] text-ink-muted">最近经期</div>
          </div>
        </div>

        {p.healthConditions.length > 0 && (
          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            留意事项:{p.healthConditions.map((c) => CONDITION_LABELS[c] ?? c).join('、')}
            (仅用于让建议更贴合你,不构成诊断)
          </p>
        )}
      </section>

      {/* 菜单 */}
      <section className="card overflow-hidden">
        <ul className="divide-y divide-line/70">
          <li>
            <Link href="/library" className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-paper">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-soft text-slate">
                <Dumbbell size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-medium text-ink">动作库</div>
                <div className="text-xs text-ink-muted">动作要领与注意事项</div>
              </div>
              <ChevronRight size={17} className="shrink-0 text-ink-muted" />
            </Link>
          </li>
          <li>
            <Link href="/about" className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-paper">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-coral-50 text-coral-700">
                <BookOpen size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-medium text-ink">科学说明与免责声明</div>
                <div className="text-xs text-ink-muted">观察式引擎的依据与边界</div>
              </div>
              <ChevronRight size={17} className="shrink-0 text-ink-muted" />
            </Link>
          </li>
          <li>
            <button
              type="button"
              onClick={handleExport}
              disabled={exportBusy}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-paper disabled:opacity-60"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sage-soft text-sage">
                {exportBusy ? <Loader2 size={17} className="animate-spin" /> : <Download size={17} />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-medium text-ink">导出我的数据</div>
                <div className="text-xs text-ink-muted">下载包含全部个人记录的 JSON 文件</div>
              </div>
              <ChevronRight size={17} className="shrink-0 text-ink-muted" />
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-paper"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-paper-deep text-ink-soft">
                <LogOut size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-medium text-ink">退出登录</div>
              </div>
            </button>
          </li>
        </ul>
      </section>
      {notice && <p className="px-1 text-xs text-ink-muted">{notice}</p>}

      {/* 隐私 */}
      <section className="card p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck size={18} className="text-sage" />
          <h2 className="text-[15px] font-semibold text-ink">你的数据</h2>
        </div>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
          经期与症状记录属于敏感个人信息。它们只用于生成你的周期预测、训练建议与个人洞察,加密存储,永不出售、不向任何第三方共享。
        </p>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
          你可以随时导出全部数据,或彻底删除账户及所有关联记录——删除后无法恢复。
        </p>
        {user?.consentAt && (
          <p className="mt-3 text-[11px] text-ink-muted">
            已同意《隐私政策与健康数据授权》v{user.consentVersion ?? '1.0'} · {formatDateTime(user.consentAt)}
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            setDeleteText('');
            setDeleteError(null);
            setDeleteOpen(true);
          }}
          className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-danger"
        >
          <Trash2 size={14} /> 删除账户与全部数据
        </button>
      </section>

      <p className="pb-2 text-center text-[11px] leading-relaxed text-ink-muted">
        知身提供一般性健身与生活方式信息,不构成医疗建议、诊断或治疗。
      </p>

      {/* 编辑画像 */}
      <Sheet open={editOpen} onClose={() => setEditOpen(false)} title="编辑画像" subtitle="改动只影响之后的建议。">
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="eName">
              昵称
            </label>
            <input id="eName" className="field" maxLength={30} value={eName} onChange={(e) => setEName(e.target.value)} />
          </div>

          <ChipGroup label="训练目标" options={GOAL_ORDER.map((g) => [g, GOAL_LABELS[g]])} value={eGoal} onChange={setEGoal} />
          <ChipGroup label="训练水平" options={LEVEL_ORDER.map((l) => [l, LEVEL_LABELS[l]])} value={eLevel} onChange={setELevel} />
          <ChipGroup label="训练场景" options={SETTING_ORDER.map((s) => [s, SETTING_LABELS[s]])} value={eSetting} onChange={setESetting} />

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line bg-white px-3.5 py-3">
              <div className="text-xs text-ink-muted">平均周期天数</div>
              <div className="mt-1.5 flex items-center justify-between">
                <button
                  type="button"
                  aria-label="减少平均周期天数"
                  onClick={() => setECycle((v) => Math.max(21, v - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-soft"
                >
                  −
                </button>
                <span className="text-[16px] font-semibold tabular-nums text-ink">{eCycle}</span>
                <button
                  type="button"
                  aria-label="增加平均周期天数"
                  onClick={() => setECycle((v) => Math.min(45, v + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-soft"
                >
                  +
                </button>
              </div>
            </div>
            <div className="rounded-2xl border border-line bg-white px-3.5 py-3">
              <div className="text-xs text-ink-muted">经期天数</div>
              <div className="mt-1.5 flex items-center justify-between">
                <button
                  type="button"
                  aria-label="减少经期天数"
                  onClick={() => setEPeriod((v) => Math.max(2, v - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-soft"
                >
                  −
                </button>
                <span className="text-[16px] font-semibold tabular-nums text-ink">{ePeriod}</span>
                <button
                  type="button"
                  aria-label="增加经期天数"
                  onClick={() => setEPeriod((v) => Math.min(10, v + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-soft"
                >
                  +
                </button>
              </div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-ink-muted">
            最近一次经期开始日,可以在「日历 → 修正预测」里调整。
          </p>

          {editError && (
            <p role="alert" className="rounded-2xl bg-coral-50 px-3.5 py-2.5 text-[13px] text-danger">
              {editError}
            </p>
          )}
          <button type="button" className="btn-primary w-full" onClick={submitEdit} disabled={editSaving}>
            {editSaving && <Loader2 size={17} className="animate-spin" />}
            保存修改
          </button>
        </div>
      </Sheet>

      {/* 删除账户 */}
      <Sheet open={deleteOpen} onClose={() => setDeleteOpen(false)} title="删除账户" subtitle="这一步不可撤销。">
        <div className="space-y-4">
          <p className="text-[14px] leading-relaxed text-ink-soft">
            删除后,你的经期记录、每日状态、训练打卡、每日推荐与洞察将被
            <span className="font-medium text-ink">永久删除</span>,无法恢复。如果只是想换个账号,可以直接退出登录。
          </p>
          <div>
            <label htmlFor="deleteConfirm" className="label">
              请输入「删除」以确认
            </label>
            <input
              id="deleteConfirm"
              className="field"
              placeholder="删除"
              autoComplete="off"
              value={deleteText}
              onChange={(e) => setDeleteText(e.target.value)}
            />
          </div>
          {deleteError && (
            <p role="alert" className="rounded-2xl bg-coral-50 px-3.5 py-2.5 text-[13px] text-danger">
              {deleteError}
            </p>
          )}
          <div className="flex gap-3">
            <button type="button" className="btn-ghost flex-1" onClick={() => setDeleteOpen(false)}>
              取消
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={deleteText.trim() !== '删除' || deleting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-danger px-5 py-3 text-[15px] font-semibold text-white transition active:scale-[0.98] disabled:opacity-40"
            >
              {deleting && <Loader2 size={16} className="animate-spin" />}
              永久删除账户
            </button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}

function ChipGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<[string, string]>;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <button
            key={v}
            type="button"
            aria-pressed={value === v}
            onClick={() => onChange(v)}
            className={`chip !px-3.5 !py-1.5 ${value === v ? 'chip-on' : ''}`}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}
