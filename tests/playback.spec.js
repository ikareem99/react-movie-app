import { test, expect } from '@playwright/test';

const movie = { id: 10331, title: 'Night of the Living Dead', vote_average: 7.6, release_date: '1968-10-04', poster_path: null, original_language: 'en', overview: 'A group of strangers take shelter in a farmhouse.', runtime: 96, genres: [{ name: 'Horror' }], credits: { cast: [{ name: 'Duane Jones' }], crew: [{ name: 'George A. Romero', job: 'Director' }] } };
const related = { ...movie, id: 923, title: 'Dawn of the Dead' };
const show = { id: 63174, name: 'Lucifer', vote_average: 8, first_air_date: '2016-01-25', poster_path: null, original_language: 'en', overview: 'A mystery series.', number_of_seasons: 2, seasons: [{ season_number: 1, name: 'Season 1', episode_count: 2 }, { season_number: 2, name: 'Season 2', episode_count: 1 }] };

test('long titles keep Play visible and long summaries expand on demand', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: testInfo.project.name === 'mobile' ? 320 : 1280, height: 640 });
  await page.route('**/3/movie/10331?**', (route) => route.fulfill({ json: { ...movie, title: 'Spider-Man: Brand New Day', overview: 'Fighting crime full-time in a world that does not remember him, Peter faces a new threat to the city and those he loves. '.repeat(7) } }));
  await page.goto('/#/movie/10331');
  const play = page.getByRole('link', { name: 'Play movie', exact: true });
  await expect(play).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Read more', exact: true })).toHaveAttribute('aria-expanded', 'false');
  const summary = page.locator('.title-synopsis');
  const height = await summary.evaluate((element) => element.clientHeight);
  expect(await summary.evaluate((element) => element.clientHeight <= parseFloat(getComputedStyle(element).lineHeight) * 3 + 1)).toBe(true);
  await page.screenshot({ path: `.artifacts/${testInfo.project.name}-compact-title.png` });
  await page.getByRole('button', { name: 'Read more', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Show less', exact: true })).toHaveAttribute('aria-expanded', 'true');
  expect(await summary.evaluate((element) => element.clientHeight)).toBeGreaterThan(height);
  await page.getByRole('button', { name: 'Show less', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Read more', exact: true })).toHaveAttribute('aria-expanded', 'false');
  await expect(play).toBeInViewport({ ratio: 1 });
});

test('player fills the viewport and closing restores title details and focus', async ({ page }, testInfo) => {
  await page.goto('/#/movie/10331');
  const play = page.getByRole('link', { name: 'Play movie', exact: true });
  await play.click();
  const close = page.getByRole('button', { name: 'Close player', exact: true });
  await expect(close).toBeFocused();
  await expect(close).toBeInViewport({ ratio: 1 });
  await expect(page.locator('iframe')).toBeVisible();
  const box = await page.locator('iframe').boundingBox();
  expect(box).toEqual({ x: 0, y: 0, ...page.viewportSize() });
  expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe('hidden');
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toHaveCount(0);
  await expect(page.getByRole('contentinfo')).toHaveCount(0);
  await page.screenshot({ path: `.artifacts/${testInfo.project.name}-viewport-player.png` });
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#\/movie\/10331$/);
  await expect(play).toBeFocused();
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
  await play.click();
  await close.click();
  await expect(play).toBeFocused();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', (route) => route.fulfill({ contentType: 'text/css', body: '' }));
  await page.route('**/*.cloud.appwrite.io/v1/**', (route) => route.fulfill({ status: 403, json: { message: 'Offline for test', code: 403 } }));
  await page.route('https://api.themoviedb.org/3/**', (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (path.includes('/recommendations') || path.endsWith('/similar')) return route.fulfill({ json: { results: path.includes('/tv/') ? [] : [related] } });
    if (path.includes('/season/')) {
      const season = Number(path.split('/').at(-1));
      return route.fulfill({ json: { episodes: Array.from({ length: season === 1 ? 2 : 1 }, (_, index) => ({ id: season * 100 + index, episode_number: index + 1, name: `Episode ${index + 1}`, overview: 'A new chapter unfolds.', runtime: 45, air_date: '2020-01-01' })) } });
    }
    if (path === '/3/movie/10331') return route.fulfill({ json: movie });
    if (path === '/3/movie/923') return route.fulfill({ json: related });
    if (path === '/3/tv/63174') return route.fulfill({ json: show });
    return route.fulfill({ json: { results: url.searchParams.get('query') === 'missing' ? [] : [path.endsWith('/tv') ? show : movie], total_pages: 2 } });
  });
  await page.route('https://cinesrc.st/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body style="background:#111;color:white"><p>Test video content</p></body></html>' }));
  await page.route('https://vidfast.vc/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body style="background:#111;color:white"><p>Alternate test video content</p></body></html>' }));
});

