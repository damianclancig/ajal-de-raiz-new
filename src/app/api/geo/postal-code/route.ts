import { NextRequest, NextResponse } from 'next/server';
import { resolvePostalCodeLocation } from '@/data/argentina-geo/localities';

export async function GET(request: NextRequest) {
  const cp = request.nextUrl.searchParams.get('cp') || '';
  const result = resolvePostalCodeLocation(cp);
  return NextResponse.json(result, {
    headers: {
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
    },
  });
}
