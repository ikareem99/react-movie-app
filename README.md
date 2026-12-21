# 🎬 React Movie App

🚀 A modern **Movie Search & Discovery App** built using **React.js, Tailwind CSS, and JavaScript**.  
Search for your favorite movies, view details, and explore trending films with an intuitive UI.


---

## 🌐 Live Demo  
🔥 **Experience it in action:** 👉 [Click Here](https://react-movie-app-by-hanzala.vercel.app/)  

---

## ✨ Features

✅ **Movie Search** – Find movies by title instantly.  
✅ **Trending Movies** – Browse popular and top-rated films.  
✅ **Movie Details** – View synopsis, ratings, and more.  
✅ **Responsive Design** – Optimized for all screen sizes.  
✅ **Smooth Animations** – Enhanced with Tailwind CSS for a seamless experience.

---

## 🚀 Tech Stack

- **Frontend:** React.js
- **Styling:** Tailwind CSS
- **API:** The Movie Database (TMDb) API

## Playback

The homepage (`#/home`, also the default URL) has a featured movie banner and
separate horizontal rows for weekly trending movies, popular movies, and popular
series. Each feed loads and retries independently. The feature prefers a released
movie with backdrop artwork; unreleased titles are not offered a Play action.
Rows support touch scrolling, keyboard-accessible arrow buttons and poster links.
Home, Movies, Series and Search links connect the landing page to the full catalogs.
The homepage's trending feed is separate from Appwrite's movie-search statistics.
Popular searches appears on the homepage and movie catalog with the original
five ranked posters and large outlined numbers, using Appwrite's search counts.
Browse and title pages include a matching footer with working navigation and a
Back to top control; the dedicated player view stays free of the footer.

The flow is catalog → title details → player. Poster links open a title page with
backdrop artwork, synopsis, rating, cast, genres and related titles. Play opens a
full-viewport player with an always-visible Close button that returns to the title
details, including when Play was selected on the homepage. Play appears above the
three-line synopsis preview; Read more expands long summaries. Series include a
season selector, episode list and next-episode
navigation (including the next season). Upcoming episodes cannot be played.
Long seasons initially show 10 episodes. Show more reveals 10 more at a time,
preserves expansion when returning from playback, and resets when the season changes.

Views have shareable hash URLs such as `#/movie/10331`, `#/tv/63174`,
`#/watch/movie/10331` and `#/watch/tv/63174/1/1`. Hash routing works on static hosts
without rewrite rules. Browser Back/Forward works between the catalog, related
titles, and player. Returning to the catalog preserves search, page and scroll;
leaving the player unloads its iframe. Invalid links show a recovery page.

TMDB supplies metadata; CineSrc is the default third-party embed at
`https://cinesrc.st/embed/movie/{tmdbId}` or
`https://cinesrc.st/embed/tv/{tmdbId}?s={season}&e={episode}`. No additional playback key is
needed for these URLs. An embed is loaded only after Play is clicked or a player
deep link is opened. Playback requests autoplay (subject to browser restrictions);
provider auto-next is disabled. The site controls next-episode navigation.
The player color is passed through CineSrc's `color` parameter. Catalog availability
does not guarantee video availability. See https://cinesrc.st/docs for the embed API.

CineSrc player iframes use `sandbox="allow-scripts allow-same-origin allow-presentation"`.
There is no permission for popups, new tabs, top-page navigation, forms or downloads,
and no fallback that removes these restrictions. The browser enforces this without
requiring an extension. Ads or click overlays inside the iframe may remain; do not
describe the site as ad-free. The app does not proxy video streams or suppress provider
error pages. Movie and TV samples were verified playing with this sandbox in Chrome;
provider compatibility and title availability can still change.

The player source menu also offers VidFast at `https://vidfast.vc/movie/{tmdbId}`
or `https://vidfast.vc/tv/{tmdbId}/{season}/{episode}`. VidFast loads only after an
explicit confirmation explaining ads, popups and redirects, with a link to AdGuard.
Its iframe is intentionally unsandboxed because the provider rejects the restrictive
sandbox. Ad blockers are recommended, not detected or required, and cannot be
guaranteed to block every ad. There is no automatic fallback to VidFast.
The choice persists through episode navigation and player reloads only while the
player is open. Closing playback or refreshing starts with CineSrc again. Switching
sources restarts playback; availability and high-resolution options are not guaranteed.

The Appwrite collection continues to record movie searches only; TV identifiers
are not mixed into the movie search statistics.

### Checks

```sh
npm run build
npm run lint
npm run test:e2e
```

Browser tests use locally installed Google Chrome on desktop and a 320px mobile
viewport. They mock TMDB, Appwrite, and CineSrc to test catalog recovery, episode
URLs, recommendations, deep links, Back/Forward, catalog state restoration, player
cleanup, keyboard navigation, responsive layout, loading/reloading the embed and
the browser's enforcement of popup/parent-navigation restrictions.
They do not verify third-party video availability or playback. Check a movie and a
series episode with the real provider before deployment.

---

## 📦 Installation & Setup

Clone this repository and get started in seconds!

```sh
# 1️⃣ Clone the project

# 2️⃣ Install dependencies
npm install

# 3️⃣ Start the development server
npm run dev
```

🚀 Open the local URL printed by Vite (normally [http://localhost:5173](http://localhost:5173)).

### Appwrite setup

Requires Node.js 20 or later and an Appwrite account with an organization.

```sh
npm run appwrite:login
npm run appwrite:setup
npm run dev
```

Sign in privately through the CLI. Setup creates a Movie App project, a `movies`
database, a `search_metrics` collection, the required attributes and indexes,
and web platforms for localhost, 127.0.0.1 and the demo Vercel hostname. It verifies
public reads and updates the Appwrite values in `.env.local`, preserving the TMDB
token. Restart Vite after setup. No server API key is needed or written to the browser.

Setup defaults to the Frankfurt (`fra`) region. Before the first run, set
`APPWRITE_REGION` to choose another region, or `APPWRITE_ORGANIZATION_ID` if your
account has multiple organizations. The generated `appwrite.config.json` records
the target project. Reruns resume that project without deleting data; existing
resources are reused. Do not remove the config unless you intend to create another
project. The script does not change an existing collection's permissions or schema.

The current search-counter design allows public read, create and update access,
so visitors can alter these statistics. It grants no public delete access. Move
counter writes to a validated server function before using them as trusted analytics.
Trending is initially empty and fills when people search; an Appwrite outage
leaves TMDB movie discovery available.

Keep `.env.local` private. It was tracked in the original repository; adding it to
`.gitignore` does not remove an already tracked file or its history. Never add
Appwrite account credentials or server API keys to any `VITE_` variable.

---

## 💙 Support

If you like this project, **give it a star ⭐ on GitHub**! Have any suggestions? Feel free to **open an issue** or **reach out**.

👨‍💻 **Developed by:** Hanzala Kareem
