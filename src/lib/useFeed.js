import { useEffect, useState } from 'react';
import { fetchTMDB } from './tmdb.js';

export function useFeed(endpoint) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetchTMDB(endpoint, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setItems((data.results || []).filter((item) => Number.isSafeInteger(item.id) && item.id > 0 && !item.adult));
      })
      .catch((failure) => { if (!controller.signal.aborted) setError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [endpoint, attempt]);

  return { items, loading, error, retry: () => setAttempt((value) => value + 1) };
}
