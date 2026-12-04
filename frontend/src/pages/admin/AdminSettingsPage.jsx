import { useState } from 'react';
import { Alert, Button, Snackbar, TextField } from '@mui/material';
import { KeyRound, Moon, Save, ShieldCheck, Sun } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { supabase } from '../../lib/supabase';
import api from '../../services/api';

export default function AdminSettingsPage() {
  const { user, refreshProfile } = useAuth();
  const { mode, toggleTheme } = useAppTheme();

  const [name, setName] = useState(user?.name || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Admin name cannot be empty.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.put('/users/me', { name });
      await refreshProfile();
      setToast('Administrator profile updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    try {
      const { error: pwErr } = await supabase.auth.updateUser({ password: newPassword });
      if (pwErr) throw new Error(pwErr.message);
      setNewPassword('');
      setConfirmPassword('');
      setToast('Admin password updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AppShell
      title="Admin Settings"
      subtitle="Manage administrator profile, password security, and console appearance."
    >
      <div className="max-w-3xl space-y-6">
        {error && <Alert severity="error">{error}</Alert>}

        <div className="glass-card p-6 flex items-start gap-3 border-purple-200 dark:border-purple-900/50">
          <ShieldCheck className="w-6 h-6 text-purple-600 shrink-0 mt-0.5" />
          <div className="text-sm space-y-1">
            <h2 className="font-bold text-slate-900 dark:text-white">
              Admin Provisioning Security Policy
            </h2>
            <p className="text-slate-600 dark:text-slate-300">
              Public registration always assigns the <code>student</code> role via Supabase Auth
              triggers and Express route validation. New administrators can only be provisioned
              server-side using the <code>npm run create-admin</code> CLI with the Supabase Service
              Role Key.
            </p>
          </div>
        </div>

        <div className="glass-card p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {mode === 'dark' ? (
              <Moon className="w-5 h-5 text-purple-500" />
            ) : (
              <Sun className="w-5 h-5 text-amber-500" />
            )}
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">Console Theme</h3>
              <p className="text-xs text-slate-500">Current: {mode === 'dark' ? 'Dark' : 'Light'}</p>
            </div>
          </div>
          <Button variant="outlined" onClick={toggleTheme}>
            Toggle Theme
          </Button>
        </div>

        <form onSubmit={handleSaveProfile} className="glass-card p-6 space-y-4">
          <h3 className="font-bold text-slate-900 dark:text-white">Administrator Profile</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField
              label="Display Name"
              fullWidth
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <TextField label="Admin Email" fullWidth disabled value={user?.email || ''} />
          </div>
          <Button
            type="submit"
            variant="contained"
            disabled={saving}
            startIcon={<Save className="w-4 h-4" />}
            sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
          >
            Save Admin Profile
          </Button>
        </form>

        <form onSubmit={handlePasswordChange} className="glass-card p-6 space-y-4">
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-blue-600" />
            Update Password
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField
              label="New Password"
              type="password"
              fullWidth
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <TextField
              label="Confirm Password"
              type="password"
              fullWidth
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <Button type="submit" variant="outlined">
            Change Admin Password
          </Button>
        </form>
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
