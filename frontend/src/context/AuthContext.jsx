import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isFrontendSupabaseConfigured, supabase } from '../lib/supabase';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const refreshProfile = useCallback(async () => {
    if (!supabase) {
      setUser(null);
      setLoading(false);
      return null;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const currentSession = sessionData?.session || null;
    setSession(currentSession);

    if (!currentSession) {
      setUser(null);
      setUnreadNotifications(0);
      setUnreadMessages(0);
      setLoading(false);
      return null;
    }

    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setUnreadNotifications(data.user.unreadNotifications || 0);
      setUnreadMessages(data.user.unreadMessages || 0);
      return data.user;
    } catch (err) {
      console.error('Failed to load profile:', err.message);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    refreshProfile();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        refreshProfile();
      } else {
        setUser(null);
        setUnreadNotifications(0);
        setUnreadMessages(0);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [refreshProfile]);

  const registerStudent = async ({ name, email, password, college, department, avatarFile }) => {
    if (!supabase) {
      throw new Error(
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.'
      );
    }

    // 1. Register via Express backend (enforces role='student' and confirms Supabase Auth user)
    await api.post('/auth/register', {
      name: name.trim(),
      email: email.trim(),
      password,
      college: college.trim(),
      department: department.trim(),
    });

    // 2. Establish real Supabase Auth JWT session
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);

    // 3. Upload optional avatar to Supabase Storage
    if (avatarFile) {
      const formData = new FormData();
      formData.append('avatar', avatarFile);
      await api.post('/users/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }

    const profile = await refreshProfile();
    return { ...data, profile };
  };

  const login = async ({ email, password }) => {
    if (!supabase) {
      throw new Error(
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.'
      );
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);

    const profile = await refreshProfile();
    if (!profile) {
      await supabase.auth.signOut();
      throw new Error('Account is inactive or unable to load profile.');
    }
    return { ...data, profile };
  };

  const logout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setUnreadNotifications(0);
    setUnreadMessages(0);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        loading,
        isConfigured: isFrontendSupabaseConfigured,
        unreadNotifications,
        unreadMessages,
        setUnreadNotifications,
        setUnreadMessages,
        refreshProfile,
        registerStudent,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
