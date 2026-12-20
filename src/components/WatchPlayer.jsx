import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import AppLink from './AppLink.jsx';
import Spinner from './spinner.jsx';
import { buildPlayerUrl } from '../lib/player.js';

export default function WatchPlayer({ route, title, ready, loading, message, nextHref, onClose }) {
  const closeButton = useRef(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const bodyOverflow = document.body.style.overflow;
    const documentOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    closeButton.current.focus({ preventScroll: true });
    function handleKey(event) {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.fullscreenElement) {
        event.preventDefault();
        onClose();
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = documentOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  return <section className="watch-page" aria-labelledby="watch-title" data-route-page>
    <h1 id="watch-title" className="sr-only">{title}</h1>
    <div className="player-toolbar">
      <button ref={closeButton} className="player-close" onClick={onClose} aria-label="Close player" title="Close player">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
      {ready && <div className="player-utilities">
        <button className="player-reload" onClick={() => setVersion((value) => value + 1)} aria-label="Reload player" title="Reload player">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 10a9 9 0 1 1 2 8M3 4v6h6" /></svg>
        </button>
        {nextHref && <AppLink className="player-next" replace href={nextHref}>Next episode <span aria-hidden="true">→</span></AppLink>}
      </div>}
    </div>
    <div className="watch-screen" aria-label="Video player">
      {ready ? <iframe className="video-player" key={`cinesrc-${route.id}-${route.season}-${route.episode}-${version}`}
        src={buildPlayerUrl(route.type, route.id, route.season, route.episode)} title={`${title}${route.type === 'tv' ? ` — Season ${route.season}, Episode ${route.episode}` : ''} player`}
        sandbox="allow-scripts allow-same-origin allow-presentation"
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        : <div className="watch-placeholder">{loading ? <Spinner /> : <><p>{message || 'This selection is not available to play.'}</p><button className="secondary-button" onClick={onClose}>View title details</button></>}</div>}
    </div>
  </section>;
}

WatchPlayer.propTypes = {
  route: PropTypes.shape({ id: PropTypes.number.isRequired, type: PropTypes.oneOf(['movie', 'tv']).isRequired, season: PropTypes.number, episode: PropTypes.number }).isRequired,
  title: PropTypes.string.isRequired,
  ready: PropTypes.bool.isRequired,
  loading: PropTypes.bool.isRequired,
  message: PropTypes.string,
  nextHref: PropTypes.oneOfType([PropTypes.string, PropTypes.bool]),
  onClose: PropTypes.func.isRequired,
};
