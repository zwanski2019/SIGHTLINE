'use client';

import { useSession, signOut } from 'next-auth/react';

export default function SettingsPage() {
  const { data: session } = useSession();

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      <div className="space-y-6">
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

        <div className="border border-amber-500 p-6 rounded">
          <h2 className="text-xl font-bold mb-4">Scan Configuration</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm">Automatic scans</label>
              <input type="checkbox" defaultChecked className="w-4 h-4" />
            </div>
            <div className="flex items-center justify-between">
              <label className="text-sm">Email notifications</label>
              <input type="checkbox" defaultChecked className="w-4 h-4" />
            </div>
            <div className="flex items-center justify-between">
              <label className="text-sm">Slack integration</label>
              <input type="checkbox" className="w-4 h-4" />
            </div>
          </div>
        </div>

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
