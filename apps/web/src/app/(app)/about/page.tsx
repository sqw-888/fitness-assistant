import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { RhythmRibbon } from '@/components/RhythmRibbon';

export const metadata = { title: '科学说明与免责声明 · 知身' };

export default function AboutPage() {
  return (
    <div className="space-y-4">
      <div>
        <Link href="/me" className="inline-flex items-center gap-0.5 text-[13px] text-ink-soft">
          <ChevronLeft size={16} /> 返回我的
        </Link>
        <h1 className="mt-2 text-[24px] font-semibold tracking-wide text-ink">科学说明与免责声明</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
          知身希望做一个诚实的工具:该说的说清楚,不确定的也如实告诉你。
        </p>
        <div className="mt-3">
          <RhythmRibbon cycleLength={28} periodLength={5} />
        </div>
      </div>

      <section className="card p-5">
        <h2 className="text-[16px] font-semibold text-ink">观察式引擎怎么给出建议</h2>
        <ol className="mt-3 space-y-3 text-[14px] leading-relaxed text-ink-soft">
          <li>
            <span className="font-medium text-ink">1. 先听你今天的感受(安全内核)。</span>
            你记录的痛经、精力与睡眠,是调整强度最直接的依据:状态不好时,建议只会往下调,并告诉你为什么;状态好时,是否加量由你自己决定。
          </li>
          <li>
            <span className="font-medium text-ink">2. 周期阶段只是背景。</span>
            我们根据你填写的最近一次经期和平均周期,用日历推算你今天大致处在月经期、卵泡期、排卵期还是黄体期,并据此选一份默认强度的内容。它是预测,不是检测结果,也不是处方。
          </li>
          <li>
            <span className="font-medium text-ink">3. 只报告属于你自己的规律。</span>
            积累两三个周期的记录后,知身会关联你的状态、训练感受与周期阶段,用「你的数据显示…」告诉你只属于你的模式,而不是拿别人的结论套在你身上。
          </li>
        </ol>
      </section>

      <section className="card p-5">
        <h2 className="text-[16px] font-semibold text-ink">我们说什么,不说什么</h2>
        <ul className="mt-3 space-y-2.5 text-[14px] leading-relaxed text-ink-soft">
          <li>
            <span className="font-medium text-ink">证据其实没有想象中那么强。</span>
            例如 2020 年发表的一项荟萃分析发现,月经周期阶段对力量与耐力表现的整体影响很小,且现有研究的证据质量偏低。所以我们不会宣称「某几天必须练、某几天不能练」。
          </li>
          <li>
            <span className="font-medium text-ink">我们不给阶段开处方。</span>
            市面上的「卵泡期猛练、黄体期躺平」式说法,目前缺乏足够可靠的证据支持。知身提供的是默认值,永远可以被你的感受和选择覆盖。
          </li>
          <li>
            <span className="font-medium text-ink">我们不预测受伤风险。</span>
            「排卵期更容易受伤」之类的提醒证据不足,知身不会用这类说法吓唬你。
          </li>
          <li>
            <span className="font-medium text-ink">个体差异很大。</span>
            所以「我的模式」只基于你本人记录的数据做相关性观察,它不代表因果关系,样本不足时也会如实告诉你还差多少。
          </li>
        </ul>
      </section>

      <section className="card p-5">
        <h2 className="text-[16px] font-semibold text-ink">非医疗声明</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
          知身提供的所有内容均为一般性健身与生活方式信息,不构成医疗建议、诊断或治疗,也不能替代医生、康复治疗师或专业教练的意见。
          如有不适、疼痛、慢性疾病、处于孕期或产后恢复期,请先咨询医生;训练中感到不适请立即停止。
        </p>
      </section>

      <section className="card p-5">
        <h2 className="text-[16px] font-semibold text-ink">关于隐私</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
          经期与症状属于敏感个人信息。它们只用于生成你的周期预测、训练建议与个人洞察;加密存储,永不出售,不接入第三方广告或行为分析,也不向任何第三方共享。
          你可以在「我的」里随时导出或彻底删除全部数据。
        </p>
      </section>
    </div>
  );
}
