import CatalogPageClient from '@/components/CatalogPageClient';

export const metadata = {
  title: 'Browse Cars — Used & pre-owned cars in Surat',
  description: 'Filter by brand, budget, fuel type and year. Certified used & pre-owned cars available at Hariram Motors, Surat.',
  alternates: { canonical: 'https://www.hariramcars.com/catalog' },
  openGraph: {
    title: 'Browse Cars | Hariram Motors',
    description: 'Certified cars. Filter by brand, budget, fuel.',
    url: 'https://www.hariramcars.com/catalog',
    type: 'website',
    images: [{
      url: '/logo-512.jpg',
      alt: 'Browse Cars at Hariram Motors',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Browse Cars | Hariram Motors',
    description: 'Certified cars. Filter by brand, budget, fuel.',
    images: ['/logo-512.jpg'],
  },
};

export const revalidate = 300;

async function getInitialCars() {
  const base = process.env.NEXT_PUBLIC_API_URL && !process.env.NEXT_PUBLIC_API_URL.includes('localhost')
    ? process.env.NEXT_PUBLIC_API_URL
    : 'https://haririamcars.onrender.com/api';
  try {
    const res = await fetch(`${base}/cars?page=1&limit=10&status=available&fields=card`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return { cars: [], total: 0 };
    const data = await res.json();
    return { cars: data.cars || [], total: data.total || 0 };
  } catch {
    return { cars: [], total: 0 };
  }
}

export default async function CatalogPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const hasFilters = Object.keys(sp).length > 0;
  const initial = hasFilters ? { cars: [], total: 0 } : await getInitialCars();
  return <CatalogPageClient initialCars={initial.cars} initialTotal={initial.total} initialSearchParams={sp} />;
}
