import { fetchMergedBookings } from './src/lib/bookingParser';

async function run() {
  const bookings = await fetchMergedBookings();
  const augustBookings = bookings.filter(b => b.start.getMonth() === 7 || b.end.getMonth() === 7); // 7 is August

  augustBookings.sort((a, b) => a.start.getTime() - b.start.getTime());

  let totalNights = 0;
  
  console.log('KOMMENDE BESTILLINGER FOR AUGUST 2026');
  console.log('----------------------------------------------------');
  augustBookings.forEach(b => {
    console.log(`Dato: ${b.start.toISOString().split('T')[0]} til ${b.end.toISOString().split('T')[0]}`);
    console.log(`Hytte: ${b.houseName} (${b.platform})`);
    console.log(`Gjester: ${b.guestsCount || 'Ukjent'}`);
    console.log('----------------------------------------------------');
    
    // estimate nights
    const start = b.start.getTime();
    const end = b.end.getTime();
    const nights = Math.round((end - start) / (1000 * 60 * 60 * 24));
    totalNights += nights;
  });
  console.log(`\nTotalt antall bookede netter i August: ${totalNights}`);
}

run();
