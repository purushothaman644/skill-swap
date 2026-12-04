import { supabaseAdmin } from '../config/supabase.js';
import { ApiError } from '../middleware/errorHandler.js';
import { computeSkillCompatibility } from '../utils/matching.js';
import { createNotification, getSocketIO } from '../utils/notify.js';
import { getGroupedSkillsForUsers } from '../utils/userFormatter.js';

const EXCHANGE_SELECT = `
  *,
  requester:users!exchange_requests_requester_id_fkey (id, name, avatar_url, college, department, avg_rating),
  recipient:users!exchange_requests_recipient_id_fkey (id, name, avatar_url, college, department, avg_rating),
  offered_skill:skills!exchange_requests_offered_skill_id_fkey (id, name, category),
  requested_skill:skills!exchange_requests_requested_skill_id_fkey (id, name, category)
`;

export async function listExchanges(req, res) {
  const userId = req.user.id;
  const { status } = req.query;

  let query = supabaseAdmin
    .from('exchange_requests')
    .select(EXCHANGE_SELECT)
    .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`)
    .order('created_at', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) throw error;

  const all = data || [];
  res.json({
    exchanges: all,
    incoming: all.filter((e) => e.recipient_id === userId),
    outgoing: all.filter((e) => e.requester_id === userId),
  });
}

export async function createExchange(req, res) {
  const requesterId = req.user.id;
  const { recipient_id, offered_skill_id, requested_skill_id, message = '' } = req.body;

  if (!recipient_id) throw new ApiError(400, 'Recipient student is required.');
  if (recipient_id === requesterId) {
    throw new ApiError(400, 'You cannot send an exchange request to yourself.');
  }

  const { data: recipient } = await supabaseAdmin
    .from('users')
    .select('id, name, role, is_active')
    .eq('id', recipient_id)
    .maybeSingle();

  if (!recipient || !recipient.is_active || recipient.role !== 'student') {
    throw new ApiError(404, 'Target student was not found or is inactive.');
  }

  const { data: existingPending } = await supabaseAdmin
    .from('exchange_requests')
    .select('id, status')
    .or(
      `and(requester_id.eq.${requesterId},recipient_id.eq.${recipient_id}),and(requester_id.eq.${recipient_id},recipient_id.eq.${requesterId})`
    )
    .in('status', ['pending', 'accepted'])
    .maybeSingle();

  if (existingPending) {
    throw new ApiError(
      409,
      existingPending.status === 'accepted'
        ? 'You already have an active exchange with this student.'
        : 'A pending exchange request already exists between you two.'
    );
  }

  const skillsMap = await getGroupedSkillsForUsers([requesterId, recipient_id]);
  const mySkills = skillsMap.get(requesterId) || { teachSkills: [], learnSkills: [] };
  const theirSkills = skillsMap.get(recipient_id) || { teachSkills: [], learnSkills: [] };
  const match = computeSkillCompatibility(mySkills, theirSkills);

  const { data: created, error } = await supabaseAdmin
    .from('exchange_requests')
    .insert({
      requester_id: requesterId,
      recipient_id,
      offered_skill_id: offered_skill_id || null,
      requested_skill_id: requested_skill_id || null,
      message: message.trim(),
      compatibility_score: match.compatibilityScore,
      status: 'pending',
    })
    .select(EXCHANGE_SELECT)
    .single();

  if (error) throw error;

  await createNotification({
    userId: recipient_id,
    type: 'exchange_request',
    title: 'New Skill Exchange Request',
    body: `${req.user.name} wants to swap skills with you (${match.compatibilityScore}% match).`,
    link: '/requests',
    metadata: { exchange_request_id: created.id },
  });

  const io = getSocketIO();
  if (io) {
    io.to(`user:${recipient_id}`).emit('exchange:updated', created);
  }

  res.status(201).json({ exchange: created });
}

export async function updateExchangeStatus(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  const { status } = req.body;

  if (!['accepted', 'rejected', 'cancelled', 'completed'].includes(status)) {
    throw new ApiError(400, 'Invalid exchange status.');
  }

  const { data: existing, error: fetchError } = await supabaseAdmin
    .from('exchange_requests')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (!existing) throw new ApiError(404, 'Exchange request not found.');

  const isRequester = existing.requester_id === userId;
  const isRecipient = existing.recipient_id === userId;
  if (!isRequester && !isRecipient) {
    throw new ApiError(403, 'You are not authorized to modify this exchange.');
  }

  if ((status === 'accepted' || status === 'rejected') && !isRecipient) {
    throw new ApiError(403, 'Only the recipient can accept or reject this request.');
  }
  if (status === 'cancelled' && !['pending', 'accepted'].includes(existing.status)) {
    throw new ApiError(400, 'Only pending or accepted exchanges can be cancelled.');
  }
  if (status === 'completed' && existing.status !== 'accepted') {
    throw new ApiError(400, 'Only accepted exchanges can be marked completed.');
  }

  const { data: updated, error: updateError } = await supabaseAdmin
    .from('exchange_requests')
    .update({
      status,
      responded_at:
        status === 'accepted' || status === 'rejected' ? new Date().toISOString() : existing.responded_at,
    })
    .eq('id', id)
    .select(EXCHANGE_SELECT)
    .single();

  if (updateError) throw updateError;

  const partnerId = isRequester ? existing.recipient_id : existing.requester_id;
  const statusLabels = {
    accepted: {
      title: 'Exchange Request Accepted!',
      body: `${req.user.name} accepted your skill exchange request. You can now message and schedule sessions.`,
      link: `/messages/${id}`,
    },
    rejected: {
      title: 'Exchange Request Declined',
      body: `${req.user.name} declined the exchange request.`,
      link: '/requests',
    },
    cancelled: {
      title: 'Exchange Cancelled',
      body: `${req.user.name} cancelled the exchange.`,
      link: '/requests',
    },
    completed: {
      title: 'Skill Exchange Completed!',
      body: `${req.user.name} marked your exchange as completed. Leave a review!`,
      link: '/reviews',
    },
  };

  const info = statusLabels[status];
  if (info) {
    await createNotification({
      userId: partnerId,
      type: `exchange_${status}`,
      title: info.title,
      body: info.body,
      link: info.link,
      metadata: { exchange_request_id: id },
    });
  }

  const io = getSocketIO();
  if (io) {
    io.to(`user:${partnerId}`).emit('exchange:updated', updated);
    io.to(`user:${userId}`).emit('exchange:updated', updated);
  }

  res.json({ exchange: updated });
}
