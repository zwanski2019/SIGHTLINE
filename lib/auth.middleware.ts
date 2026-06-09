import { getServerSession } from 'next-auth/next';
import { handler } from './auth';
import { redirect } from 'next/navigation';

export async function requireAuth() {
  const session = await getServerSession(handler);
  if (!session) {
    redirect('/login');
  }
  return session;
}

export async function requireOrgId() {
  const session = await requireAuth();
  if (!session.user?.org_id) {
    throw new Error('User missing org_id');
  }
  return session.user.org_id;
}
