import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  Tab,
  Tabs,
  TextField,
} from '@mui/material';
import { Calendar, CheckCircle2, Clock, ExternalLink, MapPin, Plus, Video, X } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const STATUS_COLOR = {
  scheduled: 'primary',
  completed: 'success',
  cancelled: 'default',
};

export default function SessionsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [sessions, setSessions] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [skills, setSkills] = useState([]);
  const [tab, setTab] = useState('scheduled');
  const [modalOpen, setModalOpen] = useState(Boolean(searchParams.get('exchangeId')));

  const [form, setForm] = useState({
    exchange_request_id: searchParams.get('exchangeId') || '',
    skill_id: '',
    title: '',
    description: '',
    scheduled_at: '',
    duration_minutes: 60,
    location: 'Online',
    meeting_link: 'https://meet.jit.si/skillswap-session',
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sesRes, exRes, skRes] = await Promise.all([
        api.get('/sessions'),
        api.get('/exchanges'),
        api.get('/skills'),
      ]);
      setSessions(sesRes.data.sessions || []);
      const accepted = (exRes.data.exchanges || []).filter((e) =>
        ['accepted', 'completed'].includes(e.status)
      );
      setExchanges(accepted);
      setSkills(skRes.data.skills || []);
      if (!form.exchange_request_id && accepted.length > 0) {
        setForm((prev) => ({ ...prev, exchange_request_id: accepted[0].id }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSchedule = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.exchange_request_id || !form.title.trim() || !form.scheduled_at) {
      setError('Exchange partner, title, and date/time are required.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/sessions', {
        ...form,
        scheduled_at: new Date(form.scheduled_at).toISOString(),
      });
      setModalOpen(false);
      setForm((prev) => ({ ...prev, title: '', description: '' }));
      setToast('Learning session scheduled!');
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await api.patch(`/sessions/${id}`, { status });
      setToast(`Session marked as ${status}.`);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const filtered = sessions.filter((s) => (tab === 'all' ? true : s.status === tab));

  return (
    <AppShell
      title="Learning Sessions"
      subtitle="Schedule 1-on-1 skill swap sessions and track completed sessions."
      actions={
        <Button
          variant="contained"
          size="small"
          startIcon={<Plus className="w-4 h-4" />}
          onClick={() => setModalOpen(true)}
          disabled={exchanges.length === 0}
          sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
        >
          Schedule Session
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="glass-card px-4 pt-2">
          <Tabs value={tab} onChange={(_e, v) => setTab(v)}>
            <Tab
              value="scheduled"
              label={`Upcoming (${sessions.filter((s) => s.status === 'scheduled').length})`}
            />
            <Tab
              value="completed"
              label={`Completed (${sessions.filter((s) => s.status === 'completed').length})`}
            />
            <Tab
              value="cancelled"
              label={`Cancelled (${sessions.filter((s) => s.status === 'cancelled').length})`}
            />
            <Tab value="all" label={`All (${sessions.length})`} />
          </Tabs>
        </div>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <div className="flex justify-center py-16">
            <CircularProgress />
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass-card p-10 text-center space-y-2 text-slate-500 dark:text-slate-400">
            <Calendar className="w-8 h-8 mx-auto text-blue-600" />
            <p>No {tab === 'all' ? '' : tab} sessions found.</p>
            {exchanges.length === 0 && (
              <p className="text-xs">
                Accept an exchange request first to schedule a learning session.
              </p>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {filtered.map((ses) => {
              const partner = ses.host_id === user?.id ? ses.participant : ses.host;
              return (
                <div key={ses.id} className="glass-card p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">{ses.title}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        With <strong>{partner?.name}</strong>
                        {ses.skill?.name ? ` • Skill: ${ses.skill.name}` : ''}
                      </p>
                    </div>
                    <Chip
                      label={ses.status}
                      color={STATUS_COLOR[ses.status] || 'default'}
                      size="small"
                    />
                  </div>

                  {ses.description && (
                    <p className="text-sm text-slate-600 dark:text-slate-300">{ses.description}</p>
                  )}

                  <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(ses.scheduled_at).toLocaleString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {ses.duration_minutes} mins
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {ses.location}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
                    {ses.meeting_link && ses.status === 'scheduled' && (
                      <Button
                        href={ses.meeting_link}
                        target="_blank"
                        rel="noreferrer"
                        size="small"
                        variant="outlined"
                        startIcon={<Video className="w-3.5 h-3.5" />}
                        endIcon={<ExternalLink className="w-3 h-3" />}
                      >
                        Join Link
                      </Button>
                    )}

                    {ses.status === 'scheduled' && (
                      <>
                        <Button
                          size="small"
                          variant="contained"
                          color="success"
                          startIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                          onClick={() => handleStatusUpdate(ses.id, 'completed')}
                        >
                          Mark Completed
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="inherit"
                          startIcon={<X className="w-3.5 h-3.5" />}
                          onClick={() => handleStatusUpdate(ses.id, 'cancelled')}
                        >
                          Cancel
                        </Button>
                      </>
                    )}

                    {ses.status === 'completed' && (
                      <Button component={Link} to="/reviews" size="small" variant="outlined">
                        Submit Review
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Schedule Modal */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={handleSchedule}>
          <DialogTitle>Schedule Learning Session</DialogTitle>
          <DialogContent className="space-y-4 pt-2">
            <FormControl fullWidth size="small" margin="dense" required>
              <InputLabel>Exchange Partner</InputLabel>
              <Select
                label="Exchange Partner"
                value={form.exchange_request_id}
                onChange={(e) => setForm({ ...form, exchange_request_id: e.target.value })}
              >
                {exchanges.map((ex) => {
                  const partner = ex.requester_id === user?.id ? ex.recipient : ex.requester;
                  return (
                    <MenuItem key={ex.id} value={ex.id}>
                      {partner?.name} ({ex.offered_skill?.name || 'Skill'} ↔{' '}
                      {ex.requested_skill?.name || 'Skill'})
                    </MenuItem>
                  );
                })}
              </Select>
            </FormControl>

            <TextField
              label="Session Title"
              required
              fullWidth
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Python Functions + Figma Auto-Layout Swap"
            />

            <FormControl fullWidth size="small">
              <InputLabel>Primary Skill Focus</InputLabel>
              <Select
                label="Primary Skill Focus"
                value={form.skill_id}
                onChange={(e) => setForm({ ...form, skill_id: e.target.value })}
              >
                <MenuItem value="">Auto from exchange</MenuItem>
                {skills.map((sk) => (
                  <MenuItem key={sk.id} value={sk.id}>
                    {sk.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <div className="grid sm:grid-cols-2 gap-3">
              <TextField
                label="Date & Time"
                type="datetime-local"
                required
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={form.scheduled_at}
                onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
              />
              <TextField
                label="Duration (minutes)"
                type="number"
                fullWidth
                inputProps={{ min: 15, max: 240 }}
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <TextField
                label="Location"
                fullWidth
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
              <TextField
                label="Meeting Link"
                fullWidth
                value={form.meeting_link}
                onChange={(e) => setForm({ ...form, meeting_link: e.target.value })}
              />
            </div>

            <TextField
              label="Agenda / Notes"
              multiline
              rows={2}
              fullWidth
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </DialogContent>
          <DialogActions className="px-6 pb-4">
            <Button onClick={() => setModalOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={submitting}
              sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
            >
              {submitting ? 'Scheduling...' : 'Confirm Session'}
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
