import { useState } from 'react';
import {
  Alert,
  Button,
  FormControlLabel,
  Snackbar,
  Switch,
  TextField,
} from '@mui/material';
import { KeyRound, Moon, Save, Sun } from 'lucide-react';
import AppShell from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { supabase } from '../../lib/supabase';
import api from '../../services/api';

export default function SettingsPage() {
  const { user, refreshProfile } = useAuth();
  const { mode, toggleTheme } = useAppTheme();

  const [prefs, setPrefs] = useState({
    emailNotifications: user?.preferences?.emailNotifications ?? true,
    sessionReminders: user?.preferences?.sessionReminders ?? true,
    matchAlerts: user?.preferences?.matchAlerts ?? true,
  });

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const handleSavePrefs = async () => {
    setSavingPrefs(true);
    setError('');
    try {
      await api.put('/auth/preferences', prefs);
      await refreshProfile();
      setToast('Notification preferences saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      const { error: pwErr } = await supabase.auth.updateUser({ password: newPassword });
      if (pwErr) throw new Error(pwErr.message);
      setNewPassword('');
      setConfirmPassword('');
      setToast('Password updated securely.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AppShell
      title="Account Settings"
      subtitle="Manage appearance, notification preferences, and account security."
    >
      <div className="max-w-3xl space-y-6">
        {error && <Alert severity="error">{error}</Alert>}

        {/* Theme */}
        <div className="glass-card p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {mode === 'dark' ? (
              <Moon className="w-5 h-5 text-purple-500" />
            ) : (
              <Sun className="w-5 h-5 text-amber-500" />
            )}
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">Appearance</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Currently using {mode === 'dark' ? 'Dark' : 'Light'} mode.
              </p>
            </div>
          </div>
          <Button variant="outlined" onClick={toggleTheme}>
            Switch to {mode === 'dark' ? 'Light' : 'Dark'} Mode
          </Button>
        </div>

        {/* Notification Preferences */}
        <div className="glass-card p-6 space-y-4">
          <h2 className="font-bold text-slate-900 dark:text-white">Notification Preferences</h2>
          <div className="flex flex-col gap-1">
            <FormControlLabel
              control={
                <Switch
                  checked={prefs.matchAlerts}
                  onChange={(e) => setPrefs({ ...prefs, matchAlerts: e.target.checked })}
                />
              }
              label="Skill match & exchange request alerts"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={prefs.sessionReminders}
                  onChange={(e) => setPrefs({ ...prefs, sessionReminders: e.target.checked })}
                />
              }
              label="Learning session scheduling & completion reminders"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={prefs.emailNotifications}
                  onChange={(e) => setPrefs({ ...prefs, emailNotifications: e.target.checked })}
                />
              }
              label="Digest notifications for unread messages"
            />
          </div>
          <Button
            variant="contained"
            size="small"
            onClick={handleSavePrefs}
            disabled={savingPrefs}
            startIcon={<Save className="w-4 h-4" />}
            sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
          >
            {savingPrefs ? 'Saving...' : 'Save Preferences'}
          </Button>
        </div>

        {/* Password Change */}
        <form onSubmit={handlePasswordChange} className="glass-card p-6 space-y-4">
          <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-blue-600" />
            Change Password
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField
              label="New Password"
              type="password"
              fullWidth
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <TextField
              label="Confirm New Password"
              type="password"
              fullWidth
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <Button type="submit" variant="outlined" disabled={savingPassword}>
            {savingPassword ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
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
