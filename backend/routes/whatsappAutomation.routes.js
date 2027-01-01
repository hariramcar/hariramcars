import express from 'express';
import crypto from 'crypto';
import Car from '../models/Car.js';
import Message from '../models/Message.js';
import SellRequest from '../models/SellRequest.js';
import InsuranceCall from '../models/InsuranceCall.js';
import SiteSetting from '../models/SiteSetting.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { logActivity } from '../utils/activity.js';
import { buildTabularReportPdf } from '../utils/simplePdf.js';
import {
  getIstTodayIso,
  getIstHour,
  getIstDayBoundsUtc,
  formatDisplayDate,
  classifyInsurance,
  buildCarStableKey,
} from '../utils/insuranceDate.js';
import {
  getWhatsAppConfig,
  checkTemplateApproved,
  uploadWhatsAppPdfMedia,
  sendWhatsAppApprovedTemplate,
  parseRecipientList,
  normalizeIndianMobile,
  maskMobileLast4,
} from '../utils/whatsappCloud.js';

const router = express.Router();

const LOCK_TTL_MS = 5 * 60_000;

const TEMPLATES = {
  insuranceExpiry: () => process.env.WHATSAPP_INSURANCE_EXPIRY_TEMPLATE || 'insurance_expiry_reminder_v2',
  insuranceDailyPdf: () => process.env.WHATSAPP_INSURANCE_DAILY_PDF_TEMPLATE || 'insurance_daily_pdf',
  insuranceDailyList: () => process.env.WHATSAPP_INSURANCE_DAILY_LIST_TEMPLATE || 'insurance_daily_list',
  leadsDailyPdf: () => process.env.WHATSAPP_LEADS_DAILY_PDF_TEMPLATE || 'daily_leads_pdf',
};

function getInsuranceRecipients() {
  return parseRecipientList(process.env.WHATSAPP_TEAM_NUMBERS);
}

function getLeadsRecipients() {
  const dedicated = parseRecipientList(process.env.WHATSAPP_LEADS_RECIPIENTS);
  return dedicated.length ? dedicated : getInsuranceRecipients();
}

function getFooterText() {
  const name = process.env.SHOWROOM_NAME || 'Hariram Motors';
  const contact = process.env.SHOWROOM_CONTACT || '';
  const hours = process.env.SHOWROOM_HOURS || '';
  return [name, contact, hours].filter(Boolean).join(' | ');
}

function hasValidCronSecret(req) {
  const secret = String(process.env.CRON_WHATSAPP_SECRET || '').trim();
  const given = String(req.get('x-cron-secret') || '').trim();
  if (!secret || secret.length < 16 || !given) return false;
  const hSecret = crypto.createHash('sha256').update(secret).digest();
  const hGiven = crypto.createHash('sha256').update(given).digest();
  return crypto.timingSafeEqual(hSecret, hGiven);
}

function requireCronOrAdmin(req, res, next) {
  if (hasValidCronSecret(req)) {
    req.isCron = true;
    return next();
  }
  return protect(req, res, () => adminOnly(req, res, next));
}

// ── Atomic MongoDB-backed lock & same-day dedupe (survives restarts & concurrency) ──
async function acquireDailyLock(kind, dateIso) {
  const key = `wa_lock:${kind}:${dateIso}`;
  const now = Date.now();
  const staleBefore = now - LOCK_TTL_MS;
  try {
    const doc = await SiteSetting.findOneAndUpdate(
      {
        key,
        $or: [
          { 'value.startedAt': { $exists: false } },
          { 'value.startedAt': { $lt: staleBefore } },
        ],
      },
      { $set: { value: { startedAt: now } } },
      { upsert: true, new: true }
    );
    return Number(doc?.value?.startedAt) === now;
  } catch (err) {
    // E11000 duplicate key means a concurrent caller already holds the fresh lock
    if (err?.code === 11000) return false;
    throw err;
  }
}

