import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI, enrollmentAPI, courseAPI, notificationAPI } from '../api/axiosClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('learnhub_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('learnhub_token'));
  const [unreadCount, setUnreadCount] = useState(0);
  const [sidebarCourses, setSidebarCourses] = useState([]);
  const [loading, setLoading] = useState(false);

  const refreshSidebar = useCallback(async (currentUser) => {
    if (!currentUser) { setSidebarCourses([]); setUnreadCount(0); return; }
    try {
      const [coursesRes, notifRes] = await Promise.allSettled([
        courseAPI.list(),
        notificationAPI.unreadCount(currentUser.id),
      ]);
      if (notifRes.status === 'fulfilled') {
        setUnreadCount(notifRes.value.data?.count || 0);
      }
      if (coursesRes.status === 'fulfilled') {
        const all = coursesRes.value.data || [];
        if (currentUser.role === 'STUDENT') {
          try {
            const enRes = await enrollmentAPI.list({ studentId: currentUser.id });
            const ids = new Set((enRes.data || []).map((e) => e.courseId));
            setSidebarCourses(all.filter((c) => ids.has(c.id)));
          } catch {
            setSidebarCourses(all.slice(0, 6));
          }
        } else if (currentUser.role === 'INSTRUCTOR') {
          setSidebarCourses(all.filter((c) => c.instructorId === currentUser.id));
        } else {
          setSidebarCourses(all.slice(0, 8));
        }
      }
    } catch { /* ignore when backend is offline */ }
  }, []);

  useEffect(() => {
    refreshSidebar(user);
  }, [user, refreshSidebar]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await authAPI.login({ email, password });
      const { token: jwt, user: u } = res.data;
      localStorage.setItem('learnhub_token', jwt);
      localStorage.setItem('learnhub_user', JSON.stringify(u));
      setToken(jwt);
      setUser(u);
      return u;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    try {
      const res = await authAPI.register(payload);
      const { token: jwt, user: u } = res.data;
      localStorage.setItem('learnhub_token', jwt);
      localStorage.setItem('learnhub_user', JSON.stringify(u));
      setToken(jwt);
      setUser(u);
      return u;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('learnhub_token');
    localStorage.removeItem('learnhub_user');
    setToken(null);
    setUser(null);
    setUnreadCount(0);
    setSidebarCourses([]);
  };

  const updateLocalUser = (updates) => {
    const merged = { ...user, ...updates };
    setUser(merged);
    localStorage.setItem('learnhub_user', JSON.stringify(merged));
  };

  return (
    <AuthContext.Provider value={{
      user, token, loading, unreadCount, sidebarCourses,
      login, register, logout, updateLocalUser, refreshSidebar,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
