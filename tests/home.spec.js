import { test, expect } from '@playwright/test';

const featured = { id: 10331, title: 'Night of the Living Dead', backdrop_path: '/feature.jpg', poster_path: '/poster.jpg', vote_average: 7.6, release_date: '1968-10-04', overview: 'A group of strangers take shelter in a farmhouse.', original_language: 'en' };
const upcoming = { ...featured, id: 10332, title: 'A Future Release', release_date: '2099-01-01' };
const movies = Array.from({ length: 18 }, (_, index) => ({ ...featured, id: 400 + index, title: `Popular Movie ${index + 1}` }));
const shows = Array.from({ length: 18 }, (_, index) => ({ id: 800 + index, name: `Popular Series ${index + 1}`, poster_path: '/poster.jpg', vote_average: 8.2, first_air_date: '2020-01-01', original_language: 'en' }));

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', (route) => route.fulfill({ contentType: 'text/css', body: '' }));
  await page.route('https://image.tmdb.org/**', (route) => route.fulfill({ path: 'public/no-movie.png' }));
  await page.route('**/*.cloud.appwrite.io/v1/**', (route) => route.fulfill({ status: 403, json: { message: 'Offline for test', code: 403 } }));
  await page.route('https://api.themoviedb.org/3/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/3/trending/movie/week') return route.fulfill({ json: { results: [upcoming, featured, ...movies] } });
    if (path === '/3/movie/popular') return route.fulfill({ json: { results: movies } });
    if (path === '/3/tv/popular') return route.fulfill({ json: { results: shows } });
    if (path.includes('/recommendations') || path.endsWith('/similar')) return route.fulfill({ json: { results: [] } });
    if (/\/movie\/\d+$/.test(path)) return route.fulfill({ json: [featured, ...movies].find((movie) => movie.id === Number(path.split('/').at(-1))) || featured });
    return route.fulfill({ json: { results: movies, total_pages: 2 } });
  });
  await page.route('https://cinesrc.st/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body>Test video content</body></html>' }));
});

test('home has a released feature, distinct rows, and a working details/player flow', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: featured.title })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Trending movies' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Popular movies', exact: true }).getByRole('link', { name: 'View Popular Movie 1', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Popular series', exact: true }).getByRole('link', { name: 'View Popular Series 1', exact: true })).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(/vidfast|cinesrc|movie data from|certified by tmdb/i);
  await page.getByRole('link', { name: 'More info', exact: true }).click();
  await expect(page).toHaveURL(/#\/movie\/10331$/);
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('link', { name: 'More info', exact: true })).toBeFocused();
  await page.getByRole('link', { name: 'Play movie', exact: true }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/movie\/10331\?/);
  await page.getByRole('button', { name: 'Close player', exact: true }).click();
  await expect(page).toHaveURL(/#\/movie\/10331$/);
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Play movie', exact: true })).toBeFocused();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('row arrows scroll, and returning from a poster preserves its rail and focus', async ({ page }) => {
  await page.goto('/#/home');
  const row = page.getByRole('region', { name: 'Popular movies', exact: true });
  const rail = row.getByRole('list');
  await expect(row.getByRole('button', { name: 'Previous popular movies' })).toBeDisabled();
  await row.getByRole('button', { name: 'Next popular movies' }).click();
  await expect.poll(() => rail.evaluate((element) => element.scrollLeft)).toBeGreaterThan(20);
  await expect(row.getByRole('button', { name: 'Previous popular movies' })).toBeEnabled();
  const card = row.getByRole('link', { name: 'View Popular Movie 8', exact: true });
  await card.scrollIntoViewIfNeeded();
  const before = await rail.evaluate((element) => element.scrollLeft);
  await card.click();
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(card).toBeFocused();
  await expect.poll(async () => Math.abs(await rail.evaluate((element) => element.scrollLeft) - before)).toBeLessThan(4);
});

test('a failed feed can retry independently while the other rows and banner work', async ({ page }) => {
  let trendingRequests = 0;
  let movieRequests = 0;
  page.on('request', (request) => { if (request.url().endsWith('/movie/popular')) movieRequests++; });
  await page.route('**/trending/movie/week', (route) => {
    trendingRequests++;
    return trendingRequests === 1 ? route.fulfill({ status: 500, json: {} }) : route.fallback();
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Popular Movie 1' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Popular series', exact: true }).getByRole('link', { name: 'View Popular Series 1', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Retry trending movies' }).click();
  await expect(page.getByRole('heading', { level: 1, name: featured.title })).toBeVisible();
  expect(trendingRequests).toBe(2);
  expect(movieRequests).toBe(1);
});

test('home remains navigable when all feeds fail and search returns to a dedicated catalog', async ({ page }) => {
  await page.route('https://api.themoviedb.org/3/**', (route) => route.fulfill({ status: 500, json: {} }));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'A story for every night.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry popular movies' })).toBeVisible();
  await page.getByRole('link', { name: 'Search titles', exact: true }).click();
  await expect(page.getByRole('searchbox', { name: 'Search titles' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page).toHaveURL(/#\/home$/);
});

test('home fits the viewport and row navigation works from the keyboard', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: featured.title })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Popular series', exact: true }).getByRole('link', { name: 'View Popular Series 1', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const row = page.getByRole('region', { name: 'Trending movies', exact: true });
  const next = row.getByRole('button', { name: 'Next trending movies' });
  await next.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => row.getByRole('list').evaluate((element) => element.scrollLeft)).toBeGreaterThan(20);
  await expect(next).toBeFocused();
  await page.screenshot({ path: `.artifacts/${testInfo.project.name}-home.png`, fullPage: true });
});

