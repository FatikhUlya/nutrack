'use client';

import { useState } from 'react';
import { KeyRound, LogOut, RotateCcw, Shield, UserPlus } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Avatar } from '@/components/layout/Avatar';
import { ProfileForm } from '@/components/profile/ProfileForm';
import { ChangePasswordModal } from '@/components/profile/ChangePasswordModal';
import { CreateUserModal } from '@/components/admin/CreateUserModal';
import { Card, SectionHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ConfirmationDialog } from '@/components/ui/Dialog';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useNutritionTargets } from '@/hooks/useNutritionTargets';
import { useToast } from '@/hooks/useToast';
import { calculateNutritionTargets } from '@/lib/nutrition/calculator';
import { clearAllData } from '@/lib/database/storage';
import { today } from '@/lib/utils';
import type { UserProfile } from '@/types';

export default function ProfilePage() {
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [createUserOpen, setCreateUserOpen] = useState(false);

  const { user, signOut } = useAuth();
  const { profile, saveProfile, isLoading } = useProfile();
  const { saveTarget } = useNutritionTargets(today());
  const { showSuccess, showError } = useToast();

  const handleSaveProfile = async (data: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const saved = await saveProfile(data);
      const calc = calculateNutritionTargets(saved);
      saveTarget({
        userId: saved.id,
        effectiveDate: today(),
        bmrKcal: calc.bmrKcal,
        tdeeKcal: calc.tdeeKcal,
        calorieTargetKcal: calc.calorieTargetKcal,
        proteinTargetG: calc.proteinTargetG,
        carbsTargetG: calc.carbsTargetG,
        fatTargetG: calc.fatTargetG,
        calculationVersion: '1.0.0',
        goal: saved.goal,
      });
      showSuccess('Profil disimpan', 'Target harian Anda sudah diperbarui.');
      return saved;
    } catch (err: any) {
      console.error('[ProfilePage] handleSaveProfile error:', err);
      showError('Gagal menyimpan', err?.message || 'Terjadi kesalahan saat menyimpan profil.');
      throw err;
    }
  };

  const handleReset = async () => {
    setResetting(true);
    await clearAllData();
    window.location.reload();
  };

  return (
    <>
      <PageHeader title="Profil" description="Akun, data tubuh, dan target harian Anda." />

      <div className="space-y-5 lg:space-y-6">
        {user && (
          <Card className="flex flex-wrap items-center gap-4">
            <Avatar name={user.displayName || user.email} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-h3 font-bold text-ink">{user.displayName || 'Pengguna'}</p>
                {user.role === 'admin' && (
                  <Badge tone="primary" icon={<Shield className="h-3 w-3" />}>
                    Admin
                  </Badge>
                )}
              </div>
              <p className="truncate text-caption text-ink-muted">{user.email}</p>
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              {user.role === 'admin' && (
                <Button variant="secondary" size="sm" leftIcon={<UserPlus className="h-4 w-4" />} onClick={() => setCreateUserOpen(true)}>
                  Tambah akun
                </Button>
              )}
              <Button variant="outline" size="sm" leftIcon={<KeyRound className="h-4 w-4" />} onClick={() => setPasswordOpen(true)}>
                Ubah sandi
              </Button>
              <Button variant="ghost" size="sm" leftIcon={<LogOut className="h-4 w-4" />} onClick={() => signOut()}>
                Keluar
              </Button>
            </div>
          </Card>
        )}

        <ProfileForm initialProfile={profile} onSave={handleSaveProfile} isLoading={isLoading} />

        <Card className="border-danger/20">
          <SectionHeader
            title="Hapus riwayat catatan"
            description="Menghapus semua catatan makanan, Makanan Saya, dan riwayat target — di perangkat ini dan di akun cloud."
            action={
              <Button variant="danger" size="sm" leftIcon={<RotateCcw className="h-4 w-4" />} onClick={() => setResetOpen(true)}>
                Hapus riwayat
              </Button>
            }
          />
        </Card>
      </div>

      <ConfirmationDialog
        isOpen={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleReset}
        isLoading={resetting}
        title="Hapus semua riwayat?"
        message="Semua catatan makanan, daftar Makanan Saya, dan riwayat target akan dihapus permanen. Tindakan ini tidak bisa dibatalkan."
        confirmText="Ya, hapus riwayat"
        variant="danger"
      />

      <ChangePasswordModal
        isOpen={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        onSuccessToast={(msg) => showSuccess('Kata sandi diperbarui', msg)}
      />
      <CreateUserModal
        isOpen={createUserOpen}
        onClose={() => setCreateUserOpen(false)}
        onSuccessToast={(msg) => showSuccess('Akun dibuat', msg)}
      />
    </>
  );
}
