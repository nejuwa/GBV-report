-- ============================================================================
-- Gasha (Smart Calc) — GBV Reporting & Support Platform
-- Idempotent PostgreSQL Schema, k-Anonymized View & Row-Level Security (RLS)
-- Safe to re-run in the Supabase SQL Editor
-- Aligned with SRS & Bruh-Enat Women's Tech Innovation Hackathon 2026
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Trigger Functions (Timestamps, Clinical Rules & Immutability)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- SRS FR-5.1 & GEMINI.md: Auto-flag 72-hour HIV PEP window for sexual violence
CREATE OR REPLACE FUNCTION public.enforce_pep_72h_flag()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.incident_type = 'sexual_violence'
     AND NEW.incident_timestamp IS NOT NULL
     AND NEW.incident_timestamp >= (now() - interval '72 hours') THEN
    NEW.requires_pep_72h := true;
  END IF;
  RETURN NEW;
END;
$$;

-- SRS FR-4.2: Preserve immutable SHA-256 chain-of-custody on evidence_files
CREATE OR REPLACE FUNCTION public.protect_evidence_integrity()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.report_id IS DISTINCT FROM OLD.report_id
     OR NEW.storage_bucket_path IS DISTINCT FROM OLD.storage_bucket_path
     OR NEW.sha256_hash IS DISTINCT FROM OLD.sha256_hash
     OR NEW.encryption_iv IS DISTINCT FROM OLD.encryption_iv
     OR NEW.original_mime_type IS DISTINCT FROM OLD.original_mime_type
     OR NEW.file_size_bytes IS DISTINCT FROM OLD.file_size_bytes
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'evidence_files integrity fields are immutable once recorded';
  END IF;
  RETURN NEW;
END;
$$;

-- SRS FR-6.2 & GEMINI.md: Track 30-minute SLA acceptance & breaches on referrals
CREATE OR REPLACE FUNCTION public.sync_referral_sla_state()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'accepted' AND NEW.accepted_at IS NULL THEN
    NEW.accepted_at := now();
  END IF;

  IF NEW.accepted_at IS NOT NULL AND NEW.accepted_at > NEW.sla_deadline THEN
    NEW.sla_breached := true;
  ELSIF NEW.status = 'expired' AND now() > NEW.sla_deadline THEN
    NEW.sla_breached := true;
  END IF;

  RETURN NEW;
END;
$$;

-- SRS NFR-3: Strictly append-only audit_logs
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only and cannot be modified or deleted';
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Core Tables (10 Tables)
-- ----------------------------------------------------------------------------

-- Table 1: organizations
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  org_type text NOT NULL CHECK (
    org_type IN (
      'shelter',
      'one_stop_center',
      'legal_aid',
      'justice_policing',
      'hotline',
      'psychosocial'
    )
  ),
  region text NOT NULL,
  city text NOT NULL,
  subcity text,
  contact_phone text NOT NULL,
  is_24_7 boolean NOT NULL DEFAULT false,
  accepts_referrals boolean NOT NULL DEFAULT true,
  capacity_status text NOT NULL DEFAULT 'available' CHECK (
    capacity_status IN ('available', 'limited', 'full', 'offline')
  ),
  pep_kits_in_stock boolean NOT NULL DEFAULT false,
  available_beds_count integer CHECK (
    available_beds_count IS NULL OR available_beds_count >= 0
  ),
  is_verified boolean NOT NULL DEFAULT true,
  backup_organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_organizations_routing
  ON public.organizations (org_type, region, accepts_referrals, capacity_status);

DROP TRIGGER IF EXISTS trg_organizations_updated_at ON public.organizations;
CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Table 2: responders
CREATE TABLE IF NOT EXISTS public.responders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  role text NOT NULL CHECK (
    role IN (
      'super_admin',
      'case_worker',
      'medical_officer',
      'legal_officer',
      'policy_analyst'
    )
  ),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE RESTRICT,
  is_2fa_enabled boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_responders_org_role
  ON public.responders (organization_id, role, is_active);

