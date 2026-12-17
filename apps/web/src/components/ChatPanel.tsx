'use client';

import { useEffect, useRef, useState } from 'react';
import { CornerDownLeft, Loader2, X } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { AgentAction, ChatResponse } from '@/lib/types';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  synced?: string | null;
  action?: AgentAction | null;
}

const SUGGESTIONS = [
  '今天状态不太好,该练什么?',
  '我现在处于什么阶段?',
  '记一下,今天来例假了',
  '今天练完了,帮我打卡',
];

const WELCOME =
  '你好,我是知身。告诉我今天的状态(累不累、有没有痛经、睡得怎样),我帮你安排今天的训练;也可以直接让我记经期、打卡。';

const SYNC_NOTE: Record<string, string> = {
  record_daily_state: '已记录今天的状态',
  record_period: '已记录经期',
  log_workout: '已记录训练打卡',
};

export function ChatPanel({
  onNavigate,
  onClose,
}: {
  onNavigate?: (href: string) => void;
  onClose?: () => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || sending) return;
    setInput('');

    const history: Message[] = [...messages, { role: 'user', content }];
    setMessages(history);
    setSending(true);

    try {
      const res = await api<ChatResponse>('/agent/chat', {
        method: 'POST',
        body: { messages: history.map((m) => ({ role: m.role, content: m.content })) },
      });
      const synced = res.toolCalls
        .map((t) => SYNC_NOTE[t.name])
        .filter(Boolean)
        .join('、');
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.reply, synced: synced || null, action: res.action },
      ]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: e instanceof ApiError ? e.message : '出了点问题,请稍后重试。' },
      ]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  }

  const lastAction = [...messages].reverse().find((m) => m.role === 'assistant' && m.action)?.action ?? null;

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-2.5 border-b border-line/70 px-5 py-3.5">
        <div className="min-w-0 flex-1">
          <h1 className="text-[18px] font-semibold tracking-wide text-ink">问知身</h1>
          <p className="text-xs text-ink-muted">告诉我你的状态,我来安排</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭聊天"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition hover:text-ink"
          >
            <X size={18} />
          </button>
        )}
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {messages.length === 0 ? (
          <div className="pt-2 animate-rise">
            <div className="rounded-2xl rounded-tl-sm bg-coral-50 px-4 py-3 text-[14px] leading-relaxed text-ink">
              {WELCOME}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => void send(s)} className="chip !text-[13px]">
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className="animate-rise">
              <div className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-[14px] leading-relaxed ${
                    m.role === 'user'
                      ? 'rounded-tr-sm bg-coral-600 text-white'
                      : 'rounded-tl-sm border border-line bg-white text-ink'
                  }`}
                >
                  {m.content}
                  {m.synced && (
                    <span className={`mt-2 block text-[11px] ${m.role === 'user' ? 'text-white/80' : 'text-sage'}`}>
                      ✓ {m.synced}
                    </span>
                  )}
                </div>
              </div>
              {m.role === 'assistant' && m.action && (
                <div className="mt-2 flex justify-start">
                  <button
                    type="button"
                    onClick={() => onNavigate?.(m.action!.href)}
                    className="btn-primary !px-4 !py-2.5 !text-[14px]"
                  >
                    {m.action.label} →
                  </button>
                </div>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-line bg-white px-4 py-3 text-ink-soft">
              <Loader2 size={15} className="animate-spin text-coral-500" />
              <span className="text-[13px]">正在思考…</span>
            </div>
          </div>
        )}
        {!sending && lastAction && messages[messages.length - 1]?.role === 'assistant' && (
          <div className="flex justify-start">
            <button
              type="button"
              onClick={() => onNavigate?.(lastAction.href)}
              className="btn-primary !px-4 !py-2.5 !text-[14px]"
            >
              {lastAction.label} →
            </button>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-line/70 px-5 pb-4 pt-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder="说说今天的感受…"
            aria-label="输入消息"
            className="field max-h-32 min-h-[46px] flex-1 resize-none !rounded-2xl !py-3"
          />
          <button
            type="button"
            onClick={() => void send()}
            disabled={!input.trim() || sending}
            aria-label="发送"
            className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-2xl bg-coral-600 text-white transition hover:bg-coral-700 active:scale-95 disabled:bg-coral-200"
          >
            {sending ? <Loader2 size={18} className="animate-spin" /> : <CornerDownLeft size={18} />}
          </button>
        </div>
        <p className="mt-2 text-center text-[11px] leading-relaxed text-ink-muted">
          训练建议来自引擎,只作一般健身信息,不构成医疗建议
        </p>
      </div>
    </div>
  );
}
