'use client';

import { usePathname } from 'next/navigation';
import { LogFlowProvider, useLogFlow } from '@/components/log/LogFlowProvider';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';

const BARE_ROUTES = ['/login'];

/** Authenticated app frame: navigation + the global logging flow. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (BARE_ROUTES.includes(pathname)) return <>{children}</>;

  return (
    <LogFlowProvider>
      <Frame>{children}</Frame>
    </LogFlowProvider>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const { openLog } = useLogFlow();
  return (
    <div className="ambient min-h-[100dvh]">
      <Sidebar onLog={() => openLog()} />
      <main className="pb-32 lg:pb-12 lg:pl-64">
        <div className="mx-auto w-full max-w-content px-4 pt-5 sm:px-6 sm:pt-8 lg:px-10">{children}</div>
      </main>
      <BottomNav onLog={() => openLog()} />
    </div>
  );
}
