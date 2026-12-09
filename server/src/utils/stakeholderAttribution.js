export const ROLE_CONSENT_MAP = {
  medical_staff: 'medical_only',
  legal_officer: 'legal_aid',
  police_officer: 'police_protection',
  shelter_coordinator: 'safe_shelter',
  psychosocial_counselor: 'psychosocial',
};

export const ROLE_LABELS = {
  medical_staff: 'One-Stop Center • Medical Care',
  legal_officer: 'EWLA • Free Legal Aid',
  police_officer: 'Police • Women & Child Protection Desk',
  shelter_coordinator: 'Safe Shelter Coordinator',
  psychosocial_counselor: 'Psychosocial Counselor',
  super_admin: 'Gasha Case Oversight',
};

/**
 * Checks whether an authenticated, active, 2FA-verified responder is permitted
 * to message a specific case based on survivor consent_scope or active referrals.
 */
export function canResponderMessageCase(responder, report, activeReferrals = []) {
  if (!responder || responder.role === 'policy_analyst') {
    return { allowed: false, reason: 'Policy analysts are blocked from case messaging.' };
  }
  if (responder.is_active === false) {
    return { allowed: false, reason: 'Responder account is inactive.' };
  }
  if (responder.is_2fa_enabled === false) {
    return { allowed: false, reason: '2FA verification is required to message survivors.' };
  }
  if (responder.role === 'super_admin') {
    return { allowed: true };
  }

  const requiredScope = ROLE_CONSENT_MAP[responder.role];
  const grantedScopes = Array.isArray(report?.consent_scope) ? report.consent_scope : [];
  const hasConsent = requiredScope ? grantedScopes.includes(requiredScope) : false;

  const hasActiveReferral =
    Boolean(responder.organization_id) &&
    activeReferrals.some(
      (r) =>
        r.to_organization_id === responder.organization_id &&
        ['pending', 'accepted', 'escalated'].includes(String(r.status || '').toLowerCase())
    );

  if (!hasConsent && !hasActiveReferral) {
    return {
      allowed: false,
      reason: `Survivor has not granted ${requiredScope || responder.role} consent for this case.`,
    };
  }

  return { allowed: true };
}

/**
 * Enriches decrypted report_messages with sender_role, sender_role_label, and organization_name
 * without exposing personal responder emails, home addresses, or direct phone numbers.
 */
export async function enrichMessagesWithAttribution(messages, supabaseAdmin) {
  if (!Array.isArray(messages) || messages.length === 0) return [];

  const responderIds = [
    ...new Set(
      messages
        .filter((m) => m.sender_type === 'responder' && m.responder_id)
        .map((m) => m.responder_id)
    ),
  ];

  const responderMap = new Map();
  if (responderIds.length > 0 && supabaseAdmin) {
    try {
      const { data: responders } = await supabaseAdmin
        .from('responders')
        .select('id, role, organization_id, organizations(name)')
        .in('id', responderIds);

      for (const r of responders || []) {
        responderMap.set(r.id, {
          sender_role: r.role,
          sender_role_label: ROLE_LABELS[r.role] || 'Verified Responder',
          organization_name: r.organizations?.name || null,
        });
      }
    } catch {
      // Fallback to basic attribution if join fails
    }
  }

  return messages.map((msg) => {
    if (msg.sender_type !== 'responder') {
      return {
        ...msg,
        sender_role: 'survivor',
        sender_role_label: 'Survivor',
        organization_name: null,
      };
    }
    const attr = responderMap.get(msg.responder_id) || {
      sender_role: msg.sender_role || 'responder',
      sender_role_label: ROLE_LABELS[msg.sender_role] || 'Verified Responder',
      organization_name: msg.organization_name || null,
    };
    return {
      ...msg,
      ...attr,
    };
  });
}
