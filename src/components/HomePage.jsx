import { useFeed } from '../lib/useFeed.js';
import { isUpcoming } from '../lib/player.js';
import { browseHref, titleHref, watchHref } from '../lib/navigation.js';
import AppLink from './AppLink.jsx';
import MediaRow from './MediaRow.jsx';
import PopularSearches from './PopularSearches.jsx';

export default function HomePage() {
  const trending = useFeed('/trending/movie/week');
  const movies = useFeed('/movie/popular');
  const series = useFeed('/tv/popular');
  const candidates = [...trending.items, ...movies.items];
  const released = (item) => item.release_date && !isUpcoming(item.release_date);
  const featured = candidates.find((item) => item.backdrop_path && released(item))
    || candidates.find(released) || candidates.find((item) => item.backdrop_path) || candidates[0];
  const canPlay = featured && released(featured);
  const loadingFeature = !featured && (trending.loading || movies.loading);

  return <div className="home-page">
    <section className={`featured-banner${featured ? '' : ' featured-empty'}`} aria-labelledby="featured-title" aria-busy={loadingFeature}>
      {featured?.backdrop_path && <img className="featured-backdrop" src={`https://image.tmdb.org/t/p/w1280${featured.backdrop_path}`} alt="" decoding="async" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}
      <div className="featured-shade" />
      <div className="featured-copy content-container">
        <p className="featured-eyebrow"><span aria-hidden="true" />{loadingFeature ? 'Finding your next watch' : 'Featured movie'}</p>
        <h1 id="featured-title" data-page-heading tabIndex={-1}>{featured?.title || (loadingFeature ? 'Your next great watch.' : 'A story for every night.')}</h1>
        {featured && <div className="featured-meta"><span className="featured-rating">★ {featured.vote_average ? featured.vote_average.toFixed(1) : 'N/A'}</span><span>{featured.release_date?.slice(0, 4) || 'Coming soon'}</span><span className="featured-format">Movie</span></div>}
        <p className="featured-overview">{featured?.overview || (loadingFeature ? 'Finding something worth staying in for…' : 'Explore the latest movies, find a familiar favorite, or get lost in a new series.')}</p>
        <div className="featured-actions">
          {featured ? <>
            {canPlay && <AppLink className="primary-button play-button" href={watchHref('movie', featured.id)} data-focus-id="featured-play"><span aria-hidden="true">▶</span> Play movie</AppLink>}
            <AppLink className="featured-info secondary-button" href={titleHref('movie', featured.id)} data-focus-id="featured-info"><span className="info-symbol" aria-hidden="true">i</span> More info</AppLink>
          </> : !loadingFeature && <AppLink className="primary-button" href={browseHref()}>Explore movies</AppLink>}
        </div>
      </div>
    </section>

    <div className="home-rows content-container">
      <PopularSearches id="home-popular" />
      <MediaRow id="trending-movies" title="Trending movies" type="movie" feed={trending} />
      <MediaRow id="popular-movies" title="Popular movies" type="movie" feed={movies} />
      <MediaRow id="popular-series" title="Popular series" type="tv" feed={series} />
    </div>
  </div>;
}
