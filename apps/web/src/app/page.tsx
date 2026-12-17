'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Splash } from '@/components/Splash';
import { useAuth } from '@/components/AuthProvider';

/** 入口:按登录与引导状态分流 */
export default function Home() {
  const { ready, user, onboardingCompleted } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace('/login');
    else if (!onboardingCompleted) router.replace('/onboarding');
    else router.replace('/today');
  }, [ready, user, onboardingCompleted, router]);

  return <Splash />;
}
