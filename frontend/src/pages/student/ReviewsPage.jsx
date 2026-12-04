import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Avatar,
  Button,
  CircularProgress,
  Rating,
  Snackbar,
  TextField,
} from '@mui/material';
import { Star } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import AppShell from '../../components/AppShell';
import api from '../../services/api';

export default function ReviewsPage() {
  const [data, setData] = useState({
    received: [],
    given: [],
    pendingReviews: [],
    distribution: [],
  });
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/reviews/me');
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const submitReview = async (item) => {
    const draft = drafts[item.exchange_request_id] || { rating: 5, comment: '' };
    setSubmittingId(item.exchange_request_id);
    setError('');
    try {
      await api.post('/reviews', {
        reviewee_id: item.partner.id,
        exchange_request_id: item.exchange_request_id,
        session_id: item.session_id,
        rating: draft.rating || 5,
        comment: draft.comment || '',
      });
      setToast('Review submitted! Thank you for the feedback.');
      loadReviews();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingId('');
    }
  };

  return (
    <AppShell
      title="Reviews & Ratings"
      subtitle="Submit feedback for completed exchanges and review your peer ratings."
    >
      {loading ? (
        <div className="flex justify-center py-16">
          <CircularProgress />
        </div>
      ) : (
        <div className="space-y-6">
          {error && <Alert severity="error">{error}</Alert>}

          {/* Pending Reviews */}
          {data.pendingReviews.length > 0 && (
            <div className="glass-card p-6 space-y-4 border-blue-200 dark:border-blue-900/50">
              <h2 className="font-bold text-slate-900 dark:text-white">
                Pending Reviews ({data.pendingReviews.length})
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                {data.pendingReviews.map((item) => {
                  const draft = drafts[item.exchange_request_id] || { rating: 5, comment: '' };
                  return (
                    <div
                      key={item.exchange_request_id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <Avatar src={item.partner?.avatar_url || undefined} sx={{ bgcolor: '#4F46E5' }}>
                            {item.partner?.name?.charAt(0)?.toUpperCase()}
                          </Avatar>
                          <div>
                            <p className="font-semibold text-sm">{item.partner?.name}</p>
                            <p className="text-xs text-slate-500">
                              {item.offeredSkill?.name || 'Skill'} ↔ {item.requestedSkill?.name || 'Skill'}
                            </p>
                          </div>
                        </div>
                        <Rating
                          value={draft.rating}
                          onChange={(_e, val) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [item.exchange_request_id]: { ...draft, rating: val || 5 },
                            }))
                          }
                        />
                      </div>

                      <TextField
                        size="small"
                        fullWidth
                        multiline
                        rows={2}
                        placeholder="Share how your learning session went..."
                        value={draft.comment}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [item.exchange_request_id]: { ...draft, comment: e.target.value },
                          }))
                        }
                      />

                      <Button
                        size="small"
                        variant="contained"
                        disabled={submittingId === item.exchange_request_id}
                        onClick={() => submitReview(item)}
                        sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
                      >
                        {submittingId === item.exchange_request_id ? 'Submitting...' : 'Submit Review'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Rating Distribution + Received */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="glass-card p-6 lg:col-span-5">
              <h2 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-current" />
                Rating Breakdown
              </h2>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.distribution} layout="vertical">
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="stars" tickFormatter={(v) => `${v} ★`} width={45} />
                    <Tooltip />
                    <Bar dataKey="count" name="Reviews" fill="#7C3AED" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-6 lg:col-span-7 space-y-4">
              <h2 className="font-bold text-slate-900 dark:text-white">
                Reviews Received ({data.received.length})
              </h2>
              {data.received.length === 0 ? (
                <p className="text-sm text-slate-500">No peer reviews received yet.</p>
              ) : (
                <div className="space-y-3">
                  {data.received.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm">{rev.reviewer?.name}</span>
                        <Rating value={rev.rating} readOnly size="small" />
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300">{rev.comment}</p>
                      <p className="text-[11px] text-slate-400">
                        {new Date(rev.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="glass-card p-6 space-y-4">
            <h2 className="font-bold text-slate-900 dark:text-white">
              Reviews You Have Given ({data.given.length})
            </h2>
            {data.given.length === 0 ? (
              <p className="text-sm text-slate-500">You haven&apos;t submitted any reviews yet.</p>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {data.given.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">To {rev.reviewee?.name}</span>
                      <Rating value={rev.rating} readOnly size="small" />
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3500}
        onClose={() => setToast('')}
        message={toast}
      />
    </AppShell>
  );
}
