import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  Switch,
  TextField,
} from '@mui/material';
import AppShell from '../../components/AppShell';
import api from '../../services/api';

const STATUS_COLOR = {
  open: 'error',
  reviewing: 'warning',
  resolved: 'success',
  dismissed: 'default',
};

export default function AdminReportsPage() {
  const [reports, setReports] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedReport, setSelectedReport] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    status: 'resolved',
    admin_notes: '',
    suspendReportedUser: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/reports', {
        params: { status: statusFilter },
      });
      setReports(data.reports || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const openModal = (report) => {
    setSelectedReport(report);
    setReviewForm({
      status: report.status === 'open' ? 'reviewing' : report.status,
      admin_notes: report.admin_notes || '',
      suspendReportedUser: false,
    });
  };

  const handleUpdateReport = async (e) => {
    e.preventDefault();
    if (!selectedReport) return;
    try {
      await api.patch(`/admin/reports/${selectedReport.id}`, reviewForm);
      setSelectedReport(null);
      setToast('Moderation report updated.');
      loadReports();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AppShell
      title="Reported Users & Moderation"
      subtitle="Review student safety reports, add moderation notes, and take account action."
    >
      <div className="space-y-6">
        <div className="glass-card p-4 flex items-center justify-between gap-3">
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Filter Status</InputLabel>
            <Select
              label="Filter Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="all">All Reports</MenuItem>
              <MenuItem value="open">Open</MenuItem>
              <MenuItem value="reviewing">Reviewing</MenuItem>
              <MenuItem value="resolved">Resolved</MenuItem>
              <MenuItem value="dismissed">Dismissed</MenuItem>
            </Select>
          </FormControl>
          <span className="text-xs text-slate-500">{reports.length} report(s)</span>
        </div>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <div className="flex justify-center py-16">
            <CircularProgress />
          </div>
        ) : reports.length === 0 ? (
          <div className="glass-card p-10 text-center text-slate-500">
            No moderation reports found.
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map((r) => (
              <div
                key={r.id}
                className="glass-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip
                      size="small"
                      label={r.status}
                      color={STATUS_COLOR[r.status] || 'default'}
                    />
                    <span className="font-bold text-slate-900 dark:text-white">{r.reason}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Reported User: <strong>{r.reported_user?.name}</strong> (
                    {r.reported_user?.email}) • Account:{' '}
                    <span className={r.reported_user?.is_active ? 'text-emerald-600' : 'text-rose-600'}>
                      {r.reported_user?.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Submitted by: {r.reporter?.name} ({r.reporter?.email})
                  </p>
                  {r.details && (
                    <p className="text-sm text-slate-600 dark:text-slate-300 pt-1">{r.details}</p>
                  )}
                  {r.admin_notes && (
                    <p className="text-xs text-indigo-600 dark:text-indigo-400">
                      Admin Notes: {r.admin_notes}
                    </p>
                  )}
                </div>

                <Button variant="outlined" size="small" onClick={() => openModal(r)}>
                  Review Report
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        fullWidth
        maxWidth="sm"
      >
        <form onSubmit={handleUpdateReport}>
          <DialogTitle>Review Report Against {selectedReport?.reported_user?.name}</DialogTitle>
          <DialogContent className="space-y-4 pt-2">
            <FormControl fullWidth size="small" margin="dense">
              <InputLabel>Status</InputLabel>
              <Select
                label="Status"
                value={reviewForm.status}
                onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value })}
              >
                <MenuItem value="open">Open</MenuItem>
                <MenuItem value="reviewing">Reviewing</MenuItem>
                <MenuItem value="resolved">Resolved</MenuItem>
                <MenuItem value="dismissed">Dismissed</MenuItem>
              </Select>
            </FormControl>

            <TextField
              label="Administrator Notes"
              multiline
              rows={3}
              fullWidth
              value={reviewForm.admin_notes}
              onChange={(e) => setReviewForm({ ...reviewForm, admin_notes: e.target.value })}
            />

            <FormControlLabel
              control={
                <Switch
                  color="error"
                  checked={reviewForm.suspendReportedUser}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, suspendReportedUser: e.target.checked })
                  }
                />
              }
              label="Suspend reported student's account"
            />
          </DialogContent>
          <DialogActions className="px-6 pb-4">
            <Button onClick={() => setSelectedReport(null)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Save Decision
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3500}
        onClose={() => setToast('')}
        message={toast}
      />
    </AppShell>
  );
}
