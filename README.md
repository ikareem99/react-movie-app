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
