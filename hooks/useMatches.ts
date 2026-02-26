import { useEffect } from 'react';
import { useAppStore } from '../store';
import { subscribeToMatches } from '../services/matches';

export function useMatches() {
  const { user, matches, setMatches } = useAppStore();

  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeToMatches(user.uid, setMatches);
    return unsubscribe;
  }, [user?.uid]);

  return { matches };
}
