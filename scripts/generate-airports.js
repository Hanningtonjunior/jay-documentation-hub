const fs = require('fs');
const path = require('path');
const https = require('https');
const { pipeline } = require('stream');
const { promisify } = require('util');
const stream = require('stream');
const pipelineAsync = promisify(pipeline);

// ─── URLs ────────────────────────────────────────────────────────
const OURAIRPORTS_URL =
  'https://davidmegginson.github.io/ourairports-data/airports.csv';
const OPENFLIGHTS_URL =
  'https://raw.githubusercontent.com/jpatokal/openflights/master/data/airports.dat';

// ─── Helper: fetch CSV as text ──────────────────────────────────
function fetchData(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode} for ${url}`));
          return;
        }
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve(data));
        res.on('error', reject);
      })
      .on('error', reject);
  });
}

// ─── Parse CSV (OurAirports) ────────────────────────────────────
function parseOurAirports(csv) {
  const lines = csv.split('\n').filter((line) => line.trim());
  const headers = lines[0].split(',').map((h) => h.replace(/^"|"$/g, ''));
  const airports = [];

  for (let i = 1; i < lines.length; i++) {
    const row = lines[i].split(',').map((s) => s.replace(/^"|"$/g, ''));
    if (row.length < headers.length) continue;

    const record = {};
    headers.forEach((h, idx) => (record[h] = row[idx] || ''));

    // Skip non-airport types (we only want large, medium, small)
    const type = record.type || '';
    if (!['large_airport', 'medium_airport', 'small_airport'].includes(type))
      continue;

    const iata = record.iata_code || '';
    const icao = record.ident || '';
    const name = record.name || '';
    const city = record.municipality || '';
    const country = record.iso_country || '';
    const lat = parseFloat(record.latitude_deg);
    const lon = parseFloat(record.longitude_deg);

    // Must have IATA and valid coordinates
    if (!iata || isNaN(lat) || isNaN(lon)) continue;

    airports.push({
      iata,
      icao,
      city,
      country,
      name,
      lat,
      lon,
    });
  }

  return airports;
}

// ─── Parse OpenFlights ──────────────────────────────────────────
function parseOpenFlights(csv) {
  const lines = csv.split('\n').filter((line) => line.trim());
  const airports = [];

  for (const line of lines) {
    const parts = line.split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
    if (parts.length < 8) continue;

    const iata = parts[4] || '';
    const icao = parts[5] || '';
    const name = parts[1] || '';
    const city = parts[2] || '';
    const country = parts[3] || '';
    const lat = parseFloat(parts[6]);
    const lon = parseFloat(parts[7]);

    if (!iata || isNaN(lat) || isNaN(lon)) continue;

    airports.push({
      iata,
      icao,
      city,
      country,
      name,
      lat,
      lon,
    });
  }

  return airports;
}

// ─── Merge: OurAirports wins on ICAO/name, but OpenFlights may have better country/city ──
function mergeAirports(our, open) {
  const map = new Map();

  // Insert OpenFlights first (as base)
  open.forEach((a) => {
    map.set(a.iata, { ...a });
  });

  // Override with OurAirports (more accurate fields)
  our.forEach((a) => {
    const existing = map.get(a.iata);
    if (existing) {
      // Merge: keep OurAirports values for name, city, country, lat, lon if they are non-empty
      existing.name = a.name || existing.name;
      existing.city = a.city || existing.city;
      existing.country = a.country || existing.country;
      existing.lat = a.lat || existing.lat;
      existing.lon = a.lon || existing.lon;
      existing.icao = a.icao || existing.icao;
    } else {
      map.set(a.iata, { ...a });
    }
  });

  return Array.from(map.values());
}

// ─── Main ──────────────────────────────────────────────────────
async function main() {
  console.log('📥 Downloading OurAirports...');
  const ourCsv = await fetchData(OURAIRPORTS_URL);
  console.log('📥 Downloading OpenFlights...');
  const openCsv = await fetchData(OPENFLIGHTS_URL);

  console.log('⚙️ Parsing datasets...');
  const ourAirports = parseOurAirports(ourCsv);
  const openFlights = parseOpenFlights(openCsv);

  console.log(`OurAirports: ${ourAirports.length} airports`);
  console.log(`OpenFlights: ${openFlights.length} airports`);

  console.log('🔀 Merging...');
  const merged = mergeAirports(ourAirports, openFlights);

  // Remove duplicates by IATA (already handled in merge)
  // Sort by country, city, name
  merged.sort((a, b) => {
    if (a.country !== b.country) return a.country.localeCompare(b.country);
    if (a.city !== b.city) return a.city.localeCompare(b.city);
    return a.name.localeCompare(b.name);
  });

  // Output minified JSON
  const outputPath = path.join(
  __dirname,
  "../public/data/airports.json"
);
  fs.writeFileSync(outputPath, JSON.stringify(merged), 'utf8');

  console.log(`✅ Generated ${merged.length} airports in ${outputPath}`);
  console.log(`📦 File size: ${(fs.statSync(outputPath).size / 1024).toFixed(1)} KB`);
}

main().catch(console.error);