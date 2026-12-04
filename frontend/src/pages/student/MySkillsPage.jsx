import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Button,
  CircularProgress,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
} from '@mui/material';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SkillBadge from '../../components/SkillBadge';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function MySkillsPage() {
  const { refreshProfile } = useAuth();
  const [catalog, setCatalog] = useState([]);
  const [categories, setCategories] = useState([]);
  const [teachSkills, setTeachSkills] = useState([]);
  const [learnSkills, setLearnSkills] = useState([]);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [skillType, setSkillType] = useState('teach');
  const [proficiency, setProficiency] = useState('intermediate');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [catRes, myRes] = await Promise.all([
        api.get('/skills'),
        api.get('/users/me/skills'),
      ]);
      setCatalog(catRes.data.skills || []);
      setCategories(catRes.data.categories || []);
      setTeachSkills(myRes.data.teachSkills || []);
      setLearnSkills(myRes.data.learnSkills || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredCatalog = catalog.filter(
    (s) => selectedCategory === 'all' || s.category === selectedCategory
  );

  const handleAddSkill = async (e) => {
    e.preventDefault();
    setError('');
    if (!selectedSkillId) {
      setError('Please choose a skill to add.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/users/me/skills', {
        skill_id: selectedSkillId,
        type: skillType,
        proficiency,
      });
      setTeachSkills(data.teachSkills || []);
      setLearnSkills(data.learnSkills || []);
      setSelectedSkillId('');
      await refreshProfile();
      setToast('Skill saved to your profile.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveSkill = async (userSkillId) => {
    setError('');
    try {
      const { data } = await api.delete(`/users/me/skills/${userSkillId}`);
      setTeachSkills(data.teachSkills || []);
      setLearnSkills(data.learnSkills || []);
      await refreshProfile();
      setToast('Skill removed.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AppShell
      title="My Skills"
      subtitle="Add skills you can teach and skills you want to learn to unlock smart partner matching."
      actions={
        <Button
          component={Link}
          to="/matching"
          variant="contained"
          size="small"
          startIcon={<Sparkles className="w-3.5 h-3.5" />}
          sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
        >
          See Matches
        </Button>
      }
    >
      {loading ? (
        <div className="flex justify-center py-16">
          <CircularProgress />
        </div>
      ) : (
        <div className="space-y-6">
          {error && <Alert severity="error">{error}</Alert>}

          {/* Add Skill Form */}
          <form onSubmit={handleAddSkill} className="glass-card p-6 space-y-4">
            <h2 className="font-bold text-slate-900 dark:text-white">Add a Skill to Your Profile</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
              <FormControl size="small" fullWidth>
                <InputLabel>Filter Category</InputLabel>
                <Select
                  label="Filter Category"
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setSelectedSkillId('');
                  }}
                >
                  <MenuItem value="all">All Categories</MenuItem>
                  {categories.map((cat) => (
                    <MenuItem key={cat} value={cat}>
                      {cat}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" fullWidth>
                <InputLabel>Skill</InputLabel>
                <Select
                  label="Skill"
                  value={selectedSkillId}
                  onChange={(e) => setSelectedSkillId(e.target.value)}
                >
                  {filteredCatalog.map((sk) => (
                    <MenuItem key={sk.id} value={sk.id}>
                      {sk.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" fullWidth>
                <InputLabel>Role</InputLabel>
                <Select
                  label="Role"
                  value={skillType}
                  onChange={(e) => setSkillType(e.target.value)}
                >
                  <MenuItem value="teach">I Can Teach This</MenuItem>
                  <MenuItem value="learn">I Want to Learn This</MenuItem>
                </Select>
              </FormControl>

              <FormControl size="small" fullWidth>
                <InputLabel>Proficiency</InputLabel>
                <Select
                  label="Proficiency"
                  value={proficiency}
                  onChange={(e) => setProficiency(e.target.value)}
                >
                  <MenuItem value="beginner">Beginner</MenuItem>
                  <MenuItem value="intermediate">Intermediate</MenuItem>
                  <MenuItem value="advanced">Advanced</MenuItem>
                </Select>
              </FormControl>

              <Button
                type="submit"
                variant="contained"
                disabled={submitting}
                startIcon={<Plus className="w-4 h-4" />}
                sx={{
                  height: 40,
                  background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)',
                }}
              >
                {submitting ? 'Adding...' : 'Add Skill'}
              </Button>
            </div>
          </form>

          {/* Teach & Learn Lists */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="glass-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white">
                    Skills I Can Teach ({teachSkills.length})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Topics you are comfortable mentoring fellow students in.
                  </p>
                </div>
              </div>

              {teachSkills.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">No teach skills added yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {teachSkills.map((sk) => (
                    <div
                      key={sk.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SkillBadge skill={sk} variant="teach" showProficiency />
                        <span className="text-xs text-slate-400 truncate">{sk.category}</span>
                      </div>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleRemoveSkill(sk.id)}
                        aria-label={`Remove ${sk.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-card p-6 space-y-4">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">
                  Skills I Want to Learn ({learnSkills.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Topics you want to pick up through peer exchanges.
                </p>
              </div>

              {learnSkills.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">No learn skills added yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {learnSkills.map((sk) => (
                    <div
                      key={sk.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SkillBadge skill={sk} variant="learn" showProficiency />
                        <span className="text-xs text-slate-400 truncate">{sk.category}</span>
                      </div>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleRemoveSkill(sk.id)}
                        aria-label={`Remove ${sk.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3000}
        onClose={() => setToast('')}
        message={toast}
      />
    </AppShell>
  );
}
