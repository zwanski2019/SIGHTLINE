'use client';

import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

interface Stats {
  domains: number;
  assets: number;
  findings: number;
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = useState<Stats>({ domains: 0, assets: 0, findings: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [domainsRes, assetsRes, findingsRes] = await Promise.all([
          fetch('/api/domains'),
          fetch('/api/assets'),
          fetch('/api/findings'),
        ]);

        const domainsData = await domainsRes.json();
        const assetsData = await assetsRes.json();
        const findingsData = await findingsRes.json();

        const verifiedDomains = domainsData.domains?.filter((d: any) => d.verified).length || 0;
        const openFindings =
          findingsData.findings?.filter((f: any) => f.status === 'open').length || 0;

        setStats({
          domains: verifiedDomains,
          assets: assetsData.assets?.length || 0,
          findings: openFindings,
        });
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      <div className="operator-panel p-6">
        <div className="operator-header mb-4">OPERATOR CONSOLE</div>
        <p className="mb-4">
          Welcome, <span className="font-bold text-amber-300">{session?.user?.email}</span> of{' '}
          <span className="font-bold text-amber-300">{(session?.user as any)?.org_name}</span>
        </p>
        <p className="text-sm text-amber-200 mb-4">
          Add a domain to begin continuous monitoring. SIGHTLINE will discover your internet-facing assets, track SSL certificates, and alert you to changes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="operator-panel p-6">
          <div className="operator-header mb-2 text-sm">Verified Domains</div>
          <div className="text-3xl font-bold text-amber-300 mb-2">
            {loading ? '—' : stats.domains}
          </div>
          <Link href="/app/domains" className="text-amber-400 text-sm hover:underline">
            {stats.domains === 0 ? 'Add first domain' : 'Manage domains'} →
          </Link>
        </div>

        <div className="operator-panel p-6">
          <div className="operator-header mb-2 text-sm">Total Assets</div>
          <div className="text-3xl font-bold text-amber-300 mb-2">
            {loading ? '—' : stats.assets}
          </div>
          <Link href="/app/assets" className="text-amber-400 text-sm hover:underline">
            View inventory →
          </Link>
        </div>

        <div className="operator-panel p-6">
          <div className="operator-header mb-2 text-sm">Open Findings</div>
          <div className={`text-3xl font-bold mb-2 ${stats.findings > 0 ? 'text-red-300' : 'text-green-300'}`}>
            {loading ? '—' : stats.findings}
          </div>
          <Link href="/app/findings" className="text-amber-400 text-sm hover:underline">
            Triage →
          </Link>
        </div>
      </div>

      {stats.domains === 0 && (
        <div className="operator-panel p-6 border-amber-400 border-2">
          <div className="operator-header mb-4">🚀 Getting Started</div>
          <ol className="list-decimal list-inside space-y-2 text-sm">
            <li>
              Go to the <Link href="/app/domains" className="text-amber-400 hover:underline">Domains</Link> section
            </li>
            <li>Enter your root domain (e.g. example.com)</li>
            <li>Add the DNS TXT record to verify ownership</li>
            <li>Click "Verify" — SIGHTLINE will scan immediately</li>
            <li>Monitor assets, findings, and changes in real-time</li>
          </ol>
        </div>
      )}

      <div className="operator-panel p-6">
        <div className="operator-header mb-4">SYSTEM STATUS</div>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>API Status:</span>
            <span className="text-green-400">✓ Operational</span>
          </div>
          <div className="flex justify-between">
            <span>Cron Scans:</span>
            <span className="text-green-400">✓ Enabled</span>
          </div>
          <div className="flex justify-between">
            <span>Last Scan:</span>
            <span className="text-amber-300">Check /api/cron/scan-all</span>
          </div>
        </div>
      </div>
    </div>
  );
}