async function releaseDailyLock(kind, dateIso) {
  await SiteSetting.deleteOne({ key: `wa_lock:${kind}:${dateIso}` }).catch(() => {});
}

async function wasSentToday(kind, dateIso, last4) {
  const doc = await SiteSetting.findOne({ key: `wa_sent:${kind}:${dateIso}:${last4}` }).lean();
  return Boolean(doc?.value?.sent);
}

async function markSentToday(kind, dateIso, last4, messageId) {
  await SiteSetting.findOneAndUpdate(
    { key: `wa_sent:${kind}:${dateIso}:${last4}` },
    { value: { sent: true, messageId: messageId || null, at: new Date().toISOString() } },
    { upsert: true, new: true }
  );
}

async function auditEvent(req, action, entity, entityId, details) {
  const actorReq = req?.user ? req : { user: { email: 'cron@system', name: 'Daily Cron' } };
  await logActivity(actorReq, action, entity, entityId, details);
}

// ── Live MongoDB Insurance Loader & PDF Builder ──
async function loadLiveInsuranceData(todayIso = getIstTodayIso()) {
  const [cars, calledRows] = await Promise.all([
    Car.find({ status: { $ne: 'sold' } })
      .select('make model year registerYear variant fuelType transmission color kms price registration slug insurance status')
      .lean(),
    InsuranceCall.find({ called: true }).select('key calledAt calledBy').lean(),
  ]);

  const calledMap = new Map(calledRows.map((r) => [r.key, r]));
  const items = cars.map((car) => {
    const key = buildCarStableKey(car);
    const info = classifyInsurance(car.insurance, todayIso);
    const callInfo = calledMap.get(key);
    return {
      key,
      make: car.make || '',
      model: car.model || '',
      year: car.registerYear || car.year || '',
      variant: car.variant || '',
      fuel: car.fuelType || '',
      transmission: car.transmission || '',
      colour: car.color || '',
      km: car.kms || null,
      price: car.price || null,
      registration: car.registration || '',
      insuranceRaw: car.insurance || '',
      ...info,
      called: Boolean(callInfo),
      calledAt: callInfo?.calledAt || null,
    };
  });

  items.sort((a, b) => (a.insuranceExpiry || '9999-99-99').localeCompare(b.insuranceExpiry || '9999-99-99'));

  const expired = items.filter((c) => c.bucket === 'expired');
  const soon30 = items.filter((c) => c.bucket === 'd30');
  const soon90 = items.filter((c) => c.bucket === 'd30' || c.bucket === 'd60' || c.bucket === 'd90');
  const later = items.filter((c) => c.bucket === 'later');
  const nodate = items.filter((c) => c.bucket === 'nodate');

  return {
    dateIso: todayIso,
    items,
    counts: {
      total: items.length,
      expired: expired.length,
      expiring30: soon30.length,
      expiring90: soon90.length,
      later: later.length,
      noDate: nodate.length,
      called: items.filter((c) => c.called).length,
    },
    groups: { expired, soon30, soon90, later, nodate },
  };
}

