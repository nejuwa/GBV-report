import { supabaseAdmin } from '../config/supabase.js';
import { decryptField, encryptField } from './fieldCrypto.js';

const PUBLIC_MESSAGE_FIELDS =
  'id, sender_type, sender_role, message_body, is_read, read_at, created_at, is_internal_note';
const PUBLIC_MESSAGE_FIELDS_FALLBACK =
  'id, sender_type, message_body, is_read, created_at';

export function toPublicMessage(msg, caseCode) {
  if (!msg) return null;
  return {
    id: msg.id,
    sender_type: msg.sender_type,
    sender_role: msg.sender_role || msg.sender_type,
    message_body: decryptField(msg.message_body, caseCode),
    is_read: Boolean(msg.is_read),
    read_at: msg.read_at || null,
    created_at: msg.created_at,
  };
}

export function toResponderMessage(msg, caseCode) {
  return {
    ...toPublicMessage(msg, caseCode),
    responder_id: msg.responder_id || null,
    is_internal_note: msg.is_internal_note === true,
  };
}

/**
 * Loads the survivor-visible thread. Internal caseworker notes never leave this helper.
 */
export async function loadSurvivorThread(report) {
  let { data, error } = await supabaseAdmin
    .from('report_messages')
    .select(PUBLIC_MESSAGE_FIELDS)
    .eq('report_id', report.id)
    .order('created_at', { ascending: true });

  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    const fallback = await supabaseAdmin
      .from('report_messages')
      .select(PUBLIC_MESSAGE_FIELDS_FALLBACK)
      .eq('report_id', report.id)
      .order('created_at', { ascending: true });
    data = fallback.data;
    error = fallback.error;
  }

  if (error) {
    throw error;
  }

  return (data || [])
    .filter((msg) => msg.is_internal_note !== true)
    .map((msg) => toPublicMessage(msg, report.case_code));
}

export async function loadResponderThread(report) {
  let { data, error } = await supabaseAdmin
    .from('report_messages')
    .select(
      'id, sender_type, sender_role, responder_id, message_body, is_read, read_at, created_at, is_internal_note'
    )
    .eq('report_id', report.id)
    .order('created_at', { ascending: true });

  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    const fallback = await supabaseAdmin
      .from('report_messages')
      .select('id, sender_type, responder_id, message_body, is_read, created_at')
      .eq('report_id', report.id)
      .order('created_at', { ascending: true });
    data = fallback.data;
    error = fallback.error;
  }

  if (error) {
    throw error;
  }

  return (data || []).map((msg) => toResponderMessage(msg, report.case_code));
}

export async function markThreadRead(reportId, senderTypes) {
  const now = new Date().toISOString();
  let query = supabaseAdmin
    .from('report_messages')
    .update({ is_read: true, read_at: now })
    .eq('report_id', reportId)
    .eq('is_read', false)
    .in('sender_type', senderTypes);

  const { error } = await query;
  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    await supabaseAdmin
      .from('report_messages')
      .update({ is_read: true })
      .eq('report_id', reportId)
      .eq('is_read', false)
      .in('sender_type', senderTypes);
  }
}

export async function insertEncryptedMessage({
  reportId,
  caseCode,
  senderType,
  responderId = null,
  body,
  isInternalNote = false,
}) {
  const payload = {
    report_id: reportId,
    sender_type: senderType,
    sender_role: senderType,
    responder_id: responderId,
    message_body: encryptField(body, caseCode),
    is_internal_note: isInternalNote,
  };

  let { data, error } = await supabaseAdmin
    .from('report_messages')
    .insert(payload)
    .select(
      'id, sender_type, sender_role, responder_id, message_body, is_read, read_at, created_at, is_internal_note'
    )
    .single();

  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    if (isInternalNote) {
      return {
        data: null,
        error: Object.assign(new Error('Internal notes require the is_internal_note schema column.'), {
          status: 503,
        }),
      };
    }
    delete payload.sender_role;
    delete payload.is_internal_note;
    const retry = await supabaseAdmin
      .from('report_messages')
      .insert(payload)
      .select('id, sender_type, responder_id, message_body, is_read, created_at')
      .single();
    data = retry.data;
    error = retry.error;
  }

  return { data, error };
}

export async function insertSystemStatusMessage(report, status, urgencyLevel) {
  const parts = [];
  if (status) {
    parts.push(`Case status is now ${status.replace('_', ' ')}.`);
  }
  if (urgencyLevel) {
    parts.push(`Triage level is ${urgencyLevel}.`);
  }
  if (parts.length === 0) return;

  const { error } = await insertEncryptedMessage({
    reportId: report.id,
    caseCode: report.case_code,
    senderType: 'system',
    body: parts.join(' '),
    isInternalNote: false,
  });

  if (error && error.code !== '23514') {
    throw error;
  }
}

export async function countUnreadByReport(reportIds, senderType = 'survivor') {
  if (!Array.isArray(reportIds) || reportIds.length === 0) {
    return new Map();
  }

  const { data, error } = await supabaseAdmin
    .from('report_messages')
    .select('report_id')
    .in('report_id', reportIds)
    .eq('sender_type', senderType)
    .eq('is_read', false);

  if (error) {
    return new Map();
  }

  const counts = new Map();
  for (const row of data || []) {
    counts.set(row.report_id, (counts.get(row.report_id) || 0) + 1);
  }
  return counts;
}

export async function lastActivityByReport(reportIds) {
  if (!Array.isArray(reportIds) || reportIds.length === 0) {
    return new Map();
  }

  let { data, error } = await supabaseAdmin
    .from('report_messages')
    .select('report_id, created_at, is_internal_note')
    .in('report_id', reportIds)
    .order('created_at', { ascending: false });

  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    const fallback = await supabaseAdmin
      .from('report_messages')
      .select('report_id, created_at')
      .in('report_id', reportIds)
      .order('created_at', { ascending: false });
    data = fallback.data;
    error = fallback.error;
  }

  if (error) {
    return new Map();
  }

  data = (data || []).filter((row) => row.is_internal_note !== true);

  const latest = new Map();
  for (const row of data || []) {
    if (!latest.has(row.report_id)) {
      latest.set(row.report_id, row.created_at);
    }
  }
  return latest;
}
