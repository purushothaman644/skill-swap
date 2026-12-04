import { supabaseAdmin } from '../config/supabase.js';
import { ApiError } from '../middleware/errorHandler.js';
import { createNotification } from '../utils/notify.js';

export async function createReport(req, res) {
  const reporterId = req.user.id;
  const { reported_user_id, reason, details = '' } = req.body;

  if (!reported_user_id || reported_user_id === reporterId) {
    throw new ApiError(400, 'Invalid user specified for report.');
  }
  if (!reason || !reason.trim()) {
    throw new ApiError(400, 'Please select or enter a report reason.');
  }

  const { data: targetUser } = await supabaseAdmin
    .from('users')
    .select('id, name')
    .eq('id', reported_user_id)
    .maybeSingle();

  if (!targetUser) {
    throw new ApiError(404, 'Reported user not found.');
  }

  const { data: report, error } = await supabaseAdmin
    .from('reports')
    .insert({
      reporter_id: reporterId,
      reported_user_id,
      reason: reason.trim(),
      details: details.trim(),
      status: 'open',
    })
    .select('*')
    .single();

  if (error) throw error;

  // Notify active admins
  const { data: admins } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('role', 'admin')
    .eq('is_active', true);

  await Promise.all(
    (admins || []).map((admin) =>
      createNotification({
        userId: admin.id,
        type: 'report_created',
        title: 'New Moderation Report Submitted',
        body: `${req.user.name} reported ${targetUser.name}: ${reason.trim()}`,
        link: '/admin/reports',
        metadata: { report_id: report.id },
      })
    )
  );

  res.status(201).json({ report });
}
