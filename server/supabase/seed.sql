-- ============================================================================
-- Gasha (Smart Calc) — Ethiopian Seed Data (Idempotent)
-- Aligned with SRS & UN Women / Bruh-Enat Women's Tech Innovation Hackathon 2026
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Partner Organizations (for Live Referral Routing & SLA Escalation)
-- ----------------------------------------------------------------------------

INSERT INTO public.organizations (
  id,
  name,
  org_type,
  region,
  city,
  subcity,
  contact_phone,
  is_24_7,
  accepts_referrals,
  capacity_status,
  pep_kits_in_stock,
  available_beds_count,
  is_verified,
  backup_organization_id
)
VALUES
  -- National Hotlines & Rapid Response Units
  (
    '10000000-0000-4000-8000-000000000001',
    'Ethiopian Women Lawyers Association (EWLA) Free Legal Aid Hotline',
    'legal_aid',
    'Addis Ababa',
    'Addis Ababa',
    'Kirkos',
    '7711',
    false,
    true,
    'available',
    false,
    NULL,
    true,
    NULL
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'Ethiopian Federal Police Emergency & Women/Child Protection Desk',
    'justice_policing',
    'Addis Ababa',
    'Addis Ababa',
    'Lideta',
    '991',
    true,
    true,
    'available',
    false,
    NULL,
    true,
    NULL
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    'Ethiopian Red Cross Society (ERCS) Emergency Ambulance & Psychosocial Support',
    'psychosocial',
    'Addis Ababa',
    'Addis Ababa',
    'Kirkos',
    '907',
    true,
    true,
    'available',
    false,
    NULL,
    true,
    NULL
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    'Wegen Talk Line (Confidential Health, HIV/PEP & Psychosocial Counseling)',
    'hotline',
    'Addis Ababa',
    'Addis Ababa',
    'Bole',
    '952',
    true,
    true,
    'available',
    false,
    NULL,
    true,
    NULL
  ),

  -- One-Stop Centers (OSCs) for 72-Hour PEP, Forensic & Psychosocial Care
  (
    '10000000-0000-4000-8000-000000000005',
    'Gandhi Memorial Hospital One-Stop Center',
    'one_stop_center',
    'Addis Ababa',
    'Addis Ababa',
    'Kirkos',
    '+251-11-551-8185',
    true,
    true,
    'available',
    true,
    NULL,
    true,
    NULL
  ),
  (
    '10000000-0000-4000-8000-000000000006',
    'Tirunesh Beijing Hospital One-Stop Center',
    'one_stop_center',
    'Addis Ababa',
    'Addis Ababa',
    'Akaki Kality',
    '+251-11-434-1190',
    true,
    true,
    'available',
    true,
    NULL,
    true,
    NULL
  ),
  (
    '10000000-0000-4000-8000-000000000007',
    'Menelik II Referral Hospital One-Stop Center',
    'one_stop_center',
    'Addis Ababa',
    'Addis Ababa',
    'Yeka',
    '+251-11-123-4272',
    true,
    true,
    'available',
    true,
    NULL,
    true,
    NULL
  ),
  (
    '10000000-0000-4000-8000-000000000008',
    'Zewditu Memorial Hospital One-Stop Center',
    'one_stop_center',
    'Addis Ababa',
    'Addis Ababa',
    'Kirkos',
    '+251-11-551-8085',
    true,
    true,
    'available',
    true,
    NULL,
    true,
    NULL
  ),
  (
    '10000000-0000-4000-8000-000000000009',
    'Adama Hospital Medical College One-Stop Center',
    'one_stop_center',
    'Oromia',
    'Adama',
    'Bole Sub-City (Adama)',
    '+251-22-111-1555',
    true,
    true,
    'available',
    true,
    NULL,
    true,
    NULL
  ),

  -- Confidential Residential Shelter (organizations table only; never exposed publicly)
  (
    '10000000-0000-4000-8000-000000000010',
    'AWSAD Confidential Safe House & Rehabilitation Desk',
    'shelter',
    'Addis Ababa',
    'Addis Ababa',
    'Confidential Intake',
    '+251-11-667-2290',
    true,
    true,
    'available',
    false,
    12,
    true,
    NULL
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  org_type = EXCLUDED.org_type,
  region = EXCLUDED.region,
  city = EXCLUDED.city,
  subcity = EXCLUDED.subcity,
  contact_phone = EXCLUDED.contact_phone,
  is_24_7 = EXCLUDED.is_24_7,
  accepts_referrals = EXCLUDED.accepts_referrals,
  capacity_status = EXCLUDED.capacity_status,
  pep_kits_in_stock = EXCLUDED.pep_kits_in_stock,
  available_beds_count = EXCLUDED.available_beds_count,
  is_verified = EXCLUDED.is_verified;

-- Link OSC backup escalation facilities after all organizations are inserted
UPDATE public.organizations
SET backup_organization_id = '10000000-0000-4000-8000-000000000008'
WHERE id IN (
  '10000000-0000-4000-8000-000000000005',
  '10000000-0000-4000-8000-000000000007'
);

UPDATE public.organizations
SET backup_organization_id = '10000000-0000-4000-8000-000000000005'
WHERE id IN (
  '10000000-0000-4000-8000-000000000006',
  '10000000-0000-4000-8000-000000000008',
  '10000000-0000-4000-8000-000000000009'
);

-- ----------------------------------------------------------------------------
-- 2. Public Support Resources Directory (Zero-Login Emergency Calling)
-- ----------------------------------------------------------------------------

INSERT INTO public.support_resources (
  id,
  name,
  category,
  region,
  city,
  subcity,
  address_landmark,
  phone_primary,
  phone_secondary,
  is_24_7,
  is_free,
  disability_accessible,
  languages_supported,
  organization_id
)
VALUES
  (
    '20000000-0000-4000-8000-000000000001',
    'EWLA Free Legal Aid Hotline (7711)',
    'legal_aid',
    'National',
    'Addis Ababa',
    'Kirkos',
    'Ethiopian Women Lawyers Association — National HQ & Regional Branches',
    '7711',
    '+251-11-550-7774',
    false,
    true,
    true,
    ARRAY['am', 'om', 'ti', 'en'],
    '10000000-0000-4000-8000-000000000001'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'Ethiopian Federal Police Emergency & Women/Child Protection Desk (991)',
    'justice_policing',
    'National',
    'Addis Ababa',
    'Lideta',
    'Nationwide Federal & Regional Police Women and Child Protection Units',
    '991',
    '911',
    true,
    true,
    true,
    ARRAY['am', 'om', 'ti', 'so', 'en'],
    '10000000-0000-4000-8000-000000000002'
  ),
  (
    '20000000-0000-4000-8000-000000000003',
    'Ethiopian Red Cross Society (ERCS) Emergency Ambulance & Psychosocial Support (907)',
    'psychosocial',
    'National',
    'Addis Ababa',
    'Kirkos',
    'ERCS National Headquarters — Near Stadium / Ras Mekonnen Ave',
    '907',
    '+251-11-515-3853',
    true,
    true,
    true,
    ARRAY['am', 'om', 'ti', 'en'],
    '10000000-0000-4000-8000-000000000003'
  ),
  (
    '20000000-0000-4000-8000-000000000004',
    'Wegen Talk Line — Confidential Health, HIV/PEP & Psychosocial Counseling (952)',
    'hotline',
    'National',
    'Addis Ababa',
    'Bole',
    'Nationwide Toll-Free Confidential Health & Counseling Hotline',
    '952',
    NULL,
    true,
    true,
    true,
    ARRAY['am', 'om', 'en'],
    '10000000-0000-4000-8000-000000000004'
  ),
  (
    '20000000-0000-4000-8000-000000000005',
    'Gandhi Memorial Hospital One-Stop Center',
    'one_stop_center',
    'Addis Ababa',
    'Addis Ababa',
    'Kirkos',
    'Gandhi Memorial Hospital Compound, near Meskel Square / Flamingo',
    '+251-11-551-8185',
    '907',
    true,
    true,
    true,
    ARRAY['am', 'om', 'en'],
    '10000000-0000-4000-8000-000000000005'
  ),
  (
    '20000000-0000-4000-8000-000000000006',
    'Tirunesh Beijing Hospital One-Stop Center',
    'one_stop_center',
    'Addis Ababa',
    'Addis Ababa',
    'Akaki Kality',
    'Tirunesh Beijing General Hospital, Akaki Kality Main Road',
    '+251-11-434-1190',
    '907',
    true,
    true,
    true,
    ARRAY['am', 'om', 'en'],
    '10000000-0000-4000-8000-000000000006'
  ),
  (
    '20000000-0000-4000-8000-000000000007',
    'Menelik II Referral Hospital One-Stop Center',
    'one_stop_center',
    'Addis Ababa',
    'Addis Ababa',
    'Yeka',
    'Menelik II Comprehensive Specialized Hospital, Jan Meda / Bella Area',
    '+251-11-123-4272',
    '907',
    true,
    true,
    true,
    ARRAY['am', 'om', 'en'],
    '10000000-0000-4000-8000-000000000007'
  ),
  (
    '20000000-0000-4000-8000-000000000008',
    'Zewditu Memorial Hospital One-Stop Center',
    'one_stop_center',
    'Addis Ababa',
    'Addis Ababa',
    'Kirkos',
    'Zewditu Memorial Hospital, Taitu Street near National Palace',
    '+251-11-551-8085',
    '907',
    true,
    true,
    true,
    ARRAY['am', 'om', 'en'],
    '10000000-0000-4000-8000-000000000008'
  ),
  (
    '20000000-0000-4000-8000-000000000009',
    'Adama Hospital Medical College One-Stop Center',
    'one_stop_center',
    'Oromia',
    'Adama',
    'Bole Sub-City (Adama)',
    'Adama Hospital Medical College Campus, Adama',
    '+251-22-111-1555',
    '907',
    true,
    true,
    true,
    ARRAY['om', 'am', 'en'],
    '10000000-0000-4000-8000-000000000009'
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  region = EXCLUDED.region,
  city = EXCLUDED.city,
  subcity = EXCLUDED.subcity,
  address_landmark = EXCLUDED.address_landmark,
  phone_primary = EXCLUDED.phone_primary,
  phone_secondary = EXCLUDED.phone_secondary,
  is_24_7 = EXCLUDED.is_24_7,
  is_free = EXCLUDED.is_free,
  disability_accessible = EXCLUDED.disability_accessible,
  languages_supported = EXCLUDED.languages_supported,
  organization_id = EXCLUDED.organization_id;

-- ----------------------------------------------------------------------------
-- 2b. Nationwide Ethiopian Regional Centers (Organizations & Support Resources)
-- ----------------------------------------------------------------------------

INSERT INTO public.organizations (
  id,
  name,
  org_type,
  region,
  city,
  subcity,
  contact_phone,
  is_24_7,
  accepts_referrals,
  capacity_status,
  pep_kits_in_stock,
  available_beds_count,
  is_verified,
  backup_organization_id
)
VALUES
  -- Amhara Region
  ('10000000-0000-4000-8000-000000000011', 'University of Gondar Comprehensive Specialized Hospital One-Stop Center', 'one_stop_center', 'Amhara', 'Gondar', 'Maraki', '+251-58-114-1231', true, true, 'available', true, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000012', 'Felege Hiwot Comprehensive Specialized Hospital One-Stop Center', 'one_stop_center', 'Amhara', 'Bahir Dar', 'Bahir Dar', '+251-58-220-0102', true, true, 'available', true, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000013', 'Dessie Comprehensive Specialized Hospital One-Stop Center', 'one_stop_center', 'Amhara', 'Dessie', 'Dessie', '+251-33-111-1144', true, true, 'available', true, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000014', 'EWLA Bahir Dar Regional Legal Aid Office', 'legal_aid', 'Amhara', 'Bahir Dar', NULL, '7711', false, true, 'available', false, NULL, true, NULL),

  -- Tigray Region
  ('10000000-0000-4000-8000-000000000015', 'Ayder Comprehensive Specialized Hospital One-Stop Center', 'one_stop_center', 'Tigray', 'Mekelle', 'Ayder', '+251-34-441-6690', true, true, 'available', true, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000016', 'Mekelle University Legal Aid & Human Rights Center', 'legal_aid', 'Tigray', 'Mekelle', NULL, '+251-34-440-4005', false, true, 'available', false, NULL, true, NULL),

  -- Oromia Region
  ('10000000-0000-4000-8000-000000000017', 'Jimma University Medical Center One-Stop Center', 'one_stop_center', 'Oromia', 'Jimma', NULL, '+251-47-111-1458', true, true, 'available', true, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000018', 'Wollega University Referral Hospital One-Stop Center', 'one_stop_center', 'Oromia', 'Nekemte', NULL, '+251-57-661-7981', true, true, 'available', true, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000019', 'EWLA Adama Regional Legal Aid Office', 'legal_aid', 'Oromia', 'Adama', NULL, '7711', false, true, 'available', false, NULL, true, NULL),

  -- Sidama & South Ethiopia Regions
  ('10000000-0000-4000-8000-000000000020', 'Hawassa University Comprehensive Specialized Hospital One-Stop Center', 'one_stop_center', 'Sidama', 'Hawassa', NULL, '+251-46-220-8755', true, true, 'available', true, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000021', 'AWSAD Hawassa Women''s Safe House & Shelter', 'shelter', 'Sidama', 'Hawassa', NULL, '7711', true, true, 'available', false, 8, true, NULL),
  ('10000000-0000-4000-8000-000000000022', 'EWLA Hawassa Regional Legal Aid Office', 'legal_aid', 'Sidama', 'Hawassa', NULL, '7711', false, true, 'available', false, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000023', 'Dilla University Referral Hospital One-Stop Center', 'one_stop_center', 'South Ethiopia', 'Dilla', NULL, '+251-46-331-2090', true, true, 'available', true, NULL, true, NULL),

  -- Dire Dawa & Harari
  ('10000000-0000-4000-8000-000000000024', 'Dilchora Referral Hospital One-Stop Center', 'one_stop_center', 'Dire Dawa', 'Dire Dawa', NULL, '+251-25-111-1255', true, true, 'available', true, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000025', 'EWLA Dire Dawa Regional Legal Aid Office', 'legal_aid', 'Dire Dawa', 'Dire Dawa', NULL, '7711', false, true, 'available', false, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000026', 'Hiwot Fana Comprehensive Specialized Hospital One-Stop Center', 'one_stop_center', 'Harari', 'Harar', NULL, '+251-25-666-2077', true, true, 'available', true, NULL, true, NULL),

  -- Afar, Somali, Gambella & Benishangul-Gumuz Regions
  ('10000000-0000-4000-8000-000000000027', 'Chifra Primary Hospital One-Stop Center', 'one_stop_center', 'Afar', 'Chifra', NULL, '+251-33-555-0100', true, true, 'available', true, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000028', 'EWLA Semera Regional Legal Aid Office', 'legal_aid', 'Afar', 'Semera', NULL, '7711', false, true, 'available', false, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000029', 'EWLA Jigjiga Regional Legal Aid Office', 'legal_aid', 'Somali', 'Jigjiga', NULL, '7711', false, true, 'available', false, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000030', 'EWLA Gambella Regional Legal Aid Office', 'legal_aid', 'Gambella', 'Gambella', NULL, '7711', false, true, 'available', false, NULL, true, NULL),
  ('10000000-0000-4000-8000-000000000031', 'EWLA Assosa Regional Legal Aid Office', 'legal_aid', 'Benishangul-Gumuz', 'Assosa', NULL, '7711', false, true, 'available', false, NULL, true, NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.support_resources (
  id,
  name,
  category,
  region,
  city,
  subcity,
  address_landmark,
  phone_primary,
  phone_secondary,
  is_24_7,
  is_free,
  disability_accessible,
  languages_supported,
  organization_id
)
VALUES
  -- Amhara Region
  ('20000000-0000-4000-8000-000000000011', 'University of Gondar Comprehensive Specialized Hospital One-Stop Center', 'one_stop_center', 'Amhara', 'Gondar', 'Maraki', 'University of Gondar Referral Hospital Campus', '+251-58-114-1231', '907', true, true, true, ARRAY['am', 'en'], '10000000-0000-4000-8000-000000000011'),
  ('20000000-0000-4000-8000-000000000012', 'Felege Hiwot Comprehensive Specialized Hospital One-Stop Center', 'one_stop_center', 'Amhara', 'Bahir Dar', 'Bahir Dar', 'Felege Hiwot Referral Hospital', '+251-58-220-0102', '907', true, true, true, ARRAY['am', 'en'], '10000000-0000-4000-8000-000000000012'),
  ('20000000-0000-4000-8000-000000000013', 'Dessie Comprehensive Specialized Hospital One-Stop Center', 'one_stop_center', 'Amhara', 'Dessie', 'Dessie', 'Dessie Referral Hospital', '+251-33-111-1144', '907', true, true, true, ARRAY['am', 'en'], '10000000-0000-4000-8000-000000000013'),
  ('20000000-0000-4000-8000-000000000014', 'EWLA Bahir Dar Regional Legal Aid Office', 'legal_aid', 'Amhara', 'Bahir Dar', NULL, 'Amhara Regional Branch Office', '7711', NULL, false, true, true, ARRAY['am', 'en'], '10000000-0000-4000-8000-000000000014'),

  -- Tigray Region
  ('20000000-0000-4000-8000-000000000015', 'Ayder Comprehensive Specialized Hospital One-Stop Center', 'one_stop_center', 'Tigray', 'Mekelle', 'Ayder', 'Mekelle University Ayder Referral Hospital', '+251-34-441-6690', '907', true, true, true, ARRAY['ti', 'am', 'en'], '10000000-0000-4000-8000-000000000015'),
  ('20000000-0000-4000-8000-000000000016', 'Mekelle University Legal Aid & Human Rights Center', 'legal_aid', 'Tigray', 'Mekelle', NULL, 'Mekelle University Main Campus', '+251-34-440-4005', '7711', false, true, true, ARRAY['ti', 'am', 'en'], '10000000-0000-4000-8000-000000000016'),

  -- Oromia Region
  ('20000000-0000-4000-8000-000000000017', 'Jimma University Medical Center One-Stop Center', 'one_stop_center', 'Oromia', 'Jimma', NULL, 'Jimma University Specialized Hospital', '+251-47-111-1458', '907', true, true, true, ARRAY['om', 'am', 'en'], '10000000-0000-4000-8000-000000000017'),
  ('20000000-0000-4000-8000-000000000018', 'Wollega University Referral Hospital One-Stop Center', 'one_stop_center', 'Oromia', 'Nekemte', NULL, 'Wollega University Specialized Hospital', '+251-57-661-7981', '907', true, true, true, ARRAY['om', 'am', 'en'], '10000000-0000-4000-8000-000000000018'),
  ('20000000-0000-4000-8000-000000000019', 'EWLA Adama Regional Legal Aid Office', 'legal_aid', 'Oromia', 'Adama', NULL, 'Adama Oromia Regional Branch', '7711', NULL, false, true, true, ARRAY['om', 'am', 'en'], '10000000-0000-4000-8000-000000000019'),

  -- Sidama & South Ethiopia Regions
  ('20000000-0000-4000-8000-000000000020', 'Hawassa University Comprehensive Specialized Hospital One-Stop Center', 'one_stop_center', 'Sidama', 'Hawassa', NULL, 'Hawassa Referral Hospital', '+251-46-220-8755', '907', true, true, true, ARRAY['sid', 'am', 'en'], '10000000-0000-4000-8000-000000000020'),
  ('20000000-0000-4000-8000-000000000021', 'AWSAD Hawassa Women''s Safe House & Shelter', 'shelter', 'Sidama', 'Hawassa', NULL, 'Confidential Location - Contact via Referral/Hotline', '7711', '952', true, true, true, ARRAY['sid', 'am', 'en'], '10000000-0000-4000-8000-000000000021'),
  ('20000000-0000-4000-8000-000000000022', 'EWLA Hawassa Regional Legal Aid Office', 'legal_aid', 'Sidama', 'Hawassa', NULL, 'Hawassa Regional Branch', '7711', NULL, false, true, true, ARRAY['sid', 'am', 'en'], '10000000-0000-4000-8000-000000000022'),
  ('20000000-0000-4000-8000-000000000023', 'Dilla University Referral Hospital One-Stop Center', 'one_stop_center', 'South Ethiopia', 'Dilla', NULL, 'Dilla University Hospital Premises', '+251-46-331-2090', '907', true, true, true, ARRAY['ged', 'am', 'en'], '10000000-0000-4000-8000-000000000023'),

  -- Dire Dawa & Harari
  ('20000000-0000-4000-8000-000000000024', 'Dilchora Referral Hospital One-Stop Center', 'one_stop_center', 'Dire Dawa', 'Dire Dawa', NULL, 'Dilchora Hospital', '+251-25-111-1255', '907', true, true, true, ARRAY['am', 'om', 'so', 'en'], '10000000-0000-4000-8000-000000000024'),
  ('20000000-0000-4000-8000-000000000025', 'EWLA Dire Dawa Regional Legal Aid Office', 'legal_aid', 'Dire Dawa', 'Dire Dawa', NULL, 'Dire Dawa Branch Office', '7711', NULL, false, true, true, ARRAY['am', 'om', 'so', 'en'], '10000000-0000-4000-8000-000000000025'),
  ('20000000-0000-4000-8000-000000000026', 'Hiwot Fana Comprehensive Specialized Hospital One-Stop Center', 'one_stop_center', 'Harari', 'Harar', NULL, 'Haramaya University Hiwot Fana Hospital', '+251-25-666-2077', '907', true, true, true, ARRAY['har', 'om', 'am', 'en'], '10000000-0000-4000-8000-000000000026'),

  -- Afar, Somali, Gambella & Benishangul-Gumuz Regions
  ('20000000-0000-4000-8000-000000000027', 'Chifra Primary Hospital One-Stop Center', 'one_stop_center', 'Afar', 'Chifra', NULL, 'Chifra Hospital', '+251-33-555-0100', '907', true, true, true, ARRAY['aa', 'am'], '10000000-0000-4000-8000-000000000027'),
  ('20000000-0000-4000-8000-000000000028', 'EWLA Semera Regional Legal Aid Office', 'legal_aid', 'Afar', 'Semera', NULL, 'Semera Regional Branch', '7711', NULL, false, true, true, ARRAY['aa', 'am'], '10000000-0000-4000-8000-000000000028'),
  ('20000000-0000-4000-8000-000000000029', 'EWLA Jigjiga Regional Legal Aid Office', 'legal_aid', 'Somali', 'Jigjiga', NULL, 'Jigjiga Regional Branch', '7711', NULL, false, true, true, ARRAY['so', 'am', 'en'], '10000000-0000-4000-8000-000000000029'),
  ('20000000-0000-4000-8000-000000000030', 'EWLA Gambella Regional Legal Aid Office', 'legal_aid', 'Gambella', 'Gambella', NULL, 'Gambella Regional Branch', '7711', NULL, false, true, true, ARRAY['nus', 'anu', 'am', 'en'], '10000000-0000-4000-8000-000000000030'),
  ('20000000-0000-4000-8000-000000000031', 'EWLA Assosa Regional Legal Aid Office', 'legal_aid', 'Benishangul-Gumuz', 'Assosa', NULL, 'Assosa Regional Branch', '7711', NULL, false, true, true, ARRAY['ber', 'guk', 'am', 'en'], '10000000-0000-4000-8000-000000000031')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. Ethiopian Legal & Policy Micro-Guides (English & Amharic)
-- ----------------------------------------------------------------------------

INSERT INTO public.legal_rights_guides (
  id,
  law_reference,
  framework_level,
  category,
  title_en,
  summary_en,
  action_steps_en,
  title_am,
  summary_am,
  action_steps_am
)
VALUES
  -- 1) FDRE Constitution (1995) — Articles 34 & 35
  (
    '30000000-0000-4000-8000-000000000001',
    'FDRE Constitution (1995) — Articles 34 & 35',
    'constitutional',
    'constitutional_equality',
    'Constitutional Equality & Protection from Harmful Practices (Arts. 34 & 35)',
    'Under Article 35 of the Constitution of the Federal Democratic Republic of Ethiopia, women have equal rights with men in all spheres and the explicit right to protection by the State from harmful traditional customs, laws, and practices that oppress or cause bodily or mental harm. Article 34 guarantees equal rights in entering into, during, and at the dissolution of marriage, requiring free and full consent of both spouses.',
    ARRAY[
      'Know that any customary or family pressure forcing marriage, FGM, or domestic subordination violates Ethiopia''s supreme law.',
      'Seek free constitutional and legal representation through EWLA (call 7711) or the Ethiopian Human Rights Commission.',
      'Request referral to a One-Stop Center or Women & Child Protection Police Desk (991) if physical or mental harm is occurring.'
    ],
    'የኢፌዴሪ ሕገ መንግሥት (1987 ዓ.ም.) — አንቀጽ 34 እና 35',
    'በኢትዮጵያ ፌዴራላዊ ዲሞክራሲያዊ ሪፐብሊክ ሕገ መንግሥት አንቀጽ 35 መሠረት ሴቶች በሁሉም መስኮች ከወንዶች ጋር እኩል መብት ያላቸው ሲሆን፣ አካላዊ ወይም አእምሯዊ ጉዳት ከሚያስከትሉ ጎጂ ልማዳዊ ድርጊቶችና ሕጎች የመጠበቅ መብት አላቸው። አንቀጽ 34 ደግሞ በጋብቻ መግቢያ፣ በጋብቻ ወቅትና በፍቺ ጊዜ እኩል መብትና ነፃ ፈቃድን ያረጋግጣል።',
    ARRAY[
      'ያለፈቃድ ጋብቻ፣ የሴት ልጅ ግርዛት (FGM) ወይም የቤት ውስጥ ጥቃት የሚደግፍ ማንኛውም ልማድ የሀገሪቱን የበላይ ሕግ የሚጥስ መሆኑን ይወቁ።',
      'ነፃ የሕግ ምክር እና ውክልና ለማግኘት የኢትዮጵያ የሕግ ባለሙያ ሴቶች ማኅበርን (EWLA) በ 7711 ይደውሉ።',
      'አካላዊ ወይም አእምሯዊ ጉዳት ከደረሰብዎ ወደ አንድ-ማዕከል (One-Stop Center) ወይም በ 991 የሴቶችና ሕፃናት ጥበቃ ፖሊስ ክፍል ያመልክቱ።'
    ]
  ),

  -- 2) Criminal Code of Ethiopia (2004)
  (
    '30000000-0000-4000-8000-000000000002',
    'Criminal Code of Ethiopia (Proclamation No. 414/2004)',
    'national_law',
    'criminal_protections',
    'Criminal Code Protections Against Sexual, Physical & Harmful Practices',
    'The Criminal Code of Ethiopia (2004) explicitly criminalizes rape (Art. 620), sexual outrages on minors and incapacitated persons, abduction (Art. 587), early/child marriage (Art. 648), human trafficking and forced prostitution (Arts. 597 & 634–635), domestic violence between spouses or partners (Art. 564), child pornography, and Female Genital Mutilation / harmful traditional practices (Arts. 565–570). A survivor does not need a prior police report to receive emergency medical care.',
    ARRAY[
      'If sexual violence occurred within 72 hours, go immediately to a One-Stop Center (e.g., Gandhi, Zewditu, Menelik II, Tirunesh Beijing, or Adama) for free HIV PEP and emergency contraception.',
      'Preserve encrypted photos, medical exam sheets, or threatening messages in the Gasha Evidence Vault with SHA-256 timestamps.',
      'Report to the nearest Police Women & Child Protection Desk (991) or contact EWLA (7711) to initiate prosecution.'
    ],
    'የኢትዮጵያ የወንጀል ሕግ (አዋጅ ቁጥር 414/1996 ዓ.ም.)',
    'የኢትዮጵያ የወንጀል ሕግ አስገድዶ መድፈርን (አንቀጽ 620)፣ ጠለፋን (አንቀጽ 587)፣ ያለዕድሜ ጋብቻን (አንቀጽ 648)፣ በሰዎች መነገድን እና የግዳጅ ዝሙት አዳሪነትን፣ በትዳር ውስጥ የሚፈጸም የቤት ውስጥ ጥቃትን (አንቀጽ 564)፣ የሕፃናት ወሲባዊ ብዝበዛን እንዲሁም የሴት ልጅ ግርዛትንና ጎጂ ልማዳዊ ድርጊቶችን (አንቀጽ 565–570) በወንጀል ይቀጣል። አስቸኳይ ሕክምና ለማግኘት የፖሊስ ወረቀት ቅድመ ሁኔታ አይደለም።',
    ARRAY[
      'ፆታዊ ጥቃት በተፈጸመ በ72 ሰዓታት ውስጥ ነፃ የHIV መከላከያ መድኃኒት (PEP) እና ድንገተኛ ሕክምና ለማግኘት ወዲያውኑ ወደ አንድ-ማዕከል (One-Stop Center) ይሂዱ።',
      'የጉዳት ፎቶዎችን፣ የሕክምና ሰነዶችን ወይም ማስፈራሪያ መልዕክቶችን በጋሻ (Gasha) የተመሰጠረ ማስረጃ ማከማቻ ውስጥ በSHA-256 ጊዜ ማረጋገጫ ያስቀምጡ።',
      'በአቅራቢያዎ ላለ የሴቶችና ሕፃናት ጥበቃ ፖሊስ ክፍል (991) ያሳውቁ ወይም በ 7711 የሕግ ድጋፍ ይጠይቁ።'
    ]
  ),

  -- 3) Revised Family Code (2000)
  (
    '30000000-0000-4000-8000-000000000003',
    'Revised Family Code of Ethiopia (Proclamation No. 213/2000)',
    'national_law',
    'family_protection',
    'Revised Family Code: Spousal Equality, Protection Orders & Child Custody',
    'The Revised Family Code (2000) eliminated legal provisions that subordinated wives to husbands, establishing equal personal and property rights in marriage, shared household administration, and minimum marriageable age of 18. Courts may issue interim protection orders, separate residence orders, child custody safeguards, and maintenance awards during separation or divorce proceedings.',
    ARRAY[
      'Document patterns of economic abuse, threats, or forced eviction safely inside your encrypted Gasha case file.',
      'Contact EWLA (7711) or a regional Women''s Affairs office to petition the Family Court for a protection order and emergency maintenance.',
      'If leaving an unsafe home, request a confidential safe-house placement via Gasha case triage without disclosing your location.'
    ],
    'የተሻሻለው የቤተሰብ ሕግ (አዋጅ ቁጥር 213/1992 ዓ.ም.)',
    'የተሻሻለው የቤተሰብ ሕግ ሚስት ለባል እንድትታዘዝ ያስገድዱ የነበሩ የቀድሞ ድንጋጌዎችን በማስቀረት፣ በትዳር ውስጥ እኩል የንብረትና የግል መብቶችን፣ የጋራ የቤተሰብ አመራርን እና ዝቅተኛውን የጋብቻ ዕድሜ 18 ዓመት አድርጓል። ፍርድ ቤቶች በፍቺ ወይም በመለያየት ሂደት የጥበቃ ትዕዛዝ፣ የቀለብ እና የልጆች አስተዳደግ ውሳኔዎችን ሊሰጡ ይችላሉ።',
    ARRAY[
      'የኢኮኖሚ በደልን፣ ማስፈራሪያን ወይም ከቤት የማባረር ድርጊቶችን በተመሰጠረው የጋሻ (Gasha) የጉዳይ መዝገብዎ ውስጥ በጥንቃቄ ይመዝግቡ።',
      'የጥበቃ ትዕዛዝ እና ጊዜያዊ ቀለብ ለመጠየቅ በ 7711 EWLAን ወይም የሴቶችና ማኅበራዊ ጉዳይ ቢሮን ያነጋግሩ።',
      'ከአደገኛ ቤት መውጣት ካስፈለግዎ አድራሻዎ ሳይገለጽ በጋሻ በኩል ሚስጥራዊ የመጠለያ ቦታ (Safe House) ድጋፍ ይጠይቁ።'
    ]
  ),

  -- 4) Labour Proclamation No. 1156/2019 & Federal Civil Servants Proclamation No. 1064/2017
  (
    '30000000-0000-4000-8000-000000000004',
    'Labour Proclamation No. 1156/2019 & Civil Servants Proclamation No. 1064/2017',
    'national_law',
    'workplace_harassment',
    'Workplace Sexual Harassment & Violence Protections (Public & Private Sectors)',
    'Labour Proclamation No. 1156/2019 explicitly defines and prohibits sexual harassment and sexual violence in private workplaces, entitling survivors to terminate contracts without notice with full severance and compensation (Arts. 14, 32, 43–44). Federal Civil Servants Proclamation No. 1064/2017 strictly prohibits workplace sexual harassment and discrimination across government institutions as a grave disciplinary offense.',
    ARRAY[
      'Save dates, locations, witness names, and copies of emails or messages in your encrypted Gasha vault.',
      'Submit a formal grievance to your institution''s Ethics/Women''s Affairs Directorate or Labour Inspection Office, or seek confidential advice from EWLA (7711).',
      'Retaliation, demotion, or unlawful dismissal for reporting workplace harassment is illegal under Ethiopian labour law.'
    ],
    'የአሠሪና ሠራተኛ ጉዳይ አዋጅ ቁጥር 1156/2011 እና የፌዴራል የመንግሥት ሠራተኞች አዋጅ ቁጥር 1064/2010',
    'የአሠሪና ሠራተኛ ጉዳይ አዋጅ ቁጥር 1156/2011 በግል የሥራ ቦታዎች የሚፈጸም ወሲባዊ ትንኮሳንና ጥቃትን በግልጽ የሚከለክል ሲሆን፣ ተጎጂዎች ያለቅድመ ማስጠንቀቂያ ሥራን በመልቀቅ ሙሉ የሥራ ስንብት ክፍያና ካሳ የማግኘት መብት ይሰጣል። የፌዴራል የመንግሥት ሠራተኞች አዋጅ ቁጥር 1064/2010 ደግሞ በመንግሥት መሥሪያ ቤቶች ወሲባዊ ትንኮሳን ከባድ የዲሲፕሊን ጥፋት አድርጎ ይደነግጋል።',
    ARRAY[
      'ጥቃቱ የተፈጸመበትን ቀን፣ ቦታ፣ የምስክሮች ስም እና የኢሜይል ወይም የመልዕክት ማስረጃዎችን በጋሻ የተመሰጠረ ማከማቻ ውስጥ ያስቀምጡ።',
      'ለመሥሪያ ቤቱ የሥነ-ምግባር ወይም የሴቶች ጉዳይ ዳይሬክቶሬት፣ ለሠራተኛ ቁጥጥር ቢሮ ወይም በ 7711 ለEWLA ሪፖርት ያድርጉ።',
      'በሥራ ቦታ ትንኮሳን በመቃወምዎ ምክንያት የሚደርስ የበቀል እርምጃ ወይም ከሥራ መባረር በሕግ የተከለከለ ነው።'
    ]
  ),

  -- 5) National GBV Case Management Guideline (September 2025) & National Policies
  (
    '30000000-0000-4000-8000-000000000005',
    'National GBV Case Management Guideline (Sept 2025), Women''s Empowerment Policy (2026), Health Policy (2024) & FGM/Child Marriage Roadmap',
    'national_policy',
    'survivor_centered_policy',
    'Survivor-Centered "Do No Harm" Rights & National Policy Framework',
    'Ethiopia''s National GBV Case Management Guideline (September 2025), alongside the Women''s Empowerment and Gender Equality Policy (2026), National Health Policy (2024), and National Costed Roadmap to End Child Marriage and FGM, guarantees five non-negotiable survivor-centered principles: Safety, Confidentiality, Respect (autonomous choice), Non-Discrimination, and Empathy. No responder may force police reporting, family mediation, or disclosure of your case.',
    ARRAY[
      'You control who receives your case details through Gasha Consent Grants and can revoke organization access at any time.',
      'If your phone is monitored by an abuser, enable the Monitored-Phone Safety Lock so responders only reply via Gasha''s silent in-app inbox.',
      'All referrals between hotlines, One-Stop Centers, shelters, and legal aid follow a 30-minute SLA standard.'
    ],
    'ብሔራዊ የGBV የጉዳይ አያያዝ መመሪያ (መስከረም 2018 ዓ.ም.) እና ብሔራዊ የሴቶችና ጤና ፖሊሲዎች',
    'የኢትዮጵያ ብሔራዊ የGBV የጉዳይ አያያዝ መመሪያ (መስከረም 2018 ዓ.ም.) ከሴቶች ማብቃትና የሥርዓተ-ፆታ እኩልነት ፖሊሲ (2018 ዓ.ም.)፣ ከብሔራዊ የጤና ፖሊሲ (2016 ዓ.ም.) እና ያለዕድሜ ጋብቻንና የሴት ልጅ ግርዛትን ለማስቆም ከወጣው ብሔራዊ ፍኖተ ካርታ ጋር በመሆን አምስት መሰረታዊ መርሆችን ያረጋግጣል፡- ደህንነት፣ ሚስጥራዊነት፣ አክብሮት (የራስ ውሳኔ)፣ አለመድሎ እና ርኅራኄ።',
    ARRAY[
      'መረጃዎ ለየትኛው ተቋም እንደሚጋራ በጋሻ የፈቃድ ቁጥጥር (Consent Grants) እርስዎ ይወስናሉ፤ በማንኛውም ጊዜ መሰረዝም ይችላሉ።',
      'ስልክዎ በጥቃት ፈጻሚው ክትትል ስር ከሆነ፣ ምላሽ ሰጪዎች በስልክ ጥሪ ወይም SMS እንዳይደውሉ «ክትትል ያለበት ስልክ» (Monitored-Phone Lock) የሚለውን ይምረጡ።',
      'በአገልግሎት ሰጪ ተቋማት መካከል የሚደረጉ ቅብብሎሾች የ30 ደቂቃ የአስቸኳይ ምላሽ ጊዜ (SLA) ደረጃን ይከተላሉ።'
    ]
  ),

  -- 6) Ratified International & Regional Protections
  (
    '30000000-0000-4000-8000-000000000006',
    'Maputo Protocol (AU), CEDAW (UN), CRC & ACRWC (FDRE Constitution Art. 9(4))',
    'regional_international',
    'international_treaties',
    'Ratified Regional & International Human Rights Protections',
    'Under Article 9(4) of the FDRE Constitution, international agreements ratified by Ethiopia—including the African Charter on Human and Peoples'' Rights Protocol on the Rights of Women in Africa (Maputo Protocol), CEDAW, the UN Convention on the Rights of the Child (CRC), and the African Charter on the Rights and Welfare of the Child (ACRWC)—are an integral part of the law of the land, obligating state institutions to prevent, investigate, and remedy all forms of GBV.',
    ARRAY[
      'Invoke treaty-backed protections against marital violence, FGM, child marriage, and workplace or digital abuse in court filings with EWLA (7711).',
      'Persons with disabilities and rural or displaced survivors are entitled to accessible, non-discriminatory support services.',
      'Report systemic denial of services to the Ethiopian Human Rights Commission or Ministry of Women and Social Affairs (MoWSA).'
    ],
    'ኢትዮጵያ ያጸደቀቻቸው አህጉራዊ እና ዓለም አቀፍ ስምምነቶች (Maputo Protocol, CEDAW, CRC, ACRWC)',
    'በኢፌዴሪ ሕገ መንግሥት አንቀጽ 9(4) መሠረት ኢትዮጵያ ያጸደቀቻቸው ዓለም አቀፍ ስምምነቶች—የአፍሪካ የሴቶች መብቶች ፕሮቶኮል (Maputo Protocol)፣ CEDAW፣ የሕፃናት መብቶች ስምምነት (CRC) እና የአፍሪካ ሕፃናት መብቶች ቻርተር (ACRWC)—የሀገሪቱ ሕግ አካል ናቸው። መንግሥት ማንኛውንም በፆታ ላይ የተመሰረተ ጥቃት የመከላከልና ፍትሕ የመስጠት ግዴታ አለበት።',
    ARRAY[
      'በፍርድ ቤት ክርክሮች ውስጥ ከEWLA (7711) ጋር በመተባበር እነዚህን ዓለም አቀፍ የመብት ድንጋጌዎች መጥቀስ ይችላሉ።',
      'አካል ጉዳተኛ፣ የገጠር ወይም የተፈናቀሉ ተጎጂዎች ያለምንም መድሎ ተደራሽ የሆነ ድጋፍ የማግኘት መብት አላቸው።',
      'የአገልግሎት መከልከል ካጋጠመዎት ለኢትዮጵያ ሰብዓዊ መብቶች ኮሚሽን ወይም ለሴቶችና ማኅበራዊ ጉዳይ ሚኒስቴር (MoWSA) ያሳውቁ።'
    ]
  ),

  -- 7) Technology-Facilitated GBV (TFGBV) Digital Evidence & Safety Guide
  (
    '30000000-0000-4000-8000-000000000007',
    'Criminal Code (2004), Computer Crime Proclamation No. 958/2016 & Gasha Digital Safety Protocol',
    'national_policy',
    'digital_violence_tfgbv',
    'Technology-Facilitated GBV (TFGBV): Digital Evidence & Safety Guide',
    'Technology-Facilitated GBV—including non-consensual intimate image sharing, sextortion, cyberstalking, doxing, impersonation, and deepfake harassment—is unlawful and actionable under Ethiopia''s Criminal Code and Computer Crime Proclamation No. 958/2016. Safe evidence preservation protects court admissibility without alerting the perpetrator.',
    ARRAY[
      'Do not delete threatening chats or confront the abuser; capture full-screen images showing usernames, URLs, and timestamps.',
      'Upload screenshots, URLs, or audio directly into the Gasha Encrypted Evidence Vault—never store sensitive copies in your phone''s public photo gallery.',
      'Verify that Gasha computes an immutable SHA-256 hash upon upload, then use Quick-Exit (ESC / triple-tap) to return immediately to the Smart Calc screen.'
    ],
    'በቴክኖሎጂ የሚፈጸም ጥቃት (TFGBV) — የዲጂታል ማስረጃ እና የደህንነት መመሪያ',
    'ያለፈቃድ የግል ምስሎችን ማሰራጨት፣ በምስል ማስፈራራት (Sextortion)፣ የበይነመረብ ክትትል፣ የግል መረጃን ማጋለጥ (Doxing) እና ሀሰተኛ ምስሎችን (Deepfake) መፍጠር በወንጀል ሕጉና በኮምፒውተር ወንጀል አዋጅ ቁጥር 958/2008 ዓ.ም. የተከለከሉ ናቸው። ማስረጃዎችን በጥንቃቄ መሰብሰብ ጥቃት ፈጻሚውን ሳያነቁ ለፍርድ ቤት ተቀባይነት ያለው ማስረጃ ለማቅረብ ይረዳል።',
    ARRAY[
      'ማስፈራሪያ መልዕክቶችን አያጥፉ ወይም ከጥቃት ፈጻሚው ጋር አይከራከሩ፤ የተጠቃሚ ስም፣ URL እና ሰዓት የሚታይበትን ሙሉ ስክሪንሾት ያንሱ።',
      'ስክሪንሾቶችን፣ URLs እና ድምጾችን በቀጥታ ወደ ጋሻ (Gasha) የተመሰጠረ ማስረጃ ማከማቻ ይጫኑ፤ በስልክዎ መደበኛ ጋለሪ ውስጥ አያስቀምጡ።',
      'ማስረጃው ሲጫን የማይለወጥ የSHA-256 ማረጋገጫ መፈጠሩን ያረጋግጡ፣ ከዚያም በፈጣን መውጫ (ESC ወይም 3 ጊዜ መንካት) ወዲያውኑ ወደ ካልኩሌተር ገጽ ይመለሱ።'
    ]
  )
ON CONFLICT (id) DO UPDATE SET
  law_reference = EXCLUDED.law_reference,
  framework_level = EXCLUDED.framework_level,
  category = EXCLUDED.category,
  title_en = EXCLUDED.title_en,
  summary_en = EXCLUDED.summary_en,
  action_steps_en = EXCLUDED.action_steps_en,
  title_am = EXCLUDED.title_am,
  summary_am = EXCLUDED.summary_am,
  action_steps_am = EXCLUDED.action_steps_am;

-- ----------------------------------------------------------------------------
-- 4. Public One-Stop Center Coordinates (Shelters remain NULL for privacy)
-- ----------------------------------------------------------------------------

UPDATE public.organizations SET latitude = 9.0086, longitude = 38.7575 WHERE id = '10000000-0000-4000-8000-000000000005'; -- Gandhi Memorial OSC
UPDATE public.organizations SET latitude = 8.8878, longitude = 38.7867 WHERE id = '10000000-0000-4000-8000-000000000006'; -- Tirunesh Beijing OSC
UPDATE public.organizations SET latitude = 9.0436, longitude = 38.7689 WHERE id = '10000000-0000-4000-8000-000000000007'; -- Menelik II OSC
UPDATE public.organizations SET latitude = 9.0188, longitude = 38.7533 WHERE id = '10000000-0000-4000-8000-000000000008'; -- Zewditu Memorial OSC
UPDATE public.organizations SET latitude = 8.5414, longitude = 39.2689 WHERE id = '10000000-0000-4000-8000-000000000009'; -- Adama Hospital OSC
UPDATE public.organizations SET latitude = 12.6075, longitude = 37.4664 WHERE id = '10000000-0000-4000-8000-000000000011'; -- Gondar OSC
UPDATE public.organizations SET latitude = 11.5936, longitude = 37.3908 WHERE id = '10000000-0000-4000-8000-000000000012'; -- Bahir Dar Felege Hiwot OSC
UPDATE public.organizations SET latitude = 11.1333, longitude = 39.6333 WHERE id = '10000000-0000-4000-8000-000000000013'; -- Dessie OSC
UPDATE public.organizations SET latitude = 13.5047, longitude = 39.4614 WHERE id = '10000000-0000-4000-8000-000000000015'; -- Mekelle Ayder OSC
UPDATE public.organizations SET latitude = 7.6736, longitude = 36.8542 WHERE id = '10000000-0000-4000-8000-000000000017'; -- Jimma OSC
UPDATE public.organizations SET latitude = 9.0894, longitude = 36.5553 WHERE id = '10000000-0000-4000-8000-000000000018'; -- Nekemte Wollega OSC
UPDATE public.organizations SET latitude = 7.0500, longitude = 38.4833 WHERE id = '10000000-0000-4000-8000-000000000020'; -- Hawassa OSC
UPDATE public.organizations SET latitude = 6.4167, longitude = 38.3167 WHERE id = '10000000-0000-4000-8000-000000000023'; -- Dilla OSC
UPDATE public.organizations SET latitude = 9.6009, longitude = 41.8501 WHERE id = '10000000-0000-4000-8000-000000000024'; -- Dire Dawa Dilchora OSC
UPDATE public.organizations SET latitude = 9.3139, longitude = 42.1182 WHERE id = '10000000-0000-4000-8000-000000000026'; -- Harar Hiwot Fana OSC
UPDATE public.organizations SET latitude = 11.6000, longitude = 40.0167 WHERE id = '10000000-0000-4000-8000-000000000027'; -- Chifra OSC
