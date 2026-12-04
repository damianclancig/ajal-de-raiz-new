import NextAuth from 'next-auth';
import { authConfig } from '@/auth.config';

export default NextAuth(authConfig).auth;

export const config = {
  matcher: ['/admin', '/admin/:path*', '/login', '/register', '/register/:path*'],
};
