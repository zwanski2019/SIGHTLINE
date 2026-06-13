'use client';

import { useEffect, useState } from 'react';

interface Finding {
  id: string;
  kind: string;
  title: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'acknowledged' | 'resolved';
  hostname: string;
  asset_type: string;
  root_domain: string;
  created_at: string;
  updated_at: string;
}

const severityColors = {
  critical: { border: 'border-red-600', bg: 'bg-red-900', text: 'text-red-300' },
  high: { border: 'border-red-500', bg: 'bg-red-900', text: 'text-red-300' },
  medium: { border: 'border-yellow-500', bg: 'bg-yellow-900', text: 'text-yellow-300' },
  low: { border: 'border-blue-500', bg: 'bg-blue-900', text: 'text-blue-300' },
};

const statusColors = {
  open: 'text-red-500',
  acknowledged: 'text-yellow-500',
  resolved: 'text-green-500',
};

export default function FindingsPage() {
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'open' | 'acknowledged' | 'resolved'>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    const fetchFindings = async () => {
      try {
        let url = '/api/findings?';
        if (filter !== 'all') url += `status=${filter}&`;
        if (severityFilter !== 'all') url += `severity=${severityFilter}&`;

        const res = await fetch(url);
        const data = await res.json();

        let filtered = data.findings || [];

        if (searchQuery) {
          filtered = filtered.filter(
            (f: Finding) =>
              f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
              f.hostname.toLowerCase().includes(searchQuery.toLowerCase()) ||
              f.root_domain.toLowerCase().includes(searchQuery.toLowerCase())
          );
        }

        setFindings(filtered);
      } catch (err) {
        console.error('Failed to fetch findings:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchFindings();
  }, [filter, severityFilter, searchQuery]);

  const updateStatus = async (findingId: string, newStatus: string) => {
    try {
      await fetch('/api/findings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ findingId, status: newStatus }),
      });
      setFindings((prev) =>
        prev.map((f) => (f.id === findingId ? { ...f, status: newStatus as any } : f))
      );
    } catch (err) {
      console.error('Failed to update finding:', err);
    }
  };

  if (loading) {
    return <div className="text-amber-300">Loading findings...</div>;
  }

  const openCount = findings.filter((f) => f.status === 'open').length;
  const criticalCount = findings.filter((f) => f.severity === 'critical').length;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Findings</h1>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="border border-red-500 p-4 rounded">
          <div className="text-sm text-red-300">Critical/High</div>
          <div className="text-2xl font-bold text-red-500">{criticalCount}</div>
        </div>
        <div className="border border-amber-500 p-4 rounded">
          <div className="text-sm text-amber-300">Open Issues</div>
          <div className="text-2xl font-bold text-amber-500">{openCount}</div>
        </div>
      </div>

      <div className="mb-4 space-y-3">
        <div>
          <input
            type="text"
            placeholder="Search by title, hostname, or domain..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-2 rounded bg-black border border-amber-500 text-amber-500 placeholder-amber-500/50 text-sm"
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          <div className="text-xs text-amber-300">Status:</div>
          {(['all', 'open', 'acknowledged', 'resolved'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-3 py-1 rounded text-sm ${
                filter === status
                  ? 'bg-amber-500 text-black'
                  : 'border border-amber-500 text-amber-300 hover:bg-amber-500/10'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap">
          <div className="text-xs text-amber-300">Severity:</div>
          {(['all', 'critical', 'high', 'medium', 'low'] as const).map((severity) => (
            <button
              key={severity}
              onClick={() => setSeverityFilter(severity)}
              className={`px-3 py-1 rounded text-sm ${
                severityFilter === severity
                  ? 'bg-amber-500 text-black'
                  : 'border border-amber-500 text-amber-300 hover:bg-amber-500/10'
              }`}
            >
              {severity.charAt(0).toUpperCase() + severity.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {findings.map((finding) => {
          const severityColor = severityColors[finding.severity];
          return (
            <div
              key={finding.id}
              className={`border ${severityColor.border} p-4 rounded hover:${severityColor.bg}/20`}
            >
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                  <h3 className="font-bold text-amber-500">{finding.title}</h3>
                  <p className="text-sm text-amber-300 mt-1">
                    {finding.hostname} ({finding.root_domain})
                  </p>
                  <p className="text-xs text-amber-300/70 mt-1">
                    {finding.kind} • {new Date(finding.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex gap-2">
                  <span className={`px-2 py-1 text-sm rounded ${severityColor.text} ${severityColor.bg}`}>
                    {finding.severity}
                  </span>
                  <select
                    value={finding.status}
                    onChange={(e) => updateStatus(finding.id, e.target.value)}
                    className={`px-2 py-1 text-sm rounded bg-black border ${statusColors[finding.status]} cursor-pointer`}
                  >
                    <option value="open">Open</option>
                    <option value="acknowledged">Acknowledged</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
