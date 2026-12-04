import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { evaluateClinicalTriage } from '../utils/clinicalTriage.js';
import { calculateHaversineKm } from '../utils/geoDistance.js';

const router = express.Router();

const VALID_RESOURCE_CATEGORIES = new Set([
  'hotline',
  'one_stop_center',
  'shelter',
  'legal_aid',
  'psychosocial',
  'justice_policing',
]);

const VALID_FRAMEWORK_LEVELS = new Set([
  'constitutional',
  'national_law',
  'national_policy',
  'regional_international',
]);

const VALID_INCIDENT_TYPES = new Set([
  'physical_violence',
  'sexual_violence',
  'emotional_psychological',
  'economic_abuse',
  'harmful_practices_fgm_child_marriage',
  'digital_violence_tfgbv',
  'trafficking',
  'other',
]);

const FALLBACK_FACILITY_LIMIT = 5;
const NATIONAL_HOTLINE_SELECT =
  'id, name, category, region, city, subcity, address_landmark, phone_primary, phone_secondary, is_24_7, is_free, disability_accessible, languages_supported, organization_id';

/**
 * Returns up to 5 verified One-Stop Centers / police desks from the seeded
 * Gasha directory when a city has zero matching entries. Uses only local
 * database data: no external API calls, so the survivor's city is never sent
 * to a third party. Never returns organization IDs or confidential shelters.
 */
async function fetchVerifiedFallbackFacilities() {
  const { data, error } = await supabaseAdmin
    .from('support_resources')
    .select('name, category, region, city, phone_primary, address_landmark, is_24_7')
    .in('category', ['one_stop_center', 'justice_policing'])
    .order('is_24_7', { ascending: false })
    .order('name', { ascending: true })
    .limit(FALLBACK_FACILITY_LIMIT);

  if (error) {
    return [];
  }

  return (data || []).map((item) => ({
    name: item.name,
    category: item.category,
    region: item.region,
    city: item.city,
    phone_primary: item.phone_primary,
    address_landmark: item.address_landmark,
    is_24_7: item.is_24_7,
    is_verified_partner: true,
    source: 'gasha_verified_directory_fallback',
  }));
}

/**
 * GET /api/resources
 * Zero-login emergency directory of verified Ethiopian hotlines, One-Stop Centers,
 * legal aid clinics, and psychosocial desks. Includes national hotlines and
 * verified fallback facilities from the Gasha directory for unlisted cities.
 */
