import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Button,
  CircularProgress,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  TextField,
} from '@mui/material';
import { Search } from 'lucide-react';
import PublicLayout from '../../components/PublicLayout';
import StudentCard from '../../components/StudentCard';
import ExchangeRequestModal from '../../components/ExchangeRequestModal';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';

export default function StudentProfilesPage() {
  const { user } = useAuth();
  const { onlineUserIds } = useSocket();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [students, setStudents] = useState([]);
  const [skills, setSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [skillId, setSkillId] = useState(searchParams.get('skillId') || '');
  const [roleMode, setRoleMode] = useState(searchParams.get('roleMode') || 'all');
  const [minRating, setMinRating] = useState('0');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    api
      .get('/skills')
      .then((res) => {
        setSkills(res.data.skills || []);
        setCategories(res.data.categories || []);
      })
      .catch(() => {});
  }, []);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/students', {
        params: {
          search,
          category,
          skillId,
          roleMode,
          minRating,
        },
      });
      setStudents(data.students || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, category, skillId, roleMode, minRating]);

  useEffect(() => {
    const timer = setTimeout(fetchStudents, 200);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const handleRequestClick = (student) => {
    if (!user) {
      navigate('/login', { state: { from: `/students/${student.id}` } });
      return;
    }
    setSelectedStudent(student);
  };

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Student Profiles Directory
            </h1>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              Search peers by skills, categories, college, or ratings to start a skill exchange.
            </p>
          </div>
          {user?.role === 'student' && (
            <Button
              variant="contained"
              onClick={() => navigate('/matching')}
              sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
            >
              View Smart Matches
            </Button>
          )}
        </div>

        <div className="glass-card p-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <TextField
            size="small"
            placeholder="Search student, college, or skill..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="lg:col-span-2"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search className="w-4 h-4 text-slate-400" />
                </InputAdornment>
              ),
            }}
          />

          <FormControl size="small">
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

          <FormControl size="small">
            <InputLabel>Specific Skill</InputLabel>
            <Select
              label="Specific Skill"
              value={skillId}
              onChange={(e) => setSkillId(e.target.value)}
            >
              <MenuItem value="">All Skills</MenuItem>
              {skills.map((sk) => (
                <MenuItem key={sk.id} value={sk.id}>
                  {sk.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small">
            <InputLabel>Skill Role</InputLabel>
            <Select
              label="Skill Role"
              value={roleMode}
              onChange={(e) => setRoleMode(e.target.value)}
            >
              <MenuItem value="all">Teaches or Learns</MenuItem>
              <MenuItem value="teach">Teaches Skill</MenuItem>
              <MenuItem value="learn">Wants to Learn</MenuItem>
            </Select>
          </FormControl>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500 dark:text-slate-400">
          <span>Showing {students.length} active student(s)</span>
          <div className="flex items-center gap-2">
            <span>Min Rating:</span>
            {['0', '4', '4.5'].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setMinRating(val)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                  minRating === val
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {val === '0' ? 'Any' : `${val}+ ★`}
              </button>
            ))}
          </div>
        </div>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <div className="flex justify-center py-16">
            <CircularProgress />
          </div>
        ) : students.length === 0 ? (
          <div className="glass-card p-10 text-center text-slate-500 dark:text-slate-400">
            No students matched your filters. Try broadening your search.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {students.map((student) => (
              <StudentCard
                key={student.id}
                student={student}
                isOnline={onlineUserIds.includes(student.id)}
                onSendRequest={
                  user?.role !== 'admin' ? handleRequestClick : undefined
                }
              />
            ))}
          </div>
        )}
      </div>

      <ExchangeRequestModal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        targetStudent={selectedStudent}
        onSuccess={() => setToast('Exchange request sent successfully!')}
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
