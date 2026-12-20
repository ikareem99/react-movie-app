import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import AppLink from './AppLink.jsx';
import MovieCard from './MovieCard.jsx';
import { browseHref } from '../lib/navigation.js';

export default function MediaRow({ id, title, type, feed }) {
  const rail = useRef(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);

  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    function update() {
      setCanGoBack(element.scrollLeft > 2);
      setCanGoForward(element.scrollLeft + element.clientWidth < element.scrollWidth - 2);
    }
    update();
    element.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => { element.removeEventListener('scroll', update); observer.disconnect(); };
  }, [feed.items, feed.loading, feed.error]);

  function scroll(direction) {
    const element = rail.current;
    element?.scrollBy({ left: direction * element.clientWidth * .85, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return <section className="home-row" aria-labelledby={`${id}-heading`} aria-busy={feed.loading}>
    <div className="home-row-heading">
      <h2 id={`${id}-heading`}>{title}</h2>
      <div className="home-row-actions">
        <AppLink className="row-explore" href={browseHref(type)}>Explore {type === 'tv' ? 'series' : 'movies'} <span aria-hidden="true">↗</span></AppLink>
        <div className="row-arrows">
          <button disabled={!canGoBack} onClick={() => scroll(-1)} aria-label={`Previous ${title.toLowerCase()}`} aria-controls={`${id}-rail`}>‹</button>
          <button disabled={!canGoForward} onClick={() => scroll(1)} aria-label={`Next ${title.toLowerCase()}`} aria-controls={`${id}-rail`}>›</button>
        </div>
      </div>
    </div>
    {feed.loading && !feed.items.length && <div className="rail-skeleton" role="status" aria-label={`Loading ${title.toLowerCase()}`}><span className="sr-only">Loading {title.toLowerCase()}…</span>{Array.from({ length: 6 }, (_, index) => <span key={index} aria-hidden="true" />)}</div>}
    {feed.error && <div className="row-error" role="alert"><p>We couldn’t load {title.toLowerCase()}.</p><button className="secondary-button" onClick={feed.retry}>Retry {title.toLowerCase()}</button></div>}
    {!feed.loading && !feed.error && !feed.items.length && <p className="section-empty">No titles available right now. Check back soon.</p>}
    {feed.items.length > 0 && <ul ref={rail} id={`${id}-rail`} className="poster-rail hide-scrollbar" aria-label={title}>
      {feed.items.map((item) => <MovieCard key={item.id} movie={item} type={type} focusScope={id} />)}
    </ul>}
  </section>;
}

MediaRow.propTypes = {
  id: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  type: PropTypes.oneOf(['movie', 'tv']).isRequired,
  feed: PropTypes.shape({ items: PropTypes.arrayOf(PropTypes.object).isRequired, loading: PropTypes.bool.isRequired, error: PropTypes.string.isRequired, retry: PropTypes.func.isRequired }).isRequired,
};
