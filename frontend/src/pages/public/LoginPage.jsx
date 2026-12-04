import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Button, IconButton, InputAdornment, TextField } from '@mui/material';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import PublicLayout from '../../components/PublicLayout';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage({ isAdminEntry = false }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);
    try {
      const { profile } = await login({ email, password });
      if (isAdminEntry && profile?.role !== 'admin') {
        setError('This portal is restricted to verified administrators.');
        setLoading(false);
        return;
      }
      const fallback = profile?.role === 'admin' ? '/admin' : '/dashboard';
      const destination = location.state?.from || fallback;
      navigate(profile?.role === 'admin' ? '/admin' : destination, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
        <div className="glass-card w-full max-w-md p-7 sm:p-8 space-y-6 shadow-lg">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl brand-gradient text-white flex items-center justify-center">
              {isAdminEntry ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {isAdminEntry ? 'Admin Console Sign In' : 'Welcome Back to SkillSwap'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isAdminEntry
                ? 'Authorized administrator access only.'
                : 'Sign in to manage your skills, matches, and sessions.'}
            </p>
          </div>

          {error && <Alert severity="error">{error}</Alert>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <TextField
              label="Email Address"
              type="email"
              fullWidth
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@university.edu"
            />
            <TextField
              label="Password"
              type={showPassword ? 'text' : 'password'}
              fullWidth
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword((v) => !v)}
                      edge="end"
                      size="small"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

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
              {loading ? 'Signing In...' : 'Sign In'}
            </Button>
          </form>

          {!isAdminEntry && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p className="font-semibold text-slate-800 dark:text-slate-100">
                Seeded Demo Student (Optional):
              </p>
              <p>
                Email: <code>aarav.sharma@skillswap.edu</code> • Pass:{' '}
                <code>StudentSwap#2026</code>
              </p>
              <button
                type="button"
                className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                onClick={() => {
                  setEmail('aarav.sharma@skillswap.edu');
                  setPassword('StudentSwap#2026');
                }}
              >
                Fill demo student credentials
              </button>
            </div>
          )}

          <div className="text-center text-sm text-slate-500 dark:text-slate-400 space-y-1">
            {!isAdminEntry ? (
              <>
                <p>
                  New to SkillSwap?{' '}
                  <Link to="/register" className="text-blue-600 font-semibold hover:underline">
                    Create a student account
                  </Link>
                </p>
                <p className="text-xs">
                  Platform administrator?{' '}
                  <Link to="/admin/login" className="text-purple-600 hover:underline">
                    Admin Sign In
                  </Link>
                </p>
              </>
            ) : (
              <p>
                Student account?{' '}
                <Link to="/login" className="text-blue-600 font-semibold hover:underline">
                  Go to Student Login
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
