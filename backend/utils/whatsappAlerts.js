import { parseRecipientList, sendWhatsAppApprovedTemplate } from './whatsappCloud.js';

function getAlertTeamNumbers() {
  return parseRecipientList(process.env.WHATSAPP_TEAM_NUMBERS);
}

// Preserved public signature for existing callers (carAlert.routes.js, etc.)
export async function sendWhatsAppTemplate(to, template, params = []) {
  const res = await sendWhatsAppApprovedTemplate(to, template, params, {
    skipApprovalCheck: true,
  });
  if (res.stage === 'config') return { status: 'pending_config' };
  return res.sent
    ? { status: 'sent', id: res.messageId }
    : { status: 'failed', error: res.error };
}

export async function alertTeamLead(kind, lead) {
  const team = getAlertTeamNumbers();
  if (!team.length) {
    lead.alertStatus = 'pending_config';
    lead.alertedAt = new Date();
    await lead.save().catch(() => {});
    return 'pending_config';
  }

  const name = lead.name || lead.ownerName || 'Customer';
  const detail =
    kind === 'sell'
      ? `${lead.year || ''} ${lead.carBrand || ''} ${lead.carModel || ''} ${
          lead.inspectionType === 'home' ? 'Home inspection' : ''
        }`.trim()
      : String(lead.message || '').slice(0, 180);

  const adminUrl = `${String(process.env.FRONTEND_URL || 'https://www.hariramcars.com').replace(/\/+$/, '')}/admin/messages`;
  const template = process.env.LEAD_ALERT_TEMPLATE || 'lead_alert_team';

  const results = [];
  for (const to of team) {
    results.push(await sendWhatsAppTemplate(to, template, [kind, name, lead.phone || '', detail, adminUrl]));
  }

  const status = results.every((x) => x.status === 'sent')
    ? 'sent'
    : results.some((x) => x.status === 'pending_config')
      ? 'pending_config'
      : 'failed';

  lead.alertStatus = status;
  lead.alertedAt = new Date();
  await lead.save().catch(() => {});
  return status;
}