function buildInsurancePdfBuffer(data) {
  const { dateIso, counts, groups } = data;
  const toRow = (c, i) => [
    String(i + 1),
    `${c.year} ${c.make} ${c.model} ${c.variant}`.trim(),
    c.registration || '-',
    c.insuranceRaw || '-',
    c.expiryDisplay || '-',
    c.statusText || '-',
    c.called ? 'Called' : 'Pending',
  ];

  return buildTabularReportPdf({
    title: `${process.env.SHOWROOM_NAME || 'HARIRAM MOTORS'} - INSURANCE RENEWAL LIST`,
    subtitle: `Live Stock Report | ${formatDisplayDate(dateIso)}`,
    summaryLine: `Expired: ${counts.expired}   |   Expiring <=30d: ${counts.expiring30}   |   Expiring <=90d: ${counts.expiring90}   |   No Date: ${counts.noDate}   |   Total Active Stock: ${counts.total}`,
    columns: [
      { label: '#', width: 28 },
      { label: 'Vehicle', width: 224 },
      { label: 'Reg. No.', width: 108 },
      { label: 'Insurance Text', width: 128 },
      { label: 'Expiry Date', width: 92 },
      { label: 'Status', width: 118 },
      { label: 'Call', width: 80 },
    ],
    sections: [
      { title: 'ALREADY EXPIRED - CALL FIRST', rows: groups.expired.map(toRow), color: [0.78, 0.16, 0.18] },
      { title: 'EXPIRING SOON (NEXT 90 DAYS)', rows: groups.soon90.map(toRow), color: [0.38, 0.22, 0.68] },
      { title: 'NO EXPIRY DATE RECORDED', rows: groups.nodate.map(toRow), color: [0.38, 0.42, 0.48] },
    ],
    footerText: getFooterText(),
    accentColor: [0.27, 0.14, 0.52],
  });
}

// ── Live MongoDB Leads Loader & PDF Builder ──
async function loadLiveLeadsData(dateIso = getIstTodayIso()) {
  const { start, end } = getIstDayBoundsUtc(dateIso);
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86_400_000);

  const [todayMessages, todaySellRequests, overdueMessages, overdueSellRequests, recentOpenMessages, recentOpenSellRequests] =
    await Promise.all([
      Message.find({ createdAt: { $gte: start, $lt: end } }).sort({ createdAt: -1 }).lean(),
      SellRequest.find({ createdAt: { $gte: start, $lt: end } }).sort({ createdAt: -1 }).lean(),
      Message.find({ followUpDate: { $lt: now }, leadStatus: { $nin: ['Sold', 'Lost'] } })
        .sort({ followUpDate: 1 })
        .limit(100)
        .lean(),
      SellRequest.find({ followUpDate: { $lt: now }, leadStatus: { $nin: ['Sold', 'Lost'] } })
        .sort({ followUpDate: 1 })
        .limit(100)
        .lean(),
      Message.find({
        createdAt: { $gte: thirtyDaysAgo, $lt: start },
        leadStatus: { $nin: ['Sold', 'Lost'] },
      })
        .sort({ createdAt: -1 })
        .limit(40)
        .lean(),
      SellRequest.find({
        createdAt: { $gte: thirtyDaysAgo, $lt: start },
        leadStatus: { $nin: ['Sold', 'Lost'] },
      })
        .sort({ createdAt: -1 })
        .limit(40)
        .lean(),
    ]);

  // Deduplicate: exclude items already listed under Overdue Follow-Ups
  const overdueMsgIds = new Set(overdueMessages.map((m) => String(m._id)));
  const overdueSellIds = new Set(overdueSellRequests.map((s) => String(s._id)));
  const openMessages = recentOpenMessages.filter((m) => !overdueMsgIds.has(String(m._id)));
  const openSellRequests = recentOpenSellRequests.filter((s) => !overdueSellIds.has(String(s._id)));

  return {
    dateIso,
    todayMessages,
    todaySellRequests,
    overdueMessages,
    overdueSellRequests,
    openMessages,
    openSellRequests,
    counts: {
      todayMessages: todayMessages.length,
      todaySellRequests: todaySellRequests.length,
      overdueTotal: overdueMessages.length + overdueSellRequests.length,
      openMessages: openMessages.length,
      openSellRequests: openSellRequests.length,
      openTotal: openMessages.length + openSellRequests.length,
    },
  };
}

