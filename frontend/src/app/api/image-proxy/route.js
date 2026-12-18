// Same-origin image proxy so the browser can embed car photos (hosted on
// Cloudflare R2, which sends no CORS headers) into the Save-button PDF.
const ALLOWED_HOSTS = [
  'pub-a9d1044a70e94eda8754293b52dfe920.r2.dev',
  'ik.imagekit.io',
  'cdn.hariramcars.com',
  'media.hariramcars.com',
  'res.cloudinary.com',
];

export async function GET(request) {
  const url = new URL(request.url).searchParams.get('url');
  if (!url) return new Response('Missing url', { status: 400 });

  let target;
  try {
    target = new URL(url);
  } catch {
    return new Response('Invalid url', { status: 400 });
  }
  if (target.protocol !== 'https:' || !ALLOWED_HOSTS.includes(target.hostname)) {
    return new Response('Host not allowed', { status: 403 });
  }

  const upstream = await fetch(target.toString());
  if (!upstream.ok) return new Response('Image not found', { status: 502 });

  return new Response(upstream.body, {
    headers: {
      'Content-Type': upstream.headers.get('content-type') || 'image/jpeg',
      'Cache-Control': 'public, max-age=86400, immutable',
    },
  });
}
