import { useEffect, useState } from 'react';
import { useDebounce } from 'react-use';
import PropTypes from 'prop-types';
import Search from './search.jsx';
import Spinner from './spinner.jsx';
import MovieCard from './MovieCard.jsx';
import AppLink from './AppLink.jsx';
import PopularSearches from './PopularSearches.jsx';
import { updateSearchCount } from '../appwrite.js';
import { fetchTMDB } from '../lib/tmdb.js';
import { browseHref, navigate } from '../lib/navigation.js';

export default function Catalog({ route, active }) {
  const { type, query, page } = route;
  const [searchTerm, setSearchTerm] = useState(query);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [totalPages, setTotalPages] = useState(1);
  const [retry, setRetry] = useState(0);

  useEffect(() => { setSearchTerm(query); }, [query]);
  useDebounce(() => {
    if (active && searchTerm.trim() !== query) navigate(browseHref(type, searchTerm.trim()), { replace: true });
  }, 500, [searchTerm, active]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    const params = new URLSearchParams({ page: String(page), include_adult: 'false' });
    if (query) params.set('query', query);
    else params.set('sort_by', 'popularity.desc');
    fetchTMDB(`/${query ? 'search' : 'discover'}/${type}?${params}`, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        const results = data.results || [];
        setCatalog(results);
        setTotalPages(Math.min(data.total_pages || 1, 500));
        if (query && type === 'movie' && page === 1 && results.length) void updateSearchCount(query, results[0]);
      })
      .catch((failure) => { if (!controller.signal.aborted) setError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [query, type, page, retry]);

  return <div className="wrapper catalog-wrapper">
    <header className="discovery-header">
      <img className="hero-art" src="/hero.png" alt="" />
      <p className="eyebrow">A little escape. A great story.</p>
      <h1 data-page-heading tabIndex={-1}>Find your next <span className="text-gradient">great watch.</span></h1>
      <p className="header-description">Explore movies and series. Choose a title and settle in.</p>
      <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
    </header>
    {type === 'movie' && !query && <PopularSearches id="catalog-popular" />}
    <section className="all-movies" aria-labelledby="catalog-heading" aria-busy={loading}>
      <div className="catalog-heading"><h2 id="catalog-heading">{query ? `Results for “${query}”` : type === 'movie' ? 'Popular movies' : 'Popular series'}</h2><span className="catalog-kind">{type === 'movie' ? 'Movies' : 'Series'}</span></div>
      <div role="status" aria-live="polite">
        {loading && <Spinner />}
        {!loading && error && <div className="state-panel"><p>{error}</p><button className="secondary-button" onClick={() => setRetry((value) => value + 1)}>Try again</button></div>}
        {!loading && !error && !catalog.length && <p className="state-panel">No titles found. Try a different search.</p>}
      </div>
      {!loading && !error && catalog.length > 0 && <>
        <ul>{catalog.map((movie) => <MovieCard key={`${type}-${movie.id}`} movie={movie} type={type} />)}</ul>
        <nav className="pagination" aria-label="Catalog pages">
          {page > 1 ? <AppLink className="secondary-button" href={browseHref(type, query, page - 1)}>Previous</AppLink> : <span className="secondary-button disabled-control" aria-disabled="true">Previous</span>}
          <span>Page {page} of {totalPages}</span>
          {page < totalPages ? <AppLink className="secondary-button" href={browseHref(type, query, page + 1)}>Next</AppLink> : <span className="secondary-button disabled-control" aria-disabled="true">Next</span>}
        </nav>
      </>}
    </section>
  </div>;
}

Catalog.propTypes = { route: PropTypes.shape({ type: PropTypes.oneOf(['movie', 'tv']).isRequired, query: PropTypes.string.isRequired, page: PropTypes.number.isRequired }).isRequired, active: PropTypes.bool.isRequired };
