import path from 'path';
import { AVATAR_BUCKET, supabaseAdmin } from '../config/supabase.js';
import { ApiError } from '../middleware/errorHandler.js';
import { computeSkillCompatibility } from '../utils/matching.js';
import { getGroupedSkillsForUsers, sanitizePublicStudent } from '../utils/userFormatter.js';

export async function exploreStudents(req, res) {
  const {
    search = '',
    category = '',
    skillId = '',
    college = '',
    minRating = 0,
    matchOnly = 'false',
    roleMode = 'all',
  } = req.query;

  const currentUserId = req.user?.id || null;

  let query = supabaseAdmin
    .from('users')
    .select(
      'id, name, college, department, bio, avatar_url, role, is_active, onboarding_completed, avg_rating, review_count, created_at'
    )
    .eq('role', 'student')
    .eq('is_active', true)
    .order('avg_rating', { ascending: false })
    .order('created_at', { ascending: false });

  if (currentUserId) {
    query = query.neq('id', currentUserId);
  }
  if (Number(minRating) > 0) {
    query = query.gte('avg_rating', Number(minRating));
  }
  if (college.trim()) {
    query = query.ilike('college', `%${college.trim()}%`);
  }

  const { data: students, error } = await query;
  if (error) throw error;

  const userIds = (students || []).map((s) => s.id);
  const allIdsToLoad = currentUserId ? [...userIds, currentUserId] : userIds;
  const skillsMap = await getGroupedSkillsForUsers(allIdsToLoad);

  const currentUserSkills = currentUserId
    ? skillsMap.get(currentUserId) || { teachSkills: [], learnSkills: [] }
    : null;

  const cleanSearch = search.trim().toLowerCase();

  let formatted = (students || []).map((student) => {
    const sSkills = skillsMap.get(student.id) || { teachSkills: [], learnSkills: [] };
    const base = sanitizePublicStudent(student, sSkills);
    if (currentUserSkills) {
      base.match = computeSkillCompatibility(currentUserSkills, sSkills);
    }
    return base;
  });

  if (cleanSearch) {
    formatted = formatted.filter((s) => {
      const textHit =
        s.name.toLowerCase().includes(cleanSearch) ||
        s.college.toLowerCase().includes(cleanSearch) ||
        s.department.toLowerCase().includes(cleanSearch) ||
        s.bio.toLowerCase().includes(cleanSearch);
      const skillHit = [...s.teachSkills, ...s.learnSkills].some(
        (sk) =>
          sk.name.toLowerCase().includes(cleanSearch) ||
          sk.category.toLowerCase().includes(cleanSearch)
      );
      return textHit || skillHit;
    });
  }

  if (category && category !== 'all') {
    formatted = formatted.filter((s) => {
      const pool =
        roleMode === 'teach'
          ? s.teachSkills
          : roleMode === 'learn'
          ? s.learnSkills
          : [...s.teachSkills, ...s.learnSkills];
      return pool.some((sk) => sk.category === category);
    });
  }

  if (skillId) {
    formatted = formatted.filter((s) => {
      const pool =
        roleMode === 'teach'
          ? s.teachSkills
          : roleMode === 'learn'
          ? s.learnSkills
          : [...s.teachSkills, ...s.learnSkills];
      return pool.some((sk) => sk.skill_id === skillId);
    });
  }

  if (matchOnly === 'true' && currentUserSkills) {
    formatted = formatted.filter((s) => s.match?.compatibilityScore > 0);
  }

  if (currentUserSkills) {
    formatted.sort(
      (a, b) =>
        (b.match?.compatibilityScore || 0) - (a.match?.compatibilityScore || 0) ||
        b.avg_rating - a.avg_rating
    );
  }

  res.json({ students: formatted });
}

