import { fetchMergedBookings } from './src/lib/bookingParser';

async function test() {
  const allBookings = await fetchMergedBookings();
  const julyBookings = allBookings.filter(b => 
    b.houseName.includes('Retreat by the Falls') &&
    b.start.getMonth() === 6
  );
  
  for (const b of julyBookings) {
    console.log(b.start.toISOString().substring(0, 10), 'to', b.end.toISOString().substring(0, 10), b.summary, b.source);
  }
}

test();
