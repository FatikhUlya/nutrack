import { BookHeart, ChartColumn, House, UserRound, type LucideIcon } from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** Primary navigation — the same four destinations on every screen size. */
export const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Beranda', icon: House },
  { href: '/stats', label: 'Progres', icon: ChartColumn },
  { href: '/saved', label: 'Makanan', icon: BookHeart },
  { href: '/profile', label: 'Profil', icon: UserRound },
];

export const isActive = (pathname: string, href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
