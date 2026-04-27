# Social Media Sidekick

[![TypeScript](https://img.shields.io/badge/TypeScript-6-blue)](https://www.typescriptlang.org/)
[![Vue 3](https://img.shields.io/badge/Vue-3-42b883)](https://vuejs.org/)
[![Express](https://img.shields.io/badge/Express-5-black)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-local-003b57)](https://www.sqlite.org/)
[![License: ISC](https://img.shields.io/badge/License-ISC-green.svg)](LICENSE)

A Node.js + TypeScript sidekick for social media token, page, post, and comment workflows. The first version supports Facebook and Instagram only.

TikTok support and AI post scheduling are planned extension points, but they are intentionally not implemented yet.

## What Social Media Sidekick Does

- Searches Facebook and Instagram posts through your own custom API endpoints.
- Stores tokens, pages, normalized posts, and comments in SQLite.
- Exports saved comments to CSV.
- Provides a local Express + Vue 3 web UI for common workflows.
- Keeps Meta-specific Facebook and Instagram API code under `src/platforms/meta/`, including Meta-owned search/comment/export services.

Social Media Sidekick does not perform Facebook or Instagram OAuth. Users provide their own generated API tokens/API keys and custom API base URLs.

## Safety Notes

- Raw token values are stored only in your local SQLite database.
- `.env`, `.social-media-sidekick.json`, SQLite files, generated outputs, and build artifacts are ignored by git.
- Do not commit real access tokens, app secrets, exported comments, or local databases.

## Install And Build

```bash
npm install
npm run build
```

For local development:

```bash
npm run dev -- --help
```

Running with no arguments prints command help. The CLI is the automation interface; the terminal menu has been removed.

Start the local web UI and API server:

```bash
npm run dev -- web
```

For web UI development with Vite middleware:

```bash
npm run dev:web
```

## Initialize SQLite

```bash
npm run dev -- init
```

By default the database is created at `data/social-media-sidekick.sqlite` and generated files are written to `outputs/`.

## Web UI

The web UI is served by the same package as the CLI. Express exposes JSON endpoints under `/api/*`, and Vue 3 + Bulma provides screens for tokens, pages, and latest page posts.

```bash
npm run dev -- web
```

By default this opens `http://127.0.0.1:4321`. The production build includes both the CLI/server and web assets:

```bash
npm run build
npm start -- web
```

Useful API endpoints:

- `GET /api/pages?platform=facebook`
- `POST /api/pages/import`
- `GET /api/pages/:id/posts?limit=10`
- `GET /api/tokens?platform=facebook`
- `POST /api/tokens`
- `GET /api/health`

## Configuration

Configuration can come from CLI flags, environment variables, or `.social-media-sidekick.json`.

Environment variables:

- `SOCIAL_SIDEKICK_DB_PATH`
- `SOCIAL_SIDEKICK_DEFAULT_API_BASE_URL`
- `SOCIAL_SIDEKICK_FACEBOOK_API_BASE_URL`
- `SOCIAL_SIDEKICK_INSTAGRAM_API_BASE_URL`
- `SOCIAL_SIDEKICK_TOKEN` for `token add` when `--token` is omitted
- `SOCIAL_SIDEKICK_META_APP_ID` for Facebook short-lived token exchange
- `SOCIAL_SIDEKICK_META_APP_SECRET` for Facebook/Instagram short-lived token exchange
- `SOCIAL_SIDEKICK_FACEBOOK_GRAPH_API_BASE_URL` to override the Facebook Graph API token exchange URL
- `SOCIAL_SIDEKICK_INSTAGRAM_GRAPH_API_BASE_URL` to override the Instagram Graph API token exchange URL

Example `.social-media-sidekick.json`:

```json
{
  "defaultApiBaseUrl": "https://api.example.com",
  "facebookApiBaseUrl": "https://facebook-api.example.com",
  "instagramApiBaseUrl": "https://instagram-api.example.com",
  "metaAppId": "123456789",
  "metaAppSecret": "your-meta-app-secret"
}
```

## Custom API Contract

The default expected endpoints are:

- `GET /facebook/posts/search`
- `GET /facebook/posts/:postId/comments`
- `GET /instagram/posts/search`
- `GET /instagram/posts/:postId/comments`

The CLI sends both headers so custom APIs can choose either convention:

- `Authorization: Bearer <token>`
- `X-API-Key: <token>`

Search query parameters include `q`, `query`, `limit`, `since`, `until`, and optional `pageId`.

Comment query parameters include `limit` and optional `since`.

Responses should use this general shape:

```json
{
  "data": [
    {
      "id": "post-or-comment-id"
    }
  ]
}
```

Meta mappers accept common Facebook-like and Instagram-like fields and keep the raw response JSON in SQLite.

## Pages And Tokens

Add a tracked Facebook page/account:

```bash
npm run dev -- page add --platform facebook --external-id fb-page-123 --name "Example Facebook Page" --api-base-url https://api.example.com
```

Add an Instagram account:

```bash
npm run dev -- page add --platform instagram --external-id ig-account-123 --name "Example Instagram" --handle example
```

Add a Facebook user token. The CLI prompts for the raw token, asks Meta to identify it, then saves it in SQLite:

```bash
npm run dev -- token add --platform facebook --type user
```

Import Facebook pages using the latest saved Facebook user token from SQLite:

```bash
npm run dev -- page import --platform facebook
```

Or choose a specific saved user token:

```bash
npm run dev -- page import --platform facebook --user-token-id 1
```

Facebook page import reads the saved user token from the local `tokens` table, calls Meta `/me/accounts`, saves returned pages, and stores returned page access tokens linked to each page. The user token needs permissions such as `pages_show_list` and usually `pages_read_engagement`.

List recent posts for a saved Facebook page without a search query:

```bash
npm run dev -- page posts --platform facebook --page-id 1 --limit 10
```

The web UI also has a latest-posts screen where you choose from saved Facebook pages and enter a limit.

If you already have a short-lived token and Meta app credentials, `token add` can exchange it before saving:

```bash
SOCIAL_SIDEKICK_META_APP_ID=123456789 \
SOCIAL_SIDEKICK_META_APP_SECRET=your-meta-app-secret \
npm run dev -- token add --platform facebook --type user
```

If `--name` is omitted, `token add` asks Meta to identify the token and saves it with an inferred display name.

When Meta app credentials are available, `token add` tries to exchange short-lived Meta tokens for long-lived tokens before saving. Use `--no-exchange-long-lived` to store a custom API key exactly as provided.

Add a page token:

```bash
SOCIAL_SIDEKICK_TOKEN=your-page-token npm run dev -- token add --platform facebook --type page --page-id 1 --name "Page API Token"
```

Raw token values are stored locally in SQLite and are never printed by list commands. Treat the SQLite database as sensitive local credential storage.
If you put `metaAppSecret` in `.social-media-sidekick.json`, treat that file as sensitive too; environment variables are safer for shared repos.

## Search Posts

```bash
npm run dev -- search posts --platform facebook --query "summer sale" --page-id 1 --limit 25
```

Posts are saved by default. Use `--no-save` to only print normalized results.

## Fetch Comments

Fetch comments for a saved post external ID:

```bash
npm run dev -- comments fetch --platform facebook --post-id fb-post-123 --limit 100
```

Fetch comments for all saved posts on a page:

```bash
npm run dev -- comments fetch --platform instagram --page-id 2 --limit 100
```

## Export Comments To CSV

```bash
npm run dev -- comments export --platform facebook --post-id fb-post-123 --output outputs/facebook-comments.csv
```

Default CSV columns:

- `platform`
- `page_name`
- `page_external_id`
- `post_external_id`
- `post_url`
- `post_published_at`
- `comment_external_id`
- `parent_comment_external_id`
- `author_external_id`
- `author_name`
- `message`
- `like_count`
- `comment_published_at`
- `exported_at`

## Database Status

```bash
npm run dev -- db status
```

## Development Checks

```bash
npm run typecheck
npm test
npm run lint
```
