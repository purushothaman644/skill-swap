import { supabaseAdmin } from '../config/supabase.js';
import { ApiError } from '../middleware/errorHandler.js';
import { createNotification } from '../utils/notify.js';
import { getGroupedSkillsForUsers } from '../utils/userFormatter.js';

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function getAdminOverview(_req, res) {
  const [
    { data: users },
    { data: skills },
    { data: userSkills },
    { data: exchanges },
    { data: sessions },
    { data: reports },
    { data: reviews },
  ] = await Promise.all([
    supabaseAdmin.from('users').select('id, role, is_active, created_at'),
    supabaseAdmin.from('skills').select('id, name, category, is_active'),
    supabaseAdmin.from('user_skills').select('skill_id, type'),
    supabaseAdmin.from('exchange_requests').select('id, status, created_at'),
    supabaseAdmin.from('sessions').select('id, status, scheduled_at, created_at'),
    supabaseAdmin.from('reports').select('id, status, created_at'),
    supabaseAdmin.from('reviews').select('id, rating, created_at'),
  ]);

  const students = (users || []).filter((u) => u.role === 'student');
  const activeStudents = students.filter((u) => u.is_active).length;
  const suspendedStudents = students.filter((u) => !u.is_active).length;
  const categories = [...new Set((skills || []).map((s) => s.category))];

  const exchangeStatusCounts = {
    pending: 0,
    accepted: 0,
    completed: 0,
    rejected: 0,
    cancelled: 0,
  };
  for (const ex of exchanges || []) {
    if (exchangeStatusCounts[ex.status] !== undefined) {
      exchangeStatusCounts[ex.status] += 1;
    }
  }

  const sessionStatusCounts = {
    scheduled: 0,
    completed: 0,
    cancelled: 0,
  };
  for (const s of sessions || []) {
    if (sessionStatusCounts[s.status] !== undefined) {
      sessionStatusCounts[s.status] += 1;
    }
  }

  const openReports = (reports || []).filter((r) => r.status === 'open' || r.status === 'reviewing').length;

  // Supply vs Demand per top skill
  const skillMap = new Map((skills || []).map((s) => [s.id, s]));
  const skillStats = new Map();
  for (const row of userSkills || []) {
    const sk = skillMap.get(row.skill_id);
    if (!sk) continue;
    const entry = skillStats.get(sk.id) || {
      id: sk.id,
      name: sk.name,
      category: sk.category,
      teach: 0,
      learn: 0,
    };
    if (row.type === 'teach') entry.teach += 1;
    else entry.learn += 1;
    skillStats.set(sk.id, entry);
  }
  const topSkillsChart = [...skillStats.values()]
    .sort((a, b) => b.teach + b.learn - (a.teach + a.learn))
    .slice(0, 8);

  // Category breakdown
  const categoryBreakdownMap = new Map();
  for (const sk of skills || []) {
    const entry = categoryBreakdownMap.get(sk.category) || {
      category: sk.category,
      skillsCount: 0,
      activeCount: 0,
    };
    entry.skillsCount += 1;
    if (sk.is_active) entry.activeCount += 1;
    categoryBreakdownMap.set(sk.category, entry);
  }

  // Monthly activity trends (6 months)
  const monthBuckets = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short' });
    monthBuckets.push({ key, month: label, students: 0, exchanges: 0, sessions: 0 });
  }
  const bMap = new Map(monthBuckets.map((b) => [b.key, b]));
  for (const u of students) {
    const d = new Date(u.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (bMap.has(key)) bMap.get(key).students += 1;
  }
  for (const ex of exchanges || []) {
    const d = new Date(ex.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (bMap.has(key)) bMap.get(key).exchanges += 1;
  }
  for (const s of sessions || []) {
    const d = new Date(s.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (bMap.has(key)) bMap.get(key).sessions += 1;
  }

  const avgPlatformRating =
    reviews && reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2))
      : 0;

  res.json({
    metrics: {
      totalStudents: students.length,
      activeStudents,
      suspendedStudents,
      totalSkills: skills?.length || 0,
      activeSkills: (skills || []).filter((s) => s.is_active).length,
      totalCategories: categories.length,
      totalExchanges: exchanges?.length || 0,
      pendingExchanges: exchangeStatusCounts.pending,
      acceptedExchanges: exchangeStatusCounts.accepted,
      completedExchanges: exchangeStatusCounts.completed,
      totalSessions: sessions?.length || 0,
      completedSessions: sessionStatusCounts.completed,
      scheduledSessions: sessionStatusCounts.scheduled,
      openReports,
      totalReports: reports?.length || 0,
      totalReviews: reviews?.length || 0,
      avgPlatformRating,
    },
    charts: {
      monthlyTrends: monthBuckets,
      topSkills: topSkillsChart,
      exchangeBreakdown: Object.entries(exchangeStatusCounts).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      })),
      sessionBreakdown: Object.entries(sessionStatusCounts).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      })),
      categoryBreakdown: [...categoryBreakdownMap.values()],
    },
  });
}

