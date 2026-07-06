import { houses } from './src/config/houses';
import ical from 'node-ical';

async function test() {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  for (const house of houses) {
    if (house.name !== 'Retreat by the Falls' && house.name !== 'Mountain & Lake Haven') continue;
    console.log('--- ' + house.name + ' ---');
    for (const feed of house.icalUrls) {
        const response = await fetch(feed.url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        const text = await response.text();
        const events = ical.parseICS(text);
        for (const key in events) {
          const e = events[key];
          if (e.type === 'VEVENT') {
            const start = new Date(e.start);
            const end = new Date(e.end);
            if (start.getMonth() === 6) { // July
                let summary = 'unknown';
                if (typeof e.summary === 'string') summary = e.summary;
                else if (e.summary && typeof e.summary === 'object' && 'val' in e.summary) summary = (e.summary as any).val;
                console.log(`[${feed.platform}]`, start.toISOString().substring(0,10), 'to', end.toISOString().substring(0,10), summary);
            }
          }
        }
    }
  }
}
test();
