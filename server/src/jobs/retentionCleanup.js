import { supabaseAdmin } from '../config/supabase.js';

const EVIDENCE_BUCKET = 'case-evidence';

/**
 * Automated Zero-Trace TTL & Retention Purge Worker:
 * 1. Deletes expired or inactive sos_beacons.
 * 2. Deletes closed reports older than 90 days along with their case-evidence objects.
 * Logs only aggregate counts—never case codes or personal data.
 */
export async function runRetentionCleanup() {
  const nowIso = new Date().toISOString();
  const ninetyDaysAgoIso = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();

  let purgedBeacons = 0;
  let purgedCases = 0;

  try {
    const { data: deletedBeacons, error: beaconErr } = await supabaseAdmin
      .from('sos_beacons')
      .delete()
      .or(`expires_at.lte.${nowIso},is_active.eq.false`)
      .select('id');

    if (!beaconErr && Array.isArray(deletedBeacons)) {
      purgedBeacons = deletedBeacons.length;
    }

    const { data: oldClosedReports, error: findErr } = await supabaseAdmin
      .from('reports')
      .select('id, case_code')
      .eq('status', 'closed')
      .lt('updated_at', ninetyDaysAgoIso);

    if (!findErr && Array.isArray(oldClosedReports) && oldClosedReports.length > 0) {
      const caseCodes = oldClosedReports.map((r) => r.case_code);

      const { data: evidenceRows } = await supabaseAdmin
        .from('case_evidence')
        .select('storage_path')
        .in('case_code', caseCodes);

      if (Array.isArray(evidenceRows) && evidenceRows.length > 0) {
        const paths = evidenceRows.map((e) => e.storage_path);
        await supabaseAdmin.storage.from(EVIDENCE_BUCKET).remove(paths);
      }

      const { data: deletedReports } = await supabaseAdmin
        .from('reports')
        .delete()
        .in('case_code', caseCodes)
        .select('id');

      if (Array.isArray(deletedReports)) {
        purgedCases = deletedReports.length;
      }
    }

    console.log(
      `[RetentionCleanup] Purged ${purgedBeacons} expired beacons, ${purgedCases} closed cases`
    );
  } catch {
    console.log('[RetentionCleanup] Skipped cycle due to transient error');
  }

  return { purgedBeacons, purgedCases };
}
