# Project scope and delivery plan

## Goal

Provide a personal dashboard of SaaS and software articles from the previous 24 hours, refreshed every two hours with links to original stories.

## Phase 1 · Foundation

- Define the source list, 24-hour window and two-hour interval.
- Create the React interface and Node server.
- Initialize SQLite tables for articles, sources, settings and collection runs.

## Phase 2 · Collection

- Fetch enabled RSS and Atom feeds with a bounded timeout.
- Parse publication dates, normalize links and deduplicate articles.
- Record source status and collection results.
- Persist the next run and resume overdue work after restart.

## Phase 3 · Reading workspace

- Display recent stories with source links and timestamps.
- Add search, topic filters, bookmarks and read state.
- Provide source toggles, pause/resume and manual refresh.

## Phase 4 · Verification

- Test recent, stale, undated and Atom entries.
- Build the frontend and check the local API.
- Check live feed availability and inspect collection results.
- Document startup, limitations and database location.

## Architecture

The browser calls the Node HTTP API. The server owns the scheduler and writes to SQLite. Vite serves the development interface and builds static assets for production. The scheduler runs only while the Node process is active.

## Data model

- articles: id, url, title, summary, source, sourceId, topic, published, fetched, saved, read
- sources: id, enabled, lastChecked, status, count
- settings: key, value
- runs: id, started, finished, added, errors

## API

- GET /api/dashboard returns the workspace snapshot.
- POST /api/refresh starts a collection and returns the updated snapshot.
- POST /api/settings updates enabled or sourceId and sourceEnabled.
- POST /api/articles/:id updates saved or read.

## Compatibility

Node 22.13 or newer is required for the built-in SQLite API. Windows, macOS and Linux can run the app with Node and npm. Network access is needed for RSS collection. A modern browser is required for the interface.
