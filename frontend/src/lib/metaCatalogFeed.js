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
