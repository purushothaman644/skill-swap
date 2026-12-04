import { supabaseAdmin } from '../config/supabase.js';
import { getGroupedSkillsForUsers, sanitizePublicStudent } from '../utils/userFormatter.js';

export async function listSkills(req, res) {
  const { category = '', search = '' } = req.query;

  let query = supabaseAdmin
    .from('skills')
    .select('*')
    .eq('is_active', true)
    .order('category', { ascending: true })
    .order('name', { ascending: true });

  if (category && category !== 'all') {
    query = query.eq('category', category);
  }
  if (search.trim()) {
    query = query.ilike('name', `%${search.trim()}%`);
  }

  const [{ data: skills, error }, { data: userSkills, error: usError }] = await Promise.all([
    query,
    supabaseAdmin.from('user_skills').select('skill_id, type'),
  ]);

  if (error) throw error;
  if (usError) throw usError;

  const countsMap = new Map();
  for (const row of userSkills || []) {
    const entry = countsMap.get(row.skill_id) || { mentors: 0, learners: 0 };
    if (row.type === 'teach') entry.mentors += 1;
    else entry.learners += 1;
    countsMap.set(row.skill_id, entry);
  }

  const enriched = (skills || []).map((skill) => {
    const counts = countsMap.get(skill.id) || { mentors: 0, learners: 0 };
    return {
      ...skill,
      mentorsCount: counts.mentors,
      learnersCount: counts.learners,
    };
  });

  const categories = [...new Set(enriched.map((s) => s.category))];
  res.json({ skills: enriched, categories });
}

export async function getPublicStats(_req, res) {
  const [
    { count: totalStudents },
    { data: skillsData },
    { count: completedSessions },
    { count: activeExchanges },
    { data: topStudents },
  ] = await Promise.all([
    supabaseAdmin
      .from('users')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'student')
      .eq('is_active', true),
    supabaseAdmin.from('skills').select('id, category').eq('is_active', true),
    supabaseAdmin
      .from('sessions')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'completed'),
    supabaseAdmin
      .from('exchange_requests')
      .select('id', { count: 'exact', head: true })
      .in('status', ['accepted', 'completed']),
    supabaseAdmin
      .from('users')
      .select('id, name, college, department, bio, avatar_url, role, is_active, onboarding_completed, avg_rating, review_count, created_at')
      .eq('role', 'student')
      .eq('is_active', true)
      .order('avg_rating', { ascending: false })
      .order('review_count', { ascending: false })
      .limit(6),
  ]);

  const categories = [...new Set((skillsData || []).map((s) => s.category))];
  const skillsMap = await getGroupedSkillsForUsers((topStudents || []).map((s) => s.id));
  const featuredStudents = (topStudents || []).map((student) =>
    sanitizePublicStudent(student, skillsMap.get(student.id))
  );

  res.json({
    stats: {
      totalStudents: totalStudents || 0,
      totalSkills: skillsData?.length || 0,
      totalCategories: categories.length,
      completedSessions: completedSessions || 0,
      activeExchanges: activeExchanges || 0,
    },
    categories,
    featuredStudents,
  });
}
