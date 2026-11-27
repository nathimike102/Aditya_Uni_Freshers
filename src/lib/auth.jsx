import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut as fbSignOut } from 'firebase/auth';
import { auth, authReady } from '../firebase';
import { checkIsAdmin, getProfile, subscribeEvent } from './db';
import { withDefaults } from './event';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [event, setEvent] = useState(() => withDefaults(null));
  const [eventLoaded, setEventLoaded] = useState(false);

  useEffect(
    () =>
      subscribeEvent((value) => {
        setEvent(value);
        setEventLoaded(true);
      }),
    [],
  );

  useEffect(() => {
    let cancelled = false;
    let unsubscribe = () => {};
    authReady.then(() => {
      unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
        if (!nextUser) {
          if (!cancelled) {
            setUser(null);
            setProfile(null);
            setIsAdmin(false);
            setAuthLoading(false);
          }
          return;
        }
        const [admin, prof] = await Promise.all([checkIsAdmin(nextUser.uid), getProfile(nextUser.uid)]);
        if (cancelled) return;
        setUser(nextUser);
        setIsAdmin(admin);
        setProfile(prof);
        setAuthLoading(false);
      });
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return null;
    const prof = await getProfile(auth.currentUser.uid);
    setProfile(prof);
    return prof;
  }, []);

  const signOut = useCallback(() => fbSignOut(auth), []);

  const displayName = profile?.displayName || user?.displayName || user?.email?.split('@')[0] || '';

  const value = useMemo(
    () => ({
      user,
      profile,
      displayName,
      firstName: displayName.split(' ')[0],
      isAdmin,
      loading: authLoading,
      event,
      eventLoaded,
      refreshProfile,
      signOut,
    }),
    [user, profile, displayName, isAdmin, authLoading, event, eventLoaded, refreshProfile, signOut],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
};
