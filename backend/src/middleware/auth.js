import { createUserSupabaseClient, isSupabaseConfigured, supabaseAdmin, supabaseAnon } from '../config/supabase.js';
import { ApiError } from '../middleware/errorHandler.js';

export async function verifySupabaseToken(token) {
  if (!isSupabaseConfigured || !supabaseAnon || !supabaseAdmin) {
    throw new ApiError(503, 'Supabase is not configured on the server.');
  }
  if (!token) {
    throw new ApiError(401, 'Missing bearer authentication token.');
  }

  const { data: authData, error: authError } = await supabaseAnon.auth.getUser(token);
  if (authError || !authData?.user) {
    throw new ApiError(401, 'Invalid or expired authentication token.');
  }

  const authUser = authData.user;
  let { data: profile, error: profileError } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (profileError) {
    throw new ApiError(500, 'Failed to fetch user profile.');
  }

  if (!profile) {
    const meta = authUser.user_metadata || {};
    const { data: created, error: insertError } = await supabaseAdmin
      .from('users')
      .upsert(
        {
          id: authUser.id,
          email: authUser.email,
          name: meta.name || authUser.email?.split('@')[0] || 'Student',
          college: meta.college || '',
          department: meta.department || '',
          avatar_url: meta.avatar_url || '',
          role: 'student',
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (insertError) {
      throw new ApiError(500, 'Failed to initialize user profile.');
    }
    profile = created;
  }

  if (!profile.is_active) {
    throw new ApiError(403, 'Your account has been suspended. Please contact an administrator.');
  }

  return {
    profile,
    authUser,
    token,
    userClient: createUserSupabaseClient(token),
  };
}

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const verified = await verifySupabaseToken(token);
    req.user = verified.profile;
    req.authUser = verified.authUser;
    req.accessToken = verified.token;
    req.supabaseUserClient = verified.userClient;
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return next();
    }
    const verified = await verifySupabaseToken(token);
    req.user = verified.profile;
    req.authUser = verified.authUser;
    req.accessToken = verified.token;
    req.supabaseUserClient = verified.userClient;
    next();
  } catch {
    next();
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'Access denied for your role.'));
    }
    next();
  };
}

export const requireAdmin = requireRole('admin');
export const requireStudent = requireRole('student');
