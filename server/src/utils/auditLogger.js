import { supabaseAdmin } from '../config/supabase.js';

const SENSITIVE_META_KEYS = new Set([
  'ip',
  'ip_address',
  'x-forwarded-for',
  'x-real-ip',
  'user-agent',
  'user_agent',
  'useragent',
  'device_fingerprint',
  'pin',
  'pin_hash',
  'duress_pin',
  'duress_pin_hash',
]);

function sanitizeAuditMetadata(metadata) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return {};
  }

  const sanitized = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (!SENSITIVE_META_KEYS.has(key.toLowerCase())) {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

/**
 * SRS NFR-3 Immutable Responder Accountability:
 * Inserts an append-only audit record into public.audit_logs with sanitized metadata.
 */
export async function logResponderAudit({
  responderId,
  action,
  targetTable,
  targetId = null,
  metadata = {},
}) {
  const { error } = await supabaseAdmin.from('audit_logs').insert({
    responder_id: responderId,
    action,
    target_table: targetTable,
    target_id: targetId,
    metadata_sanitized: sanitizeAuditMetadata(metadata),
  });

  if (error) {
    throw error;
  }
}