DROP TRIGGER IF EXISTS trg_responders_updated_at ON public.responders;
CREATE TRIGGER trg_responders_updated_at
  BEFORE UPDATE ON public.responders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Table 3: reports (zero-login survivor/bystander submissions)
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_code text NOT NULL,
  pin_hash text NOT NULL,
  reporter_type text NOT NULL CHECK (
    reporter_type IN ('survivor', 'bystander')
  ),
  incident_type text NOT NULL CHECK (
    incident_type IN (
      'physical_violence',
      'sexual_violence',
      'emotional_psychological',
      'economic_abuse',
      'harmful_practices_fgm_child_marriage',
      'digital_violence_tfgbv',
      'trafficking',
      'other'
    )
  ),
  site_of_violence text NOT NULL CHECK (
    site_of_violence IN (
      'private_space',
      'public_community',
      'digital_space',
      'world_of_work'
    )
  ),
  urgency_level text NOT NULL CHECK (
    urgency_level IN ('critical', 'high', 'medium', 'low')
  ),
  region text NOT NULL,
  city text NOT NULL,
  subcity text,
  incident_timestamp timestamptz,
  requires_pep_72h boolean NOT NULL DEFAULT false,
  is_phone_monitored boolean NOT NULL DEFAULT false,
  safe_contact_window text,
  description_encrypted text NOT NULL,
  description_iv text,
  status text NOT NULL DEFAULT 'new' CHECK (
    status IN ('new', 'triaged', 'referred', 'in_progress', 'resolved', 'closed')
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_reports_case_code UNIQUE (case_code)
);

ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS duress_pin_hash TEXT;

CREATE INDEX IF NOT EXISTS idx_reports_case_code
  ON public.reports (case_code);

