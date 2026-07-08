# 🗂️ The Recipe Box

A card-catalog-styled recipe finder. Search, filter by category, shuffle for
inspiration, and pin favorites — built as a plain static site (no build step,
no framework) so it deploys instantly.

Live data comes from the free [TheMealDB API](https://www.themealdb.com/api.php)
(no API key needed).

## What's inside
```
recipe-box/
├── index.html   # structure
├── style.css    # design system (kraft-paper index cards, folder tabs, pushpins)
├── script.js    # search / filter / favorites / modal logic
└── README.md
```

## Run it locally
No build tools required. Just open `index.html` in a browser, or serve it:

```bash
npx serve .
# or
python3 -m http.server 5500
```

## Deploy — GitHub → Vercel

**1. Push to GitHub**
```bash
cd recipe-box
git init
git add .
git commit -m "Initial commit: recipe box"
git branch -M main
git remote add origin https://github.com/<your-username>/recipe-box.git
git push -u origin main
```
(Create the empty `recipe-box` repo on GitHub first at github.com/new.)

**2. Deploy on Vercel**
- Go to [vercel.com/new](https://vercel.com/new)
- Import your `recipe-box` GitHub repo
- Framework preset: **Other** (it's a static site — no build command, no
  output directory needed)
- Click **Deploy**

That's it — Vercel will give you a live URL in about 30 seconds. Every push
to `main` auto-deploys.

### Alternative: Vercel CLI
```bash
npm i -g vercel
cd recipe-box
vercel
```

## Customizing
- Swap the palette in the `:root` block at the top of `style.css`.
- Category tabs are pulled live from TheMealDB and colored round-robin from
  `TAB_COLORS` in `script.js` — edit that array to restyle them.
- Favorites are stored in the browser's `localStorage`, so they're per-device.
