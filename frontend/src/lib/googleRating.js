// Live Google rating, env-gated. Set GOOGLE_PLACES_API_KEY + GOOGLE_PLACE_ID
// in Vercel env to activate; until then verified fallback is used.
export const FALLBACK_RATING = { rating: 4.3, reviewCount: 65, source: 'fallback' };
export async function getGoogleRating() {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;
  if (!key || !placeId) return FALLBACK_RATING;
  try {
    const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;
    const res = await fetch(url, {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'rating,userRatingCount' },
      next: { revalidate: 21600 },
    });
    if (!res.ok) return FALLBACK_RATING;
    const data = await res.json();
    if (typeof data.rating !== 'number') return FALLBACK_RATING;
    return { rating: data.rating, reviewCount: data.userRatingCount || FALLBACK_RATING.reviewCount, source: 'google' };
  } catch { return FALLBACK_RATING; }
}
