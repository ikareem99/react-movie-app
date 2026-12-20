import PropTypes from 'prop-types';
import AppLink from './AppLink.jsx';
import { titleHref } from '../lib/navigation.js';

const MovieCard = ({ movie, type, focusScope = '' }) => {
  const title = movie.title || movie.name || 'Untitled';
  const date = movie.release_date || movie.first_air_date;
  return (
    <li>
      <AppLink className="movie-card" href={titleHref(type, movie.id)} data-focus-id={`${focusScope ? `${focusScope}-` : ''}${type}-${movie.id}`} aria-label={`View ${title}`}>
        <span className="poster-wrap">
          <img className="poster" loading="lazy" src={movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : '/no-movie.png'}
            alt="" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = '/no-movie.png'; }} />
          <span className="card-play" aria-hidden="true">More info ↗</span>
        </span>
        <span className="card-title">{title}</span>
        <span className="content"><span className="card-rating">★ {movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A'}</span><span>{date ? date.slice(0, 4) : 'TBA'}</span><span className="card-language">{movie.original_language || '—'}</span></span>
      </AppLink>
    </li>
  );
};

MovieCard.propTypes = {
  movie: PropTypes.shape({ id: PropTypes.number.isRequired, title: PropTypes.string, name: PropTypes.string, release_date: PropTypes.string, first_air_date: PropTypes.string, vote_average: PropTypes.number, poster_path: PropTypes.string, original_language: PropTypes.string }).isRequired,
  type: PropTypes.oneOf(['movie', 'tv']).isRequired,
  focusScope: PropTypes.string,
};
export default MovieCard;
