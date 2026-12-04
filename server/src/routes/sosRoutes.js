import crypto from 'node:crypto';
import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { generalApiLimiter, strictAuthLimiter } from '../middleware/rateLimiter.js';
import { verifyPin } from '../utils/caseCrypto.js';
import { calculateHaversineKm } from '../utils/geoDistance.js';
import { encryptField, decryptField } from '../utils/fieldCrypto.js';

const router = express.Router();

const EMERGENCY_HOTLINES = [
  {
    name: 'Ethiopian Federal Police Emergency & Women/Child Protection Desk',
    phone: '991',
    tel_uri: 'tel:991',
    category: 'justice_policing',
    is_24_7: true,
    screen_reader_announcement_en:
      'Emergency Police and Women Protection Desk, dial 9 9 1, free 24 hours',
    screen_reader_announcement_am:
      'የአስቸኳይ ጊዜ ፖሊስ እና የሴቶችና ሕፃናት ጥበቃ ክፍል፣ 9 9 1 ይደውሉ፣ በ24 ሰዓት ነፃ አገልግሎት',
  },
  {
    name: 'Ethiopian Red Cross Society (ERCS) Emergency Ambulance',
    phone: '907',
    tel_uri: 'tel:907',
    category: 'psychosocial',
    is_24_7: true,
    screen_reader_announcement_en:
      'Ethiopian Red Cross Emergency Ambulance, dial 9 0 7, free 24 hours',
    screen_reader_announcement_am:
      'የኢትዮጵያ ቀይ መስቀል ድንገተኛ አምቡላንስ፣ 9 0 7 ይደውሉ፣ በ24 ሰዓት ነፃ አገልግሎት',
  },
  {
    name: 'Ethiopian Women Lawyers Association (EWLA) Free Legal Aid Hotline',
    phone: '7711',
    tel_uri: 'tel:7711',
    category: 'legal_aid',
    is_24_7: false,
    screen_reader_announcement_en:
      'Ethiopian Women Lawyers Association Free Legal Aid Hotline, dial 7 7 1 1, free service',
    screen_reader_announcement_am:
      'የኢትዮጵያ የሕግ ባለሙያ ሴቶች ማኅበር ነፃ የሕግ ድጋፍ መስመር፣ 7 7 1 1 ይደውሉ፣ ነፃ አገልግሎት',
  },
  {
    name: 'Wegen Talk Line — Confidential Health, HIV/PEP & Counseling',
    phone: '952',
    tel_uri: 'tel:952',
    category: 'hotline',
    is_24_7: true,
    screen_reader_announcement_en:
      'Wegen Talk Line Confidential Health and HIV PEP Counseling, dial 9 5 2, free 24 hours',
    screen_reader_announcement_am:
      'ወገን ቶክ ላይን ሚስጥራዊ የጤና እና የHIV PEP ምክር መስመር፣ 9 5 2 ይደውሉ፣ በ24 ሰዓት ነፃ አገልግሎት',
  },
];

const HOTLINE_NUMBERS = ['991', '907', '7711', '952'];

async function findNearestOneStopCenter(lat, lng) {
  const { data, error } = await supabaseAdmin
    .from('organizations')
    .select('name, city, contact_phone, latitude, longitude')
    .or('org_type.eq.one_stop_center,pep_kits_in_stock.eq.true')
    .not('latitude', 'is', null)
    .not('longitude', 'is', null);

  if (error || !data || data.length === 0) {
    return null;
  }

  let best = null;
  for (const org of data) {
    const distance_km = calculateHaversineKm(lat, lng, org.latitude, org.longitude);
    if (!best || distance_km < best.distance_km) {
      best = {
        name: org.name,
        city: org.city,
        contact_phone: org.contact_phone,
        distance_km,
      };
    }
  }
  return best;
}

/**
 * GET /api/sos/quick-dial
 * Returns Ethiopia's 1-tap tel: emergency hotlines plus regional One-Stop Center
 * direct phone numbers filtered by optional ?city= or ?region=.
 */
