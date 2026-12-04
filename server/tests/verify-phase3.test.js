import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateCaseCode,
  validatePinFormat,
  hashPin,
  verifyPin,
  buildDecoyCasePayload,
} from '../src/utils/caseCrypto.js';
import {
  PEP_WINDOW_HOURS,
  evaluateClinicalTriage,
} from '../src/utils/clinicalTriage.js';

describe('Phase 3 — Case Crypto, PIN Hashing, Coercion Defense & 72h PEP Clinical Triage', () => {
  it('generateCaseCode produces 500 unique GSH-XXXX-XXXX codes with no ambiguous characters', () => {
    const generated = new Set();
    const pattern = /^GSH-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/;

    for (let i = 0; i < 500; i += 1) {
      const code = generateCaseCode();
      assert.match(code, pattern, `Unexpected case code format: ${code}`);
      assert.equal(
        /[0O1IL]/.test(code.slice(4)),
        false,
        `Ambiguous character found in case code: ${code}`
      );
      generated.add(code);
    }

    assert.equal(generated.size, 500, 'Expected 500 unique case codes');
  });

  it('validatePinFormat, hashPin, and verifyPin handle valid, wrong, and malformed PINs', async () => {
    assert.equal(validatePinFormat('2580'), true);
    assert.throws(() => validatePinFormat('123'), /4-digit/i);
    assert.throws(() => validatePinFormat('12 4'), /4-digit/i);
    assert.throws(() => validatePinFormat(2580), /4-digit/i);
    assert.throws(() => validatePinFormat(null), /4-digit/i);

    const pinHash = await hashPin('2580');
    assert.ok(pinHash.startsWith('$2'), 'Expected bcrypt hash');
    assert.notEqual(pinHash, '2580');

    assert.equal(await verifyPin('2580', pinHash), true);
    assert.equal(await verifyPin('0000', pinHash), false);
    assert.equal(await verifyPin('123', pinHash), false);
    assert.equal(await verifyPin('12345', pinHash), false);
    assert.equal(await verifyPin('abcd', pinHash), false);
    assert.equal(await verifyPin(null, pinHash), false);
  });

  it('buildDecoyCasePayload returns a benign closed stub with zero sensitive or duress fields', () => {
    const decoy = buildDecoyCasePayload('GSH-7A9K-3M2P');

    assert.equal(decoy.case_code, 'GSH-7A9K-3M2P');
    assert.equal(decoy.status, 'closed');
    assert.equal(decoy.urgency_level, 'low');
    assert.equal(decoy.requires_pep_72h, false);
    assert.equal(decoy.is_phone_monitored, false);
    assert.deepEqual(decoy.messages, []);
    assert.deepEqual(decoy.evidence_files, []);
    assert.deepEqual(decoy.referrals, []);
    assert.equal('is_decoy' in decoy, false);
    assert.equal('duress' in decoy, false);
    assert.equal('description_encrypted' in decoy, false);
    assert.equal('pin_hash' in decoy, false);
  });

  it('evaluateClinicalTriage flags sexual_violence 6 hours ago as 72h PEP critical', () => {
    assert.equal(PEP_WINDOW_HOURS, 72);
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();

    const result = evaluateClinicalTriage({
      incident_type: 'sexual_violence',
      incident_timestamp: sixHoursAgo,
      urgency_level: 'medium',
      is_phone_monitored: false,
    });

    assert.equal(result.requires_pep_72h, true);
    assert.equal(result.effective_urgency, 'critical');
    assert.ok(result.hours_elapsed >= 5.9 && result.hours_elapsed <= 6.1);
    assert.ok(
      result.pep_hours_remaining >= 65.9 && result.pep_hours_remaining <= 66.1
    );
    assert.equal(result.clinical_alert, 'URGENT_PEP_WINDOW_ACTIVE');
  });

  it('evaluateClinicalTriage marks sexual_violence 80 hours ago as expired PEP baseline testing', () => {
    const eightyHoursAgo = new Date(Date.now() - 80 * 60 * 60 * 1000).toISOString();

    const result = evaluateClinicalTriage({
      incident_type: 'sexual_violence',
      incident_timestamp: eightyHoursAgo,
      urgency_level: 'high',
      is_phone_monitored: false,
    });

    assert.equal(result.requires_pep_72h, false);
    assert.equal(result.pep_hours_remaining, 0);
    assert.equal(result.effective_urgency, 'high');
    assert.equal(result.clinical_alert, 'PEP_WINDOW_EXPIRED_BASELINE_TESTING');
  });

  it('evaluateClinicalTriage escalates monitored-phone low urgency to high', () => {
    const result = evaluateClinicalTriage({
      incident_type: 'emotional_psychological',
      incident_timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      urgency_level: 'low',
      is_phone_monitored: true,
    });

    assert.equal(result.requires_pep_72h, false);
    assert.equal(result.effective_urgency, 'high');
    assert.equal(result.clinical_alert, null);
  });

  it('evaluateClinicalTriage preserves medium urgency for economic_abuse', () => {
    const result = evaluateClinicalTriage({
      incident_type: 'economic_abuse',
      incident_timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      urgency_level: 'medium',
      is_phone_monitored: false,
    });

    assert.equal(result.requires_pep_72h, false);
    assert.equal(result.effective_urgency, 'medium');
    assert.equal(result.pep_hours_remaining, 0);
    assert.equal(result.clinical_alert, null);
  });
});
