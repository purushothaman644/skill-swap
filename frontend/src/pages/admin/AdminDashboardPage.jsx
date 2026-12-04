import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, CircularProgress } from '@mui/material';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Flag,
  Repeat,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AppShell from '../../components/AppShell';
import api from '../../services/api';

const PIE_COLORS = ['#F59E0B', '#10B981', '#2563EB', '#EF4444', '#64748B'];

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/overview')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const m = data?.metrics || {};
  const charts = data?.charts || {};

  return (
    <AppShell
      title="Admin Dashboard"
      subtitle="Live platform statistics, moderation alerts, and skill exchange telemetry."
      actions={
        <Button
          component={Link}
          to="/admin/analytics"
          size="small"
          variant="outlined"
          startIcon={<BarChart3 className="w-4 h-4" />}
        >
          Full Analytics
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
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              {
                label: 'Students',
                value: m.totalStudents || 0,
                sub: `${m.activeStudents || 0} active • ${m.suspendedStudents || 0} suspended`,
                icon: Users,
                color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60',
                to: '/admin/students',
              },
              {
                label: 'Skills & Categories',
                value: m.totalSkills || 0,
                sub: `${m.totalCategories || 0} categories`,
                icon: BookOpen,
                color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60',
                to: '/admin/skills',
              },
              {
                label: 'Exchange Requests',
                value: m.totalExchanges || 0,
                sub: `${m.pendingExchanges || 0} pending • ${m.acceptedExchanges || 0} accepted`,
                icon: Repeat,
                color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/60',
                to: '/admin/requests',
              },
              {
                label: 'Learning Sessions',
                value: m.totalSessions || 0,
                sub: `${m.completedSessions || 0} completed`,
                icon: Calendar,
                color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60',
                to: '/admin/analytics',
              },
              {
                label: 'Open Reports',
                value: m.openReports || 0,
                sub: `${m.totalReports || 0} total reports`,
                icon: Flag,
                color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60',
                to: '/admin/reports',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  to={card.to}
                  className="glass-card p-5 hover:shadow-md transition-shadow block"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">{card.label}</span>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                    {card.value}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 truncate">{card.sub}</p>
                </Link>
              );
            })}
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="glass-card p-6 lg:col-span-7">
              <h2 className="font-bold text-slate-900 dark:text-white mb-1">
                Top Skills: Supply (Teach) vs Demand (Learn)
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Live counts from student skill profiles
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.topSkills || []}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="teach" name="Teachers" fill="#2563EB" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="learn" name="Learners" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-6 lg:col-span-5">
              <h2 className="font-bold text-slate-900 dark:text-white mb-1">
                Exchange Request Status
              </h2>
              <p className="text-xs text-slate-500 mb-4">Distribution across all exchanges</p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={(charts.exchangeBreakdown || []).filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      {(charts.exchangeBreakdown || []).map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-6 lg:col-span-12">
              <h2 className="font-bold text-slate-900 dark:text-white mb-1">
                Platform Activity Trend (Last 6 Months)
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                New student registrations, exchange requests, and scheduled sessions
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.monthlyTrends || []}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="month" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="students"
                      name="New Students"
                      stroke="#2563EB"
                      fill="#2563EB"
                      fillOpacity={0.18}
                    />
                    <Area
                      type="monotone"
                      dataKey="exchanges"
                      name="Exchanges"
                      stroke="#7C3AED"
                      fill="#7C3AED"
                      fillOpacity={0.18}
                    />
                    <Area
                      type="monotone"
                      dataKey="sessions"
                      name="Sessions"
                      stroke="#10B981"
                      fill="#10B981"
                      fillOpacity={0.15}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
