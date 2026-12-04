import { supabaseAdmin } from '../config/supabase.js';
import { ApiError } from '../middleware/errorHandler.js';
import { createNotification, getSocketIO } from '../utils/notify.js';

const SESSION_SELECT = `
  *,
  host:users!sessions_host_id_fkey (id, name, avatar_url, college),
  participant:users!sessions_participant_id_fkey (id, name, avatar_url, college),
  skill:skills (id, name, category),
  exchange:exchange_requests (id, status, compatibility_score)
`;

export async function listSessions(req, res) {
  const userId = req.user.id;
  const { status } = req.query;

  let query = supabaseAdmin
    .from('sessions')
    .select(SESSION_SELECT)
    .or(`host_id.eq.${userId},participant_id.eq.${userId}`)
    .order('scheduled_at', { ascending: true });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) throw error;
  res.json({ sessions: data || [] });
}

export async function createSession(req, res) {
  const userId = req.user.id;
  const {
    exchange_request_id,
    skill_id,
    title,
    description = '',
    scheduled_at,
    duration_minutes = 60,
    meeting_link = '',
    location = 'Online',
  } = req.body;

  const { data: exchange, error: exError } = await supabaseAdmin
    .from('exchange_requests')
    .select('*')
    .eq('id', exchange_request_id)
    .maybeSingle();

  if (exError) throw exError;
  if (!exchange) throw new ApiError(404, 'Exchange request not found.');
  if (exchange.requester_id !== userId && exchange.recipient_id !== userId) {
    throw new ApiError(403, 'You are not part of this exchange.');
  }
  if (!['accepted', 'completed'].includes(exchange.status)) {
    throw new ApiError(400, 'Exchange must be accepted before scheduling a session.');
  }

  const partnerId =
    exchange.requester_id === userId ? exchange.recipient_id : exchange.requester_id;

  const { data: session, error } = await supabaseAdmin
    .from('sessions')
    .insert({
      exchange_request_id,
      host_id: userId,
      participant_id: partnerId,
      skill_id: skill_id || exchange.requested_skill_id || exchange.offered_skill_id || null,
      title: title.trim(),
      description: description.trim(),
      scheduled_at,
      duration_minutes: Number(duration_minutes) || 60,
      meeting_link: meeting_link.trim(),
      location: location.trim() || 'Online',
      status: 'scheduled',
    })
    .select(SESSION_SELECT)
    .single();

  if (error) throw error;

  await createNotification({
    userId: partnerId,
    type: 'session_scheduled',
    title: 'New Learning Session Scheduled',
    body: `${req.user.name} scheduled "${session.title}" on ${new Date(scheduled_at).toLocaleString()}.`,
    link: '/sessions',
    metadata: { session_id: session.id, exchange_request_id },
  });

  const io = getSocketIO();
  if (io) {
    io.to(`user:${partnerId}`).emit('session:updated', session);
  }

  res.status(201).json({ session });
}

export async function updateSession(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  const { status, scheduled_at, meeting_link, location, title, description } = req.body;

  const { data: existing, error: fetchError } = await supabaseAdmin
    .from('sessions')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (!existing) throw new ApiError(404, 'Session not found.');
  if (existing.host_id !== userId && existing.participant_id !== userId) {
    throw new ApiError(403, 'You are not authorized to update this session.');
  }

  const updates = {};
  if (status) {
    if (!['scheduled', 'completed', 'cancelled'].includes(status)) {
      throw new ApiError(400, 'Invalid session status.');
    }
    updates.status = status;
  }
  if (scheduled_at) updates.scheduled_at = scheduled_at;
  if (typeof meeting_link === 'string') updates.meeting_link = meeting_link.trim();
  if (typeof location === 'string') updates.location = location.trim();
  if (typeof title === 'string' && title.trim()) updates.title = title.trim();
  if (typeof description === 'string') updates.description = description.trim();

  const { data: updated, error } = await supabaseAdmin
    .from('sessions')
    .update(updates)
    .eq('id', id)
    .select(SESSION_SELECT)
    .single();

  if (error) throw error;

  const partnerId = existing.host_id === userId ? existing.participant_id : existing.host_id;
  if (status === 'completed' || status === 'cancelled') {
    await createNotification({
      userId: partnerId,
      type: `session_${status}`,
      title: status === 'completed' ? 'Learning Session Completed' : 'Session Cancelled',
      body: `${req.user.name} marked "${updated.title}" as ${status}.`,
      link: status === 'completed' ? '/reviews' : '/sessions',
      metadata: { session_id: id },
    });
  }

  const io = getSocketIO();
  if (io) {
    io.to(`user:${partnerId}`).emit('session:updated', updated);
  }

  res.json({ session: updated });
}
