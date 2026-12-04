import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import clientPromise from '@/lib/mongodb';
import { compare } from 'bcryptjs';
import type { User as DbUser } from '@/lib/types';
import { getDb } from './lib/product-service';
import { ObjectId } from 'mongodb';
import { authConfig } from './auth.config';

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }) {
      if (trigger === 'update' && session?.user) {
        token.name = session.user.name;
        token.picture = session.user.image;
      }

      if (user) {
        token.id = user.id;
        token.isAdmin = user.isAdmin;
        // Fetch full user object on initial sign in to include profile image
        const db = await getDb();
        const usersCollection = db.collection<DbUser>('users');
        const dbUser = await usersCollection.findOne({ _id: new ObjectId(user.id) });
        if (dbUser) {
          token.picture = dbUser.profileImage;
        }
      }
      return token;
    },
  },
  providers: [
    CredentialsProvider({
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) {
          return null;
        }

        const client = await clientPromise;
        const db = client.db('ajal-de-raiz');
        const usersCollection = db.collection<DbUser>('users');

        const user = await usersCollection.findOne({ email: credentials.email as string });

        if (!user || !user.password) {
          return null;
        }

        const isMatch = await compare(credentials.password as string, user.password);

        if (!isMatch) {
          return null;
        }

        return {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          image: user.profileImage,
          isAdmin: user.isAdmin || false,
        };
      },
    }),
  ],
});
