import 'dotenv/config';
import { supabaseAdmin } from '../src/config/supabase.js';

async function run() {
  if (!supabaseAdmin) {
    console.error('Supabase credentials are missing in backend/.env');
    process.exit(1);
  }

  const email = (process.argv[2] || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.argv[3] || process.env.ADMIN_PASSWORD || '';
  const name = (process.argv[4] || process.env.ADMIN_NAME || 'SkillSwap Admin').trim();

  if (!email) {
    console.error('Usage: node scripts/createAdmin.js <email> [password] [name]');
    process.exit(1);
  }

  // Check if user already exists in Auth
  const { data: listData, error: listErr } = await supabaseAdmin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listErr) throw listErr;

  let authUser = (listData?.users || []).find(
    (u) => u.email?.toLowerCase() === email
  );

  if (!authUser) {
    if (!password || password.length < 8) {
      console.error('Password (at least 8 chars) is required when creating a new admin.');
      process.exit(1);
    }
    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, role: 'admin' },
    });
    if (createErr) throw createErr;
    authUser = created.user;
    console.log(`Created Supabase Auth user for admin: ${email}`);
  } else if (password && password.length >= 8) {
    await supabaseAdmin.auth.admin.updateUserById(authUser.id, {
      password,
      email_confirm: true,
      user_metadata: { ...(authUser.user_metadata || {}), name, role: 'admin' },
    });
    console.log(`Updated existing Auth user credentials for: ${email}`);
  }

  const { data: profile, error: upsertErr } = await supabaseAdmin
    .from('users')
    .upsert(
      {
        id: authUser.id,
        email,
        name,
        college: 'SkillSwap Administration',
        department: 'Platform Operations',
        bio: 'Verified platform administrator managing SkillSwap students, skills, and safety.',
        role: 'admin',
        is_active: true,
        onboarding_completed: true,
      },
      { onConflict: 'id' }
    )
    .select('id, email, name, role, is_active')
    .single();

  if (upsertErr) throw upsertErr;

  console.log('Admin account ready:', profile);
}

run().catch((err) => {
  console.error('Failed to setup admin:', err.message);
  process.exit(1);
});
