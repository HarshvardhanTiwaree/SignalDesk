# SignalDesk

A local SaaS and software news monitor. It collects RSS and Atom stories published within the last 24 hours every two hours while the server is running.

## Requirements and startup

Use Node.js 22.13 or newer. Node's built-in SQLite module provides the database. The development machine used Node 24.

```sh
npm install
npm run dev
```

Open http://localhost:5174. For production-style local use, run `npm run build` followed by `npm start`. Set PORT to override 5174. Internet access is required to collect feeds. The dashboard and saved articles remain available offline after collection.

## Features

- Initial collection on first launch and recurring collection every two hours
- Rolling 24-hour briefing, search and topic filters
- Article links to the original publisher, bookmarks and read state
- Source controls, pause/resume and manual refresh
- SQLite persistence in data/signaldesk.sqlite
- Source status and last collection results

The process must remain running for scheduled collection. After a restart, an overdue collection runs immediately. The app does not send email or WhatsApp notifications. RSS availability and publication times depend on publishers.

## Checks

Run `npm test` for parser tests and `npm run build` for a production build. The database and generated dependencies are excluded from the source archive.

## Sources

The configured feeds are TechCrunch SaaS, TechCrunch Enterprise, SaaStr, InfoQ Development, Microsoft 365 Blog and The Verge. The Verge feed is filtered for software-related terms. Feed snippets are limited to 320 characters and link to the publisher for the full article.


## Phase 2 collection engine

The collector validates RSS/Atom XML, accepts only entries with a publication timestamp in the preceding 24 hours, normalizes direct article links and deduplicates them in SQLite. Updated-only entries are excluded. Each source has a 20-second timeout. A failed source does not interrupt the other feeds. Collection results and the next scheduled run are persisted.

Run `npm test` for parser and isolated SQLite integration tests. Tests cover date filtering, malformed feeds, duplicate links, disabled sources, source failures, persistence and overlapping runs. Set `SIGNALDESK_DATA_DIR` to use a different database directory.

## GitHub setup

Extract the source archive and upload its contents to the root of a new GitHub repository. Include `src/`, `server/`, `docs/`, `.github/`, `index.html`, `package.json`, `pnpm-lock.yaml`, `.gitignore`, `.nvmrc` and this README.

The GitHub Actions workflow runs tests and builds on pushes and pull requests. No API key or environment file is required. Local databases, installed dependencies and build output are generated on your machine and are excluded from Git.

To run after cloning, use `npm install` followed by `npm run dev`. Open http://localhost:5174.
