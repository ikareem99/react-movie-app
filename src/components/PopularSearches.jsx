import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { getTrendingMovies } from '../appwrite.js';
import { titleHref } from '../lib/navigation.js';
import AppLink from './AppLink.jsx';

export default function PopularSearches({ id }) {
  const [movies, setMovies] = useState([]);

  useEffect(() => {
    let active = true;
    getTrendingMovies().then((results) => {
      if (active) setMovies((Array.isArray(results) ? results : []).filter((movie) => Number.isSafeInteger(movie.movie_id) && movie.movie_id > 0).slice(0, 5));
    });
    return () => { active = false; };
  }, []);

  if (!movies.length) return null;

  return <section className="popular-searches" aria-labelledby={`${id}-heading`}>
    <h2 id={`${id}-heading`}>Popular searches</h2>
    <ol className="ranked-searches hide-scrollbar" aria-label="Most searched movies">
      {movies.map((movie, index) => <li key={movie.$id}>
        <AppLink className="ranked-search-link" href={titleHref('movie', movie.movie_id)} aria-label={`View ${movie.searchTerm || 'movie'}`} data-focus-id={`${id}-${movie.$id}`}>
          <span className="search-rank" aria-hidden="true">{index + 1}</span>
          <img src={movie.poster_url || '/no-movie.png'} alt="" loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = '/no-movie.png'; }} />
        </AppLink>
      </li>)}
    </ol>
  </section>;
}

PopularSearches.propTypes = { id: PropTypes.string.isRequired };
