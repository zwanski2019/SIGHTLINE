'use client';

import { useSession, signOut } from 'next-auth/react';
import { useState, useEffect } from 'react';

interface Webhook {
  id: string;
  name: string;
  url: string;
  type: string;
  events: string[];
  enabled: boolean;
}

interface ScanSchedule {
  frequency: 'hourly' | 'daily' | 'weekly' | 'monthly';
  enabled: boolean;
}

export default function SettingsPage() {
  const { data: session } = useSession();
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [schedule, setSchedule] = useState<ScanSchedule>({ frequency: 'daily', enabled: true });
  const [showWebhookForm, setShowWebhookForm] = useState(false);
  const [webhookForm, setWebhookForm] = useState({ name: '', url: '', type: 'discord' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [webhooksRes, scheduleRes] = await Promise.all([
        fetch('/api/webhooks'),
        fetch('/api/scan-schedule'),
      ]);

      if (webhooksRes.ok) {
        const data = await webhooksRes.json();
        setWebhooks(data.webhooks || []);
      }

      if (scheduleRes.ok) {
        const data = await scheduleRes.json();
        setSchedule(data.schedules[0] || { frequency: 'daily', enabled: true });
      }
    } catch (err) {
      console.error('Failed to fetch settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...webhookForm,
          events: ['finding.new', 'finding.updated'],
        }),
      });

      if (res.ok) {
        setWebhookForm({ name: '', url: '', type: 'discord' });
        setShowWebhookForm(false);
        await fetchData();
      }
    } catch (err) {
      console.error('Failed to add webhook:', err);
    }
  };

  const handleDeleteWebhook = async (webhookId: string) => {
    try {
      await fetch(`/api/webhooks?id=${webhookId}`, { method: 'DELETE' });
      await fetchData();
    } catch (err) {
      console.error('Failed to delete webhook:', err);
    }
  };

  const handleScheduleChange = async (frequency: ScanSchedule['frequency']) => {
    try {
      await fetch('/api/scan-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ frequency, enabled: true }),
      });
      setSchedule({ frequency, enabled: true });
    } catch (err) {
      console.error('Failed to update schedule:', err);
    }
  };

  const handleExport = async (format: 'json' | 'csv') => {
    const url = `/api/findings/export?format=${format}`;
    window.location.href = url;
  };

  if (loading) {
    return <div className="text-amber-300">Loading settings...</div>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      <div className="space-y-6">
        {/* Account Section */}
        <div className="border border-amber-500 p-6 rounded">
          <h2 className="text-xl font-bold mb-4">Account</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-sm text-amber-300 mb-1">Email</label>
              <p className="text-amber-500">{session?.user?.email}</p>
            </div>
            <div>
              <label className="block text-sm text-amber-300 mb-1">Organization</label>
              <p className="text-amber-500">{(session?.user as any)?.org_name || 'Demo Org'}</p>
            </div>
            <div>
              <label className="block text-sm text-amber-300 mb-1">Role</label>
              <p className="text-amber-500">{(session?.user as any)?.role || 'Admin'}</p>
            </div>
          </div>
        </div>

        {/* Scan Schedule */}
        <div className="border border-amber-500 p-6 rounded">
          <h2 className="text-xl font-bold mb-4">Scan Schedule</h2>
          <p className="text-sm text-amber-300 mb-4">
            How frequently SIGHTLINE scans your domains for changes
          </p>
          <div className="flex gap-2">
            {(['hourly', 'daily', 'weekly', 'monthly'] as const).map((freq) => (
              <button
                key={freq}
                onClick={() => handleScheduleChange(freq)}
                className={`px-3 py-2 rounded text-sm ${
                  schedule.frequency === freq
                    ? 'bg-amber-500 text-black'
                    : 'border border-amber-500 text-amber-300 hover:bg-amber-500/10'
                }`}
              >
                {freq.charAt(0).toUpperCase() + freq.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Webhooks */}
        <div className="border border-amber-500 p-6 rounded">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Webhook Alerts</h2>
            <button
              onClick={() => setShowWebhookForm(!showWebhookForm)}
              className="px-3 py-1 text-sm border border-amber-500 text-amber-300 rounded hover:bg-amber-500/10"
            >
              {showWebhookForm ? 'Cancel' : '+ Add Webhook'}
            </button>
          </div>

          {showWebhookForm && (
            <form onSubmit={handleAddWebhook} className="mb-4 p-4 border border-amber-500/30 rounded">
              <div className="space-y-3 mb-4">
                <div>
                  <label className="block text-sm text-amber-300 mb-1">Name</label>
                  <input
                    type="text"
                    placeholder="My Discord Alerts"
                    value={webhookForm.name}
                    onChange={(e) => setWebhookForm({ ...webhookForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-black border border-amber-500 text-amber-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-amber-300 mb-1">Webhook URL</label>
                  <input
                    type="url"
                    placeholder="https://discord.com/api/webhooks/..."
                    value={webhookForm.url}
                    onChange={(e) => setWebhookForm({ ...webhookForm, url: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-black border border-amber-500 text-amber-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-amber-300 mb-1">Type</label>
                  <select
                    value={webhookForm.type}
                    onChange={(e) => setWebhookForm({ ...webhookForm, type: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-black border border-amber-500 text-amber-500"
                  >
                    <option value="discord">Discord</option>
                    <option value="slack">Slack</option>
                    <option value="generic">Generic Webhook</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-amber-500 text-black rounded hover:bg-amber-400"
              >
                Add Webhook
              </button>
            </form>
          )}

          {webhooks.length === 0 ? (
            <p className="text-amber-300 text-sm">No webhooks configured</p>
          ) : (
            <div className="space-y-2">
              {webhooks.map((webhook) => (
                <div
                  key={webhook.id}
                  className="flex justify-between items-center p-3 border border-amber-500/30 rounded"
                >
                  <div>
                    <p className="font-bold text-amber-300">{webhook.name}</p>
                    <p className="text-xs text-amber-300/70">{webhook.type}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteWebhook(webhook.id)}
                    className="px-2 py-1 text-xs text-red-400 hover:bg-red-900/30 rounded"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Export Data */}
        <div className="border border-amber-500 p-6 rounded">
          <h2 className="text-xl font-bold mb-4">Export Data</h2>
          <p className="text-sm text-amber-300 mb-4">Download your findings for analysis</p>
          <div className="flex gap-2">
            <button
              onClick={() => handleExport('json')}
              className="px-4 py-2 border border-amber-500 text-amber-300 rounded hover:bg-amber-500/10"
            >
              Export JSON
            </button>
            <button
              onClick={() => handleExport('csv')}
              className="px-4 py-2 border border-amber-500 text-amber-300 rounded hover:bg-amber-500/10"
            >
              Export CSV
            </button>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="border border-red-500 p-6 rounded">
          <h2 className="text-xl font-bold mb-4">Danger Zone</h2>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="px-4 py-2 bg-red-900 text-red-300 rounded hover:bg-red-800"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
