'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  if (!mounted || status === 'loading') {
    return <div className="bg-black text-amber-500">Loading...</div>;
  }

  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen bg-black text-amber-500 font-mono">
      <nav className="border-b border-amber-500 bg-black/80">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/app" className="text-xl font-bold">
            SIGHTLINE
          </Link>
          <div className="flex gap-6">
            <Link href="/app" className="text-sm hover:text-amber-300">
              Dashboard
            </Link>
            <Link href="/app/domains" className="text-sm hover:text-amber-300">
              Domains
            </Link>
            <Link href="/app/assets" className="text-sm hover:text-amber-300">
              Assets
            </Link>
            <Link href="/app/findings" className="text-sm hover:text-amber-300">
              Findings
            </Link>
            <Link href="/app/settings" className="text-sm hover:text-amber-300">
              Settings
            </Link>
          </div>
          <div className="text-sm">
            <span className="text-amber-300">{session.user?.email}</span>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-4">
        {children}
      </main>
    </div>
  );
}