router.get('/resources', async (req, res, next) => {
  try {
    const {
      category,
      region,
      city,
      is_24_7,
      disability_accessible,
      language,
      pep_kits_in_stock,
    } = req.query;

    let query = supabaseAdmin
      .from('support_resources')
      .select(
        'id, name, category, region, city, subcity, address_landmark, phone_primary, phone_secondary, is_24_7, is_free, disability_accessible, languages_supported, organization_id, organizations(org_type, capacity_status, pep_kits_in_stock, accepts_referrals)'
      )
      .order('is_24_7', { ascending: false })
      .order('name', { ascending: true });

    if (category && VALID_RESOURCE_CATEGORIES.has(String(category))) {
      query = query.eq('category', String(category));
    }
    if (region && String(region).trim()) {
      query = query.ilike('region', `%${String(region).trim()}%`);
    }
    if (city && String(city).trim()) {
      query = query.ilike('city', `%${String(city).trim()}%`);
    }
    if (is_24_7 === 'true') {
      query = query.eq('is_24_7', true);
    }
    if (disability_accessible === 'true') {
      query = query.eq('disability_accessible', true);
    }
    if (language && String(language).trim()) {
      query = query.contains('languages_supported', [String(language).trim()]);
    }

    const [resourcesRes, hotlinesRes] = await Promise.all([
      query,
      supabaseAdmin
        .from('support_resources')
        .select(NATIONAL_HOTLINE_SELECT)
        .or('region.eq.National,category.eq.hotline,phone_primary.in.(7711,991,907,952)')
        .order('phone_primary', { ascending: true }),
    ]);

    if (resourcesRes.error) {
      return next(resourcesRes.error);
    }
    if (hotlinesRes.error) {
      return next(hotlinesRes.error);
    }

    let resources = resourcesRes.data || [];
    if (pep_kits_in_stock === 'true') {
      resources = resources.filter(
        (item) => item.organizations?.pep_kits_in_stock === true
      );
    }

    const national_hotlines = hotlinesRes.data || [];
    const trimmedCity = typeof city === 'string' ? city.trim() : '';
    const fallback_facilities =
      resources.length === 0 && trimmedCity.length > 0
        ? await fetchVerifiedFallbackFacilities()
        : [];

    return res.status(200).json({
      count: resources.length,
      resources,
      national_hotlines,
      fallback_facilities,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/resources/nearest
 * Haversine geospatial nearest-center lookup across public organizations.
 */
router.get('/resources/nearest', async (req, res, next) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const limitRaw = Number(req.query.limit ?? 3);
    const limit = Number.isFinite(limitRaw)
      ? Math.min(10, Math.max(1, Math.round(limitRaw)))
      : 3;

    if (
      req.query.lat === undefined ||
      req.query.lng === undefined ||
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        error: 'Valid lat ([-90, 90]) and lng ([-180, 180]) query parameters are required.',
      });
    }

    let query = supabaseAdmin
      .from('organizations')
      .select(
        'id, name, org_type, region, city, subcity, contact_phone, is_24_7, pep_kits_in_stock, capacity_status, latitude, longitude'
      )
      .not('latitude', 'is', null)
      .not('longitude', 'is', null);

    if (req.query.pep_available === 'true' || req.query.service === 'pep_available') {
      query = query.eq('pep_kits_in_stock', true);
    }
    if (req.query.legal_aid_available === 'true' || req.query.service === 'legal_aid_available') {
      query = query.eq('org_type', 'legal_aid');
    }
    if (req.query.shelter_available === 'true' || req.query.service === 'shelter_available') {
      query = query.eq('org_type', 'shelter');
    }

    const { data, error } = await query;
    if (error) {
      return next(error);
    }

    const nearest_centers = (data || [])
      .map((org) => ({
        id: org.id,
        name: org.name,
        org_type: org.org_type,
        region: org.region,
        city: org.city,
        subcity: org.subcity,
        contact_phone: org.contact_phone,
        tel_uri: `tel:${org.contact_phone}`,
        is_24_7: org.is_24_7,
        pep_kits_in_stock: org.pep_kits_in_stock,
        capacity_status: org.capacity_status,
        distance_km: calculateHaversineKm(lat, lng, org.latitude, org.longitude),
      }))
      .sort((a, b) => a.distance_km - b.distance_km)
      .slice(0, limit);

    return res.status(200).json({
      origin: { lat, lng },
      nearest_centers,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/legal-rights & GET /api/guides
 * Bilingual (English & Amharic) Ethiopian constitutional, statutory, policy,
 * international treaty, and TFGBV digital safety micro-guides.
 */
async function handleGetLegalGuides(req, res, next) {
  try {
    const { framework_level, category, lang = 'both' } = req.query;

    let query = supabaseAdmin
      .from('legal_rights_guides')
      .select(
        'id, law_reference, framework_level, category, title_en, summary_en, action_steps_en, title_am, summary_am, action_steps_am, created_at, updated_at'
      )
      .order('created_at', { ascending: true });

    if (framework_level && VALID_FRAMEWORK_LEVELS.has(String(framework_level))) {
      query = query.eq('framework_level', String(framework_level));
    }
    if (category && String(category).trim()) {
      query = query.eq('category', String(category).trim());
    }

    const { data, error } = await query;
    if (error) {
      return next(error);
    }

    const formatAccessibleReadout = (title, lawRef, summary, steps) => {
      const numberedSteps = Array.isArray(steps)
        ? steps.map((step, idx) => `Step ${idx + 1}: ${step}`).join(' ')
        : '';
      return `${title}. Reference: ${lawRef}. ${summary} ${numberedSteps}`.trim();
    };

    const guides = (data || []).map((guide) => {
      if (lang === 'en') {
        return {
          id: guide.id,
          law_reference: guide.law_reference,
          framework_level: guide.framework_level,
          category: guide.category,
          title_en: guide.title_en,
          summary_en: guide.summary_en,
          action_steps_en: guide.action_steps_en,
          accessible_readout: formatAccessibleReadout(
            guide.title_en,
            guide.law_reference,
            guide.summary_en,
            guide.action_steps_en
          ),
        };
      }
      if (lang === 'am') {
        return {
          id: guide.id,
          law_reference: guide.law_reference,
          framework_level: guide.framework_level,
          category: guide.category,
          title_am: guide.title_am,
          summary_am: guide.summary_am,
          action_steps_am: guide.action_steps_am,
          accessible_readout: formatAccessibleReadout(
            guide.title_am,
            guide.law_reference,
            guide.summary_am,
            guide.action_steps_am
          ),
        };
      }
      return guide;
    });

    return res.status(200).json({ guides });
  } catch (err) {
    return next(err);
  }
}

router.get('/legal-rights', handleGetLegalGuides);
router.get('/guides', handleGetLegalGuides);

/**
 * POST /api/triage/evaluate
 * Evaluates 72-hour HIV PEP medical urgency & safety escalation and returns
 * matched local One-Stop Centers and national emergency hotlines.
 */
router.post('/triage/evaluate', async (req, res, next) => {
  try {
    const {
      incident_type,
      incident_timestamp,
      urgency_level,
      is_phone_monitored = false,
      region,
      city,
    } = req.body || {};

    if (!incident_type || !VALID_INCIDENT_TYPES.has(incident_type)) {
      return res.status(400).json({
        error: 'A valid incident_type is required for clinical triage evaluation.',
      });
    }

    const triage = evaluateClinicalTriage({
      incident_type,
      incident_timestamp,
      urgency_level,
      is_phone_monitored: Boolean(is_phone_monitored),
    });

    const { data: allResources, error } = await supabaseAdmin
      .from('support_resources')
      .select(
        'id, name, category, region, city, subcity, address_landmark, phone_primary, phone_secondary, is_24_7, is_free, languages_supported, organizations(pep_kits_in_stock, capacity_status)'
      )
      .order('is_24_7', { ascending: false });

    if (error) {
      return next(error);
    }

    const resources = allResources || [];
    const normalizedRegion = region ? String(region).trim().toLowerCase() : '';
    const normalizedCity = city ? String(city).trim().toLowerCase() : '';

    const recommended_resources = resources.filter((item) => {
      if (triage.requires_pep_72h) {
        const isPepOsc =
          item.category === 'one_stop_center' &&
          item.organizations?.pep_kits_in_stock === true;
        const isEmergencyHotline = ['907', '952', '991', '7711'].includes(
          item.phone_primary
        );
        if (!isPepOsc && !isEmergencyHotline) {
          return false;
        }
      }

      if (item.category === 'hotline' || ['7711', '991', '907', '952'].includes(item.phone_primary)) {
        return true;
      }

      if (normalizedCity && item.city.toLowerCase().includes(normalizedCity)) {
        return true;
      }
      if (normalizedRegion && item.region.toLowerCase().includes(normalizedRegion)) {
        return true;
      }

      return !normalizedRegion && !normalizedCity;
    });

    return res.status(200).json({
      triage,
      recommended_resources,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
