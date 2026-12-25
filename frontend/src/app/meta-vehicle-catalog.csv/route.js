import { availableCars, contentIds, csvResponse, desc, link, title, year } from '@/lib/metaCatalogFeed';
const body = c => /suv/i.test(c.bodyType||'') ? 'SUV' : /hatch/i.test(c.bodyType||'') ? 'HATCHBACK' : /convert/i.test(c.bodyType||'') ? 'CONVERTIBLE' : /coupe/i.test(c.bodyType||'') ? 'COUPE' : /van|muv|mpv/i.test(c.bodyType||'') ? 'MINIVAN' : 'SEDAN';
export async function GET() {
  const cars = await availableCars();
  const ids = contentIds(cars);
  const rows = [['vehicle_id','title','description','url','make','model','year','trim','mileage.value','mileage.unit','image[0].url','body_style','price','exterior_color','state_of_vehicle','availability','address.city','address.region','address.country','latitude','longitude','fuel_type','transmission','dealer_phone']];
  cars.forEach((c, i) => rows.push([ids[i], title(c), desc(c), link(c), c.make, c.model, year(c), c.variant||'', c.kms||0, 'KILOMETERS', c.images[0].url, body(c), `${c.price}.00 INR`, c.color||'Unknown', 'Used', 'available', 'Surat', 'Gujarat', 'IN', '21.1702', '72.8311', c.fuelType||'', c.transmission||'', '+919898558222']));
  return csvResponse(rows);
}
