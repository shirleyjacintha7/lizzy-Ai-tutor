import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from './api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('token'));
  const applyTheme = (t) => { document.documentElement.classList.toggle('dark', t === 'dark'); localStorage.theme = t; };
  const refresh = useCallback(async () => {
    try { const { data } = await api.get('/auth/me'); setUser(data.user); applyTheme(data.user.prefs?.theme || localStorage.theme || 'light'); }
    catch { localStorage.removeItem('token'); setUser(null); } finally { setLoading(false); }
  }, []);
  useEffect(() => { if (localStorage.getItem('token')) refresh(); }, [refresh]);
  const signIn = (data) => { localStorage.setItem('token', data.token); setUser(data.user); applyTheme(data.user.prefs?.theme || 'light'); };
  const signOut = () => { localStorage.removeItem('token'); setUser(null); };
  const savePrefs = async (prefs) => { const { data } = await api.patch('/auth/me', { prefs }); setUser(data.user); if (prefs.theme) applyTheme(prefs.theme); return data.user; };
  return <Ctx.Provider value={{ user, loading, signIn, signOut, refresh, savePrefs, setUser }}>{children}</Ctx.Provider>;
}
