// Server-side generation of the approved Hariram Motors car PDF.
// Save button downloads /car-pdf/<slug>. Response is CDN-cached, so
// repeat downloads are near-instant; cache refreshes in background.
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import QRCode from 'qrcode';
import { extractImageUrl } from '@/lib/utils';

export const runtime = 'nodejs';

const NAVY = [0.043, 0.122, 0.29];
const YELLOW = [1, 0.769, 0];
const GREY = [0.353, 0.392, 0.447];
const LIGHT = [0.933, 0.945, 0.965];
const DARK = [0.078, 0.094, 0.122];
const PHONE = '+91 98985 58222';
const ADDRESS =
  'Hariram Motors, Simada Canal BRTS Road, near Setubandh Hills, Varachha, Surat';

export function inr(n) {
  const s = String(Math.round(Number(n) || 0));
  if (s.length <= 3) return s;
  const last = s.slice(-3);
  let rest = s.slice(0, -3);
  const parts = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest) parts.unshift(rest);
  return [...parts, last].join(',');
}

function lakh(n) {
  return n >= 100000 ? `₹${(n / 100000).toFixed(2)} Lakh` : `₹${inr(n)}`;
}

// Fetch an image as HD JPEG (max ~1280px) via image CDN conversion.
async function fetchJpeg(url) {
  const bare = url.replace(/^https?:\/\//, '');
  const converted = `https://images.weserv.nl/?url=${encodeURIComponent(bare)}&w=960&h=1280&fit=inside&q=87&output=jpg`;
  const res = await fetch(converted);
  if (!res.ok) throw new Error(`image ${res.status}`);
  return { bytes: await res.arrayBuffer() };
}

let fontsPromise;
function getFonts() {
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      fetch('https://www.hariramcars.com/fonts/NotoSans-Regular.ttf', { cache: 'force-cache' }).then((r) => r.arrayBuffer()),
      fetch('https://www.hariramcars.com/fonts/NotoSans-Bold.ttf', { cache: 'force-cache' }).then((r) => r.arrayBuffer()),
    ]).catch((e) => { fontsPromise = null; throw e; });
  }
  return fontsPromise;
}