export async function listAllUsers(req, res) {
  const { search = '', status = 'all', role = 'student' } = req.query;

  let query = supabaseAdmin
    .from('users')
    .select('*')
    .order('created_at', { ascending: false });

  if (role && role !== 'all') {
    query = query.eq('role', role);
  }
  if (status === 'active') query = query.eq('is_active', true);
  if (status === 'suspended') query = query.eq('is_active', false);

  const [{ data: users, error }, { data: reports }] = await Promise.all([
    query,
    supabaseAdmin.from('reports').select('id, reported_user_id, status'),
  ]);
  if (error) throw error;

  const userIds = (users || []).map((u) => u.id);
  const skillsMap = await getGroupedSkillsForUsers(userIds);

  const reportCountMap = new Map();
  for (const r of reports || []) {
    reportCountMap.set(
      r.reported_user_id,
      (reportCountMap.get(r.reported_user_id) || 0) + 1
    );
  }

  let formatted = (users || []).map((u) => {
    const sk = skillsMap.get(u.id) || { teachSkills: [], learnSkills: [] };
    return {
      ...u,
      teachSkills: sk.teachSkills,
      learnSkills: sk.learnSkills,
      reportCount: reportCountMap.get(u.id) || 0,
    };
  });

  if (search.trim()) {
    const q = search.trim().toLowerCase();
    formatted = formatted.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.college.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q)
    );
  }

  res.json({ users: formatted });
}

export async function toggleUserStatus(req, res) {
  const { id } = req.params;
  const { is_active } = req.body;

  if (id === req.user.id) {
    throw new ApiError(400, 'You cannot suspend your own admin account.');
  }
  if (typeof is_active !== 'boolean') {
    throw new ApiError(400, 'is_active must be a boolean.');
  }

  const { data: target, error: fetchErr } = await supabaseAdmin
    .from('users')
    .select('id, role')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (!target) throw new ApiError(404, 'User not found.');
  if (target.role === 'admin') {
    throw new ApiError(403, 'Cannot suspend another admin account from student management.');
  }

  const { data, error } = await supabaseAdmin
    .from('users')
    .update({ is_active })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw error;

  await createNotification({
    userId: id,
    type: is_active ? 'account_activated' : 'account_suspended',
    title: is_active ? 'Account Reactivated' : 'Account Suspended',
    body: is_active
      ? 'Your SkillSwap account has been reactivated by an administrator.'
      : 'Your SkillSwap account was suspended due to policy review.',
    link: '/settings',
  });

  res.json({ user: data });
}

export async function listAllSkillsAdmin(_req, res) {
  const [{ data: skills, error }, { data: userSkills }] = await Promise.all([
    supabaseAdmin
      .from('skills')
      .select('*')
      .order('category', { ascending: true })
      .order('name', { ascending: true }),
    supabaseAdmin.from('user_skills').select('skill_id, type'),
  ]);

  if (error) throw error;

  const usageMap = new Map();
  for (const row of userSkills || []) {
    const entry = usageMap.get(row.skill_id) || { teach: 0, learn: 0 };
    if (row.type === 'teach') entry.teach += 1;
    else entry.learn += 1;
    usageMap.set(row.skill_id, entry);
  }

  const enriched = (skills || []).map((s) => ({
    ...s,
    teachCount: usageMap.get(s.id)?.teach || 0,
    learnCount: usageMap.get(s.id)?.learn || 0,
  }));

  res.json({ skills: enriched });
}

export async function createSkillAdmin(req, res) {
  const { name, category, description = '', is_active = true } = req.body;
  if (!name?.trim() || !category?.trim()) {
    throw new ApiError(400, 'Skill name and category are required.');
  }

  const slug = slugify(name);
  const { data, error } = await supabaseAdmin
    .from('skills')
    .insert({
      name: name.trim(),
      slug,
      category: category.trim(),
      description: description.trim(),
      is_active: Boolean(is_active),
      created_by: req.user.id,
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new ApiError(409, 'A skill with this name or slug already exists.');
    }
    throw error;
  }

  res.status(201).json({ skill: data });
}

export async function updateSkillAdmin(req, res) {
  const { id } = req.params;
  const { name, category, description, is_active } = req.body;

  const updates = {};
  if (typeof name === 'string' && name.trim()) {
    updates.name = name.trim();
    updates.slug = slugify(name);
  }
  if (typeof category === 'string' && category.trim()) updates.category = category.trim();
  if (typeof description === 'string') updates.description = description.trim();
  if (typeof is_active === 'boolean') updates.is_active = is_active;

  const { data, error } = await supabaseAdmin
    .from('skills')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw error;
  res.json({ skill: data });
}

export async function deleteSkillAdmin(req, res) {
  const { id } = req.params;
  const { error } = await supabaseAdmin.from('skills').delete().eq('id', id);
  if (error) throw error;
  res.json({ success: true });
}

