import { useEffect, useState } from 'react';
import { Alert, CircularProgress } from '@mui/material';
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

const COLORS = ['#2563EB', '#7C3AED', '#10B981', '#F59E0B', '#EF4444'];

export default function AdminAnalyticsPage() {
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
      title="Platform Analytics"
      subtitle="Real-time PostgreSQL metrics across skills supply/demand, exchange completion, and ratings."
    >
      {loading ? (
        <div className="flex justify-center py-20">
          <CircularProgress />
        </div>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-5">
              <p className="text-xs font-semibold text-slate-500">Avg Platform Rating</p>
              <p className="mt-1 text-3xl font-extrabold text-amber-500">
                {Number(m.avgPlatformRating || 0).toFixed(2)} ★
              </p>
              <p className="text-xs text-slate-400 mt-1">{m.totalReviews || 0} total reviews</p>
            </div>
            <div className="glass-card p-5">
              <p className="text-xs font-semibold text-slate-500">Exchange Completion</p>
              <p className="mt-1 text-3xl font-extrabold text-blue-600">
                {m.totalExchanges > 0
                  ? `${Math.round(((m.acceptedExchanges + m.completedExchanges) / m.totalExchanges) * 100)}%`
                  : '0%'}
              </p>
              <p className="text-xs text-slate-400 mt-1">Accepted or completed rate</p>
            </div>
            <div className="glass-card p-5">
              <p className="text-xs font-semibold text-slate-500">Session Completion</p>
              <p className="mt-1 text-3xl font-extrabold text-purple-600">
                {m.totalSessions > 0
                  ? `${Math.round((m.completedSessions / m.totalSessions) * 100)}%`
                  : '0%'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {m.completedSessions || 0} of {m.totalSessions || 0} sessions
              </p>
            </div>
            <div className="glass-card p-5">
              <p className="text-xs font-semibold text-slate-500">Active Catalog</p>
              <p className="mt-1 text-3xl font-extrabold text-emerald-600">
                {m.activeSkills || 0}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Across {m.totalCategories || 0} categories
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="glass-card p-6">
              <h2 className="font-bold text-slate-900 dark:text-white mb-4">
                Category Skill Distribution
              </h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.categoryBreakdown || []} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="category" width={150} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="skillsCount" name="Total Skills" fill="#2563EB" radius={[0, 6, 6, 0]} />
                    <Bar dataKey="activeCount" name="Active Skills" fill="#7C3AED" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-6">
              <h2 className="font-bold text-slate-900 dark:text-white mb-4">
                Sessions Status Breakdown
              </h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={(charts.sessionBreakdown || []).filter((s) => s.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={4}
                    >
                      {(charts.sessionBreakdown || []).map((entry, idx) => (
                        <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-6 lg:col-span-2">
              <h2 className="font-bold text-slate-900 dark:text-white mb-4">
                Growth & Engagement Over Time
              </h2>
              <div className="h-72">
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
                      name="Students"
                      stroke="#2563EB"
                      fill="#2563EB"
                      fillOpacity={0.2}
                    />
                    <Area
                      type="monotone"
                      dataKey="exchanges"
                      name="Exchanges"
                      stroke="#7C3AED"
                      fill="#7C3AED"
                      fillOpacity={0.2}
                    />
                    <Area
                      type="monotone"
                      dataKey="sessions"
                      name="Sessions"
                      stroke="#10B981"
                      fill="#10B981"
                      fillOpacity={0.2}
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