function buildLeadsPdfBuffer(data) {
  const {
    dateIso,
    todayMessages,
    todaySellRequests,
    overdueMessages,
    overdueSellRequests,
    openMessages = [],
    openSellRequests = [],
    counts,
  } = data;
  const fmtIso = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '-');

  const overdueRows = [
    ...overdueMessages.map((m) => ['Enquiry', m.name || '-', m.phone || '-', m.leadStatus || 'New', fmtIso(m.followUpDate), String(m.message || '').slice(0, 70)]),
    ...overdueSellRequests.map((s) => ['Sell Car', s.ownerName || '-', s.phone || '-', s.leadStatus || 'New', fmtIso(s.followUpDate), `${s.year || ''} ${s.carBrand || ''} ${s.carModel || ''}`.trim()]),
  ];

  const messageRows = todayMessages.map((m, i) => [
    String(i + 1),
    m.name || '-',
    m.phone || '-',
    m.leadStatus || 'New',
    m.leadType || 'Web',
    String(m.message || '').slice(0, 90),
  ]);

  const sellRows = todaySellRequests.map((s, i) => [
    String(i + 1),
    s.ownerName || '-',
    s.phone || '-',
    s.leadStatus || 'New',
    s.inspectionType === 'home' ? 'Home' : 'Showroom',
    `${s.year || ''} ${s.carBrand || ''} ${s.carModel || ''}${s.expectedPrice ? ` | Rs. ${Number(s.expectedPrice).toLocaleString('en-IN')}` : ''}`.trim(),
  ]);

  const openRows = [
    ...openMessages.map((m) => ['Enquiry', m.name || '-', m.phone || '-', m.leadStatus || 'New', fmtIso(m.createdAt), String(m.message || '').replace(/\s+/g, ' ').slice(0, 80)]),
    ...openSellRequests.map((s) => [
      'Sell Car',
      s.ownerName || '-',
      s.phone || '-',
      s.leadStatus || 'New',
      fmtIso(s.createdAt),
      `${s.year || ''} ${s.carBrand || ''} ${s.carModel || ''}${s.expectedPrice ? ` | Rs. ${Number(s.expectedPrice).toLocaleString('en-IN')}` : ''}`.trim(),
    ]),
  ];

  const sections = [
    { title: 'OVERDUE FOLLOW-UPS - CALL FIRST', rows: overdueRows, color: [0.78, 0.16, 0.18] },
    { title: "TODAY'S WEBSITE ENQUIRIES", rows: messageRows, color: [0.38, 0.22, 0.68] },
    { title: "TODAY'S SELL-CAR REQUESTS", rows: sellRows, color: [0.06, 0.45, 0.36] },
  ];
  if (openRows.length > 0) {
    sections.push({
      title: 'OPEN WEBSITE LEADS (LAST 30 DAYS - PENDING FOLLOW-UP)',
      rows: openRows,
      color: [0.16, 0.36, 0.62],
    });
  }

  return buildTabularReportPdf({
    title: `${process.env.SHOWROOM_NAME || 'HARIRAM MOTORS'} - DAILY LEADS REPORT`,
    subtitle: `Live Website Enquiries, Sell Requests & Follow-Ups | ${formatDisplayDate(dateIso)}`,
    summaryLine: `Overdue: ${counts.overdueTotal}   |   Today Enquiries: ${counts.todayMessages}   |   Today Sell: ${counts.todaySellRequests}   |   Open (30d): ${counts.openTotal || 0}`,
    columns: [
      { label: '# / Type', width: 58 },
      { label: 'Customer', width: 132 },
      { label: 'Mobile', width: 92 },
      { label: 'Status', width: 82 },
      { label: 'Due / Date', width: 88 },
      { label: 'Vehicle / Details', width: 326 },
    ],
    sections,
    footerText: getFooterText(),
    accentColor: [0.27, 0.14, 0.52],
  });
}

