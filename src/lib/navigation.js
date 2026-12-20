import { useEffect, useRef, useState } from 'react';

const positions = new Map();
const navigationEvent = 'movieapp:navigate';
const validId = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0;

export function browseHref(type = 'movie', query = '', page = 1) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (page > 1) params.set('page', String(page));
  return `#/browse/${type}${params.size ? `?${params}` : ''}`;
}

export const titleHref = (type, id) => `#/${type}/${id}`;
export const watchHref = (type, id, season, episode) => `#/watch/${type}/${id}${type === 'tv' ? `/${season}/${episode}` : ''}`;

function readRoute() {
  const key = window.location.hash || '#/home';
  const url = new URL(key.slice(1), window.location.origin);
  if (url.pathname === '/home' || url.pathname === '/') return { key, view: 'home', type: 'movie' };
  const catalog = url.pathname.match(/^\/browse\/(movie|tv)\/?$/);
  if (catalog) {
    const page = Number(url.searchParams.get('page'));
    return { key, view: 'browse', type: catalog?.[1] || 'movie', query: (url.searchParams.get('q') || '').slice(0, 256), page: Number.isInteger(page) && page > 0 ? Math.min(page, 500) : 1 };
  }
  const title = url.pathname.match(/^\/(movie|tv)\/([1-9]\d*)\/?$/);
  if (title && validId(title[2])) return { key, view: 'title', type: title[1], id: Number(title[2]) };
  const player = url.pathname.match(/^\/watch\/(movie|tv)\/([1-9]\d*)(?:\/(\d+)\/([1-9]\d*))?\/?$/);
  if (player && validId(player[2]) && (player[1] === 'movie' ? !player[3] : player[3] !== undefined && Number.isSafeInteger(Number(player[3])) && validId(player[4]))) {
    return { key, view: 'watch', type: player[1], id: Number(player[2]), season: Number(player[3]), episode: Number(player[4]) };
  }
  return { key, view: 'missing', type: 'movie' };
}

function remember(key) {
  positions.set(key, { top: window.scrollY, focus: document.activeElement?.dataset.focusId });
}

export function navigate(href, { replace = false } = {}) {
  if (href === window.location.hash) return;
  const from = window.location.hash || '#/home';
  remember(from);
  const state = { movieApp: true, from: replace ? window.history.state?.from : from };
  window.history[replace ? 'replaceState' : 'pushState'](state, '', href);
  window.dispatchEvent(new Event(navigationEvent));
}

export function goBack(fallback) {
  if (window.history.state?.movieApp && window.history.state.from) window.history.back();
  else navigate(fallback, { replace: true });
}

export function useAppRoute() {
  const [route, setRoute] = useState(readRoute);
  const current = useRef(route.key);
  useEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    if (!window.history.state?.movieApp) window.history.replaceState({ ...window.history.state, movieApp: true }, '');
    function update() {
      const next = readRoute();
      if (next.key === current.current) return;
      remember(current.current);
      current.current = next.key;
      setRoute(next);
    }
    window.addEventListener('popstate', update);
    window.addEventListener('hashchange', update);
    window.addEventListener(navigationEvent, update);
    return () => {
      window.history.scrollRestoration = previousRestoration;
      window.removeEventListener('popstate', update);
      window.removeEventListener('hashchange', update);
      window.removeEventListener(navigationEvent, update);
    };
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const position = positions.get(route.key);
      const opener = position?.focus && [...document.querySelectorAll('[data-focus-id]')]
        .find((element) => element.dataset.focusId === position.focus && element.getClientRects().length);
      const heading = [...document.querySelectorAll('[data-page-heading]')].find((element) => element.getClientRects().length);
      (opener || heading)?.focus({ preventScroll: true });
      window.scrollTo({ top: position?.top || 0, behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [route.key]);
  return route;
}