export async function getMatchingStudents(req, res) {
  const { minScore = 0, mutualOnly = 'false', category = '' } = req.query;
  const userId = req.user.id;

  const [{ data: students, error }, { data: exchanges, error: exError }] = await Promise.all([
    supabaseAdmin
      .from('users')
      .select(
        'id, name, college, department, bio, avatar_url, role, is_active, onboarding_completed, avg_rating, review_count, created_at'
      )
      .eq('role', 'student')
      .eq('is_active', true)
      .neq('id', userId),
    supabaseAdmin
      .from('exchange_requests')
      .select('id, requester_id, recipient_id, status')
      .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`),
  ]);

  if (error) throw error;
  if (exError) throw exError;

  const allIds = [userId, ...(students || []).map((s) => s.id)];
  const skillsMap = await getGroupedSkillsForUsers(allIds);
  const mySkills = skillsMap.get(userId) || { teachSkills: [], learnSkills: [] };

  const exchangeByPartner = new Map();
  for (const ex of exchanges || []) {
    const partnerId = ex.requester_id === userId ? ex.recipient_id : ex.requester_id;
    const prev = exchangeByPartner.get(partnerId);
    if (!prev || ex.status === 'accepted' || ex.status === 'pending') {
      exchangeByPartner.set(partnerId, ex);
    }
  }

  let matches = (students || [])
    .map((student) => {
      const partnerSkills = skillsMap.get(student.id) || { teachSkills: [], learnSkills: [] };
      const match = computeSkillCompatibility(mySkills, partnerSkills);
      const existingExchange = exchangeByPartner.get(student.id) || null;
      return {
        ...sanitizePublicStudent(student, partnerSkills),
        match,
        existingExchange,
      };
    })
    .filter((item) => item.match.compatibilityScore > 0);

  if (Number(minScore) > 0) {
    matches = matches.filter((m) => m.match.compatibilityScore >= Number(minScore));
  }
  if (mutualOnly === 'true') {
    matches = matches.filter((m) => m.match.isMutualMatch);
  }
  if (category && category !== 'all') {
    matches = matches.filter((m) =>
      [...m.match.youCanLearnFromThem, ...m.match.theyCanLearnFromYou].some(
        (sk) => sk.category === category
      )
    );
  }

  matches.sort(
    (a, b) =>
      Number(b.match.isMutualMatch) - Number(a.match.isMutualMatch) ||
      b.match.compatibilityScore - a.match.compatibilityScore ||
      b.avg_rating - a.avg_rating
  );

  res.json({
    mySkills,
    matches,
  });
}

export async function getStudentProfile(req, res) {
  const { id } = req.params;

  const { data: student, error } = await supabaseAdmin
    .from('users')
    .select(
      'id, name, college, department, bio, avatar_url, role, is_active, onboarding_completed, avg_rating, review_count, created_at'
    )
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  if (!student || (!student.is_active && req.user?.role !== 'admin' && req.user?.id !== id)) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const idsToFetch = req.user?.id ? [id, req.user.id] : [id];
  const [skillsMap, { data: reviews }] = await Promise.all([
    getGroupedSkillsForUsers(idsToFetch),
    supabaseAdmin
      .from('reviews')
      .select(`
        id,
        rating,
        comment,
        created_at,
        reviewer:users!reviews_reviewer_id_fkey (id, name, avatar_url, college)
      `)
      .eq('reviewee_id', id)
      .order('created_at', { ascending: false }),
  ]);

  const studentSkills = skillsMap.get(id) || { teachSkills: [], learnSkills: [] };
  const profile = sanitizePublicStudent(student, studentSkills);

  if (req.user?.id && req.user.id !== id) {
    const mySkills = skillsMap.get(req.user.id) || { teachSkills: [], learnSkills: [] };
    profile.match = computeSkillCompatibility(mySkills, studentSkills);
  }

  res.json({
    student: profile,
    reviews: reviews || [],
  });
}

export async function getDashboard(req, res) {
  const userId = req.user.id;

  const [
    { data: otherStudents },
    { data: myExchanges },
    { data: mySessions },
    { data: recentNotifications },
    { data: myReviews },
  ] = await Promise.all([
    supabaseAdmin
      .from('users')
      .select(
        'id, name, college, department, bio, avatar_url, role, is_active, onboarding_completed, avg_rating, review_count, created_at'
      )
      .eq('role', 'student')
      .eq('is_active', true)
      .neq('id', userId),
    supabaseAdmin
      .from('exchange_requests')
      .select('id, requester_id, recipient_id, status, created_at')
      .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`),
    supabaseAdmin
      .from('sessions')
      .select(`
        id, title, scheduled_at, duration_minutes, location, meeting_link, status,
        host:users!sessions_host_id_fkey (id, name, avatar_url),
        participant:users!sessions_participant_id_fkey (id, name, avatar_url),
        skill:skills (id, name, category)
      `)
      .or(`host_id.eq.${userId},participant_id.eq.${userId}`)
      .order('scheduled_at', { ascending: true }),
    supabaseAdmin
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5),
    supabaseAdmin
      .from('reviews')
      .select('id, rating, created_at')
      .eq('reviewee_id', userId),
  ]);

  const allIds = [userId, ...(otherStudents || []).map((s) => s.id)];
  const skillsMap = await getGroupedSkillsForUsers(allIds);
  const mySkills = skillsMap.get(userId) || { teachSkills: [], learnSkills: [] };

  const matches = (otherStudents || [])
    .map((student) => {
      const sSkills = skillsMap.get(student.id) || { teachSkills: [], learnSkills: [] };
      const match = computeSkillCompatibility(mySkills, sSkills);
      return { ...sanitizePublicStudent(student, sSkills), match };
    })
    .filter((m) => m.match.compatibilityScore > 0)
    .sort((a, b) => b.match.compatibilityScore - a.match.compatibilityScore);

  const pendingIncoming = (myExchanges || []).filter(
    (e) => e.recipient_id === userId && e.status === 'pending'
  ).length;
  const activeExchanges = (myExchanges || []).filter((e) => e.status === 'accepted').length;
  const completedExchanges = (myExchanges || []).filter((e) => e.status === 'completed').length;
  const upcomingSessions = (mySessions || []).filter((s) => s.status === 'scheduled');
  const completedSessions = (mySessions || []).filter((s) => s.status === 'completed');

  // Recharts activity chart: last 6 months sessions & exchanges
  const monthBuckets = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short' });
    monthBuckets.push({ key, month: label, sessions: 0, exchanges: 0 });
  }
  const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]));
  for (const s of mySessions || []) {
    const d = new Date(s.scheduled_at || s.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (bucketMap.has(key)) bucketMap.get(key).sessions += 1;
  }
  for (const ex of myExchanges || []) {
    const d = new Date(ex.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (bucketMap.has(key)) bucketMap.get(key).exchanges += 1;
  }

  res.json({
    stats: {
      teachCount: mySkills.teachSkills.length,
      learnCount: mySkills.learnSkills.length,
      matchCount: matches.length,
      mutualMatchCount: matches.filter((m) => m.match.isMutualMatch).length,
      pendingIncoming,
      activeExchanges,
      completedExchanges,
      upcomingSessions: upcomingSessions.length,
      completedSessions: completedSessions.length,
      avgRating: Number(req.user.avg_rating || 0),
      reviewCount: myReviews?.length || 0,
    },
    activityChart: monthBuckets,
    topMatches: matches.slice(0, 4),
    upcomingSessionsList: upcomingSessions.slice(0, 4),
    recentNotifications: recentNotifications || [],
  });
}

export async function updateMyProfile(req, res) {
  const { name, college, department, bio } = req.body;
  const updates = {};
  if (typeof name === 'string') {
    if (!name.trim()) throw new ApiError(400, 'Name cannot be empty.');
    updates.name = name.trim();
  }
  if (typeof college === 'string') updates.college = college.trim();
  if (typeof department === 'string') updates.department = department.trim();
  if (typeof bio === 'string') updates.bio = bio.trim();

  const { data, error } = await supabaseAdmin
    .from('users')
    .update(updates)
    .eq('id', req.user.id)
    .select('*')
    .single();

  if (error) throw error;
  res.json({ user: data });
}

export async function uploadMyAvatar(req, res) {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload.');
  }

  const ext = path.extname(req.file.originalname || '').toLowerCase() || '.png';
  const filePath = `${req.user.id}/avatar-${Date.now()}${ext}`;

  const { error: uploadError } = await supabaseAdmin.storage
    .from(AVATAR_BUCKET)
    .upload(filePath, req.file.buffer, {
      contentType: req.file.mimetype,
      upsert: true,
    });

  if (uploadError) {
    throw new ApiError(500, `Avatar upload failed: ${uploadError.message}`);
  }

  const { data: publicUrlData } = supabaseAdmin.storage.from(AVATAR_BUCKET).getPublicUrl(filePath);
  const avatarUrl = publicUrlData.publicUrl;

  const { data: user, error: updateError } = await supabaseAdmin
    .from('users')
    .update({ avatar_url: avatarUrl })
    .eq('id', req.user.id)
    .select('*')
    .single();

  if (updateError) throw updateError;
  res.json({ avatar_url: avatarUrl, user });
}

