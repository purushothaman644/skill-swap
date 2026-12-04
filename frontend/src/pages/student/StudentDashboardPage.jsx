import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Avatar, Button, CircularProgress } from '@mui/material';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  Repeat,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AppShell from '../../components/AppShell';
import SkillBadge from '../../components/SkillBadge';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/users/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {};

  return (
    <AppShell
      title={`Welcome back, ${user?.name?.split(' ')[0] || 'Student'}`}
      subtitle="Track your skill matches, active exchanges, upcoming sessions, and peer feedback."
      actions={
        <Button
          component={Link}
          to="/matching"
          variant="contained"
          size="small"
          startIcon={<Sparkles className="w-3.5 h-3.5" />}
          sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
        >
          Find Matches
        </Button>
      }
    >
      {loading ? (
        <div className="flex justify-center py-20">
          <CircularProgress />
        </div>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : (
        <div className="space-y-6">
          {(stats.teachCount === 0 || stats.learnCount === 0) && (
            <Alert
              severity="info"
              action={
                <Button component={Link} to="/my-skills" size="small" variant="outlined">
                  Add Skills
                </Button>
              }
            >
              Add at least one skill to teach and one skill to learn so our matching algorithm can
              recommend compatible partners.
            </Alert>
          )}

          {/* KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Compatible Matches',
                value: stats.matchCount || 0,
                sub: `${stats.mutualMatchCount || 0} mutual swaps`,
                icon: Sparkles,
                color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60',
                to: '/matching',
              },
              {
                label: 'Active Exchanges',
                value: stats.activeExchanges || 0,
                sub: `${stats.pendingIncoming || 0} pending incoming`,
                icon: Repeat,
                color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/60',
                to: '/requests',
              },
              {
                label: 'Learning Sessions',
                value: stats.upcomingSessions || 0,
                sub: `${stats.completedSessions || 0} completed`,
                icon: Calendar,
                color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60',
                to: '/sessions',
              },
              {
                label: 'Average Rating',
                value: Number(stats.avgRating || 0).toFixed(1),
                sub: `${stats.reviewCount || 0} peer reviews`,
                icon: Star,
                color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60',
                to: '/reviews',
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <Link
                  key={kpi.label}
                  to={kpi.to}
                  className="glass-card p-5 hover:shadow-md transition-shadow block"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {kpi.label}
                    </span>
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${kpi.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{kpi.sub}</p>
                </Link>
              );
            })}
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Recharts Activity Chart */}
            <div className="glass-card p-6 lg:col-span-7">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-bold text-slate-900 dark:text-white">
                    Your Learning & Exchange Activity
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Monthly exchanges and sessions over the last 6 months
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  <span>
                    {stats.teachCount} teaching • {stats.learnCount} learning
                  </span>
                </div>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.activityChart || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="exchanges" name="Exchanges" fill="#2563EB" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="sessions" name="Sessions" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Upcoming Sessions & Recent Notifications */}
            <div className="glass-card p-6 lg:col-span-5 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 dark:text-white">Upcoming Sessions</h2>
                <Link to="/sessions" className="text-xs font-semibold text-blue-600 hover:underline">
                  View all
                </Link>
              </div>

              {(data?.upcomingSessionsList || []).length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No upcoming sessions scheduled yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.upcomingSessionsList.map((ses) => (
                    <div
                      key={ses.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {ses.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {new Date(ses.scheduled_at).toLocaleString()} • {ses.duration_minutes}m
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 shrink-0">
                        {ses.location}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Bell className="w-4 h-4 text-purple-600" /> Recent Alerts
                  </h3>
                  <Link
                    to="/notifications"
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    See all
                  </Link>
                </div>
                {(data?.recentNotifications || []).length === 0 ? (
                  <p className="text-xs text-slate-500">You are all caught up.</p>
                ) : (
                  <div className="space-y-2">
                    {data.recentNotifications.slice(0, 3).map((n) => (
                      <Link
                        key={n.id}
                        to={n.link || '/notifications'}
                        className="block text-xs p-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        <p className="font-semibold text-slate-800 dark:text-slate-200">{n.title}</p>
                        <p className="text-slate-500 dark:text-slate-400 truncate">{n.body}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Top Compatible Matches */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">
                  Top Skill Match Recommendations
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ranked by bidirectional compatibility between your teach and learn skills.
                </p>
              </div>
              <Button
                component={Link}
                to="/matching"
                size="small"
                endIcon={<ArrowRight className="w-4 h-4" />}
              >
                Open Matching
              </Button>
            </div>

            {(data?.topMatches || []).length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Add skills in My Skills to see compatible peers here.
              </p>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {data.topMatches.map((m) => (
                  <div
                    key={m.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        src={m.avatar_url || undefined}
                        sx={{ bgcolor: '#4F46E5', fontWeight: 700 }}
                      >
                        {m.name?.charAt(0)?.toUpperCase()}
                      </Avatar>
                      <div className="min-w-0">
                        <Link
                          to={`/students/${m.id}`}
                          className="font-semibold text-sm text-slate-900 dark:text-white hover:text-blue-600 truncate block"
                        >
                          {m.name}
                        </Link>
                        <p className="text-xs text-slate-500 truncate">{m.college}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {(m.match?.youCanLearnFromThem || []).slice(0, 2).map((sk) => (
                            <SkillBadge key={sk.id} skill={sk} variant="teach" />
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                        {m.match?.compatibilityScore}%
                      </span>
                      <div className="mt-2">
                        <Button component={Link} to={`/students/${m.id}`} size="small">
                          View
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
