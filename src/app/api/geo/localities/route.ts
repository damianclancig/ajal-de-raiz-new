import { NextRequest, NextResponse } from 'next/server';
import { getLocalitiesByProvince } from '@/data/argentina-geo/localities';

export async function GET(request: NextRequest) {
  const province = request.nextUrl.searchParams.get('province') || '';
  if (!province.trim()) {
    return NextResponse.json({ province: null, isCaba: false, items: [] });
  }

  const result = getLocalitiesByProvince(province);
  return NextResponse.json(result, {
    headers: {
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
    },
  });
}
