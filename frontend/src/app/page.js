import { Suspense } from 'react';
export const revalidate = 300;
import dynamicNext from 'next/dynamic';

import HeroSection from '@/components/HeroSection';
import VelocityMarquee from '@/components/kinetic/VelocityMarquee';
import FleetGridSection from '@/components/FleetGridSection';
import EmiStudioSection from '@/components/EmiStudioSection';
// import DealershipServices from '@/components/static/DealershipServices';
import WhyChooseUs from '@/components/static/WhyChooseUs';
import PromoBannersServer from '@/components/server/PromoBannersServer';
import TestimonialsServer from '@/components/server/TestimonialsServer';

import BannerSkeleton from '@/components/skeletons/BannerSkeleton';
import TestimonialSkeleton from '@/components/skeletons/TestimonialSkeleton';
import GoogleReviewsSkeleton from '@/components/skeletons/GoogleReviewsSkeleton';
import DynamicGoogleReviews from '@/components/client/DynamicGoogleReviews';
const CustomerReviewReels = dynamicNext(() => import('@/components/CustomerReviewReels'));
const ShowroomVideo = dynamicNext(() => import('@/components/ShowroomVideo'));

export const metadata = {
  title: 'Hariram Motors | Top Car Dealer for Second-Hand Cars in Surat',
  description: 'Welcome to Hariram Motors (Hariram Cars). Buy or sell second-hand motors and certified pre-owned cars in Surat. Get the best deals from a trusted car dealer.',
  alternates: { canonical: 'https://www.hariramcars.com/' },
  openGraph: {
    title: 'Hariram Motors | Top Car Dealer for Second-Hand Cars in Surat',
    description: 'Welcome to Hariram Motors (Hariram Cars). Buy or sell second-hand motors and certified pre-owned cars in Surat.',
    url: 'https://www.hariramcars.com/',
    images: [{ url: '/logo-512.jpg', width: 1200, height: 630 }],
  },
};

async function getShowroomCars() {
  const base = process.env.NEXT_PUBLIC_API_URL || 'https://haririamcars.onrender.com/api';
  try {
    const r = await fetch(`${base}/cars?limit=24&status=available`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) return [];
    const d = await r.json();
    if (Array.isArray(d)) return d;
    return d?.cars || d?.data || [];
  } catch {
    return [];
  }
}
export default async function HomePage() {
  const cars = await getShowroomCars();
  return (
    <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'FAQPage',mainEntity:[{'@type':'Question',name:'Where can I buy used cars in Surat?',acceptedAnswer:{'@type':'Answer',text:'Hariram Motors in Varachha, Surat offers 100-point inspected pre-owned cars. Browse live stock at hariramcars.com/catalog or WhatsApp +91 98985 58222.'}},{'@type':'Question',name:'Does Hariram Motors offer used car loans?',acceptedAnswer:{'@type':'Answer',text:'Yes, finance and EMI assistance is available for used cars, subject to bank or NBFC approval.'}},{'@type':'Question',name:'Can I sell my car to Hariram Motors?',acceptedAnswer:{'@type':'Answer',text:'Yes, Hariram Motors buys and exchanges used cars in Surat with transparent valuation and documentation support.'}},{'@type':'Question',name:'What are Hariram Motors showroom hours?',acceptedAnswer:{'@type':'Answer',text:'Open 9:30 AM to 8:00 PM, closed on 2nd and 4th Saturday.'}}]})}} />
      <HeroSection cars={cars} />

      {/* KINETIC ROYAL PURPLE TRUST RIBBON */}
      <VelocityMarquee variant="ribbon" />

      {/* SHOWROOM VIDEO SECTION */}
      <ShowroomVideo />

      {/* 01 · CURATED STOCK · SURAT */}
      <FleetGridSection cars={cars} />

      {/* 02 · FINANCE STUDIO */}
      <EmiStudioSection cars={cars} />

      {/* 03 · THE HARIRAM STANDARD */}
      <WhyChooseUs />

      {/* ════ UNIFIED SHOWROOM BACKGROUND (SECTIONS 6, 7 & 8) ════ */}
      <div className="relative w-full overflow-hidden bg-[#f4f4f8] dark:bg-transparent transition-colors duration-500">
        <div className="absolute inset-0 dark:hidden pointer-events-none z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-[#f4f4f8] via-white to-[#f4f4f8] opacity-80"></div>
          <div className="absolute inset-0 opacity-[0.03] blueprint-grid"></div>
          <div className="absolute top-[10%] -right-[20%] w-[140%] h-[400px] bg-gradient-to-r from-transparent via-white/80 to-transparent -rotate-[25deg] transform-gpu opacity-90 z-0"></div>
          <div className="absolute top-[60%] -left-[30%] w-[160%] h-[300px] bg-gradient-to-r from-transparent via-white/60 to-transparent rotate-[15deg] transform-gpu opacity-70 z-0"></div>
          <div className="absolute top-[20%] right-[10%] w-[600px] h-[600px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(191,219,254,0.3) 0%, transparent 70%)' }}></div>
          <div className="absolute bottom-[20%] left-[10%] w-[800px] h-[800px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(233,213,255,0.3) 0%, transparent 70%)' }}></div>
        </div>
        <div className="hidden dark:block absolute inset-0 pointer-events-none z-0">
          <div className="absolute inset-0 bg-[#0a0a12]"></div>
          <div className="absolute inset-0 opacity-[0.05] blueprint-grid"></div>
          <div className="absolute top-[10%] -right-[20%] w-[140%] h-[400px] bg-gradient-to-r from-transparent via-blue-900/10 to-transparent -rotate-[25deg] transform-gpu z-0"></div>
          <div className="absolute top-[60%] -left-[30%] w-[160%] h-[300px] bg-gradient-to-r from-transparent via-purple-900/10 to-transparent rotate-[15deg] transform-gpu z-0"></div>
          <div className="absolute top-[20%] right-[10%] w-[600px] h-[600px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.1) 0%, transparent 70%)' }}></div>
          <div className="absolute bottom-[20%] left-[10%] w-[800px] h-[800px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(147,51,234,0.1) 0%, transparent 70%)' }}></div>
        </div>

        <Suspense fallback={<BannerSkeleton />}>
          <PromoBannersServer />
        </Suspense>


        {/* CUSTOMER REVIEW REELS */}
        <CustomerReviewReels />

        <div className="relative z-10 dark:bg-transparent">
          <Suspense fallback={<GoogleReviewsSkeleton />}>
            <DynamicGoogleReviews />
          </Suspense>
        </div>
      </div>
    </>
  );
}
