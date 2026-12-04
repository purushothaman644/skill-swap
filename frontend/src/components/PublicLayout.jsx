import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Button, IconButton } from '@mui/material';
import { ArrowLeftRight, Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppTheme } from '../context/ThemeContext';

const PUBLIC_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/explore', label: 'Explore Skills' },
  { to: '/students', label: 'Student Profiles' },
];

export default function PublicLayout({ children }) {
  const { user, logout } = useAuth();
  const { mode, toggleTheme } = useAppTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const dashboardPath = user?.role === 'admin' ? '/admin' : '/dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl brand-gradient flex items-center justify-center text-white shadow-sm">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Skill<span className="brand-gradient-text">Swap</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {PUBLIC_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <IconButton onClick={toggleTheme} size="small" aria-label="Toggle color theme">
              {mode === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
            </IconButton>

            {user ? (
              <>
                <Button component={Link} to={dashboardPath} variant="outlined" size="small">
                  {user.role === 'admin' ? 'Admin Console' : 'Dashboard'}
                </Button>
                <Button
                  onClick={async () => {
                    await logout();
                    navigate('/');
                  }}
                  size="small"
                  color="inherit"
                >
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Button component={Link} to="/login" variant="text" size="small">
                  Login
                </Button>
                <Button
                  component={Link}
                  to="/register"
                  variant="contained"
                  size="small"
                  sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
                >
                  Join Free
                </Button>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-1">
            <IconButton onClick={toggleTheme} size="small" aria-label="Toggle color theme">
              {mode === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
            </IconButton>
            <IconButton onClick={() => setMobileOpen((v) => !v)} aria-label="Toggle navigation">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </IconButton>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-4 space-y-2">
            {PUBLIC_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-lg text-sm font-medium ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-300'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex gap-2">
              {user ? (
                <Button
                  component={Link}
                  to={dashboardPath}
                  variant="contained"
                  fullWidth
                  onClick={() => setMobileOpen(false)}
                >
                  Go to Dashboard
                </Button>
              ) : (
                <>
                  <Button
                    component={Link}
                    to="/login"
                    variant="outlined"
                    fullWidth
                    onClick={() => setMobileOpen(false)}
                  >
                    Login
                  </Button>
                  <Button
                    component={Link}
                    to="/register"
                    variant="contained"
                    fullWidth
                    onClick={() => setMobileOpen(false)}
                    sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
                  >
                    Register
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg brand-gradient flex items-center justify-center text-white">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <span className="font-semibold text-slate-800 dark:text-slate-200">SkillSwap</span>
            <span>— Peer-to-Peer Student Skill Exchange</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/about" className="hover:text-blue-600 dark:hover:text-blue-400">
              About
            </Link>
            <Link to="/explore" className="hover:text-blue-600 dark:hover:text-blue-400">
              Explore Skills
            </Link>
            <Link to="/students" className="hover:text-blue-600 dark:hover:text-blue-400">
              Student Profiles
            </Link>
            <Link to="/login" className="hover:text-blue-600 dark:hover:text-blue-400">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
