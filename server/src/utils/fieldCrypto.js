import crypto from 'node:crypto';

const ENVELOPE_VERSION = 'v1';
const CURRENT_KEY_ID = 'k1';
const PREVIOUS_KEY_ID = 'k0';
const BUFFER_MAGIC = Buffer.from('GSH1', 'ascii');
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

function parseKey(rawKey, label) {
  if (!rawKey || typeof rawKey !== 'string') {
    return null;
  }
  const trimmed = rawKey.trim();
  let buf = null;

  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    buf = Buffer.from(trimmed, 'hex');
  } else if (/^[A-Za-z0-9+/=]{43,44}$/.test(trimmed)) {
    buf = Buffer.from(trimmed, 'base64');
  }

  if (!buf || buf.length !== 32) {
    throw new Error(
      `Invalid ${label}: must be a 64-character hex or 44-character base64 32-byte key.`
    );
  }
  return buf;
}

function getKeyRing() {
  const k1 = parseKey(process.env.DATA_ENCRYPTION_KEY, 'DATA_ENCRYPTION_KEY');
  if (!k1) {
    throw new Error(
      'Startup configuration error: DATA_ENCRYPTION_KEY (32-byte hex/base64) is required.'
    );
  }
  const k0 = process.env.DATA_ENCRYPTION_KEY_PREVIOUS
    ? parseKey(process.env.DATA_ENCRYPTION_KEY_PREVIOUS, 'DATA_ENCRYPTION_KEY_PREVIOUS')
    : null;

  return { k1, k0 };
}

/**
 * Encrypts a UTF-8 plaintext string using AES-256-GCM with a fresh 12-byte IV
 * and optional AAD context (e.g., case_code or beacon_token).
 * Returns versioned envelope: v1:k1:<iv_base64>:<tag_base64>:<ciphertext_base64>
 */
export function encryptField(plaintext, aadContext = '') {
  if (plaintext === null || plaintext === undefined) {
    return plaintext;
  }

  const { k1 } = getKeyRing();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', k1, iv, {
    authTagLength: TAG_LENGTH,
  });

  if (aadContext !== undefined && aadContext !== null && String(aadContext).length > 0) {
    cipher.setAAD(Buffer.from(String(aadContext), 'utf8'));
  }

  const encrypted = Buffer.concat([
    cipher.update(String(plaintext), 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [
    ENVELOPE_VERSION,
    CURRENT_KEY_ID,
    iv.toString('base64'),
    tag.toString('base64'),
    encrypted.toString('base64'),
  ].join(':');
}

/**
 * Decrypts a v1:k1:... or v1:k0:... AES-256-GCM envelope.
 * Returns legacy non-v1 values unchanged for backward compatibility.
 */
export function decryptField(storedValue, aadContext = '') {
  if (storedValue === null || storedValue === undefined || storedValue === '') {
    return storedValue;
  }
  if (typeof storedValue !== 'string' || !storedValue.startsWith(`${ENVELOPE_VERSION}:`)) {
    return storedValue;
  }

  const parts = storedValue.split(':');
  if (parts.length !== 5) {
    throw new Error('Malformed encrypted field envelope.');
  }

  const [, keyId, ivB64, tagB64, ctB64] = parts;
  const { k1, k0 } = getKeyRing();
  const key =
    keyId === CURRENT_KEY_ID ? k1 : keyId === PREVIOUS_KEY_ID && k0 ? k0 : null;

  if (!key) {
    throw new Error(`Unknown encryption key ID: ${keyId}`);
  }

  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const ciphertext = Buffer.from(ctB64, 'base64');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, {
    authTagLength: TAG_LENGTH,
  });

  if (aadContext !== undefined && aadContext !== null && String(aadContext).length > 0) {
    decipher.setAAD(Buffer.from(String(aadContext), 'utf8'));
  }

  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

/**
 * Encrypts a binary Buffer using AES-256-GCM with magic header 'GSH1':
 * [4B 'GSH1'][12B IV][16B authTag][ciphertext]
 */
export function encryptBuffer(buffer, aadContext = '') {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError('encryptBuffer expects a Node.js Buffer.');
  }

  const { k1 } = getKeyRing();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', k1, iv, {
    authTagLength: TAG_LENGTH,
  });

  if (aadContext !== undefined && aadContext !== null && String(aadContext).length > 0) {
    cipher.setAAD(Buffer.from(String(aadContext), 'utf8'));
  }

  const ciphertext = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const tag = cipher.getAuthTag();

  return Buffer.concat([BUFFER_MAGIC, iv, tag, ciphertext]);
}

/**
 * Decrypts a 'GSH1'-prefixed binary Buffer using AES-256-GCM.
 * Returns raw buffer unchanged if it does not start with 'GSH1' (backward compatibility).
 */
export function decryptBuffer(encryptedBuffer, aadContext = '') {
  if (!Buffer.isBuffer(encryptedBuffer)) {
    throw new TypeError('decryptBuffer expects a Node.js Buffer.');
  }

  if (
    encryptedBuffer.length < BUFFER_MAGIC.length + IV_LENGTH + TAG_LENGTH ||
    !encryptedBuffer.subarray(0, 4).equals(BUFFER_MAGIC)
  ) {
    return encryptedBuffer;
  }

  const { k1 } = getKeyRing();
  const iv = encryptedBuffer.subarray(4, 4 + IV_LENGTH);
  const tag = encryptedBuffer.subarray(4 + IV_LENGTH, 4 + IV_LENGTH + TAG_LENGTH);
  const ciphertext = encryptedBuffer.subarray(4 + IV_LENGTH + TAG_LENGTH);

  const decipher = crypto.createDecipheriv('aes-256-gcm', k1, iv, {
    authTagLength: TAG_LENGTH,
  });

  if (aadContext !== undefined && aadContext !== null && String(aadContext).length > 0) {
    decipher.setAAD(Buffer.from(String(aadContext), 'utf8'));
  }

  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/**
 * In-memory self-test for /api/health readiness probe.
 */
export function verifyEncryptionSelfTest() {
  try {
    const probe = 'gasha-health-probe';
    const enc = encryptField(probe, 'health');
    const dec = decryptField(enc, 'health');
    return dec === probe;
  } catch {
    return false;
  }
}
