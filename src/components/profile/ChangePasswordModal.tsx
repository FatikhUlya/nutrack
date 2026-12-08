'use client';

import { useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessToast?: (msg: string) => void;
}

export function ChangePasswordModal({ isOpen, onClose, onSuccessToast }: ChangePasswordModalProps) {
  const { updatePassword } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [show, setShow] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (newPassword.length < 6) return setErrorMsg('Kata sandi baru minimal 6 karakter.');
    if (newPassword !== confirmPassword) return setErrorMsg('Konfirmasi kata sandi tidak cocok.');

    setSubmitting(true);
    try {
      const res = await updatePassword(newPassword);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        onSuccessToast?.('Kata sandi berhasil diperbarui.');
        setNewPassword('');
        setConfirmPassword('');
        onClose();
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || 'Gagal memperbarui kata sandi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Ubah kata sandi"
      description="Gunakan minimal 6 karakter."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} className="hidden sm:inline-flex">
            Batal
          </Button>
          <Button type="submit" form="password-form" isLoading={submitting}>
            Perbarui sandi
          </Button>
        </>
      }
    >
      <form id="password-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errorMsg && (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-soft p-3 text-caption text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {errorMsg}
          </p>
        )}
        <Input
          label="Kata sandi baru"
          type={show ? 'text' : 'password'}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          leftIcon={<Lock />}
          autoComplete="new-password"
          required
          rightSlot={
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="rounded-full p-1.5 text-ink-muted hover:text-ink"
              aria-label={show ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />
        <Input
          label="Ulangi kata sandi baru"
          type={show ? 'text' : 'password'}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          leftIcon={<Lock />}
          autoComplete="new-password"
          required
        />
      </form>
    </Dialog>
  );
}
