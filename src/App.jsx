import { useEffect, useRef } from 'react';
import Catalog from './components/Catalog.jsx';
import HomePage from './components/HomePage.jsx';
import TitlePage from './components/TitlePage.jsx';
import AppLink from './components/AppLink.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import { browseHref, useAppRoute } from './lib/navigation.js';

export default function App() {
  const route = useAppRoute();
  const catalogRoute = useRef(null);
  const visitedHome = useRef(false);
  if (route.view === 'browse') catalogRoute.current = route;
  if (route.view === 'home') visitedHome.current = true;

  useEffect(() => {
    if (route.view === 'browse') document.title = `${route.type === 'tv' ? 'Series' : 'Movies'} · Movie App`;
    if (route.view === 'home') document.title = 'Movie App · Find your next great watch';
  }, [route.view, route.type]);

  return <><main className={route.view === 'watch' ? 'player-layout' : route.view === 'title' ? 'title-layout' : route.view === 'home' ? 'home-layout' : ''}>
    {route.view === 'browse' && <div className="pattern" />}
    {route.view !== 'watch' && <div className="app-navigation content-container">
      <nav className="site-nav" aria-label="Main navigation">
        <AppLink className="brand" href="#/home" aria-label="Movie App home">◉ <span>Movie App</span></AppLink>
        <div className="media-switch" aria-label="Catalog">
          <AppLink aria-current={route.view === 'home' ? 'page' : undefined} href="#/home">Home</AppLink>
          <AppLink aria-current={route.view !== 'home' && route.type === 'movie' ? 'page' : undefined} href={browseHref('movie')}>Movies</AppLink>
          <AppLink aria-current={route.type === 'tv' ? 'page' : undefined} href={browseHref('tv')}>Series</AppLink>
        </div>
        <AppLink className="nav-search" href={browseHref()} aria-label="Search titles"><img src="/search.svg" alt="" /><span>Search</span></AppLink>
      </nav>
    </div>}
    {visitedHome.current && <div hidden={route.view !== 'home'} data-route-page><HomePage /></div>}
    {catalogRoute.current && <div hidden={route.view !== 'browse'} data-route-page><Catalog route={catalogRoute.current} active={route.view === 'browse'} /></div>}
    {['title', 'watch'].includes(route.view) && <TitlePage key={`${route.type}-${route.id}`} route={route} />}
    {route.view === 'missing' && <section className="content-container missing-page" data-route-page><p className="eyebrow">A wrong turn</p><h1 data-page-heading tabIndex={-1}>Page not found</h1><p>This link does not point to a movie or episode.</p><AppLink className="primary-button" href={browseHref()}>Explore movies</AppLink></section>}
  </main>{route.view !== 'watch' && <SiteFooter />}</>;
}
