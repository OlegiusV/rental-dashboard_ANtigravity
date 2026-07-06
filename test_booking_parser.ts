import { fetchMergedBookings } from './src/lib/bookingParser';

async function run() {
  const bookings = await fetchMergedBookings();
  const romanticBookings = bookings.filter(b => b.houseId === '3');
  console.log('Romantic bookings details:');
  romanticBookings.forEach(b => console.log(b.start.toISOString(), b.end.toISOString(), b.source, b.platform, b.summary));
}

run();
