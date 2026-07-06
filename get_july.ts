import { fetchMergedBookings } from './src/lib/bookingParser';

async function run() {
  const bookings = await fetchMergedBookings();
  const julyBookings = bookings.filter(b => b.start.getMonth() === 6 || b.end.getMonth() === 6); // 6 is July

  julyBookings.sort((a, b) => a.start.getTime() - b.start.getTime());

  console.log(JSON.stringify(julyBookings.map(b => ({
    houseId: b.houseId,
    houseName: b.houseName,
    start: b.start.toISOString().split('T')[0],
    end: b.end.toISOString().split('T')[0],
    platform: b.platform,
    summary: b.summary,
    guestsCount: b.guestsCount
  })), null, 2));
}

run();