test('popular searches restores the five outlined ranks and poster links on home and catalog', async ({ page }, testInfo) => {
  const documents = [featured, ...movies.slice(0, 4)].map((movie, index) => ({ $id: `search-${index}`, movie_id: movie.id, searchTerm: movie.title, poster_url: `https://image.tmdb.org/t/p/w500/poster-${index}.jpg`, count: 10 - index }));
  await page.route('**/*.cloud.appwrite.io/v1/**', (route) => route.fulfill({ json: { total: 5, documents } }));
  await page.goto('/');
  let section = page.getByRole('region', { name: 'Popular searches', exact: true });
  await expect(section.getByRole('listitem')).toHaveCount(5);
  await expect(section.locator('.search-rank')).toHaveText(['1', '2', '3', '4', '5']);
  await expect(section.locator('img')).toHaveCount(5);
  await section.getByRole('link', { name: `View ${featured.title}`, exact: true }).click();
  await expect(page).toHaveURL(/#\/movie\/10331$/);
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(section.getByRole('link', { name: `View ${featured.title}`, exact: true })).toBeFocused();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Movies', exact: true }).click();
  section = page.getByRole('region', { name: 'Popular searches', exact: true });
  await expect(section.getByRole('listitem')).toHaveCount(5);
  await section.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await section.screenshot({ path: `.artifacts/${testInfo.project.name}-popular-searches.png` });
});

test('section headings have no subtitle copy and the footer navigation works', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: featured.title })).toBeVisible();
  await expect(page.getByText('Big nights start with a great movie.', { exact: true })).toHaveCount(0);
  await expect(page.getByText('The stories having a moment this week.', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Find your next ‘just one more episode’.', { exact: true })).toHaveCount(0);
  const footer = page.getByRole('contentinfo');
  await expect(footer).toBeVisible();
  await expect(footer).not.toContainText(/tmdb|cinesrc|vidfast|endorsed|certified/i);
  await footer.getByRole('link', { name: 'Movies', exact: true }).click();
  await expect(page).toHaveURL(/#\/browse\/movie$/);
  await footer.getByRole('button', { name: 'Back to top' }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(2);
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Movie App home' })).toBeFocused();
  await footer.getByRole('link', { name: 'Series', exact: true }).click();
  await expect(page).toHaveURL(/#\/browse\/tv$/);
  await footer.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page).toHaveURL(/#\/home$/);
  await page.getByRole('link', { name: 'Play movie', exact: true }).click();
  await expect(page.getByRole('contentinfo')).toHaveCount(0);
});
