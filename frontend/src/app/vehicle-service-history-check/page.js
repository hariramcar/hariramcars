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
    q: 'How do I check a car’s service history by registration number?',
    a: 'Enter the vehicle registration number, your name and WhatsApp number on this page and pay online. We source the authorised workshop service records for that vehicle and send the full report PDF on your WhatsApp, and for download on this page, within 24 hours — usually much faster.',
  },
  {
    q: 'What does the service history report include?',
    a: 'Where available: service dates and workshop visits, odometer (KM) readings at each visit to spot meter tampering, accident and major repair records, parts replaced, and an ownership, RTO, insurance and challan summary. Exact contents depend on the records available for that vehicle.',
  },
  {
    q: 'How much does the vehicle service history report cost?',
    a: 'One flat price shown on this page, inclusive of GST, with no hidden charges. It is a one-time payment per vehicle — no subscription.',
  },
  {
    q: 'What if the report is not available for my car?',
    a: 'You get a full refund. Records are sourced from authorised workshop/OEM data via providers and availability varies by vehicle, brand and age. If we cannot provide the report, we refund the complete amount to your original payment method.',
  },
  {
    q: 'How long does delivery take? Is it instant?',
    a: 'It is not instant. Most reports are delivered within a few working hours and always within 24 hours of payment. You can track your order status anytime on this page with your order ID and mobile number.',
  },
  {
    q: 'Why check service history before buying a used car in Surat?',
    a: 'Service history reveals true KM running, accident repairs and maintenance regularity — the three biggest risks in a used car. Hariram Motors, Surat’s trusted used car destination since 2020 with 3,600+ happy customers, offers this check for any car, whether you buy from us or elsewhere.',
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
    ['🗓️', 'Service Dates & Visits', 'Every authorised workshop visit with date and work done, so you know if the car was maintained on time.'],
    ['🧭', 'Odometer Readings', 'KM recorded at each service — the strongest proof against meter tampering in a used car.'],
    ['💥', 'Accident & Repair Record', 'Major accident repairs, insurance claim work and body/panel repairs where recorded.'],
    ['🔧', 'Parts Replaced', 'Key parts changed over the car’s life — clutch, suspension, brakes and more, where available.'],
    ['👤', 'Ownership Summary', 'Number of owners and registration details summary for the vehicle.'],
    ['📋', 'RTO, Insurance & Challan', 'Insurance validity, fitness/PUC and pending challan summary where available.'],
  ];

  const sampleRows = [
    ['12 Mar 2026', 'Periodic service — oil, filters', '48,210 km'],
    ['28 Aug 2025', 'Front brake pads replaced', '41,930 km'],
    ['15 Jan 2025', 'Periodic service — oil, coolant', '35,120 km'],
    ['02 Jun 2024', 'AC service & gas refill', '27,480 km'],
  ];

  return (
    <div className="bg-[#f4f4f8] dark:bg-[#05050A] min-h-screen pt-24 pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <p className="text-purple-600 dark:text-purple-400 text-xs uppercase tracking-widest font-bold mb-3">
          Hariram Motors · Surat · Since 2020
        </p>
        <h1 className="font-black text-4xl sm:text-5xl text-black dark:text-white leading-tight mb-4">
          Car Service History Check <span className="text-purple-600 dark:text-purple-400">by Registration Number</span>
        </h1>
        <p className="text-gray-600 dark:text-gray-300 max-w-3xl mb-4">
          Buying a used car anywhere in India? Get its full vehicle service history report before you pay —
          service dates, true KM readings, accident record and parts replaced, sourced from authorised
          workshop/OEM data via providers. Delivered on your WhatsApp within 24 hours, with a{' '}
          <strong className="text-black dark:text-white">full refund if the report is unavailable</strong> for your vehicle.
        </p>
        <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-10">
          ⭐ 4.3 Google rating · 3,600+ happy customers · Trusted in Surat since 2020
        </p>

        <div className="grid lg:grid-cols-2 gap-8 items-start">
          <div className="min-w-0">
            <h2 className="font-black text-2xl text-black dark:text-white mb-4">What Your Report Includes</h2>
            <div className="grid sm:grid-cols-2 gap-4 mb-10">
              {includes.map(([icon, title, desc]) => (
                <div key={title} className="bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-3xl p-5">
                  <p className="text-2xl mb-2">{icon}</p>
                  <h3 className="font-bold text-black dark:text-white mb-1">{title}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{desc}</p>
                </div>
              ))}
            </div>

            <h2 className="font-black text-2xl text-black dark:text-white mb-4">How It Works</h2>
            <ol className="space-y-3 mb-10">
              {[
                ['1', 'Enter registration number', 'Add the car number, your name and WhatsApp number.'],
                ['2', 'Pay online securely', `One-time ₹${price} incl. GST via UPI, card, netbanking or wallet.`],
                ['3', 'Get report within 24 hours', 'Full PDF on WhatsApp + download here. Usually within a few working hours. Full refund if unavailable.'],
              ].map(([n, t, d]) => (
                <li key={n} className="flex gap-4 bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-3xl p-5">
                  <span className="shrink-0 w-9 h-9 rounded-full bg-purple-600 text-white font-black flex items-center justify-center">{n}</span>
                  <span>
                    <strong className="block text-black dark:text-white">{t}</strong>
                    <span className="text-sm text-gray-600 dark:text-gray-400">{d}</span>
                  </span>
                </li>
              ))}
            </ol>

            <div className="relative bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-3xl p-6 mb-10 overflow-hidden">
              <span className="absolute top-4 right-[-34px] rotate-45 bg-purple-600 text-white text-[11px] font-black tracking-widest px-10 py-1">
                SAMPLE
              </span>
              <h2 className="font-black text-xl text-black dark:text-white mb-1">Sample Report Preview</h2>
              <p className="text-xs text-gray-400 mb-4">Illustration only — your report shows the actual records of your vehicle.</p>
              <p className="font-bold tracking-widest text-black dark:text-white mb-3">GJ-05-AB-1234 · Service Timeline</p>
              <div className="divide-y divide-gray-100 dark:divide-white/5">
                {sampleRows.map(([date, work, km]) => (
                  <div key={date} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-2.5 text-sm">
                    <span className="text-gray-700 dark:text-gray-200"><strong>{date}</strong> · {work}</span>
                    <span className="text-gray-400 font-semibold">{km}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-4">Accident record: none found in sample · Ownership: 1st owner · Insurance: valid</p>
            </div>
          </div>

          <div className="min-w-0 lg:sticky lg:top-24">
            <ServiceHistoryClient initialPrice={price} />
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 mt-14 items-start">
          <div>
            <h2 className="font-black text-2xl text-black dark:text-white mb-4">Frequently Asked Questions</h2>
            {FAQS.map((f) => (
              <div key={f.q} className="mb-5">
                <h3 className="font-bold text-black dark:text-white">{f.q}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{f.a}</p>
              </div>
            ))}
          </div>
          <div className="bg-gradient-to-r from-purple-700 to-violet-600 rounded-3xl p-6 sm:p-8 text-white">
            <h2 className="font-black text-2xl mb-2">Buying a Used Car in Surat?</h2>
            <p className="text-purple-100 text-sm mb-5">
              Every Hariram Motors car passes a 100-point inspection. Browse inspected cars, check finance
              eligibility, or sell your current car — all in one place at Varachha, Surat.
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                ['Used Cars in Surat', '/used-cars-surat'],
                ['Browse Cars', '/catalog'],
                ['Car Loan in Surat', '/car-loan-surat'],
                ['Car Insurance in Surat', '/car-insurance-surat'],
                ['Sell Your Car in Surat', '/sell-your-car-surat'],
              ].map(([label, href]) => (
                <Link key={href} href={href} className="bg-white/15 hover:bg-white/25 text-white text-sm font-bold px-4 py-2 rounded-full transition-colors">
                  {label}
                </Link>
              ))}
            </div>
            <p className="text-purple-100 text-xs mt-6">
              Questions? WhatsApp or call{' '}
              <a href="https://wa.me/919898558222" target="_blank" rel="noopener noreferrer" className="font-bold text-white underline">
                +91 98985 58222
              </a>{' '}
              (9:30 AM–8:00 PM, closed 2nd &amp; 4th Saturday).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
