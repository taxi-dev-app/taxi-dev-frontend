'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DeveloperPage() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const session = localStorage.getItem('rtn_dev_session');
      if (session) {
        router.push('/developer/dashboard');
      } else {
        router.push('/login');
      }
    }
  }, [router]);

  return null;
}
