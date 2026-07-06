const icalEv = { start: new Date('2026-07-06T12:00:00Z'), end: new Date('2026-07-12T12:00:00Z') };
const mdEv = { start: new Date('2026-07-04T12:00:00Z'), end: new Date('2026-07-07T12:00:00Z') };

let currentSegments = [icalEv];
const nextSegments = [];
for (const seg of currentSegments) {
  if (seg.start < mdEv.end && seg.end > mdEv.start) {
    if (seg.start < mdEv.start) {
      nextSegments.push({ ...seg, end: mdEv.start });
    }
    if (seg.end > mdEv.end) {
      nextSegments.push({ ...seg, start: mdEv.end });
    }
  } else {
    nextSegments.push(seg);
  }
}
console.log(nextSegments);
