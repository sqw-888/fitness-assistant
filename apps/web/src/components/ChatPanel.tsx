'use client';

import { useEffect, useRef, useState } from 'react';
import { CornerDownLeft, History, Loader2, Plus, Trash2, X } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { AgentAction, ChatResponse, ConversationDetail, ConversationItem } from '@/lib/types';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  synced?: string | null;
  action?: AgentAction | null;
}

export type ChatContext = 'today' | 'calendar' | 'train' | 'library' | 'insights' | 'general';

const CONTEXTS: Record<ChatContext, { greeting: string; suggestions: string[] }> = {
  today: {
    greeting: '想看看今天适合练什么?告诉我你的状态(累不累、有没有痛经),我帮你安排。',
    suggestions: ['今天状态不太好,该练什么?', '我今天适合练什么强度?'],
  },
  calendar: {
    greeting: '想记录经期或了解周期?直接告诉我。',
    suggestions: ['记一下,今天来例假了', '我现在处于什么阶段?', '下次经期什么时候?'],
  },
  train: {
    greeting: '想安排训练或打卡?告诉我。',
    suggestions: ['今天练完了,帮我打卡', '今天的训练帮我安排一下', '我想练臀腿'],
  },
  library: {
    greeting: '想了解某个动作怎么练?问我,或点开动作里的「看视频教程」。',
    suggestions: ['深蹲怎么做?', '俯卧撑要注意什么?', '硬拉的要领是什么?'],
  },
  insights: {
    greeting: '想了解属于你自己的模式?',
    suggestions: ['我最近的状态有什么规律?', '黄体期我该怎么练?'],
  },
  general: {
    greeting:
      '你好,我是知身。告诉我今天的状态(累不累、有没有痛经、睡得怎样),我帮你安排今天的训练;也可以直接让我记经期、打卡。',
    suggestions: ['今天状态不太好,该练什么?', '我现在处于什么阶段?', '记一下,今天来例假了', '今天练完了,帮我打卡'],
  },
};

const SYNC_NOTE: Record<string, string> = {
  record_daily_state: '已记录今天的状态',
  record_period: '已记录经期',
  log_workout: '已记录训练打卡',
};

function linkify(text: string) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((p, i) =>
    /^https?:\/\//.test(p) ? (
      <a
        key={i}
        href={p}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all font-medium text-coral-700 underline underline-offset-2"
      >
        {p}
      </a>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}

export function ChatPanel({
  onNavigate,
  onClose,
  context = 'general',
}: {
  onNavigate?: (href: string) => void;
  onClose?: () => void;
  context?: ChatContext;
}) {
  const { greeting, suggestions } = CONTEXTS[context] ?? CONTEXTS.general;
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    void loadConversations();
  }, []);

  async function loadConversations() {
    try {
      const res = await api<{ items: ConversationItem[] }>('/conversations');
      setConversations(res.items);
    } catch {
      /* 历史加载失败不阻塞 */
    }
  }

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || sending) return;
    setInput('');

    setMessages((prev) => [...prev, { role: 'user', content }]);
    setSending(true);

    try {
      const res = await api<ChatResponse>('/agent/chat', {
        method: 'POST',
        body: { conversationId: conversationId ?? undefined, message: content },
      });
      const synced = res.toolCalls
        .map((t) => SYNC_NOTE[t.name])
        .filter(Boolean)
        .join('、');
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.reply, synced: synced || null, action: res.action },
      ]);
      setConversationId(res.conversationId);
      void loadConversations();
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

  function newChat() {
    setMessages([]);
    setConversationId(null);
    setShowHistory(false);
    inputRef.current?.focus();
  }

  async function openConversation(id: string) {
    try {
      const res = await api<ConversationDetail>(`/conversations/${id}`);
      setMessages(
        res.messages.map((m) => ({
          role: m.role,
          content: m.content,
          synced: m.synced,
          action: m.action,
        })),
      );
      setConversationId(res.id);
      setShowHistory(false);
    } catch {
      /* 加载失败 */
    }
  }

  async function deleteConversation(id: string) {
    try {
      await api(`/conversations/${id}`, { method: 'DELETE' });
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (conversationId === id) newChat();
    } catch {
      /* 删除失败 */
    }
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-2 border-b border-line/70 px-5 py-3.5">
        <div className="min-w-0 flex-1">
          <h1 className="text-[18px] font-semibold tracking-wide text-ink">问知身</h1>
          <p className="text-xs text-ink-muted">告诉我你的状态,我来安排</p>
        </div>
        <button
          type="button"
          onClick={() => setShowHistory((s) => !s)}
          aria-label="历史会话"
          className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
            showHistory ? 'border-coral-300 bg-coral-50 text-coral-600' : 'border-line bg-white text-ink-soft hover:text-ink'
          }`}
        >
          <History size={18} />
        </button>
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

      {showHistory ? (
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <button type="button" onClick={newChat} className="btn-soft mb-4 w-full">
            <Plus size={15} /> 新对话
          </button>
          {conversations.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-ink-muted">还没有历史对话。</p>
          ) : (
            <ul className="space-y-2">
              {conversations.map((c) => (
                <li
                  key={c.id}
                  className={`card flex items-center gap-2 p-3 ${
                    c.id === conversationId ? 'border-coral-300' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openConversation(c.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate text-[14px] font-medium text-ink">{c.title}</div>
                    <div className="mt-0.5 truncate text-xs text-ink-muted">{c.preview}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteConversation(c.id)}
                    aria-label="删除会话"
                    className="shrink-0 rounded-full p-1.5 text-ink-muted transition hover:text-danger"
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <>
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {messages.length === 0 ? (
              <div className="pt-2 animate-rise">
                <div className="rounded-2xl rounded-tl-sm bg-coral-50 px-4 py-3 text-[14px] leading-relaxed text-ink">
                  {greeting}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {suggestions.map((s) => (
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
                      {m.role === 'assistant' ? linkify(m.content) : m.content}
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
        </>
      )}
    </div>
  );
}