export async function getMySkills(req, res) {
  const skillsMap = await getGroupedSkillsForUsers([req.user.id]);
  const skills = skillsMap.get(req.user.id) || { teachSkills: [], learnSkills: [] };
  res.json(skills);
}

export async function updateMySkills(req, res) {
  const { teachSkills = [], learnSkills = [] } = req.body;
  const userId = req.user.id;

  const normalizeEntries = (list, type) =>
    (Array.isArray(list) ? list : [])
      .filter((item) => item && (item.skill_id || item.id))
      .map((item) => ({
        user_id: userId,
        skill_id: item.skill_id || item.id,
        type,
        proficiency: ['beginner', 'intermediate', 'advanced'].includes(item.proficiency)
          ? item.proficiency
          : 'intermediate',
      }));

  const teachRows = normalizeEntries(teachSkills, 'teach');
  const learnRows = normalizeEntries(learnSkills, 'learn');

  const teachIds = new Set(teachRows.map((r) => r.skill_id));
  const overlap = learnRows.find((r) => teachIds.has(r.skill_id));
  if (overlap) {
    throw new ApiError(400, 'A skill cannot be listed in both Teach and Learn at the same time.');
  }

  const { error: delError } = await supabaseAdmin.from('user_skills').delete().eq('user_id', userId);
  if (delError) throw delError;

  const allRows = [...teachRows, ...learnRows];
  if (allRows.length > 0) {
    const { error: insError } = await supabaseAdmin.from('user_skills').insert(allRows);
    if (insError) throw insError;
  }

  await supabaseAdmin
    .from('users')
    .update({ onboarding_completed: teachRows.length > 0 || learnRows.length > 0 })
    .eq('id', userId);

  const skillsMap = await getGroupedSkillsForUsers([userId]);
  res.json(skillsMap.get(userId) || { teachSkills: [], learnSkills: [] });
}

