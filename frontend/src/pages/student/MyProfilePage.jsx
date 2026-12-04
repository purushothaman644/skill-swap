import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Avatar, Button, Snackbar, TextField } from '@mui/material';
import { ExternalLink, Save, Upload } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SkillBadge from '../../components/SkillBadge';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function MyProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    college: user?.college || '',
    department: user?.department || '',
    bio: user?.bio || '',
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) {
      setError('Name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await api.put('/users/me', form);
      await refreshProfile();
      setToast('Profile updated successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      await api.post('/users/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await refreshProfile();
      setToast('Profile image uploaded to Supabase Storage.');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <AppShell
      title="My Profile"
      subtitle="Keep your student profile up to date so learning partners know your background."
      actions={
        <Button
          component={Link}
          to={`/students/${user?.id}`}
          size="small"
          variant="outlined"
          endIcon={<ExternalLink className="w-3.5 h-3.5" />}
        >
          Public Profile
        </Button>
      }
    >
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-6">
          <div className="glass-card p-6 text-center space-y-4">
            <Avatar
              src={user?.avatar_url || undefined}
              sx={{
                width: 96,
                height: 96,
                mx: 'auto',
                bgcolor: '#4F46E5',
                fontSize: 36,
                fontWeight: 700,
              }}
            >
              {user?.name?.charAt(0)?.toUpperCase()}
            </Avatar>
            <div>
              <h2 className="font-bold text-lg text-slate-900 dark:text-white">{user?.name}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
              <p className="mt-1 text-xs font-semibold text-amber-600">
                ★ {Number(user?.avg_rating || 0).toFixed(1)} ({user?.review_count || 0} reviews)
              </p>
            </div>
            <label className="inline-block cursor-pointer">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarUpload}
                disabled={uploading}
              />
              <Button
                component="span"
                variant="outlined"
                size="small"
                disabled={uploading}
                startIcon={<Upload className="w-4 h-4" />}
              >
                {uploading ? 'Uploading...' : 'Upload New Photo'}
              </Button>
            </label>
          </div>

          <div className="glass-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">My Skills Summary</h3>
              <Link to="/my-skills" className="text-xs font-semibold text-blue-600 hover:underline">
                Manage
              </Link>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400 mb-1.5">Teaching</p>
              <div className="flex flex-wrap gap-1.5">
                {user?.teachSkills?.length > 0 ? (
                  user.teachSkills.map((sk) => (
                    <SkillBadge key={sk.id} skill={sk} variant="teach" />
                  ))
                ) : (
                  <span className="text-xs text-slate-400">None added yet</span>
                )}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400 mb-1.5">Learning</p>
              <div className="flex flex-wrap gap-1.5">
                {user?.learnSkills?.length > 0 ? (
                  user.learnSkills.map((sk) => (
                    <SkillBadge key={sk.id} skill={sk} variant="learn" />
                  ))
                ) : (
                  <span className="text-xs text-slate-400">None added yet</span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">
          <form onSubmit={handleSave} className="glass-card p-6 sm:p-8 space-y-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Edit Profile Details
            </h2>
            {error && <Alert severity="error">{error}</Alert>}

            <div className="grid sm:grid-cols-2 gap-4">
              <TextField
                label="Full Name"
                required
                fullWidth
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <TextField
                label="Email Address"
                fullWidth
                disabled
                value={user?.email || ''}
                helperText="Email is managed by Supabase Auth"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <TextField
                label="College / University"
                fullWidth
                value={form.college}
                onChange={(e) => setForm({ ...form, college: e.target.value })}
              />
              <TextField
                label="Department / Major"
                fullWidth
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              />
            </div>

            <TextField
              label="Bio & Learning Goals"
              multiline
              rows={4}
              fullWidth
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Tell peers about your background, projects, and what you'd like to swap..."
            />

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="contained"
                disabled={saving}
                startIcon={<Save className="w-4 h-4" />}
                sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
              >
                {saving ? 'Saving Changes...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </div>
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
