import { availableCars, csvResponse, desc, link, title } from '@/lib/metaCatalogFeed';
export async function GET() {
  const cars = await availableCars();
  const rows = [['id','title','description','availability','condition','price','link','image_link','brand','additional_image_link','google_product_category']];
  for (const c of cars) rows.push([String(c.registration || c._id).replace(/[^A-Z0-9]/gi,''), title(c), desc(c), 'in stock', 'used', `${c.price}.00 INR`, link(c), c.images[0].url, c.make, c.images.slice(1,11).map(i=>i.url).join(','), 'Vehicles & Parts > Vehicles > Motor Vehicles > Cars']);
  return csvResponse(rows);
}
