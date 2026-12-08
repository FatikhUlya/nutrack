'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, isActive, type NavItem } from './nav';

/** Mobile & tablet: floating labeled pill bar with the primary "Catat" action in the middle. */
export function BottomNav({ onLog }: { onLog: () => void }) {
  const pathname = usePathname();
  const [a, b, c, d] = NAV_ITEMS;

  return (
    <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <div className="mx-auto grid max-w-md grid-cols-5 items-end rounded-[28px] border border-white/70 bg-white/90 px-1.5 py-1.5 shadow-nav backdrop-blur-xl">
        <Tab item={a} active={isActive(pathname, a.href)} />
        <Tab item={b} active={isActive(pathname, b.href)} />
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={onLog}
            className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-glow ring-4 ring-canvas transition active:scale-90"
            aria-label="Catat makanan"
          >
            <Plus className="h-7 w-7" strokeWidth={2.5} />
          </button>
          <span className="mt-1 text-micro font-bold text-primary">Catat</span>
        </div>
        <Tab item={c} active={isActive(pathname, c.href)} />
        <Tab item={d} active={isActive(pathname, d.href)} />
      </div>
    </nav>
  );
}

function Tab({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className="group flex flex-col items-center gap-0.5 rounded-2xl py-1 focus-visible:outline-none"
    >
      <span
        className={cn(
          'flex h-8 w-14 items-center justify-center rounded-full transition-colors group-focus-visible:shadow-focus',
          active ? 'bg-primary-100 text-primary' : 'text-ink-muted group-hover:text-ink',
        )}
      >
        <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.4 : 2} />
      </span>
      <span className={cn('text-micro', active ? 'font-bold text-ink' : 'font-medium text-ink-muted')}>{item.label}</span>
    </Link>
  );
}
