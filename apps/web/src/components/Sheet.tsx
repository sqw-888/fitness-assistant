'use client';

import { X } from 'lucide-react';
import { useEffect } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}

/** 底部抽屉(移动端友好) */
export function Sheet({ open, onClose, title, subtitle, children }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="关闭"
        className="absolute inset-0 bg-ink/35 backdrop-blur-[2px] animate-fade"
        onClick={onClose}
      />
      <div className="relative z-10 max-h-[88dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-8 pt-3 shadow-float animate-rise">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
        {(title || subtitle) && (
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              {title && <h2 className="text-[18px] font-semibold text-ink">{title}</h2>}
              {subtitle && <p className="mt-0.5 text-[13px] leading-relaxed text-ink-muted">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="mt-0.5 rounded-full p-1.5 text-ink-muted transition hover:bg-paper-deep hover:text-ink"
            >
              <X size={18} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