test('VidFast requires an ad notice, can be cancelled, and CineSrc remains the default', async ({ page }, testInfo) => {
  const alternateLoads = [];
  page.on('request', (request) => { if (request.url().startsWith('https://vidfast.vc/')) alternateLoads.push(request.url()); });
  await page.goto('/#/watch/movie/10331');
  const source = page.getByRole('combobox', { name: 'Player source' });
  const frame = page.locator('iframe');
  const warning = page.getByRole('dialog', { name: 'Switch to Alternative?' });
  await expect(source).toHaveValue('cinesrc');
  await expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
  await expect(source).toBeInViewport({ ratio: 1 });
  await source.selectOption('vidfast');
  await expect(warning).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/vidfast|cinesrc/i);
  await expect(warning.getByRole('button', { name: 'Keep Standard' })).toBeFocused();
  await expect(warning).toContainText('open new tabs or redirect you');
  await expect(warning.getByRole('link', { name: /AdGuard/ })).toHaveAttribute('href', 'https://adguard.com/en/adguard-browser-extension/overview.html');
  expect(alternateLoads).toHaveLength(0);
  await expect(frame).toHaveAttribute('src', /^https:\/\/cinesrc\.st\//);
  await page.screenshot({ path: `.artifacts/${testInfo.project.name}-source-warning.png` });
  await page.keyboard.press('Shift+Tab');
  await expect(warning.getByRole('link', { name: /AdGuard/ })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(warning.getByRole('button', { name: 'Keep Standard' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(warning.getByRole('button', { name: 'Use Alternative' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(warning).not.toBeVisible();
  await expect(source).toBeFocused();
  await expect(page).toHaveURL(/#\/watch\/movie\/10331$/);
  await source.selectOption('vidfast');
  await warning.getByRole('button', { name: 'Keep Standard' }).click();
  await expect(source).toHaveValue('cinesrc');
  expect(alternateLoads).toHaveLength(0);
  await source.selectOption('vidfast');
  await warning.getByRole('button', { name: 'Use Alternative' }).click();
  await expect(frame).toHaveAttribute('src', /^https:\/\/vidfast\.vc\/movie\/10331\?autoPlay=true&theme=AB8BFF$/);
  await expect(source).toHaveValue('vidfast');
  await expect(page.locator('body')).not.toContainText(/vidfast|cinesrc/i);
  expect(await frame.getAttribute('sandbox')).toBeNull();
  await page.getByRole('button', { name: 'Reload player' }).click();
  await expect.poll(() => alternateLoads.length).toBe(2);
  await expect(source).toHaveValue('vidfast');
  await source.selectOption('cinesrc');
  await expect(frame).toHaveAttribute('src', /^https:\/\/cinesrc\.st\//);
  await expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
  await source.selectOption('vidfast');
  await expect(warning).toBeVisible();
  await warning.getByRole('button', { name: 'Use Alternative' }).click();
  await expect(source).toHaveValue('vidfast');
  await page.reload();
  await expect(source).toHaveValue('cinesrc');
  await expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
});

test('alternate source preserves series episode mapping and resets after leaving playback', async ({ page }) => {
  await page.goto('/#/watch/tv/63174/1/1');
  const source = page.getByRole('combobox', { name: 'Player source' });
  await source.selectOption('vidfast');
  await page.getByRole('button', { name: 'Use Alternative' }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /^https:\/\/vidfast\.vc\/tv\/63174\/1\/1\?autoPlay=true&theme=AB8BFF&nextButton=false&autoNext=false$/);
  await page.getByRole('link', { name: 'Next episode', exact: false }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/tv\/63174\/1\/2\?/);
  await expect(source).toHaveValue('vidfast');
  await page.getByRole('link', { name: 'Next episode', exact: false }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/tv\/63174\/2\/1\?/);
  await page.getByRole('button', { name: 'Close player', exact: true }).click();
  await expect(page).toHaveURL(/#\/tv\/63174$/);
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.getByRole('link', { name: 'Play S2 · E1' }).click();
  await expect(source).toHaveValue('cinesrc');
  await expect(page.locator('iframe')).toHaveAttribute('src', /^https:\/\/cinesrc\.st\/embed\/tv\/63174\?s=2&e=1&/);
  await expect(page.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
});

test('poster opens details and recommendations; only Play opens a dedicated player', async ({ page }) => {
  let loads = 0;
  page.on('request', (request) => { if (request.url().startsWith('https://cinesrc.st/')) loads++; });
  await page.goto('/#/browse/movie');
  const card = page.getByRole('link', { name: `View ${movie.title}` });
  await card.click();
  await expect(page).toHaveURL(/#\/movie\/10331$/);
  await expect(page.getByRole('heading', { name: movie.title })).toBeVisible();
  await expect(page.getByText('Duane Jones', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'More like this' })).toBeVisible();
  await expect(page.getByRole('link', { name: `View ${related.title}` })).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(loads).toBe(0);
  await expect(page.locator('body')).not.toContainText(/vidfast|cinesrc/i);
  await page.getByRole('link', { name: 'Play movie', exact: true }).click();
  await expect(page).toHaveURL(/#\/watch\/movie\/10331$/);
  await expect(page.locator('iframe')).toHaveAttribute('src', /^https:\/\/cinesrc\.st\/embed\/movie\/10331\?autoplay=true/);
  await expect(page.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
  await expect.poll(() => loads).toBe(1);
  await page.getByRole('button', { name: 'Reload player' }).click();
  await expect.poll(() => loads).toBe(2);
  await expect(page.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
  await page.getByRole('button', { name: 'Close player', exact: true }).click();
  await expect(page).toHaveURL(/#\/movie\/10331$/);
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Play movie', exact: true })).toBeFocused();
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(card).toBeVisible();
  await expect(card).toBeFocused();
});

test('recommendations, browser history, and title/player deep links work', async ({ page }) => {
  await page.goto('/#/movie/10331');
  await page.getByRole('link', { name: `View ${related.title}` }).click();
  await expect(page.getByRole('heading', { name: related.title, exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: movie.title, exact: true })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole('heading', { name: related.title, exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: related.title, exact: true })).toBeVisible();
  await page.goto('/#/watch/movie/10331');
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/movie\/10331\?/);
  await page.getByRole('button', { name: 'Close player', exact: true }).click();
  await expect(page).toHaveURL(/#\/movie\/10331$/);
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('sandbox blocks player popup and top-page redirect attempts', async ({ page, context }) => {
  await page.route('https://cinesrc.st/**', (route) => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><html><body style="margin:100px 8px"><button onclick="window.open(\'https://example.org/popup\', \'_blank\')">Attempt popup</button><a href="https://example.org/new-tab" target="_blank" rel="noopener">Attempt new tab</a><button onclick="top.location.href=\'https://example.org/redirect\'">Attempt redirect</button></body></html>',
  }));
  await page.goto('/#/watch/movie/10331');
  const player = page.frameLocator('iframe');
  await player.getByRole('button', { name: 'Attempt popup' }).click();
  await player.getByRole('link', { name: 'Attempt new tab' }).click();
  await player.getByRole('button', { name: 'Attempt redirect' }).click();
  await expect(page).toHaveURL(/#\/watch\/movie\/10331$/);
  expect(context.pages()).toHaveLength(1);
  await expect(page.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
  await page.getByRole('button', { name: 'Reload player' }).click();
  await player.getByRole('button', { name: 'Attempt popup' }).click();
  expect(context.pages()).toHaveLength(1);
  await expect(page).toHaveURL(/#\/watch\/movie\/10331$/);
});

test('series episodes open the correct player and episode navigation preserves the title return', async ({ page }) => {
  await page.goto('/#/browse/tv');
  await page.getByRole('link', { name: 'View Lucifer' }).click();
  await expect(page.getByRole('heading', { name: 'Episodes', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Play episode 1: Episode 1', exact: true }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /^https:\/\/cinesrc\.st\/embed\/tv\/63174\?s=1&e=1&autoplay=true&autonext=false/);
  await page.getByRole('link', { name: 'Next episode', exact: false }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/embed\/tv\/63174\?s=1&e=2&/);
  await page.getByRole('link', { name: 'Next episode', exact: false }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/embed\/tv\/63174\?s=2&e=1&/);
  await page.getByRole('button', { name: 'Close player', exact: true }).click();
  await expect(page).toHaveURL(/#\/tv\/63174$/);
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Season' })).toHaveValue('2');
  await page.getByRole('combobox', { name: 'Season' }).selectOption('1');
  await page.getByRole('link', { name: 'Play episode 2: Episode 2', exact: true }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/embed\/tv\/63174\?s=1&e=2&/);
});

test('catalog recovers, preserves page/search/scroll, and handles empty results', async ({ page }) => {
  let failed = false;
  await page.route('**/discover/movie?**', (route) => {
    if (!failed) { failed = true; return route.fulfill({ status: 500, json: {} }); }
    return route.fallback();
  });
  await page.goto('/#/browse/movie');
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.getByRole('link', { name: 'Next', exact: true }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await page.getByRole('link', { name: `View ${movie.title}` }).click();
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await page.getByRole('searchbox').fill('night');
  await expect(page.getByRole('heading', { name: 'Results for “night”' })).toBeVisible();
  await page.getByRole('link', { name: `View ${movie.title}` }).scrollIntoViewIfNeeded();
  const scroll = await page.evaluate(() => scrollY);
  await page.getByRole('link', { name: `View ${movie.title}` }).click();
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('searchbox')).toHaveValue('night');
  await expect.poll(async () => Math.abs(await page.evaluate(() => scrollY) - scroll)).toBeLessThan(4);
  await page.getByRole('searchbox').fill('missing');
  await expect(page.getByText('No titles found. Try a different search.')).toBeVisible();
});

test('related-title errors do not prevent playback and invalid routes recover', async ({ page }) => {
  await page.route('**/recommendations', (route) => route.fulfill({ status: 500, json: {} }));
  await page.goto('/#/movie/10331');
  await expect(page.getByText('Related titles could not be loaded.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Play movie', exact: true })).toBeVisible();
  await page.goto('/#/watch/tv/63174/99/1');
  await expect(page.getByText('This season is not available. Choose another season.')).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.goto('/#/watch/tv/63174/wrong/1');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Explore movies' }).click();
  await expect(page.getByRole('link', { name: `View ${movie.title}` })).toBeVisible();
});

test('title and episode layouts fit the viewport and support keyboard navigation', async ({ page }, testInfo) => {
  await page.goto('/#/tv/63174');
  await expect(page.getByRole('link', { name: 'Play episode 1: Episode 1', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('heading', { name: 'Lucifer', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Play S1 · E1', exact: false })).toBeFocused();
  await page.getByRole('button', { name: 'Browse episodes' }).click();
  await expect(page.getByRole('combobox', { name: 'Season' })).toBeFocused();
  await page.screenshot({ path: `.artifacts/${testInfo.project.name}-title.png`, fullPage: true });
});

test('long seasons show ten episodes at a time, preserve expansion on return, and reset on season change', async ({ page }) => {
  await page.route('https://api.themoviedb.org/3/tv/63174?**', (route) => route.fulfill({ json: { ...show, seasons: [{ season_number: 1, name: 'Season 1', episode_count: 26 }, { season_number: 2, name: 'Season 2', episode_count: 3 }] } }));
  await page.route('**/tv/63174/season/*', (route) => {
    const season = Number(new URL(route.request().url()).pathname.split('/').at(-1));
    return route.fulfill({ json: { episodes: Array.from({ length: season === 1 ? 26 : 3 }, (_, index) => ({ id: season * 100 + index, episode_number: index + 1, name: `Episode ${index + 1}`, overview: 'A new chapter unfolds.', runtime: 45, air_date: '2020-01-01' })) } });
  });
  await page.goto('/#/tv/63174');
  const section = page.getByRole('region', { name: 'Episodes', exact: true });
  await expect(section.getByRole('listitem')).toHaveCount(10);
  await expect(page.getByRole('heading', { name: 'More like this' })).toBeVisible();
  await section.getByRole('button', { name: 'Show more episodes' }).click();
  await expect(section.getByRole('listitem')).toHaveCount(20);
  const episodeEleven = section.getByRole('link', { name: 'Play episode 11: Episode 11', exact: true });
  await expect(episodeEleven).toBeFocused();
  await episodeEleven.click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/embed\/tv\/63174\?s=1&e=11&/);
  await page.getByRole('button', { name: 'Close player', exact: true }).click();
  await expect(section.getByRole('listitem')).toHaveCount(20);
  await section.getByRole('button', { name: 'Show more episodes' }).click();
  await expect(section.getByRole('listitem')).toHaveCount(26);
  await expect(section.getByRole('button', { name: 'Show more episodes' })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Season' }).selectOption('2');
  await expect(section.getByRole('listitem')).toHaveCount(3);
  await expect(section.getByRole('button', { name: 'Show more episodes' })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Season' }).selectOption('1');
  await expect(section.getByRole('listitem')).toHaveCount(10);
});
