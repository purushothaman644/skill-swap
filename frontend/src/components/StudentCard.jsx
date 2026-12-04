import { Link } from 'react-router-dom';
import { Avatar, Button } from '@mui/material';
import { ArrowLeftRight, GraduationCap, Sparkles, Star } from 'lucide-react';
import SkillBadge from './SkillBadge';

export default function StudentCard({ student, onSendRequest, isOnline = false }) {
  const match = student.match;
  const score = match?.compatibilityScore || 0;

  return (
    <div className="glass-card p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative">
              <Avatar
                src={student.avatar_url || undefined}
                alt={student.name}
                sx={{ width: 48, height: 48, bgcolor: '#4F46E5', fontWeight: 700 }}
              >
                {student.name?.charAt(0)?.toUpperCase()}
              </Avatar>
              {isOnline && (
                <span
                  title="Online now"
                  className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900"
                />
              )}
            </div>
            <div className="min-w-0">
              <Link
                to={`/students/${student.id}`}
                className="font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 truncate block"
              >
                {student.name}
              </Link>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {student.college || 'University Student'}
                  {student.department ? ` • ${student.department}` : ''}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 text-xs font-semibold shrink-0">
            <Star className="w-3.5 h-3.5 fill-current" />
            <span>{Number(student.avg_rating || 0).toFixed(1)}</span>
            <span className="text-slate-400 font-normal">({student.review_count || 0})</span>
          </div>
        </div>

        {match && score > 0 && (
          <div className="mt-4 p-3 rounded-xl bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/40 dark:to-purple-950/40 border border-blue-100 dark:border-blue-900/50">
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="flex items-center gap-1 text-indigo-700 dark:text-indigo-300">
                <Sparkles className="w-3.5 h-3.5" />
                {match.isMutualMatch ? 'Mutual Skill Match' : 'Partial Match'}
              </span>
              <span className="text-purple-700 dark:text-purple-300">{score}% Compatible</span>
            </div>
            <div className="w-full h-1.5 bg-white/80 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full brand-gradient rounded-full"
                style={{ width: `${score}%` }}
              />
            </div>
            {(match.youCanLearnFromThem?.length > 0 || match.theyCanLearnFromYou?.length > 0) && (
              <div className="mt-2 text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                {match.youCanLearnFromThem?.length > 0 && (
                  <p className="truncate">
                    <span className="font-semibold text-blue-600 dark:text-blue-400">Teaches you:</span>{' '}
                    {match.youCanLearnFromThem.map((s) => s.name).join(', ')}
                  </p>
                )}
                {match.theyCanLearnFromYou?.length > 0 && (
                  <p className="truncate">
                    <span className="font-semibold text-purple-600 dark:text-purple-400">Wants from you:</span>{' '}
                    {match.theyCanLearnFromYou.map((s) => s.name).join(', ')}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 line-clamp-2 min-h-[40px]">
          {student.bio || 'Student eager to collaborate and exchange skills with peers.'}
        </p>

        <div className="mt-4 space-y-2.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Teaches
            </p>
            <div className="flex flex-wrap gap-1.5">
              {student.teachSkills?.length > 0 ? (
                student.teachSkills.slice(0, 3).map((sk) => (
                  <SkillBadge key={sk.id} skill={sk} variant="teach" />
                ))
              ) : (
                <span className="text-xs text-slate-400">No teach skills listed</span>
              )}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Wants to Learn
            </p>
            <div className="flex flex-wrap gap-1.5">
              {student.learnSkills?.length > 0 ? (
                student.learnSkills.slice(0, 3).map((sk) => (
                  <SkillBadge key={sk.id} skill={sk} variant="learn" />
                ))
              ) : (
                <span className="text-xs text-slate-400">No learn skills listed</span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
        <Button
          component={Link}
          to={`/students/${student.id}`}
          variant="outlined"
          size="small"
          fullWidth
        >
          View Profile
        </Button>
        {onSendRequest && (
          <Button
            variant="contained"
            size="small"
            fullWidth
            startIcon={<ArrowLeftRight className="w-3.5 h-3.5" />}
            onClick={() => onSendRequest(student)}
            sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
          >
            Swap
          </Button>
        )}
      </div>
    </div>
  );
}