CREATE INDEX IF NOT EXISTS idx_reports_pep_urgency_created
  ON public.reports (requires_pep_72h, urgency_level, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reports_analytics
  ON public.reports (region, incident_type, site_of_violence, urgency_level, created_at);

DROP TRIGGER IF EXISTS trg_reports_enforce_pep_72h ON public.reports;
CREATE TRIGGER trg_reports_enforce_pep_72h
  BEFORE INSERT OR UPDATE OF incident_type, incident_timestamp ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_pep_72h_flag();

DROP TRIGGER IF EXISTS trg_reports_updated_at ON public.reports;
CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Table 4: report_messages (two-way anonymous inbox)
CREATE TABLE IF NOT EXISTS public.report_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  sender_type text NOT NULL CHECK (
    sender_type IN ('survivor', 'responder')
  ),
  responder_id uuid REFERENCES public.responders(id) ON DELETE SET NULL,
  message_body text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_report_messages_sender CHECK (
    (sender_type = 'survivor' AND responder_id IS NULL)
    OR (sender_type = 'responder' AND responder_id IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_report_messages_report_created
  ON public.report_messages (report_id, created_at ASC);

DROP TRIGGER IF EXISTS trg_report_messages_updated_at ON public.report_messages;
CREATE TRIGGER trg_report_messages_updated_at
  BEFORE UPDATE ON public.report_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Table 5: evidence_files (zero-knowledge encrypted file metadata)
CREATE TABLE IF NOT EXISTS public.evidence_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  storage_bucket_path text NOT NULL UNIQUE,
  sha256_hash text NOT NULL CHECK (sha256_hash ~ '^[a-fA-F0-9]{64}$'),
  encryption_iv text NOT NULL,
  original_mime_type text NOT NULL,
  file_size_bytes bigint NOT NULL CHECK (file_size_bytes > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_evidence_files_report_id
  ON public.evidence_files (report_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_evidence_files_protect_integrity ON public.evidence_files;
CREATE TRIGGER trg_evidence_files_protect_integrity
  BEFORE UPDATE ON public.evidence_files
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_evidence_integrity();

DROP TRIGGER IF EXISTS trg_evidence_files_updated_at ON public.evidence_files;
CREATE TRIGGER trg_evidence_files_updated_at
  BEFORE UPDATE ON public.evidence_files
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Table 6: referrals (30-minute SLA warm handoffs)
CREATE TABLE IF NOT EXISTS public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  from_responder_id uuid NOT NULL REFERENCES public.responders(id) ON DELETE RESTRICT,
  to_organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  service_needed text NOT NULL CHECK (
    service_needed IN (
      'emergency_medical_pep',
      'psychosocial',
      'safe_shelter',
      'legal_aid',
      'police_protection',
      'livelihood_reintegration'
    )
  ),
  urgency_notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'accepted', 'declined', 'expired', 'completed')
  ),
  sla_deadline timestamptz NOT NULL DEFAULT (now() + interval '30 minutes'),
  accepted_at timestamptz,
  sla_breached boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_referrals_report_sla
  ON public.referrals (report_id, sla_deadline ASC);

CREATE INDEX IF NOT EXISTS idx_referrals_org_status_sla
  ON public.referrals (to_organization_id, status, sla_deadline ASC);

DROP TRIGGER IF EXISTS trg_referrals_sync_sla ON public.referrals;
CREATE TRIGGER trg_referrals_sync_sla
  BEFORE INSERT OR UPDATE ON public.referrals
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_referral_sla_state();

DROP TRIGGER IF EXISTS trg_referrals_updated_at ON public.referrals;
CREATE TRIGGER trg_referrals_updated_at
  BEFORE UPDATE ON public.referrals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Table 7: safety_plans (optional encrypted personal safety plan backup)
CREATE TABLE IF NOT EXISTS public.safety_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_code text NOT NULL UNIQUE REFERENCES public.reports(case_code) ON DELETE CASCADE,
  encrypted_payload text NOT NULL,
  encryption_iv text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_safety_plans_updated_at ON public.safety_plans;
CREATE TRIGGER trg_safety_plans_updated_at
  BEFORE UPDATE ON public.safety_plans
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Table 8: support_resources (public directory — never stores confidential shelters)
CREATE TABLE IF NOT EXISTS public.support_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL CHECK (
    category IN (
      'hotline',
      'one_stop_center',
      'shelter',
      'legal_aid',
      'psychosocial',
      'justice_policing'
    )
  ),
  region text NOT NULL,
  city text NOT NULL,
  subcity text,
  address_landmark text,
  phone_primary text NOT NULL,
  phone_secondary text,
  is_24_7 boolean NOT NULL DEFAULT false,
  is_free boolean NOT NULL DEFAULT true,
  disability_accessible boolean NOT NULL DEFAULT false,
  languages_supported text[] NOT NULL DEFAULT ARRAY['am', 'om', 'en']::text[],
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_resources_region_city_category
  ON public.support_resources (region, city, category);

DROP TRIGGER IF EXISTS trg_support_resources_updated_at ON public.support_resources;
CREATE TRIGGER trg_support_resources_updated_at
  BEFORE UPDATE ON public.support_resources
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Table 9: legal_rights_guides (Ethiopian constitutional, statutory, policy & treaty guides)
CREATE TABLE IF NOT EXISTS public.legal_rights_guides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  law_reference text NOT NULL,
  framework_level text NOT NULL CHECK (
    framework_level IN (
      'constitutional',
      'national_law',
      'national_policy',
      'regional_international'
    )
  ),
  category text NOT NULL,
  title_en text NOT NULL,
  summary_en text NOT NULL,
  action_steps_en text[] NOT NULL,
  title_am text NOT NULL,
  summary_am text NOT NULL,
  action_steps_am text[] NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_legal_rights_guides_level_category
  ON public.legal_rights_guides (framework_level, category);

DROP TRIGGER IF EXISTS trg_legal_rights_guides_updated_at ON public.legal_rights_guides;
CREATE TRIGGER trg_legal_rights_guides_updated_at
  BEFORE UPDATE ON public.legal_rights_guides
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Table 10: audit_logs (immutable responder accountability log; zero survivor IP/device fields)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  responder_id uuid REFERENCES public.responders(id) ON DELETE SET NULL,
  action text NOT NULL,
  target_table text NOT NULL,
  target_id uuid,
  metadata_sanitized jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_target_created
  ON public.audit_logs (target_table, target_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- ----------------------------------------------------------------------------
-- 3. RLS Helper Functions (SECURITY DEFINER to prevent recursive RLS checks)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_responder_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.id
  FROM public.responders r
  WHERE r.auth_user_id = auth.uid()
    AND r.is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_responder_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.role
  FROM public.responders r
  WHERE r.auth_user_id = auth.uid()
    AND r.is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_responder_org_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.organization_id
  FROM public.responders r
  WHERE r.auth_user_id = auth.uid()
    AND r.is_active = true
  LIMIT 1;
$$;

-- ----------------------------------------------------------------------------
-- 4. k-Anonymized Policy Analytics View (HAVING COUNT(*) >= 10)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE VIEW public.vw_policy_analytics AS
SELECT
  r.region,
  r.incident_type,
  r.site_of_violence,
  r.urgency_level,
  date_trunc('month', r.created_at) AS report_month,
  COUNT(*)::integer AS total_cases,
  SUM(CASE WHEN r.requires_pep_72h THEN 1 ELSE 0 END)::integer AS pep_urgent_cases
FROM public.reports r
WHERE (
  current_user IN ('postgres', 'supabase_admin')
  OR auth.role() = 'service_role'
  OR public.current_responder_role() IN ('policy_analyst', 'super_admin')
)
GROUP BY
  r.region,
  r.incident_type,
  r.site_of_violence,
  r.urgency_level,
  date_trunc('month', r.created_at)
HAVING COUNT(*) >= 10;

REVOKE ALL ON public.vw_policy_analytics FROM PUBLIC;
REVOKE ALL ON public.vw_policy_analytics FROM anon;
GRANT SELECT ON public.vw_policy_analytics TO authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 5. Row-Level Security (RLS) Enablement & Idempotent Policies
-- ----------------------------------------------------------------------------

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidence_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_rights_guides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Public (anon + authenticated) read-only access ONLY to support_resources & legal_rights_guides
DROP POLICY IF EXISTS support_resources_public_select ON public.support_resources;
CREATE POLICY support_resources_public_select
  ON public.support_resources
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS legal_rights_guides_public_select ON public.legal_rights_guides;
CREATE POLICY legal_rights_guides_public_select
  ON public.legal_rights_guides
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Super Admin management policies on public directory tables
DROP POLICY IF EXISTS support_resources_admin_manage ON public.support_resources;
CREATE POLICY support_resources_admin_manage
  ON public.support_resources
  FOR ALL
  TO authenticated
  USING (public.current_responder_role() = 'super_admin')
  WITH CHECK (public.current_responder_role() = 'super_admin');

DROP POLICY IF EXISTS legal_rights_guides_admin_manage ON public.legal_rights_guides;
CREATE POLICY legal_rights_guides_admin_manage
  ON public.legal_rights_guides
  FOR ALL
  TO authenticated
  USING (public.current_responder_role() = 'super_admin')
  WITH CHECK (public.current_responder_role() = 'super_admin');

-- organizations: zero anon policies; active authenticated responders can view
DROP POLICY IF EXISTS organizations_responder_select ON public.organizations;
CREATE POLICY organizations_responder_select
  ON public.organizations
  FOR SELECT
  TO authenticated
  USING (public.current_responder_id() IS NOT NULL);

DROP POLICY IF EXISTS organizations_admin_manage ON public.organizations;
CREATE POLICY organizations_admin_manage
  ON public.organizations
  FOR ALL
  TO authenticated
  USING (public.current_responder_role() = 'super_admin')
  WITH CHECK (public.current_responder_role() = 'super_admin');

DROP POLICY IF EXISTS organizations_own_capacity_update ON public.organizations;
CREATE POLICY organizations_own_capacity_update
  ON public.organizations
  FOR UPDATE
  TO authenticated
  USING (
    id = public.current_responder_org_id()
    AND public.current_responder_role() IN ('case_worker', 'medical_officer', 'legal_officer')
  )
  WITH CHECK (
    id = public.current_responder_org_id()
    AND public.current_responder_role() IN ('case_worker', 'medical_officer', 'legal_officer')
  );

-- responders: zero anon policies; responders read own profile, super_admin manages all
DROP POLICY IF EXISTS responders_self_select ON public.responders;
CREATE POLICY responders_self_select
  ON public.responders
  FOR SELECT
  TO authenticated
  USING (auth_user_id = auth.uid());

DROP POLICY IF EXISTS responders_admin_manage ON public.responders;
CREATE POLICY responders_admin_manage
  ON public.responders
  FOR ALL
  TO authenticated
  USING (public.current_responder_role() = 'super_admin')
  WITH CHECK (public.current_responder_role() = 'super_admin');

-- reports: zero anon policies; accessible only to super_admin, case_worker, or referred orgs
DROP POLICY IF EXISTS reports_responder_select ON public.reports;
CREATE POLICY reports_responder_select
  ON public.reports
  FOR SELECT
  TO authenticated
  USING (
    public.current_responder_role() IN ('super_admin', 'case_worker')
    OR EXISTS (
      SELECT 1
      FROM public.referrals ref
      WHERE ref.report_id = reports.id
        AND ref.to_organization_id = public.current_responder_org_id()
        AND ref.status IN ('pending', 'accepted', 'completed')
    )
  );

DROP POLICY IF EXISTS reports_responder_update ON public.reports;
CREATE POLICY reports_responder_update
  ON public.reports
  FOR UPDATE
  TO authenticated
  USING (
    public.current_responder_role() IN ('super_admin', 'case_worker')
    OR EXISTS (
      SELECT 1
      FROM public.referrals ref
      WHERE ref.report_id = reports.id
        AND ref.to_organization_id = public.current_responder_org_id()
        AND ref.status IN ('accepted', 'completed')
    )
  )
  WITH CHECK (
    public.current_responder_role() IN ('super_admin', 'case_worker')
    OR EXISTS (
      SELECT 1
      FROM public.referrals ref
      WHERE ref.report_id = reports.id
        AND ref.to_organization_id = public.current_responder_org_id()
        AND ref.status IN ('accepted', 'completed')
    )
  );

-- report_messages: zero anon policies; accessible to assigned/referred responders
DROP POLICY IF EXISTS report_messages_responder_select ON public.report_messages;
CREATE POLICY report_messages_responder_select
  ON public.report_messages
  FOR SELECT
  TO authenticated
  USING (
    public.current_responder_role() IN ('super_admin', 'case_worker')
    OR EXISTS (
      SELECT 1
      FROM public.referrals ref
      WHERE ref.report_id = report_messages.report_id
        AND ref.to_organization_id = public.current_responder_org_id()
        AND ref.status IN ('accepted', 'completed')
    )
  );

DROP POLICY IF EXISTS report_messages_responder_insert ON public.report_messages;
CREATE POLICY report_messages_responder_insert
  ON public.report_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_type = 'responder'
    AND responder_id = public.current_responder_id()
    AND (
      public.current_responder_role() IN ('super_admin', 'case_worker')
      OR EXISTS (
        SELECT 1
        FROM public.referrals ref
        WHERE ref.report_id = report_messages.report_id
          AND ref.to_organization_id = public.current_responder_org_id()
          AND ref.status IN ('accepted', 'completed')
      )
    )
  );

-- evidence_files: zero anon policies; read-only for referred/super_admin responders
DROP POLICY IF EXISTS evidence_files_responder_select ON public.evidence_files;
CREATE POLICY evidence_files_responder_select
  ON public.evidence_files
  FOR SELECT
  TO authenticated
  USING (
    public.current_responder_role() = 'super_admin'
    OR EXISTS (
      SELECT 1
      FROM public.referrals ref
      WHERE ref.report_id = evidence_files.report_id
        AND ref.to_organization_id = public.current_responder_org_id()
        AND ref.status IN ('accepted', 'completed')
    )
  );

-- referrals: zero anon policies; responders view/manage their org's referrals
DROP POLICY IF EXISTS referrals_responder_select ON public.referrals;
CREATE POLICY referrals_responder_select
  ON public.referrals
  FOR SELECT
  TO authenticated
  USING (
    public.current_responder_role() = 'super_admin'
    OR from_responder_id = public.current_responder_id()
    OR to_organization_id = public.current_responder_org_id()
  );

DROP POLICY IF EXISTS referrals_responder_insert ON public.referrals;
CREATE POLICY referrals_responder_insert
  ON public.referrals
  FOR INSERT
  TO authenticated
  WITH CHECK (
    from_responder_id = public.current_responder_id()
    AND public.current_responder_role() IN (
      'super_admin',
      'case_worker',
      'medical_officer',
      'legal_officer'
    )
  );

DROP POLICY IF EXISTS referrals_responder_update ON public.referrals;
CREATE POLICY referrals_responder_update
  ON public.referrals
  FOR UPDATE
  TO authenticated
  USING (
    public.current_responder_role() = 'super_admin'
    OR to_organization_id = public.current_responder_org_id()
    OR from_responder_id = public.current_responder_id()
  )
  WITH CHECK (
    public.current_responder_role() = 'super_admin'
    OR to_organization_id = public.current_responder_org_id()
    OR from_responder_id = public.current_responder_id()
  );

-- safety_plans: zero anon/authenticated policies (exclusively backend service_role)

-- audit_logs: zero anon policies; responders insert own logs, super_admin inspects
DROP POLICY IF EXISTS audit_logs_responder_insert ON public.audit_logs;
CREATE POLICY audit_logs_responder_insert
  ON public.audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    responder_id = public.current_responder_id()
  );

DROP POLICY IF EXISTS audit_logs_admin_select ON public.audit_logs;
CREATE POLICY audit_logs_admin_select
  ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (
    public.current_responder_role() = 'super_admin'
  );

-- ----------------------------------------------------------------------------
-- 6. Quick SOS Emergency Location Beacons (Self-Destructing, Zero-Trace)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.sos_beacons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  beacon_token text NOT NULL UNIQUE,
  case_code text REFERENCES public.reports(case_code) ON DELETE CASCADE,
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  accuracy_meters double precision,
  note text CHECK (note IS NULL OR char_length(note) <= 280),
  is_active boolean NOT NULL DEFAULT true,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '60 minutes'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sos_beacons_token_active
  ON public.sos_beacons (beacon_token, is_active, expires_at);

ALTER TABLE public.sos_beacons ENABLE ROW LEVEL SECURITY;

GRANT ALL ON public.sos_beacons TO service_role;

-- ----------------------------------------------------------------------------
-- 7. Phase 6.5: Evidence Vault, Offline Sync, Case Claim, SLA Escalation & Geo
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.case_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_code text NOT NULL REFERENCES public.reports(case_code) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE,
  file_category text NOT NULL CHECK (
    file_category IN (
      'photo',
      'screenshot',
      'audio',
      'medical_document',
      'police_document'
    )
  ),
  mime_type text NOT NULL,
  byte_size integer NOT NULL CHECK (byte_size > 0 AND byte_size <= 10485760),
  sha256_hash text NOT NULL,
  exif_stripped boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_case_evidence_case_code
  ON public.case_evidence (case_code, created_at DESC);

ALTER TABLE public.case_evidence ENABLE ROW LEVEL SECURITY;

GRANT ALL PRIVILEGES ON TABLE public.case_evidence TO service_role;

ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS client_submission_id text UNIQUE,
  ADD COLUMN IF NOT EXISTS assigned_responder_id uuid REFERENCES public.responders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS claimed_at timestamptz;

ALTER TABLE public.referrals
  ADD COLUMN IF NOT EXISTS escalated_at timestamptz,
  ADD COLUMN IF NOT EXISTS escalated_to_organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL;

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS latitude double precision,
  ADD COLUMN IF NOT EXISTS longitude double precision;

-- ----------------------------------------------------------------------------
-- 8. Survivor Consent-Scope Enforcement & Minor Protection Triage
-- ----------------------------------------------------------------------------

ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS is_minor boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS consent_scope text[] NOT NULL DEFAULT ARRAY['medical_only', 'psychosocial']::text[];

-- ----------------------------------------------------------------------------
-- 9. Case Inbox: internal notes, read receipts, system status messages
-- ----------------------------------------------------------------------------

ALTER TABLE public.report_messages
  ADD COLUMN IF NOT EXISTS is_internal_note boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS read_at timestamptz,
  ADD COLUMN IF NOT EXISTS sender_role text;

ALTER TABLE public.report_messages
  DROP CONSTRAINT IF EXISTS report_messages_sender_type_check;

ALTER TABLE public.report_messages
  ADD CONSTRAINT report_messages_sender_type_check
  CHECK (sender_type IN ('survivor', 'responder', 'system'));

ALTER TABLE public.report_messages
  DROP CONSTRAINT IF EXISTS chk_report_messages_sender;

ALTER TABLE public.report_messages
  ADD CONSTRAINT chk_report_messages_sender CHECK (
    (sender_type = 'survivor' AND responder_id IS NULL AND is_internal_note = false)
    OR (sender_type = 'responder' AND responder_id IS NOT NULL)
    OR (sender_type = 'system' AND is_internal_note = false)
  );

CREATE INDEX IF NOT EXISTS idx_report_messages_unread_survivor
  ON public.report_messages (report_id, created_at DESC)
  WHERE sender_type = 'survivor' AND is_read = false AND is_internal_note = false;

COMMENT ON COLUMN public.report_messages.message_body IS
  'Application-layer AES-256-GCM envelope (v1:keyId:iv:auth_tag:ciphertext). Never store plaintext.';
