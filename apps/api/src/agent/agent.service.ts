import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { CyclesService } from '../cycles/cycles.service';
import { formatDate, todayDate } from '../engine/phase';
import { RecommendationsService } from '../recommendations/recommendations.service';
import { WorkoutsService } from '../workouts/workouts.service';
import { AGENT_TOOLS, SYSTEM_PROMPT } from './agent.tools';
import { ChatMessage, DeepSeekProvider } from './deepseek.provider';

const MAX_TOOL_TURNS = 6;

export interface AgentAction {
  type: 'train' | 'calendar' | 'stats';
  label: string;
  href: string;
}

export interface AgentChatResult {
  reply: string;
  toolCalls: Array<{ name: string; args: unknown }>;
  action: AgentAction | null;
  conversationId: string;
}

const SYNC_NOTE: Record<string, string> = {
  record_daily_state: '已记录今天的状态',
  record_period: '已记录经期',
  log_workout: '已记录训练打卡',
};

/** 根据本轮实际调用的工具,推断对话后应跳转的目标 */
function inferAction(toolCalls: Array<{ name: string }>): AgentAction | null {
  const names = new Set(toolCalls.map((t) => t.name));
  if (names.has('get_today_recommendation')) return { type: 'train', label: '开始今天的训练', href: '/train/session' };
  if (names.has('log_workout')) return { type: 'stats', label: '查看训练统计', href: '/train' };
  if (names.has('record_period')) return { type: 'calendar', label: '查看周期日历', href: '/calendar' };
  return null;
}

@Injectable()
export class AgentService {
  constructor(
    private readonly provider: DeepSeekProvider,
    private readonly prisma: PrismaService,
    private readonly cycles: CyclesService,
    private readonly recommendations: RecommendationsService,
    private readonly workouts: WorkoutsService,
  ) {}

