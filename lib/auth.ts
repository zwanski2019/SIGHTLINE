import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { query } from './db/client';
import bcrypt from 'bcryptjs';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        try {
          const users = await query<any>(
            `SELECT users.id, users.email, users.password_hash, users.org_id, users.role, orgs.name as org_name
             FROM users JOIN orgs ON users.org_id = orgs.id
             WHERE users.email = $1`,
            [credentials.email]
          );

          if (users.length === 0) {
            return null;
          }

          const u = users[0];
          const pwMatch = await bcrypt.compare(credentials.password, u.password_hash);

          if (!pwMatch) {
            return null;
          }

          return {
            id: u.id,
            email: u.email,
            org_id: u.org_id,
            org_name: u.org_name,
            role: u.role,
          } as any;
        } catch (err) {
          console.error('[auth] Authorization error:', err);
          return null;
        }
      },
    }),
  ],
  pages: {
    signIn: '/login',
    error: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    async jwt({ token, user }: any) {
      if (user) {
        token.id = user.id;
        token.org_id = user.org_id;
        token.org_name = user.org_name;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }: any) {
      if (session.user) {
        session.user.id = token.id;
        session.user.org_id = token.org_id;
        session.user.org_name = token.org_name;
        session.user.role = token.role;
      }
      return session;
    },
  },
};

import NextAuth from 'next-auth';
export const handler = NextAuth(authOptions);
