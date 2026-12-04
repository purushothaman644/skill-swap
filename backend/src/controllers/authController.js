import { supabaseAdmin } from '../config/supabase.js';
import { ApiError } from '../middleware/errorHandler.js';
import { getGroupedSkillsForUsers } from '../utils/userFormatter.js';

export async function registerStudent(req, res) {
  const { name, email, password, college = '', department = '' } = req.body;
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim();

  // Check if user already exists in public.users
  const { data: existing } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('email', cleanEmail)
    .maybeSingle();

  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Create confirmed Supabase Auth user; role is ALWAYS forced to 'student'
  const { data: createdAuth, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email: cleanEmail,
    password,
    email_confirm: true,
    user_metadata: {
      name: cleanName,
      college: college.trim(),
      department: department.trim(),
      role: 'student',
    },
  });

  if (createError) {
    const status = createError.message?.toLowerCase().includes('already') ? 409 : 400;
    throw new ApiError(status, createError.message || 'Unable to register account.');
  }

  const userId = createdAuth.user.id;

  // Ensure public.users row exists with explicit student role
  const { data: profile, error: upsertError } = await supabaseAdmin
    .from('users')
    .upsert(
      {
        id: userId,
        email: cleanEmail,
        name: cleanName,
        college: college.trim(),
        department: department.trim(),
        role: 'student',
        is_active: true,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (upsertError) {
    throw new ApiError(500, upsertError.message || 'Failed to create student profile.');
  }

  res.status(201).json({
    message: 'Student account registered successfully.',
    user: profile,
  });
}

export async function getMe(req, res) {
  const userId = req.user.id;
  const skillsMap = await getGroupedSkillsForUsers([userId]);
  const userSkills = skillsMap.get(userId) || { teachSkills: [], learnSkills: [] };

  const [{ count: unreadNotifications }, { count: unreadMessages }] = await Promise.all([
    supabaseAdmin
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false),
    supabaseAdmin
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('receiver_id', userId)
      .eq('is_read', false),
  ]);

  res.json({
    user: {
      ...req.user,
      preferences: req.authUser?.user_metadata?.preferences || {
        emailNotifications: true,
        sessionReminders: true,
        matchAlerts: true,
      },
      teachSkills: userSkills.teachSkills,
      learnSkills: userSkills.learnSkills,
      unreadNotifications: unreadNotifications || 0,
      unreadMessages: unreadMessages || 0,
    },
  });
}

export async function syncProfile(req, res) {
  const { name, college, department, bio, avatar_url } = req.body;

  const updates = {};
  if (typeof name === 'string' && name.trim()) updates.name = name.trim();
  if (typeof college === 'string') updates.college = college.trim();
  if (typeof department === 'string') updates.department = department.trim();
  if (typeof bio === 'string') updates.bio = bio.trim();
  if (typeof avatar_url === 'string') updates.avatar_url = avatar_url.trim();

  if (Object.keys(updates).length === 0) {
    return res.json({ user: req.user });
  }

  const { data, error } = await supabaseAdmin
    .from('users')
    .update(updates)
    .eq('id', req.user.id)
    .select('*')
    .single();

  if (error) throw error;
  res.json({ user: data });
}

export async function updatePreferences(req, res) {
  const { emailNotifications, sessionReminders, matchAlerts } = req.body;
  const currentMeta = req.authUser?.user_metadata || {};
  const nextPrefs = {
    emailNotifications: Boolean(emailNotifications ?? currentMeta?.preferences?.emailNotifications ?? true),
    sessionReminders: Boolean(sessionReminders ?? currentMeta?.preferences?.sessionReminders ?? true),
    matchAlerts: Boolean(matchAlerts ?? currentMeta?.preferences?.matchAlerts ?? true),
  };

  const { error } = await supabaseAdmin.auth.admin.updateUserById(req.user.id, {
    user_metadata: {
      ...currentMeta,
      preferences: nextPrefs,
    },
  });

  if (error) throw new ApiError(500, error.message);
  res.json({ preferences: nextPrefs });
}
