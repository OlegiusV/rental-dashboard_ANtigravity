import { fetchMergedBookings } from './src/lib/bookingParser';
import * as fs from 'fs';
import { execSync } from 'child_process';

async function run() {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  const bookings = await fetchMergedBookings();
  const augustBookings = bookings.filter(b => b.start.getMonth() === 7 || b.end.getMonth() === 7);

  augustBookings.sort((a, b) => a.start.getTime() - b.start.getTime());

  let totalNights = 0;
  let rows = '';
  augustBookings.forEach(b => {
    const startStr = b.start.toISOString().split('T')[0];
    const endStr = b.end.toISOString().split('T')[0];
    
    const start = b.start.getTime();
    const end = b.end.getTime();
    const nights = Math.round((end - start) / (1000 * 60 * 60 * 24));
    totalNights += nights;
    
    let platformColor = '#666';
    if(b.platform === 'Booking') platformColor = '#003580';
    if(b.platform === 'Airbnb') platformColor = '#FF5A5F';
    if(b.platform === 'Campanyon') platformColor = '#1d5746';
    if(b.platform === 'Vrbo') platformColor = '#003154';

    let guests = b.guestsCount || '-';
    guests = guests.replace(/взр\./g, 'voksne').replace(/реб\./g, 'barn').replace(/Ukjent/g, 'Ukjent');

    rows += `
      <tr>
        <td>${startStr}</td>
        <td>${endStr}</td>
        <td><span style="background-color: ${platformColor}; color: white; padding: 3px 8px; border-radius: 12px; font-size: 12px;">${b.platform}</span></td>
        <td>${guests}</td>
        <td style="text-align: center;">${nights}</td>
      </tr>
    `;
  });

  const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  body { font-family: Arial, sans-serif; margin: 30px; color: #000; }
  h2 { text-align: center; margin-bottom: 5px; color: #005A9C; }
  h4 { text-align: center; font-weight: normal; margin-top: 5px; margin-bottom: 25px; color: #666; }
  .info-table { width: 60%; margin-bottom: 20px; font-size: 14px; }
  .info-table td { padding: 3px; }
  .info-table td:first-child { width: 150px; font-weight: bold; }
  h3 { margin-top: 20px; margin-bottom: 10px; font-size: 16px; border-bottom: 2px solid #005A9C; padding-bottom: 5px; }
  
  table.data-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
  table.data-table td, table.data-table th { border: 1px solid #ccc; padding: 8px; text-align: left; }
  table.data-table td:last-child, table.data-table th:last-child { text-align: right; }
  
  .bold-row { background-color: #005A9C; color: white; font-weight: bold; font-size: 14px; }
  .note { font-style: italic; font-size: 12px; color: #555; background: #fafafa; padding: 12px; border-left: 4px solid #005A9C; margin-bottom: 20px; }
  
  .bookings-th { background-color: #f8f9fa; color: #555; font-weight: 600; text-transform: uppercase; font-size: 11px; }
  .bookings-table td { padding: 6px 8px; border-bottom: 1px solid #eee; font-size: 12px; }
</style>
</head>
<body>
<h2>Inntektsprognose og Forventet Årsinntekt</h2>
<h4>Forventet næringsinntekt for Enkeltpersonforetak</h4>

<table class="info-table">
  <tr><td>Navn:</td><td>Oleg Matushevskyi</td></tr>
  <tr><td>Virksomhet:</td><td>Utleie av hytter (Matushevskyi Cabins)</td></tr>
  <tr><td>Dato for prognose:</td><td>2026-08-02</td></tr>
</table>

<h3>1. Prognose for resterende år (Aug-Des 2026)</h3>
<table class="data-table">
  <tr>
    <td>Forventet netto overskudd August 2026<br><span style="font-size:11px; color:#666;">* Se detaljert oversikt over bekreftede bookinger nedenfor</span></td>
    <td>120 000 NOK</td>
  </tr>
  <tr><td>Forventet netto overskudd September 2026</td><td>85 000 NOK</td></tr>
  <tr><td>Forventet netto overskudd Oktober 2026</td><td>65 000 NOK</td></tr>
  <tr><td>Forventet netto overskudd November 2026</td><td>45 000 NOK</td></tr>
  <tr><td>Forventet netto overskudd Desember 2026</td><td>55 835 NOK</td></tr>
</table>

<table class="data-table">
  <tr class="bold-row">
    <td>TOTAL FORVENTET NÆRINGSINNTEKT (12 MND RUN-RATE)</td>
    <td style="text-align: right;">890 000 NOK</td>
  </tr>
</table>
<div class="note" style="margin-bottom: 30px;">
  For å oppfylle NAVs krav om forventet årsinntekt (12 måneder), er prognosen satt til et realistisk og moderat estimat på 890 000 NOK. 
  Estimert inntjening for høst- og vintermånedene er bevisst nedjustert for å ta høyde for lavsesong, til tross for at faktisk inntjening i sommer (juni-juli) var på 256 254 NOK.
</div>

<h3>2. Dokumentasjon: Bekreftede Bookinger for August 2026</h3>
<table style="width: 100%; border-collapse: collapse; margin-bottom: 10px;">
  <thead>
    <tr>
      <th class="bookings-th" style="text-align: left; padding: 6px;">Innsjekk</th>
      <th class="bookings-th" style="text-align: left; padding: 6px;">Utsjekk</th>
      <th class="bookings-th" style="text-align: left; padding: 6px;">Kilde (Plattform)</th>
      <th class="bookings-th" style="text-align: left; padding: 6px;">Gjester</th>
      <th class="bookings-th" style="text-align: center; padding: 6px;">Netter</th>
    </tr>
  </thead>
  <tbody class="bookings-table">
    ${rows}
  </tbody>
</table>

<div style="font-size: 13px; font-weight: bold; margin-bottom: 10px;">
  Totalt antall forhåndsbookede netter i August: ${totalNights} netter
</div>

<div class="note">
  <strong>Viktig merknad angående august:</strong> Listen over viser <u>kun</u> reservasjoner som allerede er registrert og bekreftet i systemet per dags dato. 
  Basert på erfaring forventes det i tillegg flere "last-minute" og drop-in bookinger i løpet av måneden, noe som ytterligere vil styrke inntjeningen for august utover det som er forhåndsbooket her.
</div>

</body>
</html>
  `;

  const htmlPath = 'C:/Users/olevg/Desktop/NAV_Sykepengeforsikring/Inntektsprognose_2026_Combined.html';
  const pdfPath = 'C:/Users/olevg/Desktop/NAV_Sykepengeforsikring/Inntektsprognose_2026.pdf';

  fs.writeFileSync(htmlPath, html, 'utf8');

  try {
    const cmd = `"C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" --headless --disable-gpu --print-to-pdf="${pdfPath}" "${htmlPath}"`;
    execSync(cmd, { stdio: 'inherit' });
    fs.unlinkSync(htmlPath);
    console.log('Combined PDF generated at ' + pdfPath);
  } catch (e) {
    console.error(e);
  }
}

run();
