'use client';

import { useMemo, useState } from 'react';
import LeadForm from '@/components/LeadForm';

const inr = (n) => Math.round(n).toLocaleString('en-IN');

export default function FinancePage() {
  const [price, setPrice] = useState(600000);
  const [down, setDown] = useState(120000);
  const [years, setYears] = useState(5);
  const rate = 9.5;

  const emi = useMemo(() => {
    const loan = Math.max(price - down, 0);
    const r = rate / 1200;
    const n = years * 12;
    return loan > 0 ? (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : 0;
  }, [price, down, years]);

  const slider = 'w-full accent-blue-600';

  return (
    <div className="bg-[#f4f4f8] dark:bg-[#05050A] min-h-screen pt-24 pb-16 transition-colors">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
        <p className="text-blue-600 dark:text-blue-400 text-xs uppercase tracking-widest font-bold mb-3">
          Hariram Motors Finance
        </p>
        <h1 className="font-black text-4xl sm:text-5xl text-black dark:text-white leading-tight mb-4">
          Easy Car Loans, <span className="text-blue-600">Simple EMI</span>
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mb-10">
          Finance available on every car at Hariram Motors, Surat. Check your EMI below and
          request a callback — we help with bank approval and full paperwork.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div className="bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm">
            <h2 className="font-bold text-2xl text-black dark:text-white mb-6">EMI Calculator</h2>

            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Car price: ₹{inr(price)}
            </label>
            <input type="range" min="150000" max="3000000" step="10000" value={price}
              onChange={(e) => setPrice(Number(e.target.value))} className={slider} />

            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mt-6 mb-1">
              Down payment: ₹{inr(down)}
            </label>
            <input type="range" min="0" max={price} step="10000" value={Math.min(down, price)}
              onChange={(e) => setDown(Number(e.target.value))} className={slider} />

            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mt-6 mb-2">
              Loan period
            </label>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((y) => (
                <button key={y} onClick={() => setYears(y)}
                  className={`px-4 py-2 rounded-full font-bold text-sm whitespace-nowrap transition-all ${
                    years === y
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-300'
                  }`}>
                  {y} yr
                </button>
              ))}
            </div>

            <div className="mt-8 bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-2xl p-6 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">Your monthly EMI (approx.)</p>
              <p className="font-black text-4xl text-blue-700 dark:text-blue-400 mt-1">
                ₹{inr(emi)}<span className="text-base font-bold">/month</span>
              </p>
              <p className="text-xs text-gray-400 mt-2">
                Loan ₹{inr(Math.max(price - down, 0))} • {years} years • {rate}% p.a. indicative.
                Final EMI as per bank approval.
              </p>
            </div>
          </div>

          <LeadForm
            type="Finance"
            title="Check My Loan Eligibility"
            subtitle="Share your details and our finance team will call you with the best options."
            context={`EMI checked: car ₹${inr(price)}, down payment ₹${inr(down)}, ${years} years, EMI approx ₹${inr(emi)}/month`}
            fields={[
              { name: 'car', label: 'Which car are you planning? (optional)' },
              { name: 'employment', label: 'Employment type', options: ['Salaried', 'Self-employed / Business', 'Other'] },
              { name: 'income', label: 'Monthly income range', options: ['Below ₹25,000', '₹25,000 – ₹50,000', '₹50,000 – ₹1,00,000', 'Above ₹1,00,000'] },
            ]}
          />
        </div>

        <div className="mt-10 bg-gradient-to-r from-purple-700 to-violet-600 rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div>
            <h3 className="font-black text-2xl mb-1">Check Your CIBIL Score — Free</h3>
            <p className="text-purple-100 text-sm max-w-xl">Know your credit score before applying for a car loan. Check free on the official TransUnion CIBIL website with your registered mobile number and OTP. A good score means better loan approval and lower interest.</p>
          </div>
          <a href="https://www.cibil.com/freecibilscore" target="_blank" rel="noopener noreferrer" className="shrink-0 bg-white text-purple-700 font-bold px-7 py-3.5 rounded-full hover:bg-purple-50 transition-all active:scale-95">Check Free CIBIL Score →</a>
        </div>

        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-8">Buying a used car? <a href="/vehicle-service-history-check" className="text-purple-600 dark:text-purple-400 font-bold underline">Check its full service history by registration number →</a></p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-10">
          {[
            ['🏦', 'Leading Banks & NBFCs', 'Options from multiple finance partners for best approval chances.'],
            ['📄', 'Paperwork Support', 'We help with documents, RTO transfer and insurance in one place.'],
            ['🔄', 'Exchange + Finance', 'Exchange your old car and finance only the difference amount.'],
          ].map(([icon, title, desc]) => (
            <div key={title} className="bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-3xl p-6">
              <p className="text-3xl mb-3">{icon}</p>
              <h3 className="font-bold text-black dark:text-white mb-1">{title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
