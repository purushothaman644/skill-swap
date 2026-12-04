import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Snackbar,
  Tab,
  Tabs,
  TextField,
} from '@mui/material';
import { Edit, FolderPlus, Plus, Trash2 } from 'lucide-react';
import AppShell from '../../components/AppShell';
import api from '../../services/api';

export default function ManageSkillsPage() {
  const [tab, setTab] = useState('skills');
  const [skills, setSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Skill Modal
  const [skillModal, setSkillModal] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [skillForm, setSkillForm] = useState({
    name: '',
    category: 'Programming & Development',
    description: '',
    is_active: true,
  });

  // Category Modals
  const [catModal, setCatModal] = useState(false);
  const [catForm, setCatForm] = useState({
    name: '',
    starterSkillName: '',
    starterSkillDescription: '',
  });
  const [renameModal, setRenameModal] = useState(null);
  const [newCatName, setNewCatName] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [skRes, catRes] = await Promise.all([
        api.get('/admin/skills'),
        api.get('/admin/categories'),
      ]);
      setSkills(skRes.data.skills || []);
      setCategories(catRes.data.categories || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreateSkill = () => {
    setEditingSkill(null);
    setSkillForm({
      name: '',
      category: categories[0]?.name || 'Programming & Development',
      description: '',
      is_active: true,
    });
    setSkillModal(true);
  };

  const openEditSkill = (sk) => {
    setEditingSkill(sk);
    setSkillForm({
      name: sk.name,
      category: sk.category,
      description: sk.description || '',
      is_active: sk.is_active,
    });
    setSkillModal(true);
  };

  const handleSaveSkill = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingSkill) {
        await api.patch(`/admin/skills/${editingSkill.id}`, skillForm);
        setToast('Skill updated.');
      } else {
        await api.post('/admin/skills', skillForm);
        setToast('Skill created.');
      }
      setSkillModal(false);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteSkill = async (sk) => {
    try {
      await api.delete(`/admin/skills/${sk.id}`);
      setToast(`Deleted "${sk.name}".`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/admin/categories', catForm);
      setCatModal(false);
      setCatForm({ name: '', starterSkillName: '', starterSkillDescription: '' });
      setToast('Category and starter skill created.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRenameCategory = async (e) => {
    e.preventDefault();
    if (!renameModal || !newCatName.trim()) return;
    try {
      await api.patch('/admin/categories/rename', {
        oldName: renameModal.name,
        newName: newCatName.trim(),
      });
      setRenameModal(null);
      setToast('Category renamed across skills.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleCategory = async (cat) => {
    const nextActive = cat.activeSkills === 0;
    try {
      await api.patch('/admin/categories/status', {
        categoryName: cat.name,
        is_active: nextActive,
      });
      setToast(`Category "${cat.name}" ${nextActive ? 'activated' : 'disabled'}.`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AppShell
      title="Manage Skills & Categories"
      subtitle="Add, edit, toggle, or remove skills and organize skill categories."
      actions={
        <div className="flex gap-2">
          <Button
            size="small"
            variant="outlined"
            startIcon={<FolderPlus className="w-4 h-4" />}
            onClick={() => setCatModal(true)}
          >
            New Category
          </Button>
          <Button
            size="small"
            variant="contained"
            startIcon={<Plus className="w-4 h-4" />}
            onClick={openCreateSkill}
            sx={{ background: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)' }}
          >
            Add Skill
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="glass-card px-4 pt-2">
          <Tabs value={tab} onChange={(_e, v) => setTab(v)}>
            <Tab value="skills" label={`Skills Catalog (${skills.length})`} />
            <Tab value="categories" label={`Skill Categories (${categories.length})`} />
          </Tabs>
        </div>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <div className="flex justify-center py-16">
            <CircularProgress />
          </div>
        ) : tab === 'skills' ? (
          <div className="glass-card overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Skill</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Usage</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {skills.map((sk) => (
                  <tr key={sk.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{sk.name}</p>
                      <p className="text-xs text-slate-500 truncate max-w-xs">{sk.description}</p>
                    </td>
                    <td className="py-3 px-4 text-xs">{sk.category}</td>
                    <td className="py-3 px-4 text-xs">
                      {sk.teachCount} teaching • {sk.learnCount} learning
                    </td>
                    <td className="py-3 px-4">
                      <Chip
                        size="small"
                        label={sk.is_active ? 'Active' : 'Hidden'}
                        color={sk.is_active ? 'success' : 'default'}
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <IconButton size="small" onClick={() => openEditSkill(sk)}>
                        <Edit className="w-4 h-4" />
                      </IconButton>
                      <IconButton size="small" color="error" onClick={() => handleDeleteSkill(sk)}>
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat) => (
              <div key={cat.name} className="glass-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">{cat.name}</h3>
                    <p className="text-xs text-slate-500">
                      {cat.activeSkills} active of {cat.totalSkills} skills
                    </p>
                  </div>
                  <Chip
                    size="small"
                    label={cat.activeSkills > 0 ? 'Active' : 'Inactive'}
                    color={cat.activeSkills > 0 ? 'success' : 'default'}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {cat.skills.slice(0, 5).map((s) => (
                    <span
                      key={s.id}
                      className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800"
                    >
                      {s.name}
                    </span>
                  ))}
                  {cat.skills.length > 5 && (
                    <span className="text-[11px] text-slate-400">+{cat.skills.length - 5} more</span>
                  )}
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => {
                      setRenameModal(cat);
                      setNewCatName(cat.name);
                    }}
                  >
                    Rename
                  </Button>
                  <Button size="small" onClick={() => handleToggleCategory(cat)}>
                    {cat.activeSkills > 0 ? 'Disable All' : 'Enable All'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Skill Create/Edit Modal */}
      <Dialog open={skillModal} onClose={() => setSkillModal(false)} fullWidth maxWidth="sm">
        <form onSubmit={handleSaveSkill}>
          <DialogTitle>{editingSkill ? 'Edit Skill' : 'Add New Skill'}</DialogTitle>
          <DialogContent className="space-y-4 pt-2">
            <TextField
              label="Skill Name"
              required
              fullWidth
              margin="dense"
              value={skillForm.name}
              onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
            />
            <TextField
              label="Category"
              required
              fullWidth
              value={skillForm.category}
              onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })}
              helperText="Enter an existing or new category name"
            />
            <TextField
              label="Description"
              multiline
              rows={3}
              fullWidth
              value={skillForm.description}
              onChange={(e) => setSkillForm({ ...skillForm, description: e.target.value })}
            />
          </DialogContent>
          <DialogActions className="px-6 pb-4">
            <Button onClick={() => setSkillModal(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Save Skill
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* New Category Modal */}
      <Dialog open={catModal} onClose={() => setCatModal(false)} fullWidth maxWidth="sm">
        <form onSubmit={handleCreateCategory}>
          <DialogTitle>Create Skill Category</DialogTitle>
          <DialogContent className="space-y-4 pt-2">
            <TextField
              label="Category Name"
              required
              fullWidth
              margin="dense"
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              placeholder="e.g. AI & Machine Learning"
            />
            <TextField
              label="Initial Starter Skill"
              required
              fullWidth
              value={catForm.starterSkillName}
              onChange={(e) => setCatForm({ ...catForm, starterSkillName: e.target.value })}
              placeholder="e.g. Prompt Engineering"
            />
            <TextField
              label="Starter Skill Description"
              multiline
              rows={2}
              fullWidth
              value={catForm.starterSkillDescription}
              onChange={(e) =>
                setCatForm({ ...catForm, starterSkillDescription: e.target.value })
              }
            />
          </DialogContent>
          <DialogActions className="px-6 pb-4">
            <Button onClick={() => setCatModal(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Create Category
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Rename Category Modal */}
      <Dialog open={Boolean(renameModal)} onClose={() => setRenameModal(null)} fullWidth maxWidth="xs">
        <form onSubmit={handleRenameCategory}>
          <DialogTitle>Rename Category</DialogTitle>
          <DialogContent className="pt-2">
            <TextField
              label="New Category Name"
              required
              fullWidth
              margin="dense"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
            />
          </DialogContent>
          <DialogActions className="px-6 pb-4">
            <Button onClick={() => setRenameModal(null)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Rename
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3500}
        onClose={() => setToast('')}
        message={toast}
      />
    </AppShell>
  );
}