// ── Core Daily Senders (reusable by route + cron scheduler) ──
async function sendDailyPdfToRecipients({ kind, templateName, params, pdfBuffer, filename, recipients, force = false, req = null, extraMeta = {} }) {
  const dateIso = getIstTodayIso();
  if (!recipients.length) {
    return { statusCode: 503, body: { sent: false, stage: 'config', error: 'No team recipients configured (set WHATSAPP_TEAM_NUMBERS)' } };
  }

  const locked = await acquireDailyLock(kind, dateIso);
  if (!locked) {
    return { statusCode: 409, body: { sent: false, stage: 'in-flight', error: `Daily ${kind} PDF send already in progress` } };
  }

  try {
    const ap = await checkTemplateApproved(templateName);
    if (!ap.ok) {
      await auditEvent(req, `WHATSAPP_${kind.toUpperCase()}_DAILY_PDF`, 'WhatsApp', templateName, {
        date: dateIso,
        stage: 'template-check',
        status: ap.status,
        error: ap.error,
      });
      return {
        statusCode: 409,
        body: { sent: false, stage: 'template-check', templateStatus: ap.status, error: ap.error || `Template ${templateName} not approved` },
      };
    }

    const targets = [];
    const results = [];
    for (const mobile of recipients) {
      const last4 = mobile.slice(-4);
      if (!force && (await wasSentToday(kind, dateIso, last4))) {
        results.push({ toMasked: maskMobileLast4(mobile), sent: false, deduped: true, stage: 'dedupe', error: 'Already sent today' });
      } else {
        targets.push(mobile);
      }
    }

    if (!targets.length) {
      return { statusCode: 200, body: { date: dateIso, deduped: true, sentCount: 0, results, ...extraMeta } };
    }

    const upload = await uploadWhatsAppPdfMedia(pdfBuffer, filename);
    if (!upload.ok) {
      await auditEvent(req, `WHATSAPP_${kind.toUpperCase()}_DAILY_PDF`, 'WhatsApp', templateName, {
        date: dateIso,
        stage: upload.stage,
        error: upload.error,
      });
      return { statusCode: 502, body: { sent: false, stage: upload.stage, error: upload.error, results, ...extraMeta } };
    }

    for (const mobile of targets) {
      const res = await sendWhatsAppApprovedTemplate(mobile, templateName, params, {
        documentMediaId: upload.mediaId,
        filename: upload.filename,
        language: ap.language,
        skipApprovalCheck: true,
      });
      if (res.sent) {
        await markSentToday(kind, dateIso, mobile.slice(-4), res.messageId);
      }
      await auditEvent(req, `WHATSAPP_${kind.toUpperCase()}_DAILY_PDF`, 'WhatsApp', res.messageId || templateName, {
        date: dateIso,
        toMasked: res.toMasked || maskMobileLast4(mobile),
        sent: res.sent,
        stage: res.stage,
        error: res.error || undefined,
      });
      results.push(res);
    }

    const sentCount = results.filter((r) => r.sent).length;
    return {
      statusCode: sentCount > 0 ? 200 : 409,
      body: { date: dateIso, filename: upload.filename, sentCount, results, ...extraMeta },
    };
  } finally {
    await releaseDailyLock(kind, dateIso);
  }
}

export async function executeDailyInsurancePdf({ force = false, req = null } = {}) {
  const dateIso = getIstTodayIso();
  const data = await loadLiveInsuranceData(dateIso);
  const pdfBuffer = buildInsurancePdfBuffer(data);
  const filename = `Hariram-Motors-Insurance-Daily-${dateIso}.pdf`;
  return sendDailyPdfToRecipients({
    kind: 'insurance',
    templateName: TEMPLATES.insuranceDailyPdf(),
    params: [formatDisplayDate(dateIso), data.counts.expired, data.counts.expiring30, data.counts.noDate],
    pdfBuffer,
    filename,
    recipients: getInsuranceRecipients(),
    force,
    req,
    extraMeta: { counts: data.counts },
  });
}

