import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  canResponderMessageCase,
  enrichMessagesWithAttribution,
  ROLE_LABELS,
} from '../src/utils/stakeholderAttribution.js';

describe('Multi-Stakeholder Consent-Gated Messaging & Attribution', () => {
  const sampleReport = {
    id: 'rep-1',
    case_code: 'GSH-1234-5678',
    consent_scope: ['medical_only', 'legal_aid'],
  };

  it('allows medical_staff and legal_officer on consented case', () => {
    const med = { id: 'r1', role: 'medical_staff', is_active: true, is_2fa_enabled: true };
    const leg = { id: 'r2', role: 'legal_officer', is_active: true, is_2fa_enabled: true };

    assert.equal(canResponderMessageCase(med, sampleReport).allowed, true);
    assert.equal(canResponderMessageCase(leg, sampleReport).allowed, true);
  });

  it('blocks police_officer when police_protection consent is not granted', () => {
    const pol = { id: 'r3', role: 'police_officer', is_active: true, is_2fa_enabled: true };
    const res = canResponderMessageCase(pol, sampleReport);
    assert.equal(res.allowed, false);
    assert.match(res.reason, /police_protection/);
  });

  it('blocks policy_analyst on all messaging routes', () => {
    const analyst = { id: 'r4', role: 'policy_analyst', is_active: true, is_2fa_enabled: true };
    const res = canResponderMessageCase(analyst, sampleReport);
    assert.equal(res.allowed, false);
    assert.match(res.reason, /Policy analysts/);
  });

  it('attaches role labels for survivor and responder messages', async () => {
    const msgs = [
      { id: 'm1', sender_type: 'survivor', message_body: 'Help' },
      { id: 'm2', sender_type: 'responder', sender_role: 'medical_staff', organization_name: 'Gandhi Memorial Hospital OSC', message_body: 'PEP ready' },
    ];
    const enriched = await enrichMessagesWithAttribution(msgs, null);
    assert.equal(enriched[0].sender_role_label, 'Survivor');
    assert.equal(enriched[1].sender_role_label, ROLE_LABELS.medical_staff);
    assert.equal(enriched[1].organization_name, 'Gandhi Memorial Hospital OSC');
  });
});
