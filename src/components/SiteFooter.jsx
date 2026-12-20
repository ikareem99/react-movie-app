import AppLink from './AppLink.jsx';
import { browseHref } from '../lib/navigation.js';

export default function SiteFooter() {
  function backToTop() {
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    document.querySelector('.app-navigation .brand')?.focus({ preventScroll: true });
  }

  return <footer className="site-footer">
    <div className="content-container">
      <div className="footer-top">
        <div className="footer-identity"><AppLink className="brand" href="#/home" aria-label="Movie App home">◉ <span>Movie App</span></AppLink><p>Explore movies and series.</p></div>
        <nav className="footer-navigation" aria-label="Footer navigation"><AppLink href="#/home">Home</AppLink><AppLink href={browseHref('movie')}>Movies</AppLink><AppLink href={browseHref('tv')}>Series</AppLink></nav>
        <button className="footer-to-top" onClick={backToTop}>Back to top <span aria-hidden="true">↑</span></button>
      </div>
      <div className="footer-bottom"><small>© {new Date().getFullYear()} Movie App.</small></div>
    </div>
  </footer>;
}
