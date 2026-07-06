import { houses } from './src/config/houses';
import ical from 'node-ical';

async function test() {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  for (const house of houses) {
    console.log('--- ' + house.name + ' ---');
    for (const feed of house.icalUrls) {
      if (feed.platform === 'Booking') {
        const response = await fetch(feed.url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        const text = await response.text();
        const events = ical.parseICS(text);
        const julyEvents = [];
        for (const key in events) {
          const e = events[key];
          if (e.type === 'VEVENT') {
            const start = new Date(e.start);
            const end = new Date(e.end);
            if (start.getMonth() === 6 && start.getDate() >= 4 && start.getDate() <= 15) {
              julyEvents.push({start, end});
            }
          }
        }
        julyEvents.sort((a,b) => a.start.getTime() - b.start.getTime());
        for (const e of julyEvents) {
            console.log(e.start.toISOString().substring(0, 10), 'to', e.end.toISOString().substring(0, 10));
        }
      }
    }
  }
}
test();
