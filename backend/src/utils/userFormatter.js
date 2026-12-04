import { supabaseAdmin } from '../config/supabase.js';

export async function getGroupedSkillsForUsers(userIds) {
  const result = new Map();
  if (!userIds || userIds.length === 0) return result;

  for (const id of userIds) {
    result.set(id, { teachSkills: [], learnSkills: [] });
  }

  const { data, error } = await supabaseAdmin
    .from('user_skills')
    .select(`
      id,
      user_id,
      skill_id,
      type,
      proficiency,
      created_at,
      skill:skills (
        id,
        name,
        slug,
        category,
        description,
        is_active
      )
    `)
    .in('user_id', userIds);

  if (error) throw error;

  for (const row of data || []) {
    if (!row.skill || row.skill.is_active === false) continue;
    const bucket = result.get(row.user_id) || { teachSkills: [], learnSkills: [] };
    const formatted = {
      id: row.id,
      skill_id: row.skill_id,
      type: row.type,
      proficiency: row.proficiency,
      name: row.skill.name,
      slug: row.skill.slug,
      category: row.skill.category,
      description: row.skill.description,
      skill: row.skill,
    };

    if (row.type === 'teach') {
      bucket.teachSkills.push(formatted);
    } else {
      bucket.learnSkills.push(formatted);
    }
    result.set(row.user_id, bucket);
  }

  return result;
}

export function sanitizePublicStudent(userRow, skills = { teachSkills: [], learnSkills: [] }) {
  return {
    id: userRow.id,
    name: userRow.name,
    college: userRow.college || '',
    department: userRow.department || '',
    bio: userRow.bio || '',
    avatar_url: userRow.avatar_url || '',
    role: userRow.role,
    is_active: userRow.is_active,
    onboarding_completed: userRow.onboarding_completed,
    avg_rating: Number(userRow.avg_rating || 0),
    review_count: Number(userRow.review_count || 0),
    created_at: userRow.created_at,
    teachSkills: skills.teachSkills,
    learnSkills: skills.learnSkills,
  };
}
