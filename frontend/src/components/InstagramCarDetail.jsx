'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import LeadForm from '@/components/LeadForm';

const fmtPrice = (p) => p >= 100000 ? `₹${(p / 100000).toFixed(2).replace(/\.00$/, '')} Lakh` : `₹${p.toLocaleString('en-IN')}`;
const cap = (s) => s ? s.charAt(0) + s.slice(1).toLowerCase() : '';

export default function InstagramCarDetail({ id }) {
  const [car, setCar] = useState(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    fetch('/instagram-cars.json').then(r => r.json()).then(d => {
      const found = (d.cars || []).find(c => String(c.id) === String(id));
      if (found) setCar(found); else setMissing(true);
    }).catch(() => setMissing(true));
  }, [id]);
  if (missing) return <div className="py-24 text-center px-4"><h1 className="text-2xl font-bold">Car not found</h1><Link href="/catalog" className="text-yellow-400 underline">Browse catalogue</Link></div>;
  if (!car) return <div className="py-24 text-center">Loading…</div>;
  const rows = [
    ['Year', car.year], ['Make', cap(car.make)], ['Model', cap(car.model)], ['Version', car.version],
    ['Fuel', cap(car.fuel)], ['Transmission', cap(car.transmission)], ['Colour', cap(car.colour)],
    ['Owner', car.owner ? `${car.owner}${car.owner === '1' ? 'st' : car.owner === '2' ? 'nd' : 'rd'} Owner` : null],
    ['Kilometres', car.km ? `${car.km.toLocaleString('en-IN')} km` : null],
    ['Registration', car.regNo], ['Insurance', car.insurance],
  ].filter(([, v]) => v);
  const wa = `https://wa.me/919898558222?text=${encodeURIComponent(`Hi Hariram Motors, I am interested in ${car.title} (${fmtPrice(car.price)}) seen on your website.`)}`;
  return (
    <main className="max-w-6xl mx-auto px-4 py-10">
      <Link href="/catalog" className="text-yellow-400">← Back to catalogue</Link>
      <div className="grid md:grid-cols-2 gap-8 mt-6">
        <div>
          {car.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={car.image} alt={car.title} className="w-full rounded-2xl aspect-[3/4] object-cover" />}
          {car.images?.length > 1 && (
            <div className="grid grid-cols-3 gap-2 mt-2">
              {car.images.slice(1).map((src, i) => (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img key={src} src={src} alt={`${car.title} photo ${i + 2}`} loading="lazy" className="w-full rounded-xl aspect-[3/4] object-cover" />
              ))}
            </div>
          )}
          <a href={car.permalink} target="_blank" rel="noopener noreferrer" className="block mt-4 text-center py-3 rounded-xl border border-yellow-400/60 text-yellow-400 font-semibold">View all photos on Instagram</a>
        </div>
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-yellow-400 text-black text-xs font-bold">NEW ON INSTAGRAM</span>
          <h1 className="text-3xl md:text-4xl font-bold mt-3">{car.title}</h1>
          <p className="text-3xl font-bold text-yellow-400 mt-2">{fmtPrice(car.price)}</p>
          <p className="text-gray-400 mt-1">{[car.km ? `${car.km.toLocaleString('en-IN')} km` : null, cap(car.fuel), cap(car.transmission)].filter(Boolean).join(' • ')}</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 mt-6">
            {rows.map(([k, v]) => (
              <div key={k} className="border-b border-white/10 pb-2">
                <p className="text-xs uppercase tracking-wide text-gray-500">{k}</p>
                <p className="font-semibold">{v}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-3 mt-7">
            <a href={wa} target="_blank" rel="noopener noreferrer" className="flex-1 text-center py-3.5 rounded-xl bg-green-600 text-white font-bold">WhatsApp Enquiry</a>
            <a href="tel:+919898558222" className="flex-1 text-center py-3.5 rounded-xl bg-yellow-400 text-black font-bold">Call Now</a>
          </div>
          <p className="text-sm text-gray-500 mt-4">100-Point Inspection • Test Drive Available • Finance & Exchange Available. Price and availability subject to confirmation.</p>
        </div>
      </div>
      <section id="test-drive" className="mt-14 max-w-2xl">
        <h2 className="text-2xl font-bold mb-4">🚗 Book a Test Drive</h2>
        <LeadForm type="Test Drive" context={`${car.title} — ${fmtPrice(car.price)} — https://www.hariramcars.com/catalog/ig-${car.id}`}
          title={`Book a Test Drive — ${car.title}`} subtitle="Choose your preferred date and time. We will call to confirm your slot." fields={[{ name: 'date', label: 'Preferred date', type: 'date' }, { name: 'time', label: 'Preferred time', options: ['10 AM', '11 AM', '12 PM', '1 PM', '3 PM', '4 PM', '5 PM', '6 PM', '7 PM'] }]} />
      </section>
    </main>
  );
}
