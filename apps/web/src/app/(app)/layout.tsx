'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { Splash } from '@/components/Splash';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { ready, user, onboardingCompleted } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (!onboardingCompleted) {
      router.replace('/onboarding');
    }
  }, [ready, user, onboardingCompleted, router]);

  if (!ready || !user || !onboardingCompleted) {
    return <Splash />;
  }

  return <AppShell>{children}</AppShell>;
}
