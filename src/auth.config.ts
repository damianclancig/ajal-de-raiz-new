import type { NextAuthConfig } from 'next-auth';

export const authConfig = {
  pages: {
    signIn: '/login',
    error: '/login',
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isAdmin = Boolean(auth?.user?.isAdmin);
      const isOnAdmin = nextUrl.pathname.startsWith('/admin');

      if (isOnAdmin) {
        if (isLoggedIn && isAdmin) return true;
        if (isLoggedIn) return Response.redirect(new URL('/', nextUrl));
        return false;
      }

      const isTryingToCompleteProfile = nextUrl.pathname === '/register/complete-profile';
      const isOnAuthPages = nextUrl.pathname.startsWith('/login') || nextUrl.pathname.startsWith('/register');

      if (isLoggedIn && isOnAuthPages) {
        if (isTryingToCompleteProfile) {
          return true;
        }
        return Response.redirect(new URL('/', nextUrl));
      }

      return true;
    },
    session({ session, token }) {
      if (token.sub && session.user) {
        session.user.id = token.sub;
      }
      if (session.user) {
        session.user.isAdmin = Boolean(token.isAdmin);
        if (token.picture) {
          session.user.image = token.picture as string;
        }
      }
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
