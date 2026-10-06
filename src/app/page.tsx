import { fetchMergedBookings } from '@/lib/bookingParser';
import { houses } from '@/config/houses';
import { addDays, eachDayOfInterval } from 'date-fns';
import CalendarClient from './CalendarClient';
import { getFikenExpenseSummary } from '@/lib/fikenExpenses';
import ExpenseCategories from '@/components/ExpenseCategories';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function CalendarPage() {
  const [allBookings, expenseSummary] = await Promise.all([
    fetchMergedBookings(),
    getFikenExpenseSummary(),
  ]);
  const activeBookings = allBookings.filter(b => b.status !== 'Отменена');
  
  // Start from June 1st 2026 to show all summer bookings
  const startOfSeason = new Date(Date.UTC(2026, 5, 1, 0, 0, 0)); // June 1, 2026, UTC midnight
  const endOfSeason = addDays(startOfSeason, 214); // 214 days covers June -> end of December
  
  const days = eachDayOfInterval({ start: startOfSeason, end: endOfSeason });
  const cellWidth = 130; // Fixed width for each day cell

  // Serialize dates to pass to Client Component
  const activeBookingsSerialized = activeBookings.map(b => ({
    ...b,
    start: b.start.toISOString(),
    end: b.end.toISOString()
  }));

  const daysSerialized = days.map(d => d.toISOString());

  const romanticBookings = activeBookingsSerialized.filter(b => b.houseId === '3');
  console.log('--- PAGE.TSX RENDER: Romantic Bookings Count:', romanticBookings.length);
  romanticBookings.forEach(b => console.log('Booking:', b.start, b.summary));

  return (
    <>
      <CalendarClient
        activeBookings={activeBookingsSerialized}
        daysStr={daysSerialized}
        housesData={houses}
        cellWidth={cellWidth}
        startOfSeasonStr={startOfSeason.toISOString()}
      />
      <ExpenseCategories summary={expenseSummary} />
    </>
  );
}
