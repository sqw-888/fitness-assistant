import { PHASE_LABELS, PHASE_STYLE } from '@/lib/labels';
import type { Phase } from '@/lib/types';

export function PhaseBadge({ phase, label, size = 'md' }: { phase: Phase; label?: string; size?: 'sm' | 'md' }) {
  const st = PHASE_STYLE[phase];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
      style={{ backgroundColor: st.soft, color: st.strong }}
    >
      <i className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: st.mid }} />
      {label ?? PHASE_LABELS[phase]}
    </span>
  );
}
