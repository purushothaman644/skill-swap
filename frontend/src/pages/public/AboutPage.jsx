import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@mui/material';
import { ArrowLeftRight, Lock, ShieldCheck, Sparkles, Users } from 'lucide-react';
import PublicLayout from '../../components/PublicLayout';
import api from '../../services/api';

export default function AboutPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get('/public/stats')
      .then((res) => setStats(res.data.stats))
      .catch(() => {});
  }, []);

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="text-center space-y-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-xs font-semibold">
            About SkillSwap
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Peer-Led Learning Built on Mutual Value
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
            SkillSwap removes financial barriers from student upskilling. Every student has
            valuable knowledge to share and new domains to explore.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-6">
          <div className="glass-card p-6 space-y-2">
            <Users className="w-6 h-6 text-blue-600" />
            <h3 className="font-bold text-slate-900 dark:text-white">Two Clear Roles</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Only <strong>Students</strong> and <strong>Admins</strong>. Every student can both
              teach their strengths and learn new skills without separate instructor silos.
            </p>
          </div>
          <div className="glass-card p-6 space-y-2">
            <Sparkles className="w-6 h-6 text-purple-600" />
            <h3 className="font-bold text-slate-900 dark:text-white">
              Bidirectional Matching
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Our engine compares your teach list against peers&apos; learn lists and vice versa,
              highlighting mutual swaps with a real compatibility score.
            </p>
          </div>
          <div className="glass-card p-6 space-y-2">
            <ShieldCheck className="w-6 h-6 text-emerald-600" />
            <h3 className="font-bold text-slate-900 dark:text-white">Safe & Moderated</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Row Level Security (RLS), verified Supabase sessions, user reporting, and active admin
              oversight keep exchanges respectful and productive.
            </p>
          </div>
        </div>

        <div className="glass-card p-8 space-y-4">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold text-sm">
            <ArrowLeftRight className="w-4 h-4" /> How Compatibility Scoring Works
          </div>
          <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
            When Student A teaches <strong>Python</strong> and wants <strong>UI/UX</strong>, and
            Student B teaches <strong>UI/UX</strong> and wants <strong>Python</strong>, SkillSwap
            identifies a two-way mutual match. Mutual matches score from 55% to 100% depending on
            how many desired skills overlap, while one-way mentorship opportunities remain visible
            below 50% so no learning connection is missed.
          </p>
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {stats.totalStudents}
                </p>
                <p className="text-xs text-slate-500">Registered Students</p>
              </div>
              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {stats.totalSkills}
                </p>
                <p className="text-xs text-slate-500">Active Skills</p>
              </div>
              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {stats.activeExchanges}
                </p>
                <p className="text-xs text-slate-500">Successful Exchanges</p>
              </div>
              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {stats.completedSessions}
                </p>
                <p className="text-xs text-slate-500">Completed Sessions</p>
              </div>
            </div>
          )}
        </div>

        <div className="glass-card p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">
                Join the SkillSwap Community
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Browse skills and student profiles publicly, or register to start exchanging.
              </p>
            </div>
          </div>
          <div className="flex gap-3 shrink-0">
            <Button component={Link} to="/explore" variant="outlined">
              Explore Skills
            </Button>
            <Button
              component={Link}
              to="/register"
              variant="contained"
              sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
            >
              Get Started
            </Button>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
