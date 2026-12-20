import { useCallback, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import AppLink from './AppLink.jsx';
import MovieCard from './MovieCard.jsx';
import Spinner from './spinner.jsx';
import TitleSynopsis from './TitleSynopsis.jsx';
import WatchPlayer from './WatchPlayer.jsx';
import { fetchTMDB } from '../lib/tmdb.js';
import { isUpcoming } from '../lib/player.js';
import { browseHref, goBack, navigate, titleHref, watchHref } from '../lib/navigation.js';

const imageUrl = (path, size = 'w500') => path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
const playable = (entry) => !isUpcoming(entry.air_date);
const EPISODE_BATCH_SIZE = 10;

export default function TitlePage({ route }) {
  const { type, id, view } = route;
  const [details, setDetails] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [season, setSeason] = useState(view === 'watch' && type === 'tv' ? route.season : null);
  const [episodes, setEpisodes] = useState([]);
  const [visibleEpisodeCount, setVisibleEpisodeCount] = useState(EPISODE_BATCH_SIZE);
  const [episodeSeason, setEpisodeSeason] = useState(null);
  const [episodeLoading, setEpisodeLoading] = useState(false);
  const [episodeError, setEpisodeError] = useState('');
  const [episodeRetry, setEpisodeRetry] = useState(0);
  const [recommendations, setRecommendations] = useState(null);
  const [recommendationError, setRecommendationError] = useState('');
  const [recommendationRetry, setRecommendationRetry] = useState(0);
  const title = details?.title || details?.name || 'Loading title…';
  const closePlayer = useCallback(() => {
    const infoPage = titleHref(type, id);
    if (window.history.state?.from === infoPage) goBack(infoPage);
    else navigate(infoPage, { replace: true });
  }, [type, id]);
  const seasons = (details?.seasons || []).filter((entry) => entry.episode_count > 0).sort((a, b) => a.season_number - b.season_number);
  const firstEpisode = episodes.find(playable);
  const selectedEpisode = episodes.find((entry) => entry.episode_number === route.episode);
  const canPlay = Boolean(details && (type === 'movie' ? !isUpcoming(details.release_date) : !episodeLoading && !episodeError && episodeSeason === season && firstEpisode));
  const activeEpisode = !episodeLoading && episodeSeason === route.season && selectedEpisode && playable(selectedEpisode);
  const canShowPlayer = Boolean(details && (type === 'movie' ? canPlay : activeEpisode));
  const nextEpisode = episodes.find((entry) => entry.episode_number > route.episode && playable(entry));
  const nextSeason = seasons.find((entry) => entry.season_number > route.season && !isUpcoming(entry.air_date));
  const nextHref = type === 'tv' && (nextEpisode
    ? watchHref(type, id, season, nextEpisode.episode_number)
    : nextSeason ? watchHref(type, id, nextSeason.season_number, 1) : null);

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    fetchTMDB(`/${type}/${id}?append_to_response=credits`, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setDetails(data);
        const available = (data.seasons || []).filter((entry) => entry.episode_count > 0);
        setSeason((current) => current ?? (available.find((entry) => entry.season_number > 0) || available[0])?.season_number ?? null);
      })
      .catch((failure) => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [type, id, retry]);

  useEffect(() => {
    if (view === 'watch' && type === 'tv') setSeason(route.season);
  }, [view, type, route.season]);

  useEffect(() => {
    if (type !== 'tv' || season === null || !details) return;
    const controller = new AbortController();
    setEpisodeLoading(true); setEpisodeError(''); setEpisodes([]); setEpisodeSeason(null);
    setVisibleEpisodeCount(EPISODE_BATCH_SIZE);
    if (!details.seasons?.some((entry) => entry.season_number === season && entry.episode_count > 0)) {
      setEpisodeError('This season is not available. Choose another season.');
      setEpisodeLoading(false);
      return;
    }
    fetchTMDB(`/tv/${id}/season/${season}`, controller.signal)
      .then((data) => { if (!controller.signal.aborted) { setEpisodes(data.episodes || []); setEpisodeSeason(season); } })
      .catch((failure) => { if (!controller.signal.aborted) setEpisodeError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setEpisodeLoading(false); });
    return () => controller.abort();
  }, [type, id, season, episodeRetry, details]);

  useEffect(() => {
    if (view !== 'title' || recommendations !== null) return;
    const controller = new AbortController();
    setRecommendationError('');
    async function load() {
      let data = await fetchTMDB(`/${type}/${id}/recommendations`, controller.signal);
      if (!data.results?.length) data = await fetchTMDB(`/${type}/${id}/similar`, controller.signal);
      if (!controller.signal.aborted) setRecommendations((data.results || []).filter((entry) => entry.id !== id && !entry.adult).slice(0, 12));
    }
    load().catch(() => { if (!controller.signal.aborted) setRecommendationError('Related titles could not be loaded.'); });
    return () => controller.abort();
  }, [type, id, view, recommendationRetry, recommendations]);

  useEffect(() => {
    if (details) document.title = `${title}${view === 'watch' ? ' · Watching' : ''} · Movie App`;
  }, [details, title, view]);

  function browseEpisodes() {
    document.getElementById('title-episodes')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    document.getElementById('season-select')?.focus({ preventScroll: true });
  }

  function showMoreEpisodes() {
    const firstNewEpisode = episodes[visibleEpisodeCount];
    setVisibleEpisodeCount((count) => Math.min(count + EPISODE_BATCH_SIZE, episodes.length));
    requestAnimationFrame(() => {
      const row = document.getElementById(`episode-${season}-${firstNewEpisode.episode_number}`);
      (row?.querySelector('a') || row)?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    });
  }

  if (view === 'watch') return <WatchPlayer route={route} title={title} ready={canShowPlayer}
    loading={Boolean((!details && !error) || episodeLoading)} message={error || episodeError}
    nextHref={canShowPlayer ? nextHref : null} onClose={closePlayer} />;

  const director = details?.credits?.crew?.find((person) => person.job === 'Director')?.name;
  const creators = details?.created_by?.map((person) => person.name).join(', ');
  const cast = details?.credits?.cast?.slice(0, 6).map((person) => person.name).join(', ');

  return <article className="title-page" data-route-page>
    <section className="title-hero" aria-labelledby="title-heading">
      {details?.backdrop_path && <img className="title-backdrop" src={imageUrl(details.backdrop_path, 'w1280')} alt="" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}
      <div className="title-shade" />
      <div className="title-topline content-container"><AppLink className="back-link" aria-label="Back" back href={browseHref(type)}>← Back</AppLink><span className="title-format">{type === 'movie' ? 'Movie' : 'Series'}</span></div>
      <div className="title-hero-copy content-container">
        <p className="eyebrow">{details?.genres?.[0]?.name || (type === 'movie' ? 'Feature film' : 'A story in episodes')}</p>
        <h1 id="title-heading" data-page-heading tabIndex={-1}>{error ? 'This title could not be loaded' : title}</h1>
        {!details && !error && <Spinner />}
        {error && <div role="alert"><p>{error}</p><button className="secondary-button" onClick={() => setRetry((value) => value + 1)}>Retry details</button></div>}
        {details && <>
          <div className="title-meta"><span className="title-rating">★ {details.vote_average ? details.vote_average.toFixed(1) : 'N/A'}</span><span>{(details.release_date || details.first_air_date || '').slice(0, 4)}</span><span>{type === 'movie' ? (details.runtime ? `${Math.floor(details.runtime / 60)}h ${details.runtime % 60}m` : 'Movie') : `${details.number_of_seasons || seasons.length} seasons`}</span>{details.status && <span className="release-status">{details.status}</span>}</div>
          <div className="title-actions">
            {canPlay ? <AppLink className="primary-button play-button" href={watchHref(type, id, season, firstEpisode?.episode_number)} data-focus-id="title-play"><span aria-hidden="true">▶</span> {type === 'tv' ? `Play S${season} · E${firstEpisode.episode_number}` : 'Play movie'}</AppLink>
              : <button className="primary-button" disabled>{type === 'tv' ? episodeLoading ? 'Loading episodes…' : 'No episodes available' : `Coming ${details.release_date}`}</button>}
            {type === 'tv' && seasons.length > 0 && <button className="secondary-button" onClick={browseEpisodes}>Browse episodes ↓</button>}
          </div>
          <TitleSynopsis text={details.overview || 'No synopsis available for this title.'} />
        </>}
      </div>
    </section>

    {details && <div className="title-body content-container">
      <section className="title-facts" aria-label="About this title">
        <div><span className="fact-label">Genres</span><p>{details.genres?.map((genre) => genre.name).join(' · ') || 'Not listed'}</p></div>
        {cast && <div><span className="fact-label">Starring</span><p>{cast}</p></div>}
        {(director || creators) && <div><span className="fact-label">{type === 'movie' ? 'Director' : 'Created by'}</span><p>{director || creators}</p></div>}
      </section>

      {type === 'tv' && <section id="title-episodes" className="title-episodes" aria-labelledby="episodes-heading">
        <div className="section-heading"><h2 id="episodes-heading">Episodes</h2>
          {seasons.length > 0 && <label className="season-control"><span className="sr-only">Season</span><select id="season-select" aria-label="Season" value={season ?? ''} onChange={(event) => setSeason(Number(event.target.value))}>{seasons.map((entry) => <option key={entry.season_number} value={entry.season_number}>{entry.name || `Season ${entry.season_number}`}</option>)}</select></label>}
        </div>
        {episodeLoading && <div role="status"><Spinner /></div>}
        {episodeError && <div className="state-panel" role="alert"><p>{episodeError}</p><button className="secondary-button" onClick={() => setEpisodeRetry((value) => value + 1)}>Retry episodes</button></div>}
        {!episodeLoading && !episodeError && !episodes.length && <p className="section-empty">No episodes available yet.</p>}
        {!episodeLoading && !episodeError && <ol id="episode-list" className="episode-list">{episodes.slice(0, visibleEpisodeCount).map((entry) => {
          const content = <><span className="episode-number">{String(entry.episode_number).padStart(2, '0')}</span><span className="episode-still">{entry.still_path && <img loading="lazy" src={imageUrl(entry.still_path, 'w300')} alt="" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}<span aria-hidden="true">▶</span></span><span className="episode-copy"><span className="episode-heading"><strong>{entry.name || `Episode ${entry.episode_number}`}</strong>{entry.runtime && <span>{entry.runtime} min</span>}</span><span className="episode-overview">{isUpcoming(entry.air_date) ? `Coming ${entry.air_date}` : entry.overview || 'No synopsis available.'}</span></span></>;
          return <li key={entry.id} id={`episode-${season}-${entry.episode_number}`} tabIndex={-1}>{isUpcoming(entry.air_date) ? <div className="episode-card episode-upcoming" aria-disabled="true">{content}</div> : <AppLink className="episode-card" href={watchHref(type, id, season, entry.episode_number)} aria-label={`Play episode ${entry.episode_number}: ${entry.name || `Episode ${entry.episode_number}`}`} data-focus-id={`episode-${season}-${entry.episode_number}`}>{content}</AppLink>}</li>;
        })}</ol>}
        {!episodeLoading && !episodeError && episodes.length > EPISODE_BATCH_SIZE && <div className="episode-pagination">
          <p role="status" aria-live="polite">Showing {Math.min(visibleEpisodeCount, episodes.length)} of {episodes.length} episodes</p>
          {visibleEpisodeCount < episodes.length && <button className="secondary-button" aria-controls="episode-list" onClick={showMoreEpisodes}>Show more episodes <span aria-hidden="true">↓</span></button>}
        </div>}
      </section>}

      <section className="recommendations all-movies" aria-labelledby="related-heading">
        <div className="section-heading"><h2 id="related-heading">More like this</h2></div>
        {recommendations === null && !recommendationError && <div role="status"><Spinner /></div>}
        {recommendationError && <div className="state-panel"><p>{recommendationError}</p><button className="secondary-button" onClick={() => setRecommendationRetry((value) => value + 1)}>Retry related titles</button></div>}
        {recommendations?.length === 0 && <p className="section-empty">No related titles available for this one yet. <AppLink href={browseHref(type)}>Explore the catalog →</AppLink></p>}
        {recommendations?.length > 0 && <ul>{recommendations.map((movie) => <MovieCard key={movie.id} movie={movie} type={type} />)}</ul>}
      </section>
    </div>}
  </article>;
}

TitlePage.propTypes = { route: PropTypes.shape({ type: PropTypes.oneOf(['movie', 'tv']).isRequired, id: PropTypes.number.isRequired, view: PropTypes.oneOf(['title', 'watch']).isRequired, season: PropTypes.number, episode: PropTypes.number }).isRequired };
