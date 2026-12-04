import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  TextField,
} from '@mui/material';
import { Search } from 'lucide-react';
import AppShell from '../../components/AppShell';
import api from '../../services/api';

const STATUS_COLORS = {
  pending: 'warning',
  accepted: 'success',
  completed: 'info',
  rejected: 'error',
  cancelled: 'default',
};

export default function ManageRequestsPage() {
  const [exchanges, setExchanges] = useState([]);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadExchanges = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/exchanges', { params: { status, search } });
      setExchanges(data.exchanges || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => {
    const t = setTimeout(loadExchanges, 200);
    return () => clearTimeout(t);
  }, [loadExchanges]);

  const handleStatusChange = async (id, nextStatus) => {
    try {
      await api.patch(`/admin/exchanges/${id}/status`, { status: nextStatus });
      setToast(`Exchange status updated to ${nextStatus}.`);
      loadExchanges();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AppShell
      title="Manage Exchange Requests"
      subtitle="Monitor all student skill exchange requests across the platform."
    >
      <div className="space-y-6">
        <div className="glass-card p-4 flex flex-col sm:flex-row gap-3">
          <TextField
            size="small"
            fullWidth
            placeholder="Search by student or skill name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search className="w-4 h-4 text-slate-400" />
                </InputAdornment>
              ),
            }}
          />
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>Status</InputLabel>
            <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <MenuItem value="all">All Statuses</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="accepted">Accepted</MenuItem>
              <MenuItem value="completed">Completed</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
              <MenuItem value="cancelled">Cancelled</MenuItem>
            </Select>
          </FormControl>
        </div>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <div className="flex justify-center py-16">
            <CircularProgress />
          </div>
        ) : exchanges.length === 0 ? (
          <div className="glass-card p-10 text-center text-slate-500">
            No exchange requests matched your filters.
          </div>
        ) : (
          <div className="glass-card overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Requester</th>
                  <th className="py-3 px-4">Recipient</th>
                  <th className="py-3 px-4">Skills Swapped</th>
                  <th className="py-3 px-4">Match</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {exchanges.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold">{ex.requester?.name}</p>
                      <p className="text-xs text-slate-500">{ex.requester?.email}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold">{ex.recipient?.name}</p>
                      <p className="text-xs text-slate-500">{ex.recipient?.email}</p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {ex.offered_skill?.name || 'Flexible'} ↔{' '}
                      {ex.requested_skill?.name || 'Flexible'}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      {ex.compatibility_score}%
                    </td>
                    <td className="py-3 px-4">
                      <Chip
                        size="small"
                        label={ex.status}
                        color={STATUS_COLORS[ex.status] || 'default'}
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {ex.status !== 'cancelled' && (
                        <Button
                          size="small"
                          color="error"
                          onClick={() => handleStatusChange(ex.id, 'cancelled')}
                        >
                          Force Cancel
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3500}
        onClose={() => setToast('')}
        message={toast}
      />
    </AppShell>
  );
}
