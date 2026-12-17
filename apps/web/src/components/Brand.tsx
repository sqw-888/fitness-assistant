import { BrandMark } from './BrandMark';

export function Brand({ size = 'md', showTagline = false }: { size?: 'sm' | 'md' | 'lg'; showTagline?: boolean }) {
  const mark = size === 'lg' ? 48 : size === 'md' ? 36 : 28;
  const text = size === 'lg' ? 'text-[30px]' : size === 'md' ? 'text-[22px]' : 'text-[18px]';
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark size={mark} />
      <div className="leading-none">
        <div className={`${text} font-semibold tracking-[0.08em] text-ink`}>知身</div>
        {showTagline && <div className="mt-1.5 text-xs tracking-wide text-ink-muted">周期同步健身助手</div>}
      </div>
    </div>
  );
}
