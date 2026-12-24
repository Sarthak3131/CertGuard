import { useCallback, useEffect, useRef, useState } from 'react';

export function useAsyncData(load, dependencies = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const hasData = useRef(false);

  const refresh = useCallback(async () => {
    if (!hasData.current) setLoading(true);
    else setRefreshing(true);
    setError('');
    try {
      setData(await load());
      hasData.current = true;
    } catch (requestError) {
      setError(requestError);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [load]);

  useEffect(() => {
    refresh();
  }, [refresh, ...dependencies]);

  useEffect(() => {
    window.addEventListener('certguard:refresh', refresh);
    return () => window.removeEventListener('certguard:refresh', refresh);
  }, [refresh]);

  return { data, error, loading, refreshing, refresh };
}
