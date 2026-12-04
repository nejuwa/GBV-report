export const PEP_WINDOW_HOURS = 72;

const VALID_URGENCIES = new Set(['critical', 'high', 'medium', 'low']);

/**
 * Evaluates 72-hour HIV PEP eligibility and urgency escalation aligned with
 * Ethiopia's National Comprehensive HIV Care Guideline and National GBV Case
 * Management Guideline.
 */
export function evaluateClinicalTriage({
  incident_type,
  incident_timestamp,
  urgency_level,
  is_phone_monitored = false,
} = {}) {
  let rawHoursElapsed = null;

  if (incident_timestamp !== undefined && incident_timestamp !== null && incident_timestamp !== '') {
    const incidentDate =
      incident_timestamp instanceof Date
        ? incident_timestamp
        : new Date(incident_timestamp);

    if (!Number.isNaN(incidentDate.getTime())) {
      rawHoursElapsed = (Date.now() - incidentDate.getTime()) / (1000 * 60 * 60);
    }
  }

  const hasValidNonFutureElapsed = rawHoursElapsed !== null && rawHoursElapsed >= 0;
  const hours_elapsed = hasValidNonFutureElapsed
    ? Number(rawHoursElapsed.toFixed(1))
    : null;

  const requires_pep_72h = Boolean(
    incident_type === 'sexual_violence' &&
      hasValidNonFutureElapsed &&
      rawHoursElapsed <= PEP_WINDOW_HOURS
  );

  const pep_hours_remaining = requires_pep_72h
    ? Math.max(0, Number((PEP_WINDOW_HOURS - rawHoursElapsed).toFixed(1)))
    : 0;

  let effective_urgency = VALID_URGENCIES.has(urgency_level)
    ? urgency_level
    : 'medium';

  if (requires_pep_72h || incident_type === 'trafficking') {
    effective_urgency = 'critical';
  } else if (
    is_phone_monitored === true &&
    (effective_urgency === 'low' || effective_urgency === 'medium')
  ) {
    effective_urgency = 'high';
  }

  let clinical_alert = null;
  if (requires_pep_72h) {
    clinical_alert = 'URGENT_PEP_WINDOW_ACTIVE';
  } else if (
    incident_type === 'sexual_violence' &&
    hasValidNonFutureElapsed &&
    rawHoursElapsed > PEP_WINDOW_HOURS
  ) {
    clinical_alert = 'PEP_WINDOW_EXPIRED_BASELINE_TESTING';
  }

  return {
    requires_pep_72h,
    hours_elapsed,
    pep_hours_remaining,
    effective_urgency,
    clinical_alert,
  };
}