// Skill Category Management (backed by skills table categories)
export async function listCategoriesAdmin(_req, res) {
  const { data: skills, error } = await supabaseAdmin
    .from('skills')
    .select('id, name, category, is_active');

  if (error) throw error;

  const catMap = new Map();
  for (const sk of skills || []) {
    const entry = catMap.get(sk.category) || {
      name: sk.category,
      totalSkills: 0,
      activeSkills: 0,
      skills: [],
    };
    entry.totalSkills += 1;
    if (sk.is_active) entry.activeSkills += 1;
    entry.skills.push({ id: sk.id, name: sk.name, is_active: sk.is_active });
    catMap.set(sk.category, entry);
  }

  const categories = [...catMap.values()].sort((a, b) => a.name.localeCompare(b.name));
  res.json({ categories });
}

export async function createCategoryAdmin(req, res) {
  const { name, starterSkillName, starterSkillDescription = '' } = req.body;
  if (!name?.trim() || !starterSkillName?.trim()) {
    throw new ApiError(
      400,
      'Category name and an initial starter skill name are required.'
    );
  }

  const slug = slugify(starterSkillName);
  const { data, error } = await supabaseAdmin
    .from('skills')
    .insert({
      name: starterSkillName.trim(),
      slug,
      category: name.trim(),
      description: starterSkillDescription.trim(),
      is_active: true,
      created_by: req.user.id,
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new ApiError(409, 'Starter skill name already exists.');
    }
    throw error;
  }

  res.status(201).json({ category: name.trim(), skill: data });
}

export async function renameCategoryAdmin(req, res) {
  const { oldName, newName } = req.body;
  if (!oldName?.trim() || !newName?.trim()) {
    throw new ApiError(400, 'Both oldName and newName are required.');
  }

  const { data, error } = await supabaseAdmin
    .from('skills')
    .update({ category: newName.trim() })
    .eq('category', oldName.trim())
    .select('*');

  if (error) throw error;
  res.json({ updatedCount: data?.length || 0, newName: newName.trim() });
}

export async function toggleCategoryStatusAdmin(req, res) {
  const { categoryName, is_active } = req.body;
  if (!categoryName?.trim() || typeof is_active !== 'boolean') {
    throw new ApiError(400, 'categoryName and boolean is_active are required.');
  }

  const { data, error } = await supabaseAdmin
    .from('skills')
    .update({ is_active })
    .eq('category', categoryName.trim())
    .select('*');

  if (error) throw error;
  res.json({ updatedCount: data?.length || 0 });
}

export async function listAllExchangesAdmin(req, res) {
  const { status = 'all', search = '' } = req.query;

  let query = supabaseAdmin
    .from('exchange_requests')
    .select(`
      *,
      requester:users!exchange_requests_requester_id_fkey (id, name, email, avatar_url, college),
      recipient:users!exchange_requests_recipient_id_fkey (id, name, email, avatar_url, college),
      offered_skill:skills!exchange_requests_offered_skill_id_fkey (id, name, category),
      requested_skill:skills!exchange_requests_requested_skill_id_fkey (id, name, category)
    `)
    .order('created_at', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) throw error;

  let rows = data || [];
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    rows = rows.filter(
      (ex) =>
        ex.requester?.name?.toLowerCase().includes(q) ||
        ex.recipient?.name?.toLowerCase().includes(q) ||
        ex.offered_skill?.name?.toLowerCase().includes(q) ||
        ex.requested_skill?.name?.toLowerCase().includes(q)
    );
  }

  res.json({ exchanges: rows });
}

export async function updateExchangeStatusAdmin(req, res) {
  const { id } = req.params;
  const { status } = req.body;
  if (!['pending', 'accepted', 'rejected', 'cancelled', 'completed'].includes(status)) {
    throw new ApiError(400, 'Invalid exchange status.');
  }

  const { data, error } = await supabaseAdmin
    .from('exchange_requests')
    .update({ status })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw error;
  res.json({ exchange: data });
}

export async function listReportsAdmin(req, res) {
  const { status = 'all' } = req.query;
  let query = supabaseAdmin
    .from('reports')
    .select(`
      *,
      reporter:users!reports_reporter_id_fkey (id, name, email, college),
      reported_user:users!reports_reported_user_id_fkey (id, name, email, college, is_active)
    `)
    .order('created_at', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) throw error;
  res.json({ reports: data || [] });
}

export async function updateReportAdmin(req, res) {
  const { id } = req.params;
  const { status, admin_notes, suspendReportedUser = false } = req.body;

  if (status && !['open', 'reviewing', 'resolved', 'dismissed'].includes(status)) {
    throw new ApiError(400, 'Invalid report status.');
  }

  const updates = {
    resolved_by: req.user.id,
  };
  if (status) updates.status = status;
  if (typeof admin_notes === 'string') updates.admin_notes = admin_notes.trim();

  const { data: updatedReport, error } = await supabaseAdmin
    .from('reports')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw error;

  if (suspendReportedUser && updatedReport.reported_user_id !== req.user.id) {
    await supabaseAdmin
      .from('users')
      .update({ is_active: false })
      .eq('id', updatedReport.reported_user_id);

    await createNotification({
      userId: updatedReport.reported_user_id,
      type: 'account_suspended',
      title: 'Account Suspended',
      body: 'Your account has been suspended following a moderation report review.',
      link: '/settings',
    });
  }

  res.json({ report: updatedReport });
}
