import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Button,
  Checkbox,
  CircularProgress,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
} from '@mui/material';
import { ArrowLeftRight, MessageSquare, Sparkles, Star } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SkillBadge from '../../components/SkillBadge';
import ExchangeRequestModal from '../../components/ExchangeRequestModal';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';

export default function SkillMatchingPage() {
  const { onlineUserIds } = useSocket();
  const [matches, setMatches] = useState([]);
  const [mySkills, setMySkills] = useState({ teachSkills: [], learnSkills: [] });
  const [categories, setCategories] = useState([]);
  const [mutualOnly, setMutualOnly] = useState(false);
  const [minScore, setMinScore] = useState(0);
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    api
      .get('/skills')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  const loadMatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/users/matches', {
        params: {
          mutualOnly: String(mutualOnly),
          minScore,
          category,
        },
      });
      setMatches(data.matches || []);
      setMySkills(data.mySkills || { teachSkills: [], learnSkills: [] });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [mutualOnly, minScore, category]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  return (
    <AppShell
      title="Intelligent Skill Matching"
      subtitle="Automatically compares your teach & learn skills with every active student."
      actions={
        <Button component={Link} to="/my-skills" size="small" variant="outlined">
          Update My Skills
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel>Category</InputLabel>
              <Select
                label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <MenuItem value="all">All Categories</MenuItem>
                {categories.map((cat) => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Min Compatibility</InputLabel>
              <Select
                label="Min Compatibility"
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
              >
                <MenuItem value={0}>Any Score</MenuItem>
                <MenuItem value={50}>50%+ Compatible</MenuItem>
                <MenuItem value={75}>75%+ Compatible</MenuItem>
              </Select>
            </FormControl>

            <FormControlLabel
              control={
                <Checkbox
                  checked={mutualOnly}
                  onChange={(e) => setMutualOnly(e.target.checked)}
                />
              }
              label="Mutual two-way matches only"
            />
          </div>

          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {matches.length} partner(s) matched
          </span>
        </div>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <div className="flex justify-center py-16">
            <CircularProgress />
          </div>
        ) : mySkills.teachSkills.length === 0 && mySkills.learnSkills.length === 0 ? (
          <div className="glass-card p-10 text-center space-y-3">
            <Sparkles className="w-8 h-8 mx-auto text-blue-600" />
            <h2 className="font-bold text-lg text-slate-900 dark:text-white">
              Add your skills to get matched
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Tell SkillSwap what you can teach and what you want to learn to compute real-time
              compatibility scores.
            </p>
            <Button component={Link} to="/my-skills" variant="contained">
              Go to My Skills
            </Button>
          </div>
        ) : matches.length === 0 ? (
          <div className="glass-card p-10 text-center text-slate-500 dark:text-slate-400">
            No matches found for the current filters. Try lowering the compatibility threshold or
            adding more skills.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {matches.map((student) => {
              const ex = student.existingExchange;
              const isOnline = onlineUserIds.includes(student.id);
              return (
                <div key={student.id} className="glass-card p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative">
                          <Avatar
                            src={student.avatar_url || undefined}
                            sx={{ width: 52, height: 52, bgcolor: '#4F46E5', fontWeight: 700 }}
                          >
                            {student.name?.charAt(0)?.toUpperCase()}
                          </Avatar>
                          {isOnline && (
                            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            to={`/students/${student.id}`}
                            className="font-bold text-slate-900 dark:text-white hover:text-blue-600 truncate block"
                          >
                            {student.name}
                          </Link>
                          <p className="text-xs text-slate-500 truncate">
                            {student.college}
                            {student.department ? ` • ${student.department}` : ''}
                          </p>
                          <p className="text-xs text-amber-600 font-semibold flex items-center gap-1 mt-0.5">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            {Number(student.avg_rating || 0).toFixed(1)} ({student.review_count || 0})
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold ${
                            student.match.isMutualMatch
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          }`}
                        >
                          {student.match.compatibilityScore}% Match
                        </span>
                        <p className="text-[11px] text-slate-400 mt-1">
                          {student.match.isMutualMatch ? 'Mutual Exchange' : 'One-Way Match'}
                        </p>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <div>
                        <p className="text-[11px] font-bold uppercase text-blue-600 dark:text-blue-400 mb-1.5">
                          You Learn From Them
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {student.match.youCanLearnFromThem.length > 0 ? (
                            student.match.youCanLearnFromThem.map((sk) => (
                              <SkillBadge key={sk.id} skill={sk} variant="teach" />
                            ))
                          ) : (
                            <span className="text-xs text-slate-400">No direct overlap</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-bold uppercase text-purple-600 dark:text-purple-400 mb-1.5">
                          They Learn From You
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {student.match.theyCanLearnFromYou.length > 0 ? (
                            student.match.theyCanLearnFromYou.map((sk) => (
                              <SkillBadge key={sk.id} skill={sk} variant="learn" />
                            ))
                          ) : (
                            <span className="text-xs text-slate-400">No direct overlap</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <Button
                      component={Link}
                      to={`/students/${student.id}`}
                      variant="outlined"
                      size="small"
                      fullWidth
                    >
                      Profile
                    </Button>

                    {ex?.status === 'accepted' ? (
                      <Button
                        component={Link}
                        to={`/messages/${ex.id}`}
                        variant="contained"
                        size="small"
                        fullWidth
                        startIcon={<MessageSquare className="w-3.5 h-3.5" />}
                      >
                        Message
                      </Button>
                    ) : ex?.status === 'pending' ? (
                      <Button variant="outlined" size="small" fullWidth disabled>
                        Request Pending
                      </Button>
                    ) : (
                      <Button
                        variant="contained"
                        size="small"
                        fullWidth
                        startIcon={<ArrowLeftRight className="w-3.5 h-3.5" />}
                        onClick={() => setSelectedStudent(student)}
                        sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
                      >
                        Send Request
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ExchangeRequestModal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        targetStudent={selectedStudent}
        onSuccess={() => {
          setToast('Exchange request sent!');
          loadMatches();
        }}
      />

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3500}
        onClose={() => setToast('')}
        message={toast}
      />
    </AppShell>
  );
}
