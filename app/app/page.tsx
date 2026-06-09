'use client';

import { useSession } from 'next-auth/react';
import Link from 'next/link';

export default function DashboardPage() {
  const { data: session } = useSession();

  return (
    <div className="space-y-6">
      <div className="operator-panel p-6">
        <div className="operator-header mb-4">OPERATOR CONSOLE</div>
        <p className="mb-4">
          Welcome, <span className="font-bold text-amber-300">{session?.user?.email}</span> of{' '}
          <span className="font-bold text-amber-300">{session?.user?.org_name}</span>
        </p>
        <p className="text-sm text-amber-200 mb-4">
          Add a domain to begin continuous monitoring. SIGHTLINE will discover your internet-facing assets, track SSL certificates, and alert you to changes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="operator-panel p-6">
          <div className="operator-header mb-2 text-sm">Verified Domains</div>
          <div className="text-3xl font-bold text-amber-300 mb-2">0</div>
          <Link href="/app/domains" className="text-amber-400 text-sm hover:underline">
            Add domain →
          </Link>
        </div>

        <div className="operator-panel p-6">
          <div className="operator-header mb-2 text-sm">Total Assets</div>
          <div className="text-3xl font-bold text-amber-300 mb-2">0</div>
          <Link href="/app/assets" className="text-amber-400 text-sm hover:underline">
            View inventory →
          </Link>
        </div>

        <div className="operator-panel p-6">
          <div className="operator-header mb-2 text-sm">Active Findings</div>
          <div className="text-3xl font-bold text-amber-300 mb-2">0</div>
          <Link href="/app/findings" className="text-amber-400 text-sm hover:underline">
            Triage →
          </Link>
        </div>
      </div>

      <div className="operator-panel p-6">
        <div className="operator-header mb-4">Getting Started</div>
        <ol className="list-decimal list-inside space-y-2 text-sm">
          <li>Go to the <Link href="/app/domains" className="text-amber-400 hover:underline">Domains</Link> section</li>
          <li>Enter your root domain (e.g. acme.corp)</li>
          <li>Add the DNS TXT record to verify ownership</li>
          <li>Click "Verify" — SIGHTLINE will scan immediately</li>
          <li>Monitor assets, findings, and changes in real-time</li>
        </ol>
      </div>
    </div>
  );
}
