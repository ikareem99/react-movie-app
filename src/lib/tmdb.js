const API_BASE = 'https://api.themoviedb.org/3';

export async function fetchTMDB(path, signal) {
  const token = import.meta.env.VITE_TMDB_API_KEY;
  if (!token) throw new Error('The movie catalog is not configured. Add the TMDB token and restart the app.');
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { accept: 'application/json', Authorization: `Bearer ${token}` }, signal,
  });
  if (!response.ok) {
    throw new Error(response.status === 429 ? 'The catalog is busy. Please try again in a moment.' : 'We could not load the catalog. Please try again.');
  }
  return response.json();
}
