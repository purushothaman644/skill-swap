import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import api from '../services/api';

const REPORT_REASONS = [
  'Inappropriate behavior or harassment',
  'Spam or misleading profile',
  'Repeated session no-shows',
  'Academic dishonesty or solicitation',
  'Other safety concern',
];

export default function ReportUserModal({ open, onClose, targetUser, onReported }) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!targetUser) return;
    setSubmitting(true);
    setError('');
    try {
      await api.post('/reports', {
        reported_user_id: targetUser.id,
        reason,
        details,
      });
      setDetails('');
      onReported?.();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle>Report {targetUser?.name}</DialogTitle>
        <DialogContent className="space-y-4 pt-2">
          {error && <Alert severity="error">{error}</Alert>}
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Reports are reviewed confidentially by SkillSwap administrators.
          </p>
          <FormControl fullWidth size="small" margin="dense">
            <InputLabel>Reason</InputLabel>
            <Select label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>
              {REPORT_REASONS.map((r) => (
                <MenuItem key={r} value={r}>
                  {r}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Additional Details"
            multiline
            rows={3}
            fullWidth
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Describe what happened..."
          />
        </DialogContent>
        <DialogActions className="px-6 pb-4">
          <Button onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" color="error" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Report'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
