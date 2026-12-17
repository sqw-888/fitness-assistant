import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface ChatResult {
  content: string | null;
  toolCalls: ToolCall[];
  finishReason: string;
}

/**
 * DeepSeek(OpenAI 兼容)对话客户端。
 * 支持 function calling;无 API key 时抛错,或通过 DEEPSEEK_MOCK=true 走脚本化 mock(便于无 key 联调)。
 */
@Injectable()
export class DeepSeekProvider {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly mock: boolean;

  constructor(config: ConfigService) {
    this.baseUrl = (config.get<string>('DEEPSEEK_BASE_URL') || 'https://api.deepseek.com').replace(/\/+$/, '');
    this.apiKey = config.get<string>('DEEPSEEK_API_KEY') || '';
    this.model = config.get<string>('DEEPSEEK_MODEL') || 'deepseek-chat';
    this.mock = config.get<string>('DEEPSEEK_MOCK') === 'true';
  }

  isConfigured(): boolean {
    return this.mock || !!this.apiKey;
  }

  async chat(messages: ChatMessage[], tools?: ToolDefinition[]): Promise<ChatResult> {
    if (this.mock) return this.mockChat(messages);
    if (!this.apiKey) {
      throw new ServiceUnavailableException('尚未配置 DEEPSEEK_API_KEY(可先在 .env 设置,或用 DEEPSEEK_MOCK=true 联调)');
    }

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        ...(tools?.length ? { tools, tool_choice: 'auto' } : {}),
        temperature: 0.4,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new ServiceUnavailableException(`DeepSeek 调用失败(${res.status}): ${text.slice(0, 240)}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null; tool_calls?: ToolCall[] }; finish_reason?: string }>;
    };
    const choice = data.choices?.[0];
    return {
      content: choice?.message?.content ?? null,
      toolCalls: choice?.message?.tool_calls ?? [],
      finishReason: choice?.finish_reason ?? '',
    };
  }

  /** 脚本化 mock:第一轮要求调用 get_today_recommendation,第二轮给出最终回复。仅用于无 key 联调。 */
  private mockChat(messages: ChatMessage[]): ChatResult {
    const hasToolResults = messages.some((m) => m.role === 'tool');
    if (!hasToolResults) {
      return {
        content: null,
        toolCalls: [
          { id: 'call_mock_1', type: 'function', function: { name: 'get_today_recommendation', arguments: '{}' } },
        ],
        finishReason: 'tool_calls',
      };
    }
    return {
      content:
        '（模拟回复）我已经结合你的周期阶段和今天的状态，为你准备好了训练建议——上面的工具返回就是引擎的真实结果。配置好 DEEPSEEK_API_KEY 后，这里会变成更贴心的个性化自然语言回复。',
      toolCalls: [],
      finishReason: 'stop',
    };
  }
}
