'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';

export default function PassengersPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin/shared-rides?tab=passengers');
  }, [router]);

  return (
    <div className="flex h-[400px] items-center justify-center">
      <RefreshCw className="h-8 w-8 text-emerald-500 animate-spin" />
    </div>
  );
}