router.get('/sos/quick-dial', generalApiLimiter, async (req, res, next) => {
  try {
    const { city, region } = req.query;

    let oscQuery = supabaseAdmin
      .from('support_resources')
      .select(
        'id, name, category, region, city, subcity, phone_primary, phone_secondary, is_24_7, is_free'
      )
      .eq('category', 'one_stop_center')
      .order('is_24_7', { ascending: false })
      .order('name', { ascending: true });

    if (city && String(city).trim()) {
      oscQuery = oscQuery.ilike('city', `%${String(city).trim()}%`);
    }
    if (region && String(region).trim()) {
      oscQuery = oscQuery.ilike('region', `%${String(region).trim()}%`);
    }

    const { data, error } = await oscQuery;
    if (error) {
      return next(error);
    }

    const one_stop_centers = (data || []).map((osc) => ({
      ...osc,
      tel_uri: `tel:${osc.phone_primary}`,
    }));

    return res.status(200).json({
      emergency_hotlines: EMERGENCY_HOTLINES,
      one_stop_centers,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/sos/beacon
 * Creates a self-destructing, time-limited GPS location beacon.
 */
router.post('/sos/beacon', strictAuthLimiter, async (req, res, next) => {
  try {
    const {
      latitude,
      longitude,
      accuracy_meters = null,
      note = null,
      expires_in_minutes = 60,
      case_code = null,
      pin = null,
    } = req.body || {};

    if (
      typeof latitude !== 'number' ||
      Number.isNaN(latitude) ||
      latitude < -90 ||
      latitude > 90
    ) {
      return res.status(400).json({
        error: 'latitude must be a valid number between -90 and 90.',
      });
    }

    if (
      typeof longitude !== 'number' ||
      Number.isNaN(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        error: 'longitude must be a valid number between -180 and 180.',
      });
    }

    let safeNote = null;
    if (note !== null && note !== undefined && note !== '') {
      if (typeof note !== 'string' || note.trim().length > 280) {
        return res.status(400).json({
          error: 'note must be a string up to 280 characters.',
        });
      }
      safeNote = note.trim();
    }

    const parsedMinutes = Number(expires_in_minutes);
    const clampedMinutes = Number.isFinite(parsedMinutes)
      ? Math.min(240, Math.max(15, Math.round(parsedMinutes)))
      : 60;

    let linkedCaseCode = null;
    if (case_code !== null && case_code !== undefined && String(case_code).trim() !== '') {
      const normalizedCode = String(case_code).trim().toUpperCase();
      const normalizedPin = typeof pin === 'string' ? pin.trim() : '';

      if (!/^\d{4}$/.test(normalizedPin)) {
        return res.status(401).json({ error: 'Invalid case code or PIN' });
      }

      const { data: report, error: reportError } = await supabaseAdmin
        .from('reports')
        .select('case_code, pin_hash')
        .eq('case_code', normalizedCode)
        .maybeSingle();

      if (reportError) {
        return next(reportError);
      }
      if (!report || !(await verifyPin(normalizedPin, report.pin_hash))) {
        return res.status(401).json({ error: 'Invalid case code or PIN' });
      }

      linkedCaseCode = report.case_code;
    }

    const beacon_token = crypto.randomBytes(24).toString('base64url');
    const expires_at = new Date(Date.now() + clampedMinutes * 60 * 1000).toISOString();
    const encryptedNote = safeNote ? encryptField(safeNote, beacon_token) : null;

    const { error } = await supabaseAdmin.from('sos_beacons').insert({
      beacon_token,
      case_code: linkedCaseCode,
      latitude,
      longitude,
      accuracy_meters:
        typeof accuracy_meters === 'number' && Number.isFinite(accuracy_meters)
          ? accuracy_meters
          : null,
      note: encryptedNote,
      is_active: true,
      expires_at,
    });

    if (error) {
      return next(error);
    }

    const nearest_one_stop_center = await findNearestOneStopCenter(latitude, longitude);

    return res.status(201).json({
      beacon_token,
      share_path: `/sos/${beacon_token}`,
      expires_at,
      emergency_hotlines: HOTLINE_NUMBERS,
      nearest_one_stop_center,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/sos/beacon/:token
 * Retrieves an active, non-expired SOS location beacon for a trusted bystander or responder.
 */
router.get('/sos/beacon/:token', generalApiLimiter, async (req, res, next) => {
  try {
    const token = typeof req.params.token === 'string' ? req.params.token.trim() : '';
    if (!token) {
      return res.status(410).json({
        error: 'This SOS location link has expired or been deactivated.',
      });
    }

    const { data: beacon, error } = await supabaseAdmin
      .from('sos_beacons')
      .select('latitude, longitude, accuracy_meters, note, is_active, expires_at, created_at')
      .eq('beacon_token', token)
      .maybeSingle();

    if (error) {
      return next(error);
    }

    if (
      !beacon ||
      beacon.is_active === false ||
      new Date(beacon.expires_at) <= new Date()
    ) {
      return res.status(410).json({
        error: 'This SOS location link has expired or been deactivated.',
      });
    }

    const nearest_one_stop_center = await findNearestOneStopCenter(
      beacon.latitude,
      beacon.longitude
    );

    return res.status(200).json({
      latitude: beacon.latitude,
      longitude: beacon.longitude,
      accuracy_meters: beacon.accuracy_meters,
      note: beacon.note ? decryptField(beacon.note, token) : null,
      expires_at: beacon.expires_at,
      created_at: beacon.created_at,
      emergency_hotlines: HOTLINE_NUMBERS,
      nearest_one_stop_center,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/sos/beacon/:token
 * Immediately revokes/deletes the SOS location beacon ("Stop Sharing / Wipe Location").
 */
router.delete('/sos/beacon/:token', strictAuthLimiter, async (req, res, next) => {
  try {
    const token = typeof req.params.token === 'string' ? req.params.token.trim() : '';
    if (token) {
      const { error } = await supabaseAdmin
        .from('sos_beacons')
        .delete()
        .eq('beacon_token', token);

      if (error) {
        return next(error);
      }
    }

    return res.status(200).json({ revoked: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
