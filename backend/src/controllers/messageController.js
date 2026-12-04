import { supabaseAdmin } from '../config/supabase.js';
import { ApiError } from '../middleware/errorHandler.js';
import { createNotification, getSocketIO } from '../utils/notify.js';

export async function listConversations(req, res) {
  const userId = req.user.id;

  const { data: exchanges, error } = await supabaseAdmin
    .from('exchange_requests')
    .select(`
      id,
      requester_id,
      recipient_id,
      status,
      compatibility_score,
      updated_at,
      requester:users!exchange_requests_requester_id_fkey (id, name, avatar_url, college),
      recipient:users!exchange_requests_recipient_id_fkey (id, name, avatar_url, college),
      offered_skill:skills!exchange_requests_offered_skill_id_fkey (id, name),
      requested_skill:skills!exchange_requests_requested_skill_id_fkey (id, name)
    `)
    .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`)
    .in('status', ['accepted', 'completed'])
    .order('updated_at', { ascending: false });

  if (error) throw error;

  const exchangeIds = (exchanges || []).map((e) => e.id);
  let messages = [];
  if (exchangeIds.length > 0) {
    const { data: msgRows, error: msgErr } = await supabaseAdmin
      .from('messages')
      .select('*')
      .in('exchange_request_id', exchangeIds)
      .order('created_at', { ascending: false });
    if (msgErr) throw msgErr;
    messages = msgRows || [];
  }

  const lastMsgMap = new Map();
  const unreadMap = new Map();
  for (const msg of messages) {
    if (!lastMsgMap.has(msg.exchange_request_id)) {
      lastMsgMap.set(msg.exchange_request_id, msg);
    }
    if (msg.receiver_id === userId && !msg.is_read) {
      unreadMap.set(msg.exchange_request_id, (unreadMap.get(msg.exchange_request_id) || 0) + 1);
    }
  }

  const conversations = (exchanges || []).map((ex) => {
    const partner = ex.requester_id === userId ? ex.recipient : ex.requester;
    return {
      exchangeId: ex.id,
      status: ex.status,
      compatibilityScore: ex.compatibility_score,
      offeredSkill: ex.offered_skill,
      requestedSkill: ex.requested_skill,
      partner,
      lastMessage: lastMsgMap.get(ex.id) || null,
      unreadCount: unreadMap.get(ex.id) || 0,
    };
  });

  conversations.sort((a, b) => {
    const tA = new Date(a.lastMessage?.created_at || 0).getTime();
    const tB = new Date(b.lastMessage?.created_at || 0).getTime();
    return tB - tA;
  });

  res.json({ conversations });
}

export async function getMessages(req, res) {
  const userId = req.user.id;
  const { exchangeRequestId } = req.params;

  const { data: exchange, error: exError } = await supabaseAdmin
    .from('exchange_requests')
    .select('id, requester_id, recipient_id, status')
    .eq('id', exchangeRequestId)
    .maybeSingle();

  if (exError) throw exError;
  if (!exchange) throw new ApiError(404, 'Conversation not found.');
  if (exchange.requester_id !== userId && exchange.recipient_id !== userId) {
    throw new ApiError(403, 'Access denied to this conversation.');
  }

  const { data: messages, error } = await supabaseAdmin
    .from('messages')
    .select('*')
    .eq('exchange_request_id', exchangeRequestId)
    .order('created_at', { ascending: true });

  if (error) throw error;

  await supabaseAdmin
    .from('messages')
    .update({ is_read: true })
    .eq('exchange_request_id', exchangeRequestId)
    .eq('receiver_id', userId)
    .eq('is_read', false);

  res.json({ messages: messages || [] });
}

export async function sendMessage(req, res) {
  const userId = req.user.id;
  const { exchangeRequestId } = req.params;
  const { content } = req.body;

  if (!content || !content.trim()) {
    throw new ApiError(400, 'Message content cannot be empty.');
  }

  const { data: exchange, error: exError } = await supabaseAdmin
    .from('exchange_requests')
    .select('id, requester_id, recipient_id, status')
    .eq('id', exchangeRequestId)
    .maybeSingle();

  if (exError) throw exError;
  if (!exchange) throw new ApiError(404, 'Exchange not found.');
  if (exchange.requester_id !== userId && exchange.recipient_id !== userId) {
    throw new ApiError(403, 'Access denied to this conversation.');
  }
  if (!['accepted', 'completed'].includes(exchange.status)) {
    throw new ApiError(400, 'Messages are enabled only for accepted exchanges.');
  }

  const receiverId =
    exchange.requester_id === userId ? exchange.recipient_id : exchange.requester_id;

  const { data: message, error } = await supabaseAdmin
    .from('messages')
    .insert({
      exchange_request_id: exchangeRequestId,
      sender_id: userId,
      receiver_id: receiverId,
      content: content.trim(),
    })
    .select('*')
    .single();

  if (error) throw error;

  const io = getSocketIO();
  if (io) {
    io.to(`exchange:${exchangeRequestId}`).emit('message:new', message);
    io.to(`user:${receiverId}`).emit('message:new', message);
  }

  await createNotification({
    userId: receiverId,
    type: 'message',
    title: `New message from ${req.user.name}`,
    body: content.trim().slice(0, 90),
    link: `/messages/${exchangeRequestId}`,
    metadata: { exchange_request_id: exchangeRequestId, message_id: message.id },
  });

  res.status(201).json({ message });
}
