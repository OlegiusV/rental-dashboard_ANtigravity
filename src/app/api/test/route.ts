import { NextResponse } from 'next/server';
import { fetchMergedBookings } from '@/lib/bookingParser';

export const dynamic = 'force-dynamic';

export async function GET() {
  const allBookings = await fetchMergedBookings();
  return NextResponse.json(allBookings);
}
