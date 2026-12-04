import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Avatar,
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
import { Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import AppShell from '../../components/AppShell';
import api from '../../services/api';

export default function ManageStudentsPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', {
        params: { search, status, role: 'student' },
      });
      setUsers(data.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    const t = setTimeout(loadStudents, 200);
    return () => clearTimeout(t);
  }, [loadStudents]);

  const handleToggleStatus = async (student) => {
    setError('');
    try {
      await api.patch(`/admin/users/${student.id}/status`, {
        is_active: !student.is_active,
      });
      setToast(
        `${student.name} has been ${student.is_active ? 'suspended' : 'activated'}.`
      );
      loadStudents();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AppShell
      title="Manage Students"
      subtitle="Search student accounts, inspect skill activity, and suspend or activate access."
    >
      <div className="space-y-6">
        <div className="glass-card p-4 flex flex-col sm:flex-row gap-3">
          <TextField
            size="small"
            fullWidth
            placeholder="Search by student name, email, college, or department..."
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
            <InputLabel>Account Status</InputLabel>
            <Select
              label="Account Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <MenuItem value="all">All Students</MenuItem>
              <MenuItem value="active">Active Only</MenuItem>
              <MenuItem value="suspended">Suspended Only</MenuItem>
            </Select>
          </FormControl>
        </div>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <div className="flex justify-center py-16">
            <CircularProgress />
          </div>
        ) : users.length === 0 ? (
          <div className="glass-card p-10 text-center text-slate-500">No students found.</div>
        ) : (
          <div className="glass-card overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">College / Dept</th>
                  <th className="py-3.5 px-4">Skills</th>
                  <th className="py-3.5 px-4">Rating</th>
                  <th className="py-3.5 px-4">Reports</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={u.avatar_url || undefined}
                          sx={{ width: 36, height: 36, bgcolor: '#4F46E5' }}
                        >
                          {u.name?.charAt(0)?.toUpperCase()}
                        </Avatar>
                        <div>
                          <Link
                            to={`/students/${u.id}`}
                            className="font-semibold text-slate-900 dark:text-white hover:text-blue-600"
                          >
                            {u.name}
                          </Link>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                      <p>{u.college || '—'}</p>
                      <p className="text-slate-400">{u.department || ''}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span className="text-blue-600 font-semibold">
                        {u.teachSkills?.length || 0} teach
                      </span>{' '}
                      •{' '}
                      <span className="text-purple-600 font-semibold">
                        {u.learnSkills?.length || 0} learn
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      ★ {Number(u.avg_rating || 0).toFixed(1)} ({u.review_count || 0})
                    </td>
                    <td className="py-3.5 px-4">
                      <Chip
                        size="small"
                        label={u.reportCount || 0}
                        color={u.reportCount > 0 ? 'warning' : 'default'}
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <Chip
                        size="small"
                        label={u.is_active ? 'Active' : 'Suspended'}
                        color={u.is_active ? 'success' : 'error'}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Button
                        size="small"
                        variant="outlined"
                        color={u.is_active ? 'error' : 'success'}
                        startIcon={
                          u.is_active ? (
                            <ShieldAlert className="w-3.5 h-3.5" />
                          ) : (
                            <ShieldCheck className="w-3.5 h-3.5" />
                          )
                        }
                        onClick={() => handleToggleStatus(u)}
                      >
                        {u.is_active ? 'Suspend' : 'Activate'}
                      </Button>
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
