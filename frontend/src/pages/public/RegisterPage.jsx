import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Avatar, Button, IconButton, InputAdornment, TextField } from '@mui/material';
import { Eye, EyeOff, Upload, UserPlus } from 'lucide-react';
import PublicLayout from '../../components/PublicLayout';
import { useAuth } from '../../context/AuthContext';

export default function RegisterPage() {
  const { registerStudent } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    college: '',
    department: '',
    password: '',
    confirmPassword: '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file for your avatar.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('Avatar image must be smaller than 3MB.');
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await registerStudent({
        name: form.name,
        email: form.email,
        password: form.password,
        college: form.college,
        department: form.department,
        avatarFile,
      });
      navigate('/my-skills', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
        <div className="glass-card w-full max-w-lg p-7 sm:p-8 space-y-6 shadow-lg">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl brand-gradient text-white flex items-center justify-center">
              <UserPlus className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Create Your Student Account
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Join SkillSwap to teach what you know and learn from peers across campuses.
            </p>
          </div>

          {error && <Alert severity="error">{error}</Alert>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar
                src={avatarPreview || undefined}
                sx={{ width: 60, height: 60, bgcolor: '#4F46E5', fontWeight: 700 }}
              >
                {form.name?.charAt(0)?.toUpperCase() || 'S'}
              </Avatar>
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
                <Button component="span" variant="outlined" size="small" startIcon={<Upload className="w-4 h-4" />}>
                  {avatarFile ? 'Change Profile Photo' : 'Upload Profile Photo (Optional)'}
                </Button>
              </label>
            </div>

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
                type="email"
                required
                fullWidth
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <TextField
                label="College / University"
                fullWidth
                value={form.college}
                onChange={(e) => setForm({ ...form, college: e.target.value })}
                placeholder="e.g. NIT, MIT, State Univ"
              />
              <TextField
                label="Department / Major"
                fullWidth
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="e.g. Computer Science"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <TextField
                label="Password"
                type={showPassword ? 'text' : 'password'}
                required
                fullWidth
                helperText="Minimum 8 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowPassword((v) => !v)}
                        edge="end"
                        size="small"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                label="Confirm Password"
                type={showPassword ? 'text' : 'password'}
                required
                fullWidth
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              />
            </div>

            <Button
              type="submit"
              variant="contained"
              fullWidth
              size="large"
              disabled={loading}
              sx={{
                py: 1.3,
                background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)',
              }}
            >
              {loading ? 'Creating Account...' : 'Create Student Account'}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 font-semibold hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
