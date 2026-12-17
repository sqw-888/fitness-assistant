import { Brand } from './Brand';

/** 启动/鉴权中的全屏占位 */
export function Splash({ text = '正在准备今天的节律…' }: { text?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-paper px-6">
      <div className="animate-pulse-soft">
        <Brand size="lg" />
      </div>
      <p className="text-sm text-ink-muted">{text}</p>
    </div>
  );
}

export function PageLoading({ text = '加载中…' }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-ink-muted">
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-coral-100 border-t-coral-500" />
      <p className="text-sm">{text}</p>
    </div>
  );
}
