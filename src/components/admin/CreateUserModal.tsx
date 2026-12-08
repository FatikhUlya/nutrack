'use client';

import { useState } from 'react';
import { AlertCircle, ExternalLink, Lock, Mail, User } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ChipGroup } from '@/components/ui/SegmentedControl';
import { useAuth } from '@/hooks/useAuth';

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessToast?: (msg: string) => void;
}

export function CreateUserModal({ isOpen, onClose, onSuccessToast }: CreateUserModalProps) {
  const { createAdminUser, isConfigured } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!email.trim() || !password.trim()) return setErrorMsg('Harap masukkan email dan kata sandi.');
    if (password.length < 6) return setErrorMsg('Kata sandi minimal 6 karakter.');

    setSubmitting(true);
    try {
      const res = await createAdminUser(email.trim(), password.trim(), fullName.trim(), role);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        onSuccessToast?.(res.message || `Akun ${email} berhasil dibuat.`);
        setFullName('');
        setEmail('');
        setPassword('');
        onClose();
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || 'Gagal membuat akun.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Tambah akun pengguna"
      description="Hanya admin yang dapat membuat akun baru."
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} className="hidden sm:inline-flex">
            Batal
          </Button>
          <Button type="submit" form="create-user-form" isLoading={submitting}>
            Buat akun
          </Button>
        </>
      }
    >
      <form id="create-user-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errorMsg && (
          <div role="alert" className="flex items-start gap-2 rounded-xl bg-danger-soft p-3 text-caption text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p>{errorMsg}</p>
              {isConfigured && (
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  Atau buat lewat Supabase Dashboard › Auth › Users <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        )}
        <Input label="Nama lengkap" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="mis. Rina Anggraini" leftIcon={<User />} required />
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" leftIcon={<Mail />} autoComplete="off" required />
        <Input
          label="Kata sandi awal"
          type="text"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimal 6 karakter"
          leftIcon={<Lock />}
          hint="Bagikan ke pengguna; mereka bisa mengubahnya di Profil."
          className="font-mono"
          autoComplete="off"
          required
        />
        <fieldset>
          <legend className="mb-2 text-label font-semibold text-ink-soft">Peran</legend>
          <ChipGroup
            label="Peran"
            value={role}
            onChange={setRole}
            columns={2}
            options={[
              { value: 'user', label: 'Pengguna' },
              { value: 'admin', label: 'Admin' },
            ]}
          />
        </fieldset>
      </form>
    </Dialog>
  );
}
