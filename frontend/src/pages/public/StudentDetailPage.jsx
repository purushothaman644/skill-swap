import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Button,
  CircularProgress,
  Rating,
  Snackbar,
} from '@mui/material';
import {
  ArrowLeft,
  ArrowLeftRight,
  Flag,
  GraduationCap,
  Sparkles,
  Star,
} from 'lucide-react';
import PublicLayout from '../../components/PublicLayout';
import SkillBadge from '../../components/SkillBadge';
import ExchangeRequestModal from '../../components/ExchangeRequestModal';
import ReportUserModal from '../../components/ReportUserModal';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function StudentDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/students/${id}`)
      .then((res) => {
        setStudent(res.data.student);
        setReviews(res.data.reviews || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const isOwnProfile = user?.id === id;

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <Button component={Link} to="/students" startIcon={<ArrowLeft className="w-4 h-4" />}>
          Back to Student Profiles
        </Button>

        {loading ? (
          <div className="flex justify-center py-20">
            <CircularProgress />
          </div>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : student ? (
          <>
            <div className="glass-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-start sm:items-center gap-5">
                <Avatar
                  src={student.avatar_url || undefined}
                  sx={{ width: 84, height: 84, bgcolor: '#4F46E5', fontSize: 32, fontWeight: 700 }}
                >
                  {student.name?.charAt(0)?.toUpperCase()}
                </Avatar>
                <div className="space-y-1.5">
                  <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {student.name}
                  </h1>
                  <p className="text-sm text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4" />
                    {student.college || 'University Student'}
                    {student.department ? ` • ${student.department}` : ''}
                  </p>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                      <Star className="w-4 h-4 fill-current" />
                      {Number(student.avg_rating || 0).toFixed(1)}
                    </span>
                    <span className="text-slate-400">({student.review_count || 0} reviews)</span>
                  </div>
                </div>
              </div>

              {!isOwnProfile && user?.role !== 'admin' && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="contained"
                    startIcon={<ArrowLeftRight className="w-4 h-4" />}
                    onClick={() => {
                      if (!user) navigate('/login');
                      else setExchangeOpen(true);
                    }}
                    sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
                  >
                    Send Exchange Request
                  </Button>
                  {user && (
                    <Button
                      variant="outlined"
                      color="error"
                      startIcon={<Flag className="w-4 h-4" />}
                      onClick={() => setReportOpen(true)}
                    >
                      Report
                    </Button>
                  )}
                </div>
              )}
            </div>

            {student.match && student.match.compatibilityScore > 0 && (
              <div className="glass-card p-6 bg-gradient-to-r from-blue-50/70 to-purple-50/70 dark:from-blue-950/30 dark:to-purple-950/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    {student.match.isMutualMatch
                      ? 'Mutual Skill Exchange Match'
                      : 'Partial Skill Match'}
                  </span>
                  <span className="font-extrabold text-purple-700 dark:text-purple-300">
                    {student.match.compatibilityScore}% Compatible
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 gap-4 text-sm mt-3">
                  <div>
                    <p className="font-semibold text-blue-700 dark:text-blue-300 mb-1">
                      You can learn from {student.name}:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {student.match.youCanLearnFromThem.length > 0 ? (
                        student.match.youCanLearnFromThem.map((sk) => (
                          <SkillBadge key={sk.id} skill={sk} variant="teach" />
                        ))
                      ) : (
                        <span className="text-slate-400">None directly matched</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="font-semibold text-purple-700 dark:text-purple-300 mb-1">
                      They want to learn from you:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {student.match.theyCanLearnFromYou.length > 0 ? (
                        student.match.theyCanLearnFromYou.map((sk) => (
                          <SkillBadge key={sk.id} skill={sk} variant="learn" />
                        ))
                      ) : (
                        <span className="text-slate-400">None directly matched</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="grid md:grid-cols-3 gap-6">
              <div className="glass-card p-6 md:col-span-3">
                <h2 className="font-bold text-slate-900 dark:text-white mb-2">About</h2>
                <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                  {student.bio || 'This student has not added a bio yet.'}
                </p>
              </div>

              <div className="glass-card p-6">
                <h2 className="font-bold text-slate-900 dark:text-white mb-3">Skills to Teach</h2>
                <div className="flex flex-wrap gap-2">
                  {student.teachSkills?.length > 0 ? (
                    student.teachSkills.map((sk) => (
                      <SkillBadge key={sk.id} skill={sk} variant="teach" showProficiency />
                    ))
                  ) : (
                    <span className="text-sm text-slate-400">No teach skills listed</span>
                  )}
                </div>
              </div>

              <div className="glass-card p-6">
                <h2 className="font-bold text-slate-900 dark:text-white mb-3">
                  Skills Wanted to Learn
                </h2>
                <div className="flex flex-wrap gap-2">
                  {student.learnSkills?.length > 0 ? (
                    student.learnSkills.map((sk) => (
                      <SkillBadge key={sk.id} skill={sk} variant="learn" showProficiency />
                    ))
                  ) : (
                    <span className="text-sm text-slate-400">No learn skills listed</span>
                  )}
                </div>
              </div>

              <div className="glass-card p-6">
                <h2 className="font-bold text-slate-900 dark:text-white mb-3">
                  Peer Reviews ({reviews.length})
                </h2>
                {reviews.length === 0 ? (
                  <p className="text-sm text-slate-400">No reviews yet.</p>
                ) : (
                  <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                    {reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {rev.reviewer?.name}
                          </span>
                          <Rating value={rev.rating} readOnly size="small" />
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>

      <ExchangeRequestModal
        open={exchangeOpen}
        onClose={() => setExchangeOpen(false)}
        targetStudent={student}
        onSuccess={() => setToast('Exchange request sent!')}
      />
      <ReportUserModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetUser={student}
        onReported={() => setToast('Report submitted to administrators.')}
      />
      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={4000}
        onClose={() => setToast('')}
        message={toast}
      />
    </PublicLayout>
  );
}
