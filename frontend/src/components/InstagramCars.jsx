'use client';
import { useEffect, useState } from 'react';

const fmtPrice = (p) => {
  if (!p) return '';
  if (p >= 100000) return `₹${(p / 100000).toFixed(2).replace(/\.00$/, '')} Lakh`;
  return `₹${p.toLocaleString('en-IN')}`;
};

export default function InstagramCars() {
  const [cars, setCars] = useState([]);
  useEffect(() => {
    fetch('/instagram-cars.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.cars?.length) setCars(d.cars.slice(0, 8)); })
      .catch(() => {});
  }, []);
  if (!cars.length) return null;
  return (
    <section className="py-14 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-3xl md:text-4xl font-bold">Latest Cars on Instagram</h2>
          <p className="text-gray-400 mt-2">
            Fresh arrivals from{' '}
            <a href="https://www.instagram.com/hariram_motors" target="_blank" rel="noopener noreferrer" className="text-yellow-400 font-semibold">@hariram_motors</a>
            {' '}— updated automatically
          </p>
        </div>
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-5">
          {cars.map((car) => (
            <a key={car.id} href={car.permalink} target="_blank" rel="noopener noreferrer"
               className="block rounded-2xl overflow-hidden bg-white/5 border border-white/10 hover:border-yellow-400/60 transition">
              {car.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={car.image} alt={car.title} loading="lazy" className="w-full aspect-[4/3] object-cover" />
              )}
              <div className="p-4">
                <h3 className="font-bold text-lg leading-snug">{car.title}</h3>
                <p className="text-yellow-400 font-bold text-xl mt-1">{fmtPrice(car.price)}</p>
                <p className="text-sm text-gray-400 mt-1">
                  {[car.km ? `${car.km.toLocaleString('en-IN')} km` : null,
                    car.fuel ? car.fuel.charAt(0) + car.fuel.slice(1).toLowerCase() : null,
                    car.transmission ? car.transmission.charAt(0) + car.transmission.slice(1).toLowerCase() : null,
                    car.owner ? `${car.owner}${car.owner === '1' ? 'st' : car.owner === '2' ? 'nd' : 'rd'} Owner` : null,
                  ].filter(Boolean).join(' • ')}
                </p>
                <p className="text-sm text-gray-500 mt-2">View full photos on Instagram →</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
