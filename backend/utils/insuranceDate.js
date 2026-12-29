// Parses free-text Car.insurance strings (e.g. "TP(15-07-27)", "Full (12/02/2027)",
// "Zero Dep 22-03-2027", "Expired", "2027-07-15") into structured expiry metadata in IST.

const DAY_MS = 86_400_000;

export function getIstTodayIso(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function getIstHour(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(now);
  return Number(parts.find((p) => p.type === 'hour')?.value || 0) % 24;
}

export function getIstDayBoundsUtc(dateIso = getIstTodayIso()) {
  const [y, m, d] = dateIso.split('-').map(Number);
  const startMs = Date.UTC(y, m - 1, d) - 5.5 * 3_600_000;
  return {
    dateIso,
    start: new Date(startMs),
    end: new Date(startMs + DAY_MS),
  };
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return '-';
  const dt = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return '-';
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function buildValidIso(year, month, day) {
  let y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (y < 100) y += 2000;
  if (y < 2000 || y > 2050 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const check = new Date(Date.UTC(y, m - 1, d));
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function parseInsuranceExpiryIso(raw) {
  const text = String(raw || '').trim();
  if (!text) return null;

  // ISO format: YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = text.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  if (isoMatch) {
    return buildValidIso(isoMatch[1], isoMatch[2], isoMatch[3]);
  }

  // Indian format: DD-MM-YYYY, DD/MM/YY, DD.MM.YY
  const dmyMatch = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/);
  if (dmyMatch) {
    return buildValidIso(dmyMatch[3], dmyMatch[2], dmyMatch[1]);
  }

  return null;
}

export function classifyInsurance(rawInsurance, todayIso = getIstTodayIso()) {
  const raw = String(rawInsurance || '').trim();
  const expiryIso = parseInsuranceExpiryIso(raw);

  if (!expiryIso) {
    const markedExpired = /expir/i.test(raw);
    return {
      insuranceExpiry: null,
      expiryDisplay: markedExpired ? 'Expired' : '-',
      daysLeft: null,
      bucket: markedExpired ? 'expired' : 'nodate',
      statusText: markedExpired ? 'Expired (no date)' : 'No date',
    };
  }

  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const expMs = Date.parse(`${expiryIso}T00:00:00Z`);
  const daysLeft = Math.round((expMs - todayMs) / DAY_MS);

  let bucket = 'later';
  if (daysLeft < 0) bucket = 'expired';
  else if (daysLeft <= 30) bucket = 'd30';
  else if (daysLeft <= 60) bucket = 'd60';
  else if (daysLeft <= 90) bucket = 'd90';

  const statusText =
    daysLeft < 0
      ? `Expired ${Math.abs(daysLeft)}d ago`
      : daysLeft === 0
        ? 'Expires today'
        : `${daysLeft} days left`;

  return {
    insuranceExpiry: expiryIso,
    expiryDisplay: formatDisplayDate(expiryIso),
    daysLeft,
    bucket,
    statusText,
  };
}

export function buildCarStableKey(car) {
  const reg = String(car?.registration || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  if (reg.length >= 8) return `reg:${reg}`;
  if (car?.slug) return `slug:${car.slug}`;
  return `spec:${car?.registerYear || car?.year || ''}|${car?.make || ''}|${car?.model || ''}|${car?.variant || ''}|${car?.price || ''}`.toLowerCase();
}
