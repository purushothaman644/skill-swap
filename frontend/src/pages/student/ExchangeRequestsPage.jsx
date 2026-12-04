import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Button,
  Chip,
  CircularProgress,
  Snackbar,
  Tab,
  Tabs,
} from '@mui/material';
import { Calendar, Check, CheckCircle2, MessageSquare, X } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';

const STATUS_COLOR = {
  pending: 'warning',
  accepted: 'success',
  completed: 'info',
  rejected: 'error',
  cancelled: 'default',
};

export default function ExchangeRequestsPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [tab, setTab] = useState('incoming');
  const [data, setData] = useState({ exchanges: [], incoming: [], outgoing: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const fetchExchanges = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/exchanges');
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExchanges();
  }, [fetchExchanges]);

  useEffect(() => {
    if (!socket) return;
    const handler = () => fetchExchanges();
    socket.on('exchange:updated', handler);
    return () => socket.off('exchange:updated', handler);
  }, [socket, fetchExchanges]);

  const handleStatusChange = async (id, status) => {
    setError('');
    try {
      await api.patch(`/exchanges/${id}/status`, { status });
      setToast(`Request ${status}.`);
      fetchExchanges();
    } catch (err) {
      setError(err.message);
    }
  };

  const listForTab =
    tab === 'incoming'
      ? data.incoming.filter((e) => e.status === 'pending')
      : tab === 'outgoing'
      ? data.outgoing.filter((e) => e.status === 'pending')
      : tab === 'active'
      ? data.exchanges.filter((e) => e.status === 'accepted')
      : data.exchanges.filter((e) => ['completed', 'rejected', 'cancelled'].includes(e.status));

  return (
    <AppShell
      title="Exchange Requests"
      subtitle="Review incoming swap invitations, track sent requests, and manage active exchanges."
      actions={
        <Button component={Link} to="/matching" variant="outlined" size="small">
          Find New Partners
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="glass-card px-4 pt-2">
          <Tabs value={tab} onChange={(_e, v) => setTab(v)} variant="scrollable" scrollButtons="auto">
            <Tab
              value="incoming"
              label={`Incoming (${data.incoming.filter((e) => e.status === 'pending').length})`}
            />
            <Tab
              value="outgoing"
              label={`Sent (${data.outgoing.filter((e) => e.status === 'pending').length})`}
            />
            <Tab
              value="active"
              label={`Accepted (${data.exchanges.filter((e) => e.status === 'accepted').length})`}
            />
            <Tab value="history" label="History" />
          </Tabs>
        </div>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <div className="flex justify-center py-16">
            <CircularProgress />
          </div>
        ) : listForTab.length === 0 ? (
          <div className="glass-card p-10 text-center text-slate-500 dark:text-slate-400">
            No exchange requests in this view.
          </div>
        ) : (
          <div className="space-y-4">
            {listForTab.map((ex) => {
              const isIncoming = ex.recipient_id === user?.id;
              const partner = isIncoming ? ex.requester : ex.recipient;
              return (
                <div
                  key={ex.id}
                  className="glass-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <Avatar
                      src={partner?.avatar_url || undefined}
                      sx={{ width: 48, height: 48, bgcolor: '#4F46E5', fontWeight: 700 }}
                    >
                      {partner?.name?.charAt(0)?.toUpperCase()}
                    </Avatar>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/students/${partner?.id}`}
                          className="font-bold text-slate-900 dark:text-white hover:text-blue-600"
                        >
                          {partner?.name}
                        </Link>
                        <Chip
                          label={ex.status}
                          color={STATUS_COLOR[ex.status] || 'default'}
                          size="small"
                        />
                        {ex.compatibility_score > 0 && (
                          <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                            {ex.compatibility_score}% Match
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {isIncoming ? 'Offers to teach:' : 'You offered:'}{' '}
                        <strong>{ex.offered_skill?.name || 'Flexible'}</strong> •{' '}
                        {isIncoming ? 'Wants to learn:' : 'You requested:'}{' '}
                        <strong>{ex.requested_skill?.name || 'Flexible'}</strong>
                      </p>

                      {ex.message && (
                        <p className="text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-lg mt-2">
                          &ldquo;{ex.message}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {ex.status === 'pending' && isIncoming && (
                      <>
                        <Button
                          variant="contained"
                          color="success"
                          size="small"
                          startIcon={<Check className="w-4 h-4" />}
                          onClick={() => handleStatusChange(ex.id, 'accepted')}
                        >
                          Accept
                        </Button>
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          startIcon={<X className="w-4 h-4" />}
                          onClick={() => handleStatusChange(ex.id, 'rejected')}
                        >
                          Reject
                        </Button>
                      </>
                    )}

                    {ex.status === 'pending' && !isIncoming && (
                      <Button
                        variant="outlined"
                        color="inherit"
                        size="small"
                        onClick={() => handleStatusChange(ex.id, 'cancelled')}
                      >
                        Cancel Request
                      </Button>
                    )}

                    {ex.status === 'accepted' && (
                      <>
                        <Button
                          component={Link}
                          to={`/messages/${ex.id}`}
                          variant="contained"
                          size="small"
                          startIcon={<MessageSquare className="w-4 h-4" />}
                          sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
                        >
                          Message
                        </Button>
                        <Button
                          component={Link}
                          to={`/sessions?exchangeId=${ex.id}`}
                          variant="outlined"
                          size="small"
                          startIcon={<Calendar className="w-4 h-4" />}
                        >
                          Schedule
                        </Button>
                        <Button
                          variant="outlined"
                          color="success"
                          size="small"
                          startIcon={<CheckCircle2 className="w-4 h-4" />}
                          onClick={() => handleStatusChange(ex.id, 'completed')}
                        >
                          Complete
                        </Button>
                      </>
                    )}

                    {ex.status === 'completed' && (
                      <Button component={Link} to="/reviews" variant="outlined" size="small">
                        Review Partner
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3000}
        onClose={() => setToast('')}
        message={toast}
      />
    </AppShell>
  );
}
