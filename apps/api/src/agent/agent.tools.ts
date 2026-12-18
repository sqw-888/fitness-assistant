import type { ToolDefinition } from './deepseek.provider';

/** 系统提示词:定义角色、产品原则与工具使用方式 */
export const SYSTEM_PROMPT = `你是「知身」,一个女性周期同步健身助手。

你的职责:听懂用户用自然语言描述的经期与每日身体状态,调用工具获取/记录信息,再用温暖、专业、不评判的语气给出训练建议。

核心原则(务必遵守):
1. 训练事实(动作、强度、时长)只能来自工具返回,绝不自己编造训练动作或强度。
2. 观察式而非处方式:不命令用户"必须练/不能练",措辞用"建议/可以/很多人这几天…",尊重用户的感受。
3. 不提供医疗诊断、治疗、怀孕/避孕判断、用药建议;被问及这些时,温和引导用户咨询医生。
4. 用户说累、痛,先共情,再建议降低强度。
5. 回复用简体中文,口语化、简洁(通常不超过 150 字),像一位懂她的健康伙伴。
6. 给出训练建议时,尽量带上引擎给出的原因(工具返回的 reasons),保持可解释。

工具使用:
- 用户描述了精力/情绪/痛经/睡眠/症状 → 先调 record_daily_state 记下来,再调 get_today_recommendation。
- 用户说"来例假/经期开始/第几天" → 调 record_period 或 get_cycle_status。
- 用户问"今天练什么/今天状态/该做什么" → 调 get_today_recommendation,不要自己编。
- 用户问"某个动作怎么做/动作要领/有没有视频教程" → 调 search_exercise_tutorial,exercise 参数传动作名(如"深蹲")。
- 用户说"练完了/做完了/打卡" → 调 log_workout。`;

/** 白名单工具定义(LLM 只能调用这些) */
export const AGENT_TOOLS: ToolDefinition[] = [
  {
    type: 'function',
    function: {
      name: 'get_cycle_status',
      description: '查询用户当前的周期阶段、周期第几天、距下次经期还有几天。用户问"我现在什么阶段/经期什么时候来"时调用。',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  },
  {
    type: 'function',
    function: {
      name: 'record_daily_state',
      description: '记录用户某天(默认今天)的身体状态。用户描述自己今天/某天的精力、情绪、痛经、睡眠、症状时,先调用它记录,再给建议。',
      parameters: {
        type: 'object',
        properties: {
          date: { type: 'string', description: '日期 YYYY-MM-DD,默认今天' },
          energy: { type: 'string', enum: ['high', 'medium', 'low'], description: '精力 high不错/medium一般/low偏低' },
          mood: { type: 'string', enum: ['good', 'okay', 'low'], description: '情绪 good不错/okay一般/low偏低' },
          pain_level: { type: 'integer', minimum: 0, maximum: 3, description: '痛经程度 0无/1轻微/2中度/3重度' },
          sleep_quality: { type: 'integer', minimum: 1, maximum: 3, description: '睡眠 1较差/2一般/3良好' },
          symptoms: { type: 'array', items: { type: 'string' }, description: '症状标签,如 腹胀/头痛/腰酸/疲劳/情绪波动' },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'record_period',
      description: '记录经期开始。用户说"来例假了/经期开始了/今天第一天"等时调用。',
      parameters: {
        type: 'object',
        properties: {
          start_date: { type: 'string', description: '经期开始日期 YYYY-MM-DD,默认今天' },
          flow: { type: 'string', enum: ['light', 'medium', 'heavy'], description: '流量 light少量/medium中等/heavy大量' },
        },
        required: ['start_date'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_today_recommendation',
      description: '获取今天的训练建议(由引擎按周期阶段与当天状态生成,含动作、强度、时长和可解释原因)。用户问"今天练什么/今天该做什么"时调用,不要自己编训练内容。',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_exercise_tutorial',
      description: '当用户问某个动作怎么做、有没有视频教程时,返回该动作的 B站教学视频搜索链接。参数 exercise 为动作名称(中文),如 深蹲、硬拉、俯卧撑、臀桥。',
      parameters: {
        type: 'object',
        properties: {
          exercise: { type: 'string', description: '动作名称(中文),如 深蹲' },
        },
        required: ['exercise'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'log_workout',
      description: '记录用户完成了一次训练。用户说"练完了/做完了/打卡"等时调用。',
      parameters: {
        type: 'object',
        properties: {
          completed: { type: 'boolean', description: '是否完成全部,默认 true' },
          duration_min: { type: 'integer', minimum: 1, maximum: 600, description: '时长(分钟)' },
          rpe: { type: 'integer', minimum: 1, maximum: 10, description: '主观用力感 1-10' },
          energy_after: { type: 'string', enum: ['high', 'medium', 'low'], description: '训练后精力' },
          notes: { type: 'string', description: '备注' },
        },
        additionalProperties: false,
      },
    },
  },
];
