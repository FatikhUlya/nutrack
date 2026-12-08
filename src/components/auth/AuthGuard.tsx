'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !user && pathname !== '/login') {
      const hash = typeof window !== 'undefined' ? window.location.hash : '';
      router.replace(hash ? `/login${hash}` : '/login');
    }
  }, [isLoading, user, pathname, router]);

  if (isLoading) {
    return (
      <div className="ambient-strong grain flex min-h-[100dvh] flex-col items-center justify-center gap-5" role="status">
        <span className="orb h-16 w-16 animate-breathe" aria-hidden />
        <p className="text-sm font-semibold text-ink-soft">Memuat NUTRACK…</p>
      </div>
    );
  }

  if (!user && pathname !== '/login') {
    return null; // Will redirect via useEffect
  }

  return <>{children}</>;
}