export async function addMySkill(req, res) {
  const { skill_id, type, proficiency = 'intermediate' } = req.body;
  const userId = req.user.id;

  if (!['teach', 'learn'].includes(type)) {
    throw new ApiError(400, 'Skill type must be teach or learn.');
  }

  const oppositeType = type === 'teach' ? 'learn' : 'teach';
  const { data: conflict } = await supabaseAdmin
    .from('user_skills')
    .select('id')
    .eq('user_id', userId)
    .eq('skill_id', skill_id)
    .eq('type', oppositeType)
    .maybeSingle();

  if (conflict) {
    throw new ApiError(
      400,
      `This skill is already in your ${oppositeType} list. Remove it from there first.`
    );
  }

  const { error } = await supabaseAdmin.from('user_skills').upsert(
    {
      user_id: userId,
      skill_id,
      type,
      proficiency: ['beginner', 'intermediate', 'advanced'].includes(proficiency)
        ? proficiency
        : 'intermediate',
    },
    { onConflict: 'user_id,skill_id,type' }
  );

  if (error) throw error;

  await supabaseAdmin.from('users').update({ onboarding_completed: true }).eq('id', userId);
  const skillsMap = await getGroupedSkillsForUsers([userId]);
  res.status(201).json(skillsMap.get(userId) || { teachSkills: [], learnSkills: [] });
}

export async function removeMySkill(req, res) {
  const { userSkillId } = req.params;
  const userId = req.user.id;

  const { error } = await supabaseAdmin
    .from('user_skills')
    .delete()
    .eq('id', userSkillId)
    .eq('user_id', userId);

  if (error) throw error;

  const skillsMap = await getGroupedSkillsForUsers([userId]);
  res.json(skillsMap.get(userId) || { teachSkills: [], learnSkills: [] });
}