export async function executeDailyLeadsPdf({ force = false, req = null } = {}) {
  const dateIso = getIstTodayIso();
  const data = await loadLiveLeadsData(dateIso);
  const totalActionable =
    data.counts.overdueTotal +
    data.counts.todayMessages +
    data.counts.todaySellRequests +
    (data.counts.openTotal || 0);

  // Never spam an empty 0/0/0 PDF on quiet mornings (manual force=true still sends)
  if (!force && totalActionable === 0) {
    return {
      statusCode: 200,
      body: {
        date: dateIso,
        sentCount: 0,
        skipped: true,
        reason: 'No overdue follow-ups, today leads, or open 30-day website leads to send.',
        counts: data.counts,
      },
    };
  }

  const pdfBuffer = buildLeadsPdfBuffer(data);
  const filename = `Hariram-Motors-Leads-Daily-${dateIso}.pdf`;
  return sendDailyPdfToRecipients({
    kind: 'leads',
    templateName: TEMPLATES.leadsDailyPdf(),
    params: [
      formatDisplayDate(dateIso),
      data.counts.todayMessages || data.counts.openMessages || 0,
      data.counts.todaySellRequests || data.counts.openSellRequests || 0,
    ],
    pdfBuffer,
    filename,
    recipients: getLeadsRecipients(),
    force,
    req,
    extraMeta: { counts: data.counts },
  });
}

export async function runDailyWhatsAppAutomation() {
  if (process.env.WHATSAPP_DAILY_AUTOMATION_ENABLED !== 'true') return;
  const cfg = getWhatsAppConfig();
  if (!cfg.configured || !cfg.wabaId) return;

  const targetHour = Number(process.env.WHATSAPP_DAILY_SEND_HOUR_IST || 10);
  if (getIstHour() < targetHour) return;

  const dateIso = getIstTodayIso();
  const cooldownMs = 6 * 3_600_000;
  const runKind = async (kind, fn) => {
    const failKey = `wa_backoff:${kind}:${dateIso}`;
    const lastFail = await SiteSetting.findOne({ key: failKey }).lean().catch(() => null);
    if (lastFail?.value?.at && Date.now() - Number(lastFail.value.at) < cooldownMs) return;

    const outcome = await fn();
    if (outcome.body?.sentCount > 0) {
      await SiteSetting.deleteOne({ key: failKey }).catch(() => {});
      console.log(`Daily ${kind} PDF sent (${outcome.body.sentCount})`);
    } else if (outcome.body?.stage === 'template-check') {
      await SiteSetting.findOneAndUpdate(
        { key: failKey },
        { value: { at: Date.now(), status: outcome.body.templateStatus || 'NOT_APPROVED' } },
        { upsert: true }
      ).catch(() => {});
    }
  };

  try {
    await runKind('insurance', () => executeDailyInsurancePdf({ force: false }));
  } catch (err) {
    console.error('Daily insurance PDF automation error:', err.message);
  }

  try {
    await runKind('leads', () => executeDailyLeadsPdf({ force: false }));
  } catch (err) {
    console.error('Daily leads PDF automation error:', err.message);
  }
}

// ── Routes (All guarded by timing-safe CRON_WHATSAPP_SECRET OR Admin JWT) ──
router.use(requireCronOrAdmin);

router.get('/status', async (_req, res) => {
  const cfg = getWhatsAppConfig();
  const [insExpiry, insDailyList, insDailyPdf, leadsDailyPdf] = await Promise.all([
    checkTemplateApproved(TEMPLATES.insuranceExpiry()),
    checkTemplateApproved(TEMPLATES.insuranceDailyList()),
    checkTemplateApproved(TEMPLATES.insuranceDailyPdf()),
    checkTemplateApproved(TEMPLATES.leadsDailyPdf()),
  ]);

  res.set('Cache-Control', 'no-store');
  res.json({
    configured: cfg.configured,
    graphVersion: cfg.version,
    cronConfigured: String(process.env.CRON_WHATSAPP_SECRET || '').trim().length >= 16,
    dailyAutomationEnabled: process.env.WHATSAPP_DAILY_AUTOMATION_ENABLED === 'true',
    dailySendHourIst: Number(process.env.WHATSAPP_DAILY_SEND_HOUR_IST || 10),
    recipientCounts: {
      insuranceTeam: getInsuranceRecipients().length,
      leadsTeam: getLeadsRecipients().length,
    },
    templates: {
      insuranceExpiry: insExpiry,
      insuranceDailyList: insDailyList,
      insuranceDailyPdf: insDailyPdf,
      leadsDailyPdf,
    },
  });
});

