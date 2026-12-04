import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Avatar, Badge, IconButton, Tooltip } from '@mui/material';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  Compass,
  Flag,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Repeat,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppTheme } from '../context/ThemeContext';
import { useSocket } from '../context/SocketContext';

const STUDENT_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/profile', label: 'My Profile', icon: User },
  { to: '/my-skills', label: 'My Skills', icon: BookOpen },
  { to: '/matching', label: 'Skill Matching', icon: Sparkles },
  { to: '/requests', label: 'Exchange Requests', icon: Repeat },
  { to: '/messages', label: 'Messages', icon: MessageSquare, badgeKey: 'messages' },
  { to: '/sessions', label: 'Sessions', icon: Calendar },
  { to: '/reviews', label: 'Reviews', icon: Star },
  { to: '/notifications', label: 'Notifications', icon: Bell, badgeKey: 'notifications' },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/students', label: 'Manage Students', icon: Users },
  { to: '/admin/skills', label: 'Manage Skills', icon: BookOpen },
  { to: '/admin/requests', label: 'Manage Requests', icon: Repeat },
  { to: '/admin/reports', label: 'Reports', icon: Flag },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/settings', label: 'Admin Settings', icon: Settings },
];

export default function AppShell({ title, subtitle, actions, children }) {
  const { user, logout, unreadNotifications, unreadMessages } = useAuth();
  const { mode, toggleTheme } = useAppTheme();
  const { connected } = useSocket();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const isAdmin = user?.role === 'admin';
  const navItems = isAdmin ? ADMIN_NAV : STUDENT_NAV;

  const getBadgeCount = (badgeKey) => {
    if (badgeKey === 'messages') return unreadMessages;
    if (badgeKey === 'notifications') return unreadNotifications;
    return 0;
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 h-16 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl brand-gradient flex items-center justify-center text-white">
            <ArrowLeftRight className="w-4 h-4" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              Skill<span className="brand-gradient-text">Swap</span>
            </span>
            {isAdmin && (
              <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                Admin
              </span>
            )}
          </div>
        </Link>
        <IconButton
          className="lg:hidden"
          size="small"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </IconButton>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const badgeCount = getBadgeCount(item.badgeKey);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={Boolean(item.end)}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {badgeCount > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-rose-500 text-white">
                  {badgeCount > 99 ? '99+' : badgeCount}
                </span>
              )}
            </NavLink>
          );
        })}

        <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <p className="px-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Directory
          </p>
          <Link
            to="/explore"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70"
          >
            <Compass className="w-4 h-4" />
            <span>Explore Skills</span>
          </Link>
          <Link
            to="/students"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70"
          >
            <Users className="w-4 h-4" />
            <span>Student Profiles</span>
          </Link>
        </div>
      </div>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
          <Avatar
            src={user?.avatar_url || undefined}
            sx={{ width: 38, height: 38, bgcolor: '#4F46E5', fontWeight: 700 }}
          >
            {user?.name?.charAt(0)?.toUpperCase()}
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {user?.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
              {isAdmin && <ShieldCheck className="w-3 h-3 text-purple-500 shrink-0" />}
              <span className="truncate">{user?.email}</span>
            </p>
          </div>
          <Tooltip title="Sign Out">
            <IconButton size="small" onClick={handleLogout} aria-label="Sign Out">
              <LogOut className="w-4 h-4 text-slate-500" />
            </IconButton>
          </Tooltip>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full z-10 shadow-xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/85 dark:bg-slate-900/85 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <IconButton
              className="lg:hidden"
              size="small"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </IconButton>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {actions}
            <Tooltip title={connected ? 'Real-time connected' : 'Connecting real-time...'}>
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${
                  connected
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    connected ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
                {connected ? 'Live' : 'Syncing'}
              </span>
            </Tooltip>

            {!isAdmin && (
              <Tooltip title="Notifications">
                <IconButton component={Link} to="/notifications" size="small">
                  <Badge badgeContent={unreadNotifications} color="error" max={99}>
                    <Bell className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                  </Badge>
                </IconButton>
              </Tooltip>
            )}

            <Tooltip title={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
              <IconButton onClick={toggleTheme} size="small">
                {mode === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-600" />
                )}
              </IconButton>
            </Tooltip>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
