import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

const DEMO_ACCOUNTS = [
  { email: 'admin@gasha.et', password: 'GashaAdmin2026!', full_name: 'Gasha Super Admin', role: 'super_admin' },
  { email: 'medical@gasha.et', password: 'GashaStaff2026!', full_name: 'Dr. Selamawit (OSC)', role: 'medical_staff' },
  { email: 'legal@gasha.et', password: 'GashaStaff2026!', full_name: 'Abeba (EWLA Legal)', role: 'legal_officer' },
  { email: 'police@gasha.et', password: 'GashaStaff2026!', full_name: 'Inspector Dawit (WCPD)', role: 'police_officer' },
  { email: 'shelter@gasha.et', password: 'GashaStaff2026!', full_name: 'Tigist (Safe Shelter)', role: 'shelter_coordinator' },
  { email: 'counselor@gasha.et', password: 'GashaStaff2026!', full_name: 'Mekdes (Counselor)', role: 'psychosocial_counselor' },
  { email: 'analyst@gasha.et', password: 'GashaStaff2026!', full_name: 'Policy Analyst', role: 'policy_analyst' },
];

async function seedResponders() {
  const { data: listData } = await supabaseAdmin.auth.admin.listUsers({ perPage: 200 });
  const existingUsers = new Map(
    (listData?.users || []).map((u) => [String(u.email).toLowerCase(), u])
  );

  for (const acc of DEMO_ACCOUNTS) {
    let userId = existingUsers.get(acc.email.toLowerCase())?.id;
    if (!userId) {
      const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
        email: acc.email,
        password: acc.password,
        email_confirm: true,
      });
      if (createErr) {
        console.error(`Failed to create ${acc.email}:`, createErr.message);
        continue;
      }
      userId = created.user.id;
    } else {
      await supabaseAdmin.auth.admin.updateUserById(userId, {
        password: acc.password,
        email_confirm: true,
      });
    }

    const { data: existingRow } = await supabaseAdmin
      .from('responders')
      .select('id')
      .eq('auth_user_id', userId)
      .maybeSingle();

    if (existingRow) {
      await supabaseAdmin
        .from('responders')
        .update({
          full_name: acc.full_name,
          role: acc.role,
          is_active: true,
          is_2fa_enabled: true,
        })
        .eq('id', existingRow.id);
    } else {
      await supabaseAdmin.from('responders').insert({
        auth_user_id: userId,
        full_name: acc.full_name,
        role: acc.role,
        is_active: true,
        is_2fa_enabled: true,
      });
    }

    console.log(`Synced: ${acc.role.padEnd(24)} | ${acc.email} / ${acc.password}`);
  }
}

seedResponders()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