// Live MongoDB replacement for static insurance-data.json
router.get('/insurance/live', async (_req, res) => {
  try {
    const data = await loadLiveInsuranceData(getIstTodayIso());
    res.set('Cache-Control', 'no-store');
    res.json(data);
  } catch (err) {
    console.error('Live insurance fetch error:', err.message);
    res.status(500).json({ error: 'Could not load live insurance data' });
  }
});

router.post('/insurance', async (req, res) => {
  const body = req.body || {};
  const mode = String(body.mode || '').trim();

  if (mode === 'status') {
    const cfg = getWhatsAppConfig();
    const [expiry, daily] = await Promise.all([
      checkTemplateApproved(TEMPLATES.insuranceExpiry()),
      checkTemplateApproved(TEMPLATES.insuranceDailyList()),
    ]);
    return res.json({ configured: cfg.configured, expiry, daily });
  }

  if (mode === 'daily_pdf_status') {
    const cfg = getWhatsAppConfig();
    const dailyPdf = await checkTemplateApproved(TEMPLATES.insuranceDailyPdf());
    return res.json({
      configured: cfg.configured,
      template: TEMPLATES.insuranceDailyPdf(),
      dailyPdf,
      recipientCount: getInsuranceRecipients().length,
    });
  }

  if (mode === 'test') {
    const target = normalizeIndianMobile(body.to) || getInsuranceRecipients()[0];
    if (!target) {
      return res.status(400).json({ sent: false, error: 'No test recipient provided and WHATSAPP_TEAM_NUMBERS is empty' });
    }
    const result = await sendWhatsAppApprovedTemplate(target, TEMPLATES.insuranceExpiry(), [
      'Test Customer',
      'GJ-00-XX-0000',
      '31-12-2026',
    ]);
    await auditEvent(req, 'WHATSAPP_INSURANCE_TEST', 'WhatsApp', result.messageId || TEMPLATES.insuranceExpiry(), {
      toMasked: result.toMasked || maskMobileLast4(target),
      sent: result.sent,
      stage: result.stage,
      error: result.error || undefined,
    });
    return res.status(result.sent ? 200 : 409).json(result);
  }

  if (mode === 'daily_pdf_team') {
    try {
      const outcome = await executeDailyInsurancePdf({ force: Boolean(body.force), req });
      return res.status(outcome.statusCode).json(outcome.body);
    } catch (err) {
      console.error('Insurance daily PDF failed:', err.message);
      return res.status(500).json({ sent: false, error: 'Failed to generate or send daily insurance PDF' });
    }
  }

  if (mode === 'daily_team') {
    const recipients = getInsuranceRecipients();
    if (!recipients.length) {
      return res.status(503).json({ error: 'WHATSAPP_TEAM_NUMBERS is not configured' });
    }
    const live = await loadLiveInsuranceData(getIstTodayIso());
    const params = [
      formatDisplayDate(live.dateIso),
      body.expired ?? live.counts.expired,
      body.expiring ?? live.counts.expiring30,
      body.noDate ?? live.counts.noDate,
    ];
    const ap = await checkTemplateApproved(TEMPLATES.insuranceDailyList());
    if (!ap.ok) {
      return res.status(409).json({ sent: false, stage: 'template-check', status: ap.status, error: ap.error });
    }
    const results = [];
    for (const mobile of recipients) {
      results.push(
        await sendWhatsAppApprovedTemplate(mobile, TEMPLATES.insuranceDailyList(), params, {
          language: ap.language,
          skipApprovalCheck: true,
        })
      );
    }
    return res.json({ date: live.dateIso, counts: live.counts, results });
  }

  if (mode === 'customers') {
    if (!body.testProven) {
      return res.status(409).json({ error: 'Send and verify a test message first (testProven: true required)' });
    }
    const customers = Array.isArray(body.customers) ? body.customers.slice(0, 50) : [];
    const ap = await checkTemplateApproved(TEMPLATES.insuranceExpiry());
    if (!ap.ok) {
      return res.status(409).json({ sent: false, stage: 'template-check', status: ap.status, error: ap.error });
    }
    const results = [];
    for (const c of customers) {
      const days = Math.ceil((new Date(c.expiry).getTime() - Date.now()) / 86_400_000);
      if (!(days <= 30)) {
        results.push({ reg: c.registration || '-', skipped: 'not due' });
        continue;
      }
      const r = await sendWhatsAppApprovedTemplate(
        c.mobile,
        TEMPLATES.insuranceExpiry(),
        [c.name || 'Customer', c.registration || '-', c.expiryDisplay || c.expiry],
        { language: ap.language, skipApprovalCheck: true }
      );
      results.push({ reg: c.registration || '-', ...r });
    }
    return res.json({ results });
  }

  return res.status(400).json({ error: 'mode required: status | daily_pdf_status | test | daily_pdf_team | daily_team | customers' });
});

