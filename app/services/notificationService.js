import { supabase } from '@/app/lib/supabase';

/**
 * Insert one or more rows into the `notifications` table.
 * Each object: { user_id, type, title, body }
 */
export async function createNotification(notifications) {
  const rows = Array.isArray(notifications) ? notifications : [notifications];

  // Guard: skip if user_id is missing (profile not loaded yet)
  const validRows = rows.filter(r => !!r?.user_id);
  if (validRows.length === 0) {
    console.warn('[notif] Skipped — user_id is null/undefined. Profile must be loaded first.');
    return;
  }

  const { data, error } = await supabase.from('notifications').insert(validRows).select();
  if (error) {
    console.error('[notif] INSERT failed:', error.message, '| code:', error.code);
    console.error('[notif] rows attempted:', JSON.stringify(validRows));
  } else {
    console.log('[notif] Inserted OK:', data?.length, 'row(s)', data);
  }
}

// ── Convenience builders ────────────────────────────────────────────────────

export const Notif = {

  invoiceCreated: (userId, clientName, total) => ({
    user_id: userId,
    type: 'invoice_sent',
    title: '🧾 Invoice Created',
    body: `Invoice for ${clientName} ($${Number(total).toFixed(2)}) has been created.`,
  }),

  invoiceSent: (userId, clientEmail, total) => ({
    user_id: userId,
    type: 'invoice_sent',
    title: '📤 Invoice Sent',
    body: `Invoice of $${Number(total).toFixed(2)} was sent to ${clientEmail}.`,
  }),

  invoiceUpdated: (userId, clientName) => ({
    user_id: userId,
    type: 'invoice_sent',
    title: '✏️ Invoice Updated',
    body: `Invoice for ${clientName} has been updated.`,
  }),

  inviteSent: (userId, invitedEmail, type) => ({
    user_id: userId,
    type: 'invite',
    title: '📨 Invite Sent',
    body: `Your ${type || 'general'} invite was sent to ${invitedEmail}.`,
  }),

  inviteAccepted: (inviterId, accepterName) => ({
    user_id: inviterId,
    type: 'connection',
    title: '🤝 Invite Accepted',
    body: `${accepterName} accepted your invitation and joined DoulaLink.`,
  }),

  shiftCreated: (userId, shiftType, date) => ({
    user_id: userId,
    type: 'shift',
    title: '📅 Shift Scheduled',
    body: `New ${shiftType || 'shift'} scheduled for ${date || 'upcoming date'}.`,
  }),

  shiftDeleted: (userId, date) => ({
    user_id: userId,
    type: 'shift',
    title: '🗑️ Shift Removed',
    body: `A shift on ${date || 'a scheduled date'} has been removed.`,
  }),

  documentUploaded: (userId, fileName) => ({
    user_id: userId,
    type: 'document',
    title: '📄 Document Uploaded',
    body: `"${fileName}" has been uploaded successfully.`,
  }),

  logSaved: (userId, logType) => {
    const labels = {
      logs_pump: 'Pump log',
      logs_diaper: 'Diaper log',
      logs_feed: 'Feed log',
      logs_nap: 'Nap log',
      logs_bedtime: 'Bedtime log',
      logs_notebook: 'Notebook entry',
    };
    return {
      user_id: userId,
      type: 'message',
      title: '📝 Log Saved',
      body: `${labels[logType] || 'Log'} has been saved.`,
    };
  },

  messageSent: (userId, roomName) => ({
    user_id: userId,
    type: 'message',
    title: '💬 Message Sent',
    body: `Your message in "${roomName}" was delivered.`,
  }),

  newMessage: (userId, senderName, roomName) => ({
    user_id: userId,
    type: 'message',
    title: `💬 New message from ${senderName}`,
    body: `In "${roomName}"`,
  }),

  childAdded: (professionalId, parentName, childName) => ({
  user_id: professionalId,
  type: 'child_added',
  title: '👶 New Child Added',
  body: `${parentName} ne "${childName}" add kiya. Ab client list mein available hai.`,
}),
};
