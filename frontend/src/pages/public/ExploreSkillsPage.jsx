import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import { BookOpen, GraduationCap, Search, Users } from 'lucide-react';
import PublicLayout from '../../components/PublicLayout';
import api from '../../services/api';

export default function ExploreSkillsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [skills, setSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || 'all'
  );
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get('/skills')
      .then((res) => {
        setSkills(res.data.skills || []);
        setCategories(res.data.categories || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filteredSkills = useMemo(() => {
    return skills.filter((sk) => {
      const matchesCategory =
        selectedCategory === 'all' || sk.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        sk.name.toLowerCase().includes(q) ||
        sk.description?.toLowerCase().includes(q) ||
        sk.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [skills, selectedCategory, search]);

  const handleCategoryChange = (value) => {
    setSelectedCategory(value);
    if (value === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', value);
    }
    setSearchParams(searchParams);
  };

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Explore Skills Catalog
            </h1>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              Browse peer-taught skills across categories and find students teaching or learning
              each topic.
            </p>
          </div>
          <Button component={Link} to="/students" variant="outlined">
            Browse Student Profiles
          </Button>
        </div>

        <div className="glass-card p-4 flex flex-col sm:flex-row gap-3">
          <TextField
            size="small"
            fullWidth
            placeholder="Search skills by name or keyword (e.g. Python, UI/UX, AWS)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search className="w-4 h-4 text-slate-400" />
                </InputAdornment>
              ),
            }}
          />
          <FormControl size="small" sx={{ minWidth: 240 }}>
            <InputLabel>Category</InputLabel>
            <Select
              label="Category"
              value={selectedCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
            >
              <MenuItem value="all">All Categories</MenuItem>
              {categories.map((cat) => (
                <MenuItem key={cat} value={cat}>
                  {cat}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </div>

        {error && <Alert severity="error">{error}</Alert>}

        {loading ? (
          <div className="flex justify-center py-16">
            <CircularProgress />
          </div>
        ) : filteredSkills.length === 0 ? (
          <div className="glass-card p-10 text-center text-slate-500 dark:text-slate-400">
            No skills matched your search criteria.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredSkills.map((skill) => (
              <div
                key={skill.id}
                className="glass-card p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <h3 className="font-bold text-slate-900 dark:text-white">{skill.name}</h3>
                    </div>
                    <Chip label={skill.category} size="small" variant="outlined" />
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                    {skill.description || 'Collaborative peer-to-peer skill exchange topic.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                      <strong>{skill.mentorsCount}</strong> teaching
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-purple-600" />
                      <strong>{skill.learnersCount}</strong> learning
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      component={Link}
                      to={`/students?skillId=${skill.id}&roleMode=teach`}
                      variant="outlined"
                      size="small"
                      fullWidth
                    >
                      Find Mentors
                    </Button>
                    <Button
                      component={Link}
                      to={`/students?skillId=${skill.id}&roleMode=learn`}
                      variant="text"
                      size="small"
                      fullWidth
                    >
                      Find Learners
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
