# Stub

**Movie diary.** Stub keeps every film you have watched and the ones you mean to: ratings, dates, rewatches and a year in film.

[Open the live app](https://stub.anmolgill.cv) · [Case study](https://anmolgill.cv/work/apps/stub)

![Screenshots](docs/screenshots.png)

## What it does

- Search as you type, with trending films before you start. Add to the watchlist straight from the results.
- Half-star ratings, rewatches, and dates as exact or as vague as you remember them.
- Film pages with the cast, director, genres and plot.
- Stats per year: films, hours, average rating, top genres and directors, and a card to share.
- CSV import and export.
- Works without a connection. Signing in adds sync between devices.

**Look:** Poppins, slate navy and sky blue, with yellow kept for stars.

## Run it

You need Node 22 or newer.

```bash
git clone https://github.com/agill510/stub.git
cd stub
npm install
npm run web        # in the browser, with sample data
npm start          # then scan the code with Expo Go
```

## Set it up for real

Copy `.env.example` to `.env`. Everything in it is optional.

### Accounts and sync

Accounts use [Supabase](https://supabase.com): a six-digit code by email, and one private row per person protected by row-level security.

1. Create a Supabase project and run `supabase/001_app_state.sql` in its SQL editor.
2. Put the project URL and publishable key in `.env`.
3. In Supabase, add `{{ .Token }}` to the Magic Link email template so the email contains the code.
4. For EAS builds, add the same variables to your EAS environment.

### Film data

Film search and posters come from [TMDB](https://www.themoviedb.org/settings/api). Create a free API Read Access Token and set `EXPO_PUBLIC_TMDB_TOKEN`. Without one, the app uses 36 sample films with drawn posters. The token ends up inside the built app, so use one you are happy to expose.

### Build for the web

```bash
pip install pillow
npm run build:web  # writes an installable site to web-app/
```

The web build asks for an account, so set up Supabase first. If you publish your own version, change the bundle ids in `app.json` and the privacy, terms and support links in `src/ui/Legal.tsx`.

## Find your way around

Expo SDK 58, React Native and TypeScript. One codebase for iPhone, Android and web.

- `src/App.tsx`: app shell and tabs
- `src/screens/`: one file per screen
- `src/ui/`: theme, shared components and motion
- `src/lib/`: data, stats, storage and sync
- `src/lib/tmdb.ts`: film search, details and cast
- `src/lib/exportCsv.ts`: CSV import and export

```bash
npm test
npm run typecheck
npm run lint
```

## License

The code is under the [MIT License](LICENSE). Data, fonts and services from other people keep their own terms: see [NOTICE.md](NOTICE.md).

The Stub name and logo identify the original app. Please use your own if you publish a version.

Made by [Anmol Gill](https://anmolgill.cv).
