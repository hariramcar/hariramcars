import Link from 'next/link';
import ServiceHistoryClient from '@/components/ServiceHistoryClient';

const PAGE_URL = 'https://www.hariramcars.com/vehicle-service-history-check';

export const metadata = {
  title: { absolute: 'Car Service History Check by Registration Number | Hariram Motors Surat' },
  description:
    'Check full vehicle service history report in India by registration number — service dates, odometer readings, accident & repair record, parts replaced. Report on WhatsApp within 24 hours, full refund if unavailable. By Hariram Motors, Surat.',
  keywords:
    'car service history check, vehicle service history report india, check car service record by registration number, car history check surat, used car service record, vehicle history report',
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: 'Car Service History Check by Registration Number | Hariram Motors',
    description:
      'Full service history report of any car — service dates, KM readings, accident record, parts replaced. Delivered on WhatsApp within 24 hours.',
    url: PAGE_URL,
    type: 'website',
    images: [{ url: '/logo-512.jpg', alt: 'Vehicle service history check — Hariram Motors Surat' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Car Service History Check | Hariram Motors Surat',
    description: 'Check any car’s full service record by registration number. Report within 24 hours, full refund if unavailable.',
  },
};

const FAQS = [
  {
    q: 'How fast will I get the report?',
    a: 'Within 24 hours on WhatsApp + download here. Usually within a few working hours. It is not instant.',
  },
  {
    q: 'What if the report is not available for my car?',
    a: 'Full refund to your original payment method. Availability varies by vehicle, brand and age.',
  },
  {
    q: 'How much does it cost?',
    a: 'One flat price shown on this page, inclusive of GST. One-time per vehicle, no subscription.',
  },
];

async function getPrice() {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const res = await fetch(`${apiUrl}/service-history/config`, { next: { revalidate: 300 } });
    if (!res.ok) return 349;
    const data = await res.json();
    return Number(data.price) || 349;
  } catch {
    return 349;
  }
}

export default async function Page() {
  const price = await getPrice();

  const serviceLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Vehicle Service History Check',
    serviceType: 'Car service history report by registration number',
    description:
      'Full vehicle service history report in India: service dates, odometer readings, accident and repair record, parts replaced, delivered on WhatsApp within 24 hours with full refund if unavailable.',
    url: PAGE_URL,
    areaServed: { '@type': 'Country', name: 'India' },
    provider: {
      '@type': 'AutoDealer',
      name: 'Hariram Motors',
      url: 'https://www.hariramcars.com',
      telephone: '+91 98985 58222',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Simada Canal, BRTS Rd, near Setubandh Hills, Varachha',
        addressLocality: 'Surat',
        addressRegion: 'Gujarat',
        postalCode: '395006',
        addressCountry: 'IN',
      },
    },
    offers: {
      '@type': 'Offer',
      price: String(price),
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      url: PAGE_URL,
    },
  };
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  const includes = [
    '🗓️ Service dates & visits',
    '🧭 Odometer (KM) readings',
    '💥 Accident & repair record',
    '🔧 Parts replaced',
    '👤 Ownership summary',
    '📋 RTO, insurance & challan',
  ];

  return (
    <div className="bg-[#f4f4f8] dark:bg-[#05050A] min-h-screen pt-24 pb-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6">
        <h1 className="font-black text-3xl sm:text-4xl text-black dark:text-white leading-tight mb-2">
          Car Service History Check <span className="text-purple-600 dark:text-purple-400">by Registration Number</span>
        </h1>
        <p className="text-gray-600 dark:text-gray-300 mb-3">
          Know the car’s true KM, accident record and service history before you buy.
        </p>
        <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-6">
          ₹{price} incl. GST · Report within 24 hours · Full refund if unavailable · ⭐ 4.3 · 3,600+ happy customers
        </p>

        <div className="grid lg:grid-cols-2 gap-6 items-start">
          {/* Order form first on mobile for fast ordering */}
          <div className="min-w-0 order-1 lg:order-2 lg:sticky lg:top-24">
            <ServiceHistoryClient initialPrice={price} />
          </div>

          <div className="min-w-0 order-2 lg:order-1">
            <h2 className="font-black text-xl text-black dark:text-white mb-3">What You Get</h2>
            <ul className="grid sm:grid-cols-2 gap-2.5 mb-6">
              {includes.map((item) => (
                <li key={item} className="bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-2xl px-4 py-3 text-sm font-semibold text-black dark:text-white">
                  {item}
                </li>
              ))}
            </ul>
            <p className="text-xs text-gray-400 mb-6">Where available, from authorised workshop/OEM data via providers.</p>

            <h2 className="font-black text-xl text-black dark:text-white mb-3">3 Easy Steps</h2>
            <ol className="space-y-2.5 mb-6">
              {[
                `Enter car number + WhatsApp number`,
                `Pay ₹${price} online securely`,
                'Get full PDF report within 24 hours',
              ].map((step, i) => (
                <li key={step} className="flex items-center gap-3 bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-2xl px-4 py-3">
                  <span className="shrink-0 w-8 h-8 rounded-full bg-purple-600 text-white font-black flex items-center justify-center">{i + 1}</span>
                  <span className="text-sm font-semibold text-black dark:text-white">{step}</span>
                </li>
              ))}
            </ol>

            <div className="bg-purple-600/10 border border-purple-600/30 rounded-2xl px-4 py-3 mb-6">
              <p className="text-sm font-bold text-black dark:text-white">
                ✅ Full refund if the report is unavailable for your car.
              </p>
            </div>

            <h2 className="font-black text-xl text-black dark:text-white mb-3">Quick Questions</h2>
            {FAQS.map((f) => (
              <div key={f.q} className="mb-4">
                <h3 className="font-bold text-sm text-black dark:text-white">{f.q}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">{f.a}</p>
              </div>
            ))}

            <p className="text-sm text-gray-500 dark:text-gray-400 mt-6">
              Buying in Surat?{' '}
              <Link href="/used-cars-surat" className="text-purple-600 dark:text-purple-400 font-bold underline">Used Cars</Link>
              {' · '}
              <Link href="/car-loan-surat" className="text-purple-600 dark:text-purple-400 font-bold underline">Car Loan</Link>
              {' · '}
              <Link href="/sell-your-car-surat" className="text-purple-600 dark:text-purple-400 font-bold underline">Sell Your Car</Link>
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
              Help:{' '}
              <a href="https://wa.me/919898558222" target="_blank" rel="noopener noreferrer" className="text-purple-600 dark:text-purple-400 font-bold underline">
                WhatsApp +91 98985 58222
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
