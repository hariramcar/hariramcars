'use client';
import { useEffect, useState } from 'react';
export default function useGoogleRating() {
  const [data, setData] = useState({ rating: 4.3, reviewCount: 65 });
  useEffect(() => { fetch('/api/google-rating').then(r=>r.ok?r.json():null).then(d=>{ if(d?.rating) setData(d); }).catch(()=>{}); }, []);
  return data;
}
