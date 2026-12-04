import { supabaseAdmin } from '../config/supabase.js';
import { ApiError } from '../middleware/errorHandler.js';
import { createNotification } from '../utils/notify.js';

export async function getUserReviews(req, res) {
  const { userId } = req.params;
  const { data, error } = await supabaseAdmin
    .from('reviews')
    .select(`
      id,
      rating,
      comment,
      created_at,
      exchange_request_id,
      session_id,
      reviewer:users!reviews_reviewer_id_fkey (id, name, avatar_url, college)
    `)
    .eq('reviewee_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  res.json({ reviews: data || [] });
}

export async function listMyReviews(req, res) {
  const userId = req.user.id;

  const [
    { data: received, error: recErr },
    { data: given, error: givErr },
    { data: eligibleExchanges, error: exErr },
    { data: completedSessions, error: sesErr },
  ] = await Promise.all([
    supabaseAdmin
      .from('reviews')
      .select(`
        id, rating, comment, created_at, exchange_request_id, session_id,
        reviewer:users!reviews_reviewer_id_fkey (id, name, avatar_url, college)
      `)
      .eq('reviewee_id', userId)
      .order('created_at', { ascending: false }),
    supabaseAdmin
      .from('reviews')
      .select(`
        id, rating, comment, created_at, exchange_request_id, session_id,
        reviewee:users!reviews_reviewee_id_fkey (id, name, avatar_url, college)
      `)
      .eq('reviewer_id', userId)
      .order('created_at', { ascending: false }),
    supabaseAdmin
      .from('exchange_requests')
      .select(`
        id, requester_id, recipient_id, status,
        requester:users!exchange_requests_requester_id_fkey (id, name, avatar_url, college),
        recipient:users!exchange_requests_recipient_id_fkey (id, name, avatar_url, college),
        offered_skill:skills!exchange_requests_offered_skill_id_fkey (id, name),
        requested_skill:skills!exchange_requests_requested_skill_id_fkey (id, name)
      `)
      .or(`requester_id.eq.${userId},recipient_id.eq.${userId}`)
      .in('status', ['accepted', 'completed']),
    supabaseAdmin
      .from('sessions')
      .select('id, exchange_request_id, status')
      .or(`host_id.eq.${userId},participant_id.eq.${userId}`)
      .eq('status', 'completed'),
  ]);

  if (recErr) throw recErr;
  if (givErr) throw givErr;
  if (exErr) throw exErr;
  if (sesErr) throw sesErr;

  const reviewedExchangeIds = new Set((given || []).map((r) => r.exchange_request_id).filter(Boolean));
  const completedSessionByExchange = new Map();
  for (const s of completedSessions || []) {
    completedSessionByExchange.set(s.exchange_request_id, s.id);
  }

  const pendingReviews = (eligibleExchanges || [])
    .filter((ex) => {
      const hasCompletedSession = completedSessionByExchange.has(ex.id);
      const isCompletedExchange = ex.status === 'completed';
      return (isCompletedExchange || hasCompletedSession) && !reviewedExchangeIds.has(ex.id);
    })
    .map((ex) => ({
      exchange_request_id: ex.id,
      session_id: completedSessionByExchange.get(ex.id) || null,
      partner: ex.requester_id === userId ? ex.recipient : ex.requester,
      offeredSkill: ex.offered_skill,
      requestedSkill: ex.requested_skill,
    }));

  const distribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: (received || []).filter((r) => r.rating === stars).length,
  }));

  res.json({
    received: received || [],
    given: given || [],
    pendingReviews,
    distribution,
  });
}

export async function createReview(req, res) {
  const reviewerId = req.user.id;
  const { reviewee_id, exchange_request_id, session_id = null, rating, comment = '' } = req.body;

  const numRating = Number(rating);
  if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
    throw new ApiError(400, 'Rating must be an integer between 1 and 5.');
  }
  if (!reviewee_id || reviewee_id === reviewerId) {
    throw new ApiError(400, 'Invalid reviewee.');
  }

  if (exchange_request_id) {
    const { data: exchange } = await supabaseAdmin
      .from('exchange_requests')
      .select('id, requester_id, recipient_id, status')
      .eq('id', exchange_request_id)
      .maybeSingle();

    if (!exchange) throw new ApiError(404, 'Exchange request not found.');
    const isParticipant =
      (exchange.requester_id === reviewerId && exchange.recipient_id === reviewee_id) ||
      (exchange.recipient_id === reviewerId && exchange.requester_id === reviewee_id);
    if (!isParticipant) {
      throw new ApiError(403, 'You can only review your exchange partner.');
    }
  }

  const { data: review, error } = await supabaseAdmin
    .from('reviews')
    .insert({
      reviewer_id: reviewerId,
      reviewee_id,
      exchange_request_id: exchange_request_id || null,
      session_id: session_id || null,
      rating: numRating,
      comment: comment.trim(),
    })
    .select(`
      *,
      reviewer:users!reviews_reviewer_id_fkey (id, name, avatar_url, college)
    `)
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new ApiError(409, 'You have already submitted a review for this exchange.');
    }
    throw error;
  }

  await createNotification({
    userId: reviewee_id,
    type: 'review_received',
    title: 'You Received a New Review',
    body: `${req.user.name} rated your exchange ${numRating}/5 stars.`,
    link: '/reviews',
    metadata: { review_id: review.id },
  });

  res.status(201).json({ review });
}