router.post('/leads', async (req, res) => {
  const body = req.body || {};
  const mode = String(body.mode || '').trim();

  if (mode === 'status') {
    const cfg = getWhatsAppConfig();
    const templateStatus = await checkTemplateApproved(TEMPLATES.leadsDailyPdf());
    return res.json({
      configured: cfg.configured,
      template: TEMPLATES.leadsDailyPdf(),
      recipientCount: getLeadsRecipients().length,
      ...templateStatus,
    });
  }

  if (mode === 'daily_pdf_team') {
    try {
      const outcome = await executeDailyLeadsPdf({ force: Boolean(body.force), req });
      return res.status(outcome.statusCode).json(outcome.body);
    } catch (err) {
      console.error('Leads daily PDF failed:', err.message);
      return res.status(500).json({ sent: false, error: 'Failed to generate or send daily leads PDF' });
    }
  }

  // Optional external relay (e.g., CarWale/OLX scraper sending a pre-built PDF)
  if (mode === 'relay_pdf') {
    if (!body.pdfBase64) {
      return res.status(400).json({ error: 'pdfBase64 required' });
    }
    const pdfBuffer = Buffer.from(String(body.pdfBase64), 'base64');
    if (!pdfBuffer.length || pdfBuffer.length > 10 * 1024 * 1024 || pdfBuffer.subarray(0, 4).toString('latin1') !== '%PDF') {
      return res.status(400).json({ error: 'Valid PDF up to 10 MB required' });
    }
    const dateLabel = body.date || formatDisplayDate(getIstTodayIso());
    const safeName = String(body.fileName || `leads-daily-${getIstTodayIso()}.pdf`)
      .replace(/[^A-Za-z0-9._-]/g, '-')
      .slice(0, 120);

    const carwaleCount = Math.max(0, Math.min(100000, Number.parseInt(body.carwaleCount, 10) || 0));
    const olxCount = Math.max(0, Math.min(100000, Number.parseInt(body.olxCount, 10) || 0));

    const outcome = await sendDailyPdfToRecipients({
      kind: 'leads_relay',
      templateName: TEMPLATES.leadsDailyPdf(),
      params: [dateLabel, carwaleCount, olxCount],
      pdfBuffer,
      filename: safeName,
      recipients: getLeadsRecipients(),
      force: Boolean(body.force),
      req,
    });
    return res.status(outcome.statusCode).json(outcome.body);
  }

  return res.status(400).json({ error: 'mode required: status | daily_pdf_team | relay_pdf' });
});

export default router;
