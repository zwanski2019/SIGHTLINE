'use client';

import { signIn } from 'next-auth/react';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError('Invalid email or password');
      setLoading(false);
    } else {
      router.push('/app');
    }
  };

  return (
    <div className="max-w-md w-full operator-panel p-8">
      <div className="operator-header mb-6">SIGHTLINE — OPERATOR LOGIN</div>

      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-sm font-bold mb-2">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="operator-input w-full"
            placeholder="operator@sightline.app"
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-bold mb-2">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="operator-input w-full"
            placeholder="••••••••"
          />
        </div>

        {error && <div className="text-red-500 mb-4 text-sm">{error}</div>}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2 px-4 operator-input hover:bg-amber-500 hover:text-black disabled:opacity-50"
        >
          {loading ? 'Authenticating...' : 'Sign In'}
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-amber-300">
        No account?{' '}
        <Link href="/register" className="hover:text-amber-100 underline">
          Register here
        </Link>
      </div>

      <div className="mt-4 text-xs text-amber-700 border-t border-amber-700 pt-4">
        <p className="font-bold mb-2">Demo Credentials:</p>
        <p>Email: demo@sightline.app</p>
        <p>Password: demo123</p>
      </div>
    </div>
  );
}