  async chat(userId: string, conversationId: string | undefined, message: string): Promise<AgentChatResult> {
    if (!this.provider.isConfigured()) {
      throw new ServiceUnavailableException(
        '尚未配置 DEEPSEEK_API_KEY。请先在 apps/api/.env 填入 key,或临时设置 DEEPSEEK_MOCK=true 联调。',
      );
    }

    // 加载或创建会话
    let conversation: { id: string; title: string | null; messageCount: number };
    let storedHistory: Array<{ role: 'user' | 'assistant'; content: string }> = [];

    if (conversationId) {
      const conv = await this.prisma.conversation.findFirst({
        where: { id: conversationId, userId },
        include: { messages: { orderBy: { createdAt: 'asc' } } },
      });
      if (!conv) throw new NotFoundException('会话不存在');
      conversation = { id: conv.id, title: conv.title, messageCount: conv.messages.length };
      storedHistory = conv.messages.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));
    } else {
      const conv = await this.prisma.conversation.create({ data: { userId } });
      conversation = { id: conv.id, title: null, messageCount: 0 };
    }

    const llmMessages: ChatMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...storedHistory,
      { role: 'user', content: message },
    ];

    const executed: Array<{ name: string; args: unknown }> = [];

    for (let turn = 0; turn < MAX_TOOL_TURNS; turn++) {
      const result = await this.provider.chat(llmMessages, AGENT_TOOLS);

      if (result.toolCalls.length > 0) {
        llmMessages.push({ role: 'assistant', content: result.content, tool_calls: result.toolCalls });
        for (const call of result.toolCalls) {
          let args: Record<string, unknown> = {};
          try {
            args = JSON.parse(call.function.arguments || '{}');
          } catch {
            args = {};
          }
          let output: unknown;
          try {
            output = await this.executeTool(call.function.name, args, userId);
          } catch (e) {
            output = { error: e instanceof Error ? e.message : '工具执行失败' };
          }
          executed.push({ name: call.function.name, args });
          llmMessages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(output) });
        }
        continue;
      }

      const reply = result.content ?? '（没有内容）';
      const action = inferAction(executed);
      const synced = executed.map((t) => SYNC_NOTE[t.name]).filter(Boolean).join('、') || null;

      await this.persist(conversation, message, reply, synced, action);

      return { reply, toolCalls: executed, action, conversationId: conversation.id };
    }

    const reply = '抱歉,这次有点绕,请换个说法再试一次。';
    const action = inferAction(executed);
    await this.persist(conversation, message, reply, null, action);
    return { reply, toolCalls: executed, action, conversationId: conversation.id };
  }

  private async persist(
    conversation: { id: string; title: string | null; messageCount: number },
    userMessage: string,
    reply: string,
    synced: string | null,
    action: AgentAction | null,
  ) {
    await this.prisma.message.createMany({
      data: [
        { conversationId: conversation.id, role: 'user', content: userMessage },
        { conversationId: conversation.id, role: 'assistant', content: reply, synced, actionJson: action ? JSON.stringify(action) : null },
      ],
    });
    if (conversation.messageCount === 0 && !conversation.title) {
      await this.prisma.conversation.update({
        where: { id: conversation.id },
        data: { title: userMessage.slice(0, 20) },
      });
    }
  }

  private async executeTool(name: string, args: Record<string, unknown>, userId: string): Promise<unknown> {
    switch (name) {
      case 'get_cycle_status':
        return this.toolCycleStatus(userId);
      case 'record_daily_state':
        return this.toolRecordState(userId, args);
      case 'record_period':
        return this.toolRecordPeriod(userId, args);
      case 'get_today_recommendation':
        return this.toolGetRecommendation(userId);
      case 'search_exercise_tutorial':
        return this.toolSearchTutorial(args);
      case 'log_workout':
        return this.toolLogWorkout(userId, args);
      default:
        return { error: `未知工具:${name}` };
    }
  }

  // ---------- 各工具实现 ----------

  private async toolCycleStatus(userId: string) {
    const c = await this.cycles.today(userId);
    return {
      phase: c.phaseLabel,
      cycleDay: c.cycleDay,
      daysUntilNextPeriod: c.daysUntilNextPeriod,
      nextPeriodStart: c.nextPeriodStart,
      hint: c.hint,
      symptomLogged: c.symptomLogged,
    };
  }

  private async toolRecordState(userId: string, args: Record<string, unknown>) {
    const date = typeof args.date === 'string' && args.date ? args.date : formatDate(todayDate());
    const body: Record<string, unknown> = {};
    if (['high', 'medium', 'low'].includes(String(args.energy))) body.energy = args.energy;
    if (['good', 'okay', 'low'].includes(String(args.mood))) body.mood = args.mood;
    const pain = Number(args.pain_level);
    if (!Number.isNaN(pain) && pain >= 0 && pain <= 3) body.painLevel = pain;
    const sleep = Number(args.sleep_quality);
    if (!Number.isNaN(sleep) && sleep >= 1 && sleep <= 3) body.sleepQuality = sleep;
    if (Array.isArray(args.symptoms)) body.symptoms = args.symptoms.map(String).slice(0, 20);

    const res = await this.cycles.upsertSymptom(userId, date, body as never);
    return { recorded: true, date, state: res.item };
  }

  private async toolRecordPeriod(userId: string, args: Record<string, unknown>) {
    const startDate = typeof args.start_date === 'string' && args.start_date ? args.start_date : formatDate(todayDate());
    const flow = ['light', 'medium', 'heavy'].includes(String(args.flow)) ? String(args.flow) : null;
    const res = await this.cycles.createPeriod(userId, { startDate, flow: flow as 'light' | 'medium' | 'heavy' | null });
    return { recorded: true, period: res.item };
  }

  private async toolGetRecommendation(userId: string) {
    const rec = await this.recommendations.getToday(userId);
    return {
      phase: rec.phaseLabel,
      cycleDay: rec.cycleDay,
      plan: {
        name: rec.template.name,
        focus: rec.template.focus,
        intensity: rec.effectiveIntensityLabel,
        durationMin: rec.durationMin,
        reasons: rec.reasons.map((r) => r.text),
        exercises: rec.exercises.map((e) => ({
          name: e.name,
          dose: `${e.sets ?? 1} 组 × ${e.reps ?? `${e.durationSec ?? 30} 秒`}`,
          equipment: e.equipment,
        })),
      },
      disclaimer: rec.disclaimer,
    };
  }

  private async toolSearchTutorial(args: Record<string, unknown>) {
    const exercise = String(args.exercise ?? '').trim() || '健身动作';
    const keyword = `${exercise} 教程`;
    const url = `https://search.bilibili.com/all?keyword=${encodeURIComponent(keyword)}`;
    return { keyword, searchUrl: url, note: '打开链接即可在 B站查看该动作的教学视频' };
  }

  private async toolLogWorkout(userId: string, args: Record<string, unknown>) {
    const body: Record<string, unknown> = { completed: args.completed !== false };
    const dur = Number(args.duration_min);
    if (!Number.isNaN(dur) && dur >= 1) body.durationMin = dur;
    const rpe = Number(args.rpe);
    if (!Number.isNaN(rpe) && rpe >= 1 && rpe <= 10) body.rpe = rpe;
    if (['high', 'medium', 'low'].includes(String(args.energy_after))) body.energyAfter = args.energy_after;
    if (typeof args.notes === 'string' && args.notes) body.notes = args.notes;

    const res = await this.workouts.create(userId, body as never);
    return { logged: true, workout: res.item };
  }
}
