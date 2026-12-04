/*
 * Copyright 2026 Clancig FullstackWeb
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */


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
