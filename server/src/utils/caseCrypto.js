import crypto from 'node:crypto';
import bcrypt from 'bcrypt';

const SAFE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const ALPHABET_LEN = SAFE_ALPHABET.length;
const MAX_UNBIASED_BYTE = Math.floor(256 / ALPHABET_LEN) * ALPHABET_LEN;
const BCRYPT_SALT_ROUNDS = 12;
const PIN_REGEX = /^\d{4}$/;

/**
 * Generates a high-entropy, human-readable tracking code formatted as GSH-XXXX-XXXX
 * using an unambiguous uppercase alphanumeric alphabet (excludes 0, O, 1, I, L).
 */
export function generateCaseCode() {
  let chars = '';

  while (chars.length < 8) {
    const buf = crypto.randomBytes(16);
    for (let i = 0; i < buf.length && chars.length < 8; i += 1) {
      if (buf[i] < MAX_UNBIASED_BYTE) {
        chars += SAFE_ALPHABET[buf[i] % ALPHABET_LEN];
      }
    }
  }

  return `GSH-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

/**
 * Validates that a tracking PIN is strictly a 4-digit string (/^\d{4}$/).
 * Throws a 400 validation Error if invalid.
 */
export function validatePinFormat(pin) {
  if (typeof pin !== 'string' || !PIN_REGEX.test(pin)) {
    const err = new Error(
      'Invalid PIN format: tracking PIN must be an exact 4-digit numeric string.'
    );
    err.status = 400;
    throw err;
  }
  return true;
}

/**
 * Validates and hashes a 4-digit tracking PIN using bcrypt with 12 salt rounds.
 * Never logs or returns the plaintext PIN.
 */
export async function hashPin(pin) {
  validatePinFormat(pin);
  return bcrypt.hash(pin, BCRYPT_SALT_ROUNDS);
}

/**
 * Constant-time verification of a 4-digit PIN against a stored bcrypt hash.
 * Returns false cleanly if the PIN format or hash is invalid.
 */
export async function verifyPin(pin, pinHash) {
  if (typeof pin !== 'string' || !PIN_REGEX.test(pin)) {
    return false;
  }
  if (typeof pinHash !== 'string' || pinHash.length === 0) {
    return false;
  }
  return bcrypt.compare(pin, pinHash);
}

function decoyWellnessMessages() {
  const base = Date.now() - 4 * 24 * 60 * 60 * 1000;
  return [
    {
      id: '00000000-0000-4000-8000-000000000101',
      sender_type: 'system',
      sender_role: 'system',
      message_body:
        'Community wellness desk: public health information hours are weekdays 08:00–17:00.',
      is_read: true,
      read_at: new Date(base + 2 * 60 * 60 * 1000).toISOString(),
      created_at: new Date(base).toISOString(),
    },
    {
      id: '00000000-0000-4000-8000-000000000102',
      sender_type: 'system',
      sender_role: 'system',
      message_body:
        'Seasonal vaccination and nutrition notices are posted on the national public health board.',
      is_read: true,
      read_at: new Date(base + 26 * 60 * 60 * 1000).toISOString(),
      created_at: new Date(base + 24 * 60 * 60 * 1000).toISOString(),
    },
  ];
}

/**
 * Dual-PIN Coercion Defense:
 * Builds a realistic, benign closed inquiry payload returned under duress
 * with zero trauma history, responder notes, evidence files, or duress indicators.
 * Never includes a duress/decoy flag — envelope matches a primary lookup.
 */
export function buildDecoyCasePayload(caseCode) {
  const safeCode =
    typeof caseCode === 'string' && caseCode.trim().length > 0
      ? caseCode.trim()
      : 'GSH-0000-0000';

  const updatedAt = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

  return {
    case_code: safeCode,
    status: 'closed',
    urgency_level: 'low',
    requires_pep_72h: false,
    is_phone_monitored: false,
    inquiry_type: 'general_information',
    summary: 'Public helpline hours and general wellness directory inquiry — resolved.',
    updated_at: updatedAt,
    messages: decoyWellnessMessages(),
    evidence_files: [],
    referrals: [],
  };
}

/**
 * Lookup/inbox envelope that matches the primary PIN response shape so the
 * client cannot fingerprint coercion mode from missing keys.
 */
export function buildDecoyLookupEnvelope(caseCode) {
  const decoy = buildDecoyCasePayload(caseCode);
  return {
    report: {
      case_code: decoy.case_code,
      reporter_type: 'survivor',
      incident_type: 'other',
      site_of_violence: 'public_community',
      urgency_level: decoy.urgency_level,
      region: 'Ethiopia',
      city: 'Nationwide',
      subcity: null,
      requires_pep_72h: false,
      is_phone_monitored: false,
      safe_contact_window: null,
      description_encrypted: decoy.summary,
      status: decoy.status,
      created_at: decoy.updated_at,
    },
    messages: decoy.messages,
    referrals: [],
    evidence_files: [],
  };
}
