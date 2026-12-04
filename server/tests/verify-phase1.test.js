import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

assert.ok(SUPABASE_URL, 'SUPABASE_URL must be configured in server/.env');
assert.ok(SUPABASE_ANON_KEY, 'SUPABASE_ANON_KEY must be configured in server/.env');
assert.ok(
  SUPABASE_SERVICE_ROLE_KEY,
  'SUPABASE_SERVICE_ROLE_KEY must be configured in server/.env'
);

const clientOptions = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
};

const serviceClient = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  clientOptions
);
const anonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, clientOptions);

const CORE_TABLES = [
  'organizations',
  'responders',
  'reports',
  'report_messages',
  'evidence_files',
  'referrals',
  'safety_plans',
  'support_resources',
  'legal_rights_guides',
  'audit_logs',
];

const RESTRICTED_TABLES = [
  'reports',
  'report_messages',
  'evidence_files',
  'referrals',
  'safety_plans',
  'responders',
  'organizations',
  'audit_logs',
];

const EXPECTED_HOTLINES = ['7711', '991', '907', '952'];
const EXPECTED_OSC_KEYWORDS = [
  'Gandhi Memorial',
  'Tirunesh Beijing',
  'Menelik II',
  'Zewditu Memorial',
  'Adama Hospital',
];

describe('Phase 1 — Gasha Supabase Schema, Seed Data & RLS Verification', () => {
  it('verifies all 10 core tables exist and are queryable with service_role', async () => {
    for (const table of CORE_TABLES) {
      const { error } = await serviceClient.from(table).select('id').limit(1);
      assert.equal(
        error,
        null,
        `Expected table "${table}" to exist and be queryable: ${error?.message}`
      );
    }
  });

  it('verifies vw_policy_analytics view is queryable with service_role', async () => {
    const { data, error } = await serviceClient
      .from('vw_policy_analytics')
      .select('region, incident_type, total_cases, pep_urgent_cases')
      .limit(10);

    assert.equal(
      error,
      null,
      `Expected vw_policy_analytics to be queryable: ${error?.message}`
    );
    assert.ok(Array.isArray(data), 'Expected vw_policy_analytics to return an array');
    for (const row of data) {
      assert.ok(
        row.total_cases >= 10,
        `k-anonymity violation: row had total_cases=${row.total_cases} (< 10)`
      );
    }
  });

  it('verifies seeded Ethiopian hotlines and One-Stop Centers in support_resources and organizations', async () => {
    const { data: resources, error: resError } = await serviceClient
      .from('support_resources')
      .select('name, category, phone_primary, organization_id');

    assert.equal(resError, null, resError?.message);
    assert.ok(resources.length >= 9, `Expected >= 9 support_resources, got ${resources.length}`);

    const resourcePhones = resources.map((r) => r.phone_primary);
    for (const hotline of EXPECTED_HOTLINES) {
      assert.ok(
        resourcePhones.includes(hotline),
        `Missing Ethiopian hotline "${hotline}" in support_resources`
      );
    }

    for (const osc of EXPECTED_OSC_KEYWORDS) {
      assert.ok(
        resources.some((r) => r.name.includes(osc) && r.category === 'one_stop_center'),
        `Missing One-Stop Center "${osc}" in support_resources`
      );
    }

    const { data: orgs, error: orgError } = await serviceClient
      .from('organizations')
      .select('name, org_type, contact_phone, accepts_referrals');

    assert.equal(orgError, null, orgError?.message);
    assert.ok(orgs.length >= 9, `Expected >= 9 organizations, got ${orgs.length}`);

    const orgPhones = orgs.map((o) => o.contact_phone);
    for (const hotline of EXPECTED_HOTLINES) {
      assert.ok(
        orgPhones.includes(hotline),
        `Missing referral organization for hotline "${hotline}"`
      );
    }

    for (const osc of EXPECTED_OSC_KEYWORDS) {
      assert.ok(
        orgs.some((o) => o.name.includes(osc) && o.org_type === 'one_stop_center'),
        `Missing referral organization for One-Stop Center "${osc}"`
      );
    }
  });

  it('verifies all 7 bilingual (EN & AM) Ethiopian legal_rights_guides are seeded', async () => {
    const { data: guides, error } = await serviceClient
      .from('legal_rights_guides')
      .select(
        'law_reference, framework_level, category, title_en, summary_en, action_steps_en, title_am, summary_am, action_steps_am'
      );

    assert.equal(error, null, error?.message);
    assert.ok(guides.length >= 7, `Expected >= 7 legal_rights_guides, got ${guides.length}`);

    for (const guide of guides) {
      assert.ok(guide.title_en?.trim(), 'title_en must be non-empty');
      assert.ok(guide.summary_en?.trim(), 'summary_en must be non-empty');
      assert.ok(
        Array.isArray(guide.action_steps_en) && guide.action_steps_en.length > 0,
        'action_steps_en must have at least one step'
      );
      assert.ok(guide.title_am?.trim(), 'title_am must be non-empty');
      assert.ok(guide.summary_am?.trim(), 'summary_am must be non-empty');
      assert.ok(
        Array.isArray(guide.action_steps_am) && guide.action_steps_am.length > 0,
        'action_steps_am must have at least one step'
      );
    }
  });

  it('allows public anon SELECT on support_resources and legal_rights_guides', async () => {
    const { data: resources, error: resError } = await anonClient
      .from('support_resources')
      .select('id, name, phone_primary')
      .limit(15);

    assert.equal(resError, null, resError?.message);
    assert.ok(resources.length >= 9, 'anon should read seeded support_resources');

    const { data: guides, error: guideError } = await anonClient
      .from('legal_rights_guides')
      .select('id, law_reference, title_en, title_am')
      .limit(15);

    assert.equal(guideError, null, guideError?.message);
    assert.ok(guides.length >= 7, 'anon should read seeded legal_rights_guides');
  });

  it('blocks direct anon access to reports and all other restricted tables via RLS', async () => {
    const { data: reportsData, error: reportsError } = await anonClient
      .from('reports')
      .select('id, case_code');

    if (reportsError) {
      assert.equal(reportsError.code, '42501', reportsError.message);
    } else {
      assert.equal(
        reportsData.length,
        0,
        'anon query against reports must return 0 rows under RLS'
      );
    }

    for (const table of RESTRICTED_TABLES) {
      const { data, error } = await anonClient.from(table).select('id').limit(5);
      if (error) {
        assert.match(
          error.code || error.message,
          /42501|permission denied|row-level security/i,
          `Unexpected error querying restricted table "${table}": ${error.message}`
        );
      } else {
        assert.equal(
          data.length,
          0,
          `Restricted table "${table}" leaked rows to anon key`
        );
      }
    }

    const { data: analyticsData, error: analyticsError } = await anonClient
      .from('vw_policy_analytics')
      .select('*')
      .limit(5);

    assert.ok(
      analyticsError !== null || (analyticsData?.length ?? 0) === 0,
      'anon must not access vw_policy_analytics'
    );
  });
});