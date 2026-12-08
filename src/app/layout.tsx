import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { ToastProvider } from '@/components/ui/Toast';
import { AppShell } from '@/components/layout/AppShell';
import { palette } from '@/lib/theme';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'NUTRACK — Pencatat Nutrisi Harian',
    template: '%s · NUTRACK',
  },
  description:
    'Catat makan harian dalam hitungan detik — scan foto dengan AI, cari makanan, dan pantau kalori, makro, serta berat badan Anda.',
  keywords: ['nutrisi', 'kalori', 'diet', 'kesehatan', 'makanan', 'tracker', 'AI', 'Gemini'],
  authors: [{ name: 'NUTRACK' }],
  creator: 'NUTRACK',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
  openGraph: {
    title: 'NUTRACK — Pencatat Nutrisi Harian',
    description: 'Catat makan harian dengan AI Food Scanner dan pantau progres Anda.',
    type: 'website',
    locale: 'id_ID',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: palette.canvas,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={manrope.variable}>
      <body>
        <AuthProvider>
          <ToastProvider>
            <AuthGuard>
              <AppShell>{children}</AppShell>
            </AuthGuard>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
