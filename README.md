# Unfollowers

A clean, single-page web app that shows you who doesn't follow you back on Instagram. Everything runs **client-side in your browser** — no backend, no database, no auth, and your data never leaves your device.

## How it works

1. Download your Instagram data: **Settings → Your activity → Download your information**, choose **Followers and following** and the **JSON** format.
2. Instagram emails you a `.zip`. Download it.
3. Drag the `.zip` onto the upload zone here. The app reads it in your browser with [JSZip](https://stuk.github.io/jszip/), compares your following list against your followers list, and shows everyone who doesn't follow you back.

The two files it reads from the export:

- `connections/followers_and_following/followers_1.json` (and any `followers_N.json` parts)
- `connections/followers_and_following/following.json`

Path variations without the `connections/` prefix, or wrapped in an extra top-level folder, are handled automatically.

## Features

- 3 stat cards: You follow, Your followers, Not following back
- Searchable, filterable table of non-followers
- Filter tabs: All / Real people / Celebrities, brands, orgs
- Manual per-row tagging (Real person / Brand/celeb / Org) saved to `localStorage`
- "Followed since" column from the export's unix timestamps
- Profile link icon (opens `instagram.com/{username}` in a new tab)
- Copy list and Export CSV
- Dark mode, mobile responsive

## Tech

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- jszip, date-fns, lucide-react

## Development

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
```

## Privacy

All parsing happens in the browser. No file is ever uploaded to a server. Tags are stored only in your browser's `localStorage`; parse results are kept in `sessionStorage` for the current tab.

Not affiliated with Instagram or Meta.
