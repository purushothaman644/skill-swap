import { supabaseAdmin } from '../config/supabase.js';

export async function listNotifications(req, res) {
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .select('*')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false })
    .limit(60);

  if (error) throw error;
  res.json({ notifications: data || [] });
}

export async function markNotificationRead(req, res) {
  const { id } = req.params;
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id)
    .eq('user_id', req.user.id)
    .select('*')
    .single();

  if (error) throw error;
  res.json({ notification: data });
}

export async function markAllNotificationsRead(req, res) {
  const { error } = await supabaseAdmin
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', req.user.id)
    .eq('is_read', false);

  if (error) throw error;
  res.json({ success: true });
}

export async function deleteNotification(req, res) {
  const { id } = req.params;
  const { error } = await supabaseAdmin
    .from('notifications')
    .delete()
    .eq('id', id)
    .eq('user_id', req.user.id);

  if (error) throw error;
  res.json({ success: true });
}
