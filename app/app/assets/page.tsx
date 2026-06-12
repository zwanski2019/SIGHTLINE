'use client';

import { useEffect, useState } from 'react';

interface Asset {
  id: string;
  hostname: string;
  ip: string | null;
  asset_type: string;
  is_active: boolean;
  root_domain: string;
  snapshot_count: number;
  finding_count: number;
  last_snapshot: string | null;
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const res = await fetch('/api/assets');
        const data = await res.json();
        setAssets(data.assets || []);
      } catch (err) {
        console.error('Failed to fetch assets:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAssets();
  }, []);

  const activeCount = assets.filter((a) => a.is_active).length;
  const issueCount = assets.filter((a) => a.finding_count > 0).length;

  if (loading) {
    return <div className="text-amber-300">Loading assets...</div>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Assets</h1>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="border border-amber-500 p-4 rounded">
          <div className="text-sm text-amber-300">Total Assets</div>
          <div className="text-2xl font-bold text-amber-500">{assets.length}</div>
        </div>
        <div className="border border-green-500 p-4 rounded">
          <div className="text-sm text-green-300">Active</div>
          <div className="text-2xl font-bold text-green-500">{activeCount}</div>
        </div>
        <div className="border border-red-500 p-4 rounded">
          <div className="text-sm text-red-300">With Issues</div>
          <div className="text-2xl font-bold text-red-500">{issueCount}</div>
        </div>
      </div>

      <div className="border border-amber-500 rounded overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-amber-500 bg-amber-500/10">
            <tr>
              <th className="text-left px-4 py-3">Hostname</th>
              <th className="text-left px-4 py-3">Type</th>
              <th className="text-left px-4 py-3">Domain</th>
              <th className="text-right px-4 py-3">Snapshots</th>
              <th className="text-right px-4 py-3">Issues</th>
              <th className="text-left px-4 py-3">Last Snapshot</th>
            </tr>
          </thead>
          <tbody>
            {assets.map((asset) => (
              <tr
                key={asset.id}
                className="border-b border-amber-500/30 hover:bg-amber-500/5"
              >
                <td className="px-4 py-3 font-mono text-xs">{asset.hostname}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-1 bg-amber-500/20 text-amber-300 rounded text-xs">
                    {asset.asset_type}
                  </span>
                </td>
                <td className="px-4 py-3 text-amber-300">{asset.root_domain}</td>
                <td className="px-4 py-3 text-right">{asset.snapshot_count}</td>
                <td className="px-4 py-3 text-right">
                  {asset.finding_count > 0 ? (
                    <span className="text-red-500">{asset.finding_count}</span>
                  ) : (
                    <span className="text-green-500">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-amber-300/70">
                  {asset.last_snapshot
                    ? new Date(asset.last_snapshot).toLocaleDateString()
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
