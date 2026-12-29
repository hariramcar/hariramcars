'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import PageTransition from './PageTransition';
import PushNotificationManager from './PushNotificationManager';

export default function AppLayoutWrapper({ children }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');
  const isHome = pathname === '/';


  return (
    <>
      <PushNotificationManager />
      {!isAdmin && (
        <>
          <Navbar />
        </>
      )}
      <main className={isAdmin ? "" : isHome ? "min-h-screen" : "min-h-screen pt-[92px] md:pt-[102px]"}>
        <PageTransition>{children}</PageTransition>
      </main>
      {!isAdmin && <Footer />}
    </>
  );
}
