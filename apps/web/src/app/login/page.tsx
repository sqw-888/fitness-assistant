'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import { Brand } from '@/components/Brand';
import { RhythmRibbon } from '@/components/RhythmRibbon';
import { Sheet } from '@/components/Sheet';
import { Splash } from '@/components/Splash';
import type { AuthResponse } from '@/lib/types';

export default function LoginPage() {
  const { ready, user, setSession } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [consent, setConsent] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ready && user) router.replace('/');
  }, [ready, user, router]);

  if (ready && user) return <Splash />;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const id = identifier.trim();
    if (!id || !password) {
      setError('请填写邮箱或手机号,以及密码');
      return;
    }
    if (mode === 'register') {
      if (!consent) {
        setError('请先阅读并同意隐私政策与健康数据授权');
        return;
      }
      if (id.includes('@')) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)) {
          setError('邮箱格式看起来不太对,请检查一下');
          return;
        }
      } else if (!/^1[3-9]\d{9}$/.test(id)) {
        setError('请输入有效的邮箱,或 11 位手机号');
        return;
      }
      if (password.length < 8) {
        setError('密码至少需要 8 位');
        return;
      }
    }

    setLoading(true);
    try {
      let res: AuthResponse;
      if (mode === 'register') {
        const body: Record<string, unknown> = { password, consent: true, consentVersion: '1.0' };
        if (id.includes('@')) body.email = id;
        else body.phone = id;
        if (displayName.trim()) body.displayName = displayName.trim();
        res = await api<AuthResponse>('/auth/register', { method: 'POST', body });
      } else {
        res = await api<AuthResponse>('/auth/login', { method: 'POST', body: { identifier: id, password } });
      }
      setSession(res.accessToken, res.user);
      router.replace('/');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '出了点问题,请稍后重试');
    } finally {
      setLoading(false);
    }
  }

  function switchMode(next: 'login' | 'register') {
    setMode(next);
    setError(null);
  }

  return (
    <div className="min-h-dvh bg-paper">
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-5 pb-10 pt-8">
        <Brand size="md" showTagline />

        <section className="mt-8 animate-rise">
          <h1 className="text-[26px] font-semibold leading-snug tracking-wide text-ink">
            顺着身体的节律,
            <br />
            练得更懂自己。
          </h1>
          <p className="mt-3 text-[14px] leading-relaxed text-ink-soft">
            先看你今天的感受,再给今天的建议。累了就轻一点,状态好就多练一点;练得久了,还能看到只属于你的模式。
          </p>
          <div className="mt-3">
            <RhythmRibbon cycleLength={28} periodLength={5} cycleDay={11} phase="follicular" />
          </div>
        </section>

        <section className="card mt-6 p-5 animate-rise">
          <div className="mb-5 grid grid-cols-2 rounded-full bg-paper-deep p-1" role="tablist" aria-label="登录或注册">
            {(
              [
                ['login', '登录'],
                ['register', '注册'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={mode === value}
                onClick={() => switchMode(value)}
                className={`rounded-full py-2 text-[14px] font-medium transition ${
                  mode === value ? 'bg-white text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-4" noValidate>
            <div>
              <label className="label" htmlFor="identifier">
                邮箱或手机号
              </label>
              <input
                id="identifier"
                className="field"
                autoComplete="username"
                inputMode="email"
                placeholder="name@example.com 或 13800000000"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="label" htmlFor="displayName">
                  昵称 <span className="font-normal text-ink-muted">(选填)</span>
                </label>
                <input
                  id="displayName"
                  className="field"
                  autoComplete="nickname"
                  maxLength={30}
                  placeholder="我们怎么称呼你"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            )}

            <div>
              <label className="label" htmlFor="password">
                密码
              </label>
              <input
                id="password"
                className="field"
                type="password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                placeholder={mode === 'register' ? '至少 8 位' : '请输入密码'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {mode === 'register' && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl bg-paper px-3.5 py-3 text-[13px] leading-relaxed text-ink-soft">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-coral-600)]"
                />
                <span>
                  我已阅读并同意
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setPolicyOpen(true);
                    }}
                    className="mx-0.5 font-medium text-coral-700 underline decoration-coral-300 underline-offset-2"
                  >
                    《隐私政策与健康数据授权》
                  </button>
                  ,同意知身处理我的经期与健康相关数据以生成训练建议。
                </span>
              </label>
            )}

            {error && (
              <p role="alert" className="rounded-2xl bg-coral-50 px-3.5 py-2.5 text-[13px] leading-relaxed text-danger">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading && <Loader2 size={17} className="animate-spin" />}
              {mode === 'login' ? '登录' : '创建账户'}
            </button>
          </form>
        </section>

        <p className="mt-auto pt-8 text-center text-[11px] leading-relaxed text-ink-muted">
          知身提供的是一般性健身与生活方式信息,不构成医疗建议、诊断或治疗。
        </p>
      </div>

      <Sheet
        open={policyOpen}
        onClose={() => setPolicyOpen(false)}
        title="隐私政策与健康数据授权"
        subtitle="经期与症状属于敏感个人信息,我们按「最小必要、只为你所用」的原则处理。"
      >
        <div className="space-y-4 text-[14px] leading-relaxed text-ink-soft">
          <div>
            <h3 className="mb-1 font-semibold text-ink">我们收集什么</h3>
            <p>经期日期与流量、你主动记录的每日状态(精力、情绪、痛经、睡眠、症状标签)、训练打卡,以及你在引导中填写的目标、训练水平和身体情况(选填)。</p>
          </div>
          <div>
            <h3 className="mb-1 font-semibold text-ink">用来做什么</h3>
            <p>只用于生成你的周期预测、每日训练建议与个人洞察。不做广告画像,不用于任何诊断。</p>
          </div>
          <div>
            <h3 className="mb-1 font-semibold text-ink">我们不会做什么</h3>
            <p>永不出售、不向任何第三方共享你的健康数据;不接入第三方广告或行为分析 SDK。</p>
          </div>
          <div>
            <h3 className="mb-1 font-semibold text-ink">你的权利</h3>
            <p>你可以随时在「我的」里导出全部个人数据(JSON),或彻底删除账户及所有关联记录,删除后不可恢复。</p>
          </div>
          <div className="rounded-2xl bg-paper px-4 py-3 text-[13px] text-ink-muted">
            本产品提供一般性健身信息,不构成医疗建议、诊断或治疗。如有不适或健康顾虑,请咨询医生。
          </div>
          <button type="button" className="btn-primary w-full" onClick={() => setPolicyOpen(false)}>
            我知道了
          </button>
        </div>
      </Sheet>
    </div>
  );
}
