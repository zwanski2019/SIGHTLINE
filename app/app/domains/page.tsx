'use client';

import { useSession } from 'next-auth/react';
import { useState, useEffect } from 'react';

interface Domain {
  id: string;
  root_domain: string;
  verification_token: string;
  verified: boolean;
  verified_at: string | null;
  created_at: string;
}

export default function DomainsPage() {
  const { data: session } = useSession();
  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDomain, setNewDomain] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDomains();
  }, []);

  const fetchDomains = async () => {
    try {
      const res = await fetch('/api/domains');
      if (res.ok) {
        const data = await res.json();
        setDomains(data.domains);
      }
    } catch (err) {
      console.error('Failed to fetch domains:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!newDomain.trim()) {
      setError('Domain is required');
      return;
    }

    try {
      const res = await fetch('/api/domains', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ root_domain: newDomain }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to add domain');
        return;
      }

      setNewDomain('');
      setShowAddForm(false);
      await fetchDomains();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleVerify = async (domainId: string, token: string) => {
    try {
      const res = await fetch(`/api/domains/${domainId}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });

      if (res.ok) {
        await fetchDomains();
      } else {
        const data = await res.json();
        alert('Verification failed: ' + data.error);
      }
    } catch (err) {
      alert('Verification error: ' + err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Domains</h1>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="operator-input px-4 py-2"
        >
          {showAddForm ? 'Cancel' : '+ Add Domain'}
        </button>
      </div>

      {showAddForm && (
        <div className="operator-panel p-6">
          <div className="operator-header mb-4">ADD NEW DOMAIN</div>
          <form onSubmit={handleAddDomain}>
            <div className="mb-4">
              <label className="block text-sm font-bold mb-2">Root Domain</label>
              <input
                type="text"
                placeholder="example.com"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                className="operator-input w-full"
              />
            </div>
            {error && <div className="text-red-500 text-sm mb-4">{error}</div>}
            <button
              type="submit"
              className="operator-input px-4 py-2 hover:bg-amber-500 hover:text-black"
            >
              Add Domain
            </button>
          </form>
        </div>
      )}

      {loading ? (
        <div>Loading domains...</div>
      ) : domains.length === 0 ? (
        <div className="operator-panel p-6 text-center">
          <p className="text-amber-200">No domains yet. Add one to begin.</p>
        </div>
      ) : (
        <div className="operator-panel overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th>Domain</th>
                <th>Status</th>
                <th>Verification Token</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {domains.map((domain) => (
                <tr key={domain.id}>
                  <td className="font-mono">{domain.root_domain}</td>
                  <td>
                    {domain.verified ? (
                      <span className="text-green-400">✓ Verified</span>
                    ) : (
                      <span className="text-yellow-400">⧗ Pending</span>
                    )}
                  </td>
                  <td className="text-xs font-mono">{domain.verification_token}</td>
                  <td>
                    {!domain.verified && (
                      <button
                        onClick={() => handleVerify(domain.id, domain.verification_token)}
                        className="text-amber-400 hover:underline text-sm"
                      >
                        Verify
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="operator-panel p-6">
        <div className="operator-header mb-4">VERIFICATION INSTRUCTIONS</div>
        <ol className="list-decimal list-inside space-y-2 text-sm">
          <li>Copy the verification token above</li>
          <li>Add a DNS TXT record to your domain with the token</li>
          <li>Format: <span className="font-mono">_sightline.</span> TXT record</li>
          <li>Click "Verify" when ready</li>
          <li>Upon verification, a scan will start automatically</li>
        </ol>
      </div>
    </div>
  );
}