async function buildCarPdf(car) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const [regularBytes, boldBytes] = await getFonts();
  const font = await doc.embedFont(regularBytes, { subset: true });
  const bold = await doc.embedFont(boldBytes, { subset: true });

  const W = 595.28; // A4
  const H = 841.89;
  const M = 40; // margin
  const displayYear = car.registerYear || car.year || car.manufacturingYear;
  const title = `${displayYear} ${car.make} ${car.model}`;
  doc.setTitle(`${title} — Hariram Motors`);
  doc.setAuthor('Hariram Motors');

  const imageUrls = (car.images || []).map(extractImageUrl).filter(Boolean);
  // Fetch and embed photos in parallel (all at once) for fast generation,
  // keeping the original photo order.
  const photos = new Array(imageUrls.length).fill(null);
  let nextIdx = 0;
  async function worker() {
    while (nextIdx < imageUrls.length) {
      const i = nextIdx++;
      try {
        const jpeg = await fetchJpeg(imageUrls[i]);
        const img = await doc.embedJpg(jpeg.bytes);
        photos[i] = { img, w: img.width, h: img.height };
      } catch {
        // Skip a photo that fails to load; the rest still generate.
      }
    }
  }
  await Promise.all(Array.from({ length: imageUrls.length }, worker));
  const readyPhotos = photos.filter(Boolean);
  photos.length = 0;
  photos.push(...readyPhotos);

  let pageNo = 0;
  const newPage = () => {
    pageNo += 1;
    const page = doc.addPage([W, H]);
    // Header
    page.drawRectangle({ x: 0, y: H - 57, width: W, height: 57, color: rgb(...NAVY) });
    page.drawRectangle({ x: 0, y: H - 62, width: W, height: 5, color: rgb(...YELLOW) });
    page.drawText('HARIRAM MOTORS', { x: M, y: H - 34, size: 16, font: bold, color: rgb(1, 1, 1) });
    page.drawText('Quality Used Cars  •  Since 2020  •  100-Point Inspected', {
      x: M, y: H - 48, size: 8.5, font, color: rgb(0.79, 0.83, 0.93),
    });
    const phoneW = bold.widthOfTextAtSize(PHONE, 11);
    page.drawText(PHONE, { x: W - M - phoneW, y: H - 34, size: 11, font: bold, color: rgb(...YELLOW) });
    const site = 'hariramcars.com';
    page.drawText(site, {
      x: W - M - font.widthOfTextAtSize(site, 8.5), y: H - 48, size: 8.5, font,
      color: rgb(0.79, 0.83, 0.93),
    });
    // Footer
    page.drawText(ADDRESS, { x: M, y: 32, size: 7.5, font, color: rgb(...GREY) });
    const pg = `Page ${pageNo}`;
    page.drawText(pg, { x: W - M - font.widthOfTextAtSize(pg, 7.5), y: 32, size: 7.5, font, color: rgb(...GREY) });
    page.drawText(
      'Price and availability as on date of download. Please confirm on call/WhatsApp before visiting.',
      { x: M, y: 21, size: 7, font, color: rgb(...GREY) },
    );
    return page;
  };

  // Draw the ENTIRE photo inside a box (no cropping).
  const drawFull = (page, photo, x, y, w, h) => {
    const scale = Math.min(w / photo.w, h / photo.h);
    const nw = photo.w * scale;
    const nh = photo.h * scale;
    page.drawImage(photo.img, { x: x + (w - nw) / 2, y: y + (h - nh) / 2, width: nw, height: nh });
  };

  const centerText = (page, text, cx, y, size, f, color) => {
    page.drawText(text, { x: cx - f.widthOfTextAtSize(text, size) / 2, y, size, font: f, color: rgb(...color) });
  };

  // ---------- Page 1: big photo + details ----------
  let page = newPage();
  if (photos[0]) drawFull(page, photos[0], M, H - 62 - 432, W - 2 * M, 420);
  let y = H - 62 - 432 - 30;
  page.drawText(title, { x: M, y, size: 22, font: bold, color: rgb(...DARK) });
  page.drawText([car.variant, car.color, car.bodyType].filter(Boolean).join('  •  '), {
    x: M, y: y - 18, size: 11, font, color: rgb(...GREY),
  });
  // Price box
  page.drawRectangle({ x: W - M - 136, y: y - 26, width: 136, height: 44, color: rgb(...NAVY) });
  centerText(page, lakh(car.price), W - M - 68, y + 2, 16, bold, YELLOW);
  centerText(page, `₹${inr(car.price)} only`, W - M - 68, y - 13, 7.5, font, [1, 1, 1]);
  // Spec cards
  const specs = [
    ['KM DRIVEN', `${inr(car.kms)} km`],
    ['FUEL', car.fuelType || '-'],
    ['TRANSMISSION', car.transmission || '-'],
    ['OWNER', car.ownership ? car.ownership.replace(' Owner','') : (['1st','2nd','3rd','4th+'][Math.min(car.owners||1,4)-1])],
  ];
  const cardY = y - 44;
  const cardW = (W - 2 * M - 24) / 4;
  specs.forEach(([k, v], i) => {
    const x = M + i * (cardW + 8);
    page.drawRectangle({ x, y: cardY - 44, width: cardW, height: 48, color: rgb(...LIGHT) });
    centerText(page, k, x + cardW / 2, cardY - 14, 7.5, font, GREY);
    centerText(page, String(v), x + cardW / 2, cardY - 33, 11.5, bold, DARK);
  });
  // Mini details grid
  const mini = [
    ['VARIANT', car.variant || '-'],
    ['COLOUR', car.color || '-'],
    ['REGISTRATION', car.registration || '-'],
    ['INSURANCE', car.insurance || '-'],
    ['BODY TYPE', car.bodyType || '-'],
    ['YEAR', String(displayYear || '-')],
  ];
  const miniY = cardY - 66;
  const miniW = (W - 2 * M) / 3;
  mini.forEach(([k, v], i) => {
    const x = M + (i % 3) * miniW;
    const yy = miniY - Math.floor(i / 3) * 32;
    page.drawText(k, { x, y: yy, size: 7.5, font, color: rgb(...GREY) });
    page.drawText(String(v), { x, y: yy - 14, size: 10, font: bold, color: rgb(...DARK) });
  });
  centerText(
    page,
    '100-Point Inspection  •  Test Drive Available  •  Finance & Exchange Available',
    W / 2, miniY - 86, 10, bold, NAVY,
  );

  // ---------- Page 2: full details + EMI + QR + notes ----------
  page = newPage();
  page.drawText(`${title} — Car Details`, { x: M, y: H - 95, size: 15, font: bold, color: rgb(...DARK) });
  const rows = [
    ['Make / Model', `${car.make} ${car.model}`],
    ['Variant', car.variant || '-'],
    ['Manufacturing Year', String(car.manufacturingYear || car.year || '-')],
    ['Registration Year', String(car.registerYear || '-')],
    ['Registration', car.registration || '-'],
    ['Colour', car.color || '-'],
    ['Fuel', car.fuelType || '-'],
    ['Transmission', car.transmission || '-'],
    ['KM Driven', `${inr(car.kms)} km`],
    ['Ownership', car.ownership || (['1st Owner','2nd Owner','3rd Owner','4th Owner+'][Math.min(car.owners||1,4)-1])],
    ['Insurance', car.insurance || '-'],
    ['Body Type', car.bodyType || '-'],
    ['Price', `₹${inr(car.price)} (${lakh(car.price)})`],
  ];
  let ry = H - 118;
  rows.forEach(([k, v], i) => {
    if (i % 2 === 0) {
      page.drawRectangle({ x: M, y: ry - 19, width: W - 2 * M, height: 25, color: rgb(...LIGHT) });
    }
    page.drawText(k, { x: M + 10, y: ry - 11, size: 10, font, color: rgb(...GREY) });
    const vs = String(v);
    page.drawText(vs, {
      x: W - M - 10 - bold.widthOfTextAtSize(vs, 10.5), y: ry - 11, size: 10.5, font: bold,
      color: rgb(...DARK),
    });
    ry -= 26;
  });
  const emiY = ry - 16;
  const loan = car.price * 0.8;
  const r = 0.095 / 12;
  const n = 60;
  const emi = (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  page.drawRectangle({ x: M, y: emiY - 78, width: 340, height: 86, color: rgb(1, 0.965, 0.839) });
  page.drawText(`Easy Finance: EMI from ₹${inr(Math.round(emi))}/month*`, {
    x: M + 12, y: emiY - 14, size: 11.5, font: bold, color: rgb(...DARK),
  });
  page.drawText('*Indicative: 20% down payment, 5 years, 9.5% p.a.', {
    x: M + 12, y: emiY - 32, size: 8.5, font, color: rgb(...GREY),
  });
  page.drawText('Final EMI as per bank approval.', {
    x: M + 12, y: emiY - 46, size: 8.5, font, color: rgb(...GREY),
  });
  page.drawText(`Call / WhatsApp: ${PHONE}`, {
    x: M + 12, y: emiY - 66, size: 9.5, font: bold, color: rgb(...DARK),
  });
  try {
    const carUrl = `https://www.hariramcars.com/catalog/${car.slug || ''}`;
    const qrPng = await QRCode.toBuffer(carUrl, { width: 240, margin: 1 });
    const qrImg = await doc.embedPng(qrPng);
    page.drawImage(qrImg, { x: W - M - 84, y: emiY - 78, width: 84, height: 84 });
    centerText(page, 'Scan for live listing', W - M - 42, emiY - 90, 7, font, GREY);
  } catch {
    // QR is optional; PDF still generates without it.
  }
  const notes = (car.description || '')
    .split('\n')
    .map((ln) => ln.trim())
    .filter(Boolean)
    .slice(0, 9);
  let ny = emiY - 118;
  page.drawText('Seller Notes', { x: M, y: ny, size: 11, font: bold, color: rgb(...NAVY) });
  ny -= 18;
  notes.forEach((ln) => {
    page.drawText(`•  ${ln.slice(0, 100)}`, { x: M, y: ny, size: 9.5, font, color: rgb(...DARK) });
    ny -= 16;
  });
  page.drawText('Open 9:30 AM – 8:00 PM (Closed 2nd & 4th Saturday)', {
    x: M, y: ny - 6, size: 8.5, font, color: rgb(...GREY),
  });

  // ---------- Photo pages: all photos, full-size, 4 per page ----------
  const gallery = photos.slice(1);
  for (let i = 0; i < gallery.length; i += 4) {
    const batch = gallery.slice(i, i + 4);
    page = newPage();
    page.drawText(`${title} — Photos (${i + 2}–${i + 1 + batch.length} of ${photos.length})`, {
      x: M, y: H - 88, size: 13, font: bold, color: rgb(...DARK),
    });
    const pw = (W - 2 * M - 12) / 2;
    const ph = (pw * 4) / 3;
    const positions = [
      [M, H - 104 - ph],
      [M + pw + 12, H - 104 - ph],
      [M, H - 116 - 2 * ph],
      [M + pw + 12, H - 116 - 2 * ph],
    ];
    batch.forEach((photo, j) => {
      const [x, yy] = positions[j];
      if (photo.w >= photo.h) drawFull(page, photo, x, yy + ph / 4, pw, ph / 2);
      else drawFull(page, photo, x, yy, pw, ph);
    });
  }

  return doc.save();
}

export async function GET(request, { params }) {
  try {
    return await handleGet(params);
  } catch (err) {
    console.error('car-pdf failed', err);
    return new Response(`PDF error: ${err?.message || err}`, { status: 500 });
  }
}

async function handleGet(params) {
  const { slug } = await params;
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  const baseUrl = envUrl && !envUrl.includes('localhost')
    ? envUrl
    : 'https://haririamcars.onrender.com/api';
  const carRes = await fetch(`${baseUrl}/cars/${encodeURIComponent(slug)}`, { next: { revalidate: 300 } });
  if (carRes.status === 404) return new Response('Car not found', { status: 404 });
  if (!carRes.ok) return new Response('Cars unavailable', { status: 502 });
  const car = await carRes.json();

  const pdfBytes = await buildCarPdf(car);
  const filename = `Hariram-Motors-${car.registerYear || car.year || car.manufacturingYear}-${car.make}-${car.model}.pdf`.replace(/\s+/g, '-');
  return new Response(pdfBytes, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}
