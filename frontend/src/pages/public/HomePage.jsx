import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, CircularProgress } from '@mui/material';
import {
  ArrowLeftRight,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import PublicLayout from '../../components/PublicLayout';
import StudentCard from '../../components/StudentCard';
import api from '../../services/api';

export default function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/public/stats')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {
    totalStudents: 0,
    totalSkills: 0,
    totalCategories: 0,
    completedSessions: 0,
    activeExchanges: 0,
  };

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800 text-xs font-semibold text-blue-700 dark:text-blue-300">
              <Sparkles className="w-3.5 h-3.5" />
              Peer-to-Peer Student Skill Exchange Platform
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
              Teach what you know.{' '}
              <span className="brand-gradient-text">Learn what you want.</span>
            </h1>

            <p className="text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              SkillSwap connects university and college students for mutual 1-on-1 skill exchanges.
              Share Python for UI/UX, React for AWS, or Public Speaking for Data Analytics — zero
              fees, verified peers, and real-time collaboration.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                component={Link}
                to="/register"
                variant="contained"
                size="large"
                endIcon={<ArrowRight className="w-4 h-4" />}
                sx={{
                  px: 3.5,
                  py: 1.4,
                  background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)',
                }}
              >
                Start Swapping Free
              </Button>
              <Button
                component={Link}
                to="/explore"
                variant="outlined"
                size="large"
                sx={{ px: 3, py: 1.4 }}
              >
                Explore Skills
              </Button>
              <Button component={Link} to="/students" variant="text" size="large">
                Browse Students
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {stats.totalStudents}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Active Students</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {stats.totalSkills}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Skills Listed</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {stats.activeExchanges}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Active Swaps</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {stats.completedSessions}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Sessions Completed</p>
              </div>
            </div>
          </div>

          {/* Interactive Match Example Card */}
          <div className="lg:col-span-5">
            <div className="glass-card p-6 sm:p-7 shadow-xl border-blue-100 dark:border-slate-800 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Intelligent Match Preview
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  94% Compatible
                </span>
              </div>

              <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50">
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                  Student A • Aarav Sharma
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 font-semibold text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    Teaches: Python
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 font-semibold text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                    Wants: UI/UX
                  </span>
                </div>
              </div>

              <div className="flex justify-center">
                <div className="w-10 h-10 rounded-full brand-gradient text-white flex items-center justify-center shadow">
                  <ArrowLeftRight className="w-4 h-4" />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/50">
                <p className="text-xs font-semibold text-purple-700 dark:text-purple-300">
                  Student B • Maya Nair
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 font-semibold text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    Teaches: UI/UX
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 font-semibold text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                    Wants: Python
                  </span>
                </div>
              </div>

              <div className="pt-2 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Mutual match detected automatically. Schedule sessions & chat live.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
            Built for Student Collaboration
          </h2>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Every student is both a mentor and a learner. Here is how SkillSwap works from signup to
            verified peer reviews.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: BookOpen,
              title: '1. List Your Skills',
              desc: 'Add skills you can teach and skills you want to learn with proficiency levels.',
            },
            {
              icon: Sparkles,
              title: '2. Smart Matching',
              desc: 'Our bidirectional algorithm ranks mutual partners with compatibility scores.',
            },
            {
              icon: MessageSquare,
              title: '3. Chat & Schedule',
              desc: 'Message accepted partners in real time and schedule 1-on-1 learning sessions.',
            },
            {
              icon: Award,
              title: '4. Complete & Review',
              desc: 'Track completed sessions, submit star ratings, and build your campus reputation.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="glass-card p-6 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500/15 to-purple-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Categories */}
      {data?.categories?.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Explore Skill Categories
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Discover {stats.totalSkills} peer-taught skills across {stats.totalCategories}{' '}
                  categories.
                </p>
              </div>
              <Button component={Link} to="/explore" endIcon={<ArrowRight className="w-4 h-4" />}>
                View All Skills
              </Button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.categories.map((cat) => (
                <Link
                  key={cat}
                  to={`/explore?category=${encodeURIComponent(cat)}`}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between transition-colors"
                >
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{cat}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Browse mentors & learners
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Students */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Featured Student Mentors & Learners
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Top-rated students ready to exchange knowledge right now.
            </p>
          </div>
          <Button component={Link} to="/students" endIcon={<Users className="w-4 h-4" />}>
            All Student Profiles
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <CircularProgress size={32} />
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(data?.featuredStudents || []).map((student) => (
              <StudentCard key={student.id} student={student} />
            ))}
          </div>
        )}
      </section>

      {/* Bottom CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-3xl brand-gradient p-8 sm:p-12 text-white flex flex-col lg:flex-row items-center justify-between gap-6 shadow-lg">
          <div className="space-y-2 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-100">
              <ShieldCheck className="w-4 h-4" /> Verified Student Community
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              Ready to swap your first skill this week?
            </h2>
            <p className="text-blue-100 max-w-xl">
              Create your free student profile, add what you can teach and want to learn, and get
              matched instantly.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Button
              component={Link}
              to="/register"
              variant="contained"
              size="large"
              sx={{ bgcolor: '#FFFFFF', color: '#1D4ED8', '&:hover': { bgcolor: '#EFF6FF' } }}
            >
              Create Student Account
            </Button>
            <Button
              component={Link}
              to="/about"
              variant="outlined"
              size="large"
              sx={{ borderColor: 'rgba(255,255,255,0.6)', color: '#FFFFFF' }}
            >
              Learn More
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
