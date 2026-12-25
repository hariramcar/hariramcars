import { availableCars, contentIds, csvResponse, desc, link, title } from '@/lib/metaCatalogFeed';
export async function GET() {
  const cars = await availableCars();
  const ids = contentIds(cars);
  const rows = [['id','title','description','availability','condition','price','link','image_link','brand','additional_image_link','google_product_category']];
  cars.forEach((c, i) => rows.push([ids[i], title(c), desc(c), 'in stock', 'used', `${c.price}.00 INR`, link(c), c.images[0].url, c.make, c.images.slice(1,11).map(img=>img.url).join(','), 'Vehicles & Parts > Vehicles > Motor Vehicles > Cars']));
  return csvResponse(rows);
}
