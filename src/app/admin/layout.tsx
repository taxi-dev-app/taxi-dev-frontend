'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AdminShell } from '@/components/admin-shell';
import { LocaleProvider } from '@/components/locale-provider';
import { useAuthStore } from '@/store/auth';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isSessionValid = useAuthStore((state) => state.isSessionValid);
  const logout = useAuthStore((state) => state.logout);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    if (!isSessionValid()) {
      // Clear any stale session data and redirect to login
      logout();
      router.push('/login');
    }
  }, [mounted, isSessionValid, logout, router]);

  // Don't render children until session is confirmed valid
  if (!mounted || !isSessionValid()) {
    return null;
  }

  return (
    <LocaleProvider>
      <AdminShell>{children}</AdminShell>
    </LocaleProvider>
  );
}
