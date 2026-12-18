'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CalendarDays, Dumbbell, MessageCircle, Sparkles, Sun, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Brand } from './Brand';
import { ChatPanel, type ChatContext } from './ChatPanel';
import { RhythmRibbon } from './RhythmRibbon';

const NAV = [
  { href: '/today', label: '今日', icon: Sun },
  { href: '/calendar', label: '日历', icon: CalendarDays },
  { href: '/train', label: '训练', icon: Dumbbell },
  { href: '/insights', label: '洞察', icon: Sparkles },
  { href: '/me', label: '我的', icon: UserRound },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function chatContextFor(pathname: string): ChatContext {
  if (pathname.startsWith('/calendar')) return 'calendar';
  if (pathname.startsWith('/train')) return 'train';
  if (pathname.startsWith('/library')) return 'library';
  if (pathname.startsWith('/insights')) return 'insights';
  if (pathname.startsWith('/today')) return 'today';
  return 'general';
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [chatOpen, setChatOpen] = useState(false);
  const context = chatContextFor(pathname);

  function handleNavigate(href: string) {
    setChatOpen(false);
    router.push(href);
  }

  return (
    <div className="min-h-dvh bg-paper lg:flex lg:justify-center lg:gap-14 lg:px-8 xl:gap-20">
      {/* 桌面端品牌侧栏 */}
      <aside className="sticky top-0 hidden h-dvh w-[360px] shrink-0 flex-col justify-between py-14 lg:flex xl:w-[400px]">
        <div>
          <Brand size="lg" showTagline />
          <p className="mt-10 text-[26px] font-semibold leading-snug tracking-wide text-ink">
            顺着身体的节律,
            <br />
            练得更懂自己。
          </p>
          <p className="mt-4 max-w-[300px] text-[15px] leading-relaxed text-ink-soft">
            知身把经期记录和训练放在一起:先看你今天的感受,再给今天的建议;练得久了,还会看到只属于你的模式。
          </p>
          <div className="mt-10 max-w-[320px]">
            <RhythmRibbon cycleLength={28} periodLength={5} cycleDay={11} phase="follicular" />
          </div>
        </div>
        <p className="text-xs leading-relaxed text-ink-muted">
          本产品提供一般性健身与生活方式信息,
          <br />
          不构成医疗建议、诊断或治疗。
        </p>
      </aside>

      {/* 应用列 */}
      <div className="relative flex h-dvh w-full max-w-[480px] flex-col overflow-hidden lg:my-6 lg:h-[calc(100dvh-3rem)] lg:self-start lg:rounded-[36px] lg:border lg:border-line lg:bg-white/55 lg:shadow-soft">
        <main className="flex-1 overflow-y-auto px-5 pb-24 pt-5">{children}</main>

        {/* 问知身 · 悬浮按钮 */}
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          aria-label="打开问知身"
          className="absolute bottom-[92px] right-4 z-40 flex items-center gap-1.5 rounded-full bg-coral-600 px-4 py-3 text-[14px] font-semibold text-white shadow-float transition hover:bg-coral-700 active:scale-95"
        >
          <MessageCircle size={18} />
          问知身
        </button>

        <nav className="shrink-0 z-30 border-t border-line/80 bg-paper/90 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-nav backdrop-blur-md lg:bg-white/85">
          <ul className="flex items-center justify-between">
            {NAV.map(({ href, label, icon: Icon }) => {
              const on = isActive(pathname, href);
              return (
                <li key={href} className="flex-1">
                  <Link
                    href={href}
                    aria-current={on ? 'page' : undefined}
                    className={`flex flex-col items-center gap-0.5 rounded-2xl py-1 text-[11px] font-medium transition ${
                      on ? 'text-coral-700' : 'text-ink-muted hover:text-ink-soft'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-12 items-center justify-center rounded-full transition ${
                        on ? 'bg-coral-100' : ''
                      }`}
                    >
                      <Icon size={21} strokeWidth={on ? 2.1 : 1.7} />
                    </span>
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* 聊天浮层 */}
      {chatOpen && (
        <div className="fixed inset-0 z-50 flex justify-center bg-paper animate-fade">
          <div className="flex h-full w-full max-w-[480px] flex-col bg-paper">
            <ChatPanel
              onNavigate={handleNavigate}
              onClose={() => setChatOpen(false)}
              context={context}
            />
          </div>
        </div>
      )}
    </div>
  );
}
