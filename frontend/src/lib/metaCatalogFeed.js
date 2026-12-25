const API = process.env.NEXT_PUBLIC_API_URL || 'https://haririamcars.onrender.com/api';
const SITE = 'https://www.hariramcars.com';
export async function availableCars() {
  const r = await fetch(`${API}/cars?limit=1000&status=available`, { next: { revalidate: 300 } });
  if (!r.ok) throw new Error('cars api');
  const d = await r.json();
  return (d.cars || []).filter(c => c.status === 'available' && c.price > 0 && c.images?.[0]?.url);
}
export const esc = v => `"${String(v ?? '').replaceAll('"', '""').replace(/\s+/g, ' ').trim()}"`;
export const year = c => c.registerYear || c.year || c.manufacturingYear;
export const title = c => `${year(c)} ${c.make} ${c.model} ${c.variant || ''}`.trim();
export const link = c => `${SITE}/catalog/${c.slug || c._id}`;
export const desc = c => c.description || `${title(c)}, ${c.fuelType || ''} ${c.transmission || ''}, ${c.kms || ''} km, ${c.ownership || ''}. Registration ${c.registration || ''}. Hariram Motors Surat. Call 9898558222.`;
export const csvResponse = rows => new Response(rows.map(r => r.map(esc).join(',')).join('\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });

// Meta content IDs must be unique per item or Meta drops the duplicates
// (43 rows imported as 41: two cars share the truncated registration "GJ-01").
// Base ID = registration (alphanumeric, upper-case) so full registrations keep
// their existing imported IDs unchanged. A registration that is incomplete
// (<9 chars, e.g. GJ01) or shared by more than one car gets a deterministic
// suffix from the car's slug tail (= last 6 of its _id), which never changes
// for that car. Final pass guarantees uniqueness even if suffixes collide.
const disambiguator = c => String(c.slug || '').split('-').pop().replace(/[^A-Z0-9]/gi, '') || String(c._id || '').slice(-6);
export function contentIds(cars) {
  const bases = cars.map(c => String(c.registration || '').replace(/[^A-Z0-9]/gi, '').toUpperCase());
  const counts = {};
  for (const b of bases) if (b) counts[b] = (counts[b] || 0) + 1;
  const seen = new Set();
  return cars.map((c, i) => {
    const base = bases[i];
    let id = (!base || base.length < 9 || counts[base] > 1)
      ? `${base || 'CAR'}-${disambiguator(c)}`
      : base;
    if (seen.has(id)) { let n = 2; while (seen.has(`${id}-${n}`)) n++; id = `${id}-${n}`; }
    seen.add(id);
    return id;
  });
}
