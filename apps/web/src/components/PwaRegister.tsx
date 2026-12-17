'use client';

import { useEffect } from 'react';

/** 生产环境注册 Service Worker(PWA 离线壳) */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const timer = window.setTimeout(() => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        /* 注册失败不影响使用 */
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
