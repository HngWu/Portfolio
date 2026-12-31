# Lume-Glass Portfolio

A Next.js 16 portfolio featuring a 12-column Bento grid, interactive 3D HexCore artifact, Quick-Pitch / Deep Dive dual view modes, interactive experience spellbook, Singapore education atlas, CV vault, and a protected `/admin` CMS backed by SQLite (with optional Supabase mirroring).

## Architecture Overview

- **Public Routes**: `app/(public)/` — isolates public overlays, transitions, `Navbar`, `ArcaneBackground`, and `CommandPalette` from `/admin/*`.
- **Admin Routes**: `app/admin/` — server-authenticated CMS (`(dashboard)` and `login`).
- **Database Layer**: `lib/db/` — local SQLite (`better-sqlite3`) with extracted default seed data (`lib/db/seed-data.ts`), Supabase mirror (`lib/db/supabase.ts`), circuit breaker, and safe JSON parsing.
- **Security**:
  - `lib/utils/safe-url.ts` — URL protocol sanitizer for user/DB-supplied links.
  - `lib/auth/crypto.ts` — requires `ENCRYPTION_SECRET` in production.
  - `lib/auth/session.ts` — HMAC-signed sessions verified against `active_sessions` in non-serverless environments for immediate revocation on logout, password reset, or deletion.
  - `next.config.ts` — baseline HTTP security headers including `Content-Security-Policy-Report-Only`.
- **SEO**: `app/sitemap.ts`, `app/robots.ts`, `app/manifest.ts`, and route-level metadata using `NEXT_PUBLIC_SITE_URL` (with `VERCEL_URL` / localhost fallback).

## Environment Variables

Copy `.env.example` (if present) or configure `.env`:

- `ENCRYPTION_SECRET` — **required in production** (used for AES-256-GCM vault secrets and HMAC session signing).
- `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` — bootstrap credentials for initial admin seeding.
- `NEXT_PUBLIC_SITE_URL` — canonical production URL for `metadataBase`, `sitemap.xml`, and `robots.txt`.
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` — optional Supabase cloud backend & sync.

## Local Development & Verification

> **Windows Note:** `better-sqlite3` uses native Node bindings. Use Node.js (`npm run build`) for Next.js production builds instead of `bun --bun next build`, and use `bun test` for the unit test suite.

```bash
# Development server
npm run dev

# Type check, lint, and tests
bun --bun tsc --noEmit
bun --bun eslint .
bun test

# Production build (Node.js)
npm run build
```

## Database Sync Scripts

- `npm run db:sync-seed` — sync SQLite seed data.
- `npm run db:sync-cloud` — sync local SQLite with Supabase.
