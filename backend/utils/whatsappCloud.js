// Hardened Meta WhatsApp Cloud API client for hariramcars backend.
// - Zero hardcoded phone numbers, WABA IDs, or tokens (strictly env-driven)
// - Configurable Graph API version (default v27.0)
// - Explicit AbortSignal.timeout on every external request
// - Template approval gating before send

const DEFAULT_GRAPH_VERSION = 'v27.0';

export function getWhatsAppConfig() {
  const version = String(process.env.WHATSAPP_GRAPH_VERSION || DEFAULT_GRAPH_VERSION)
    .trim()
    .replace(/^\/+|\/+$/g, '');
  const accessToken = String(process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneNumberId = String(process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const wabaId = String(process.env.WHATSAPP_WABA_ID || '').trim();
  const defaultLanguage = String(process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en').trim() || 'en';
  const graphBase = `https://graph.facebook.com/${version}`;

  return {
    version,
    graphBase,
    accessToken,
    phoneNumberId,
    wabaId,
    defaultLanguage,
    configured: Boolean(accessToken && phoneNumberId),
    canCheckTemplates: Boolean(accessToken && wabaId),
  };
}

export function normalizeIndianMobile(input) {
  const digits = String(input || '').replace(/\D/g, '');
  const last10 = digits.slice(-10);
  return /^[6-9]\d{9}$/.test(last10) ? last10 : null;
}

export function maskMobileLast4(input) {
  const digits = String(input || '').replace(/\D/g, '');
  return digits.length >= 4 ? `****${digits.slice(-4)}` : '****';
}

export function parseRecipientList(envValue) {
  if (!envValue) return [];
  const seen = new Set();
  const result = [];
  for (const part of String(envValue).split(/[,;\s]+/)) {
    const mobile = normalizeIndianMobile(part);
    if (mobile && !seen.has(mobile)) {
      seen.add(mobile);
      result.push(mobile);
    }
  }
  return result;
}

export function sanitizeTemplateParam(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 300) || '-';
}

export async function checkTemplateApproved(templateName) {
  const cfg = getWhatsAppConfig();
  if (!cfg.configured || !cfg.wabaId) {
    return {
      ok: false,
      status: 'NOT_CONFIGURED',
      language: null,
      error: !cfg.wabaId
        ? 'WHATSAPP_WABA_ID not configured'
        : 'WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID not configured',
    };
  }
  if (!templateName) {
    return { ok: false, status: 'INVALID_TEMPLATE', language: null, error: 'Template name missing' };
  }

  try {
    const url = `${cfg.graphBase}/${encodeURIComponent(cfg.wabaId)}/message_templates?name=${encodeURIComponent(
      templateName
    )}&fields=name,status,language`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${cfg.accessToken}` },
      signal: AbortSignal.timeout(15_000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: 'CHECK_FAILED',
        language: null,
        error: data?.error?.message || `HTTP ${res.status}`,
        errorCode: data?.error?.code,
      };
    }
    const found = (data.data || []).find((t) => t.name === templateName);
    return {
      ok: Boolean(found && found.status === 'APPROVED'),
      status: found?.status || 'NOT_FOUND',
      language: found?.language || cfg.defaultLanguage,
      error: found ? undefined : `Template "${templateName}" not found`,
    };
  } catch (err) {
    const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    return {
      ok: false,
      status: 'CHECK_FAILED',
      language: null,
      error: timedOut ? 'Meta template check timed out (15s)' : String(err?.message || err),
    };
  }
}

export async function uploadWhatsAppPdfMedia(pdfBuffer, filename) {
  const cfg = getWhatsAppConfig();
  if (!cfg.configured) {
    return { ok: false, stage: 'config', error: 'WhatsApp API not configured' };
  }
  if (!Buffer.isBuffer(pdfBuffer) || !pdfBuffer.length) {
    return { ok: false, stage: 'validate', error: 'Empty PDF buffer' };
  }
  if (pdfBuffer.length > 10 * 1024 * 1024 || pdfBuffer.subarray(0, 4).toString('latin1') !== '%PDF') {
    return { ok: false, stage: 'validate', error: 'Invalid PDF file (must be valid PDF <= 10 MB)' };
  }

  const safeName = String(filename || 'document.pdf').replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 120);

  try {
    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append('type', 'application/pdf');
    form.append('file', new Blob([pdfBuffer], { type: 'application/pdf' }), safeName);

    const res = await fetch(`${cfg.graphBase}/${encodeURIComponent(cfg.phoneNumberId)}/media`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.accessToken}` },
      body: form,
      signal: AbortSignal.timeout(30_000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.id) {
      return {
        ok: false,
        stage: 'media-upload',
        http: res.status,
        error: `${data?.error?.message || 'Media upload failed'}${
          data?.error?.code ? ` (Meta code ${data.error.code})` : ''
        }`,
        errorCode: data?.error?.code,
      };
    }
    return { ok: true, mediaId: data.id, filename: safeName };
  } catch (err) {
    const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    return {
      ok: false,
      stage: 'media-upload',
      error: timedOut ? 'Meta media upload timed out (30s)' : String(err?.message || err),
    };
  }
}

export async function sendWhatsAppApprovedTemplate(to, templateName, params = [], opts = {}) {
  const cfg = getWhatsAppConfig();
  if (!cfg.configured) {
    return { sent: false, stage: 'config', status: 'pending_config', error: 'WhatsApp API not configured' };
  }
  const mobile = normalizeIndianMobile(to);
  if (!mobile) {
    return { sent: false, stage: 'validate', status: 'failed', error: 'Invalid Indian mobile number' };
  }

  let language = opts.language || cfg.defaultLanguage;
  if (!opts.skipApprovalCheck) {
    const ap = await checkTemplateApproved(templateName);
    if (!ap.ok) {
      return {
        sent: false,
        stage: 'template-check',
        status: ap.status,
        error: `Template ${templateName} not approved (${ap.status})${ap.error ? `: ${ap.error}` : ''}`,
        errorCode: ap.errorCode,
      };
    }
    language = ap.language || language;
  }

  const components = [];
  if (opts.documentMediaId) {
    components.push({
      type: 'header',
      parameters: [
        {
          type: 'document',
          document: {
            id: opts.documentMediaId,
            filename: String(opts.filename || 'document.pdf').replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 120),
          },
        },
      ],
    });
  }
  if (params.length > 0) {
    components.push({
      type: 'body',
      parameters: params.map((p) => ({ type: 'text', text: sanitizeTemplateParam(p) })),
    });
  }

  try {
    const res = await fetch(`${cfg.graphBase}/${encodeURIComponent(cfg.phoneNumberId)}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: `91${mobile}`,
        type: 'template',
        template: {
          name: templateName,
          language: { code: language },
          components,
        },
      }),
      signal: AbortSignal.timeout(20_000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.messages?.[0]?.id) {
      return {
        sent: false,
        stage: 'send',
        status: 'failed',
        http: res.status,
        toMasked: maskMobileLast4(mobile),
        error: `${data?.error?.message || 'Send failed'}${
          data?.error?.code ? ` (Meta code ${data.error.code})` : ''
        }`,
        errorCode: data?.error?.code,
      };
    }
    return {
      sent: true,
      stage: 'send',
      status: 'sent',
      messageId: data.messages[0].id,
      toMasked: maskMobileLast4(mobile),
      template: templateName,
      language,
      at: new Date().toISOString(),
    };
  } catch (err) {
    const timedOut = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    return {
      sent: false,
      stage: 'send',
      status: 'failed',
      toMasked: maskMobileLast4(mobile),
      error: timedOut ? 'Meta send timed out (20s)' : String(err?.message || err),
    };
  }
}
