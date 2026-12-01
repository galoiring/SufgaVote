import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api, { tokens } from '../lib/api';

const AppContext = createContext(null);

const ME_CACHE = 'sv.me';
const readCachedMe = () => {
  try { return JSON.parse(localStorage.getItem(ME_CACHE)) || null; } catch { return null; }
};
const writeCachedMe = (me) => {
  try {
    if (me) localStorage.setItem(ME_CACHE, JSON.stringify(me));
    else localStorage.removeItem(ME_CACHE);
  } catch { /* ignore */ }
};

/**
 * Holds the public contest status (phase, event details, registration count)
 * and the signed-in couple, if any.
 */
export function AppProvider({ children }) {
  const [status, setStatus] = useState(null);
  const [statusError, setStatusError] = useState(null);
  const [slowServer, setSlowServer] = useState(false);
  const [me, setMeState] = useState(() => (tokens.couple ? readCachedMe() : null));
  const [meLoading, setMeLoading] = useState(() => Boolean(tokens.couple));
  const statusLoaded = useRef(false);

  const setMe = useCallback((user) => {
    setMeState(user);
    writeCachedMe(user);
  }, []);

  const refreshStatus = useCallback(async () => {
    const slowTimer = setTimeout(() => { if (!statusLoaded.current) setSlowServer(true); }, 3500);
    try {
      const res = await api.status();
      statusLoaded.current = true;
      setStatus(res.data);
      setStatusError(null);
      return res.data;
    } catch (err) {
      setStatusError(err);
      return null;
    } finally {
      clearTimeout(slowTimer);
      setSlowServer(false);
    }
  }, []);

  const signOut = useCallback(() => {
    tokens.couple = null;
    setMe(null);
  }, [setMe]);

  const refreshMe = useCallback(async () => {
    const token = tokens.couple;
    if (!token) {
      setMeLoading(false);
      return null;
    }
    try {
      const res = await api.me();
      // Ignore the answer if the couple signed in again while this request was in flight
      if (tokens.couple !== token) return null;
      setMe(res.user);
      return res.user;
    } catch (err) {
      if (err.status === 401 && tokens.couple === token) signOut();
      return null;
    } finally {
      setMeLoading(false);
    }
  }, [setMe, signOut]);

  const signIn = useCallback((token, user) => {
    tokens.couple = token;
    setMe(user);
  }, [setMe]);

  useEffect(() => {
    refreshStatus();
    refreshMe();
    // Keep phase fresh (e.g. admin opens voting) while the page is visible
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') refreshStatus();
    }, 20000);
    const onVisible = () => { if (document.visibilityState === 'visible') refreshStatus(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshStatus, refreshMe]);

  const value = useMemo(() => ({
    status, statusError, slowServer, refreshStatus,
    me, meLoading, setMe, refreshMe, signIn, signOut,
  }), [status, statusError, slowServer, refreshStatus, me, meLoading, setMe, refreshMe, signIn, signOut]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
