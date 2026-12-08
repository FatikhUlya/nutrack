'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Plus } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Button, IconButton } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, isActive } from './nav';
import { Avatar } from './Avatar';

/** Desktop (lg+): persistent labeled sidebar with the primary action on top. */
export function Sidebar({ onLog }: { onLog: () => void }) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line/70 bg-white/60 px-4 py-6 backdrop-blur-xl lg:flex">
      <Link href="/" className="mb-8 px-2" aria-label="NUTRACK — Beranda">
        <Logo />
      </Link>

      <Button size="lg" fullWidth leftIcon={<Plus className="h-5 w-5" />} onClick={onLog}>
        Catat makanan
      </Button>

      <nav aria-label="Navigasi utama" className="mt-6 flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex h-11 items-center gap-3 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:shadow-focus',
                active ? 'bg-primary-100 text-primary-700' : 'text-ink-soft hover:bg-surface-muted hover:text-ink',
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {user && (
        <div className="mt-auto flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-card">
          <Avatar name={user.displayName || user.email} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink">{user.displayName || 'Pengguna'}</p>
            <p className="truncate text-label text-ink-muted">{user.email}</p>
          </div>
          <IconButton label="Keluar" size="sm" onClick={() => signOut()}>
            <LogOut className="h-4 w-4" />
          </IconButton>
        </div>
      )}
    </aside>
  );
}
