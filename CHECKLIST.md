# Portfolio - Project Roadmap & Checklist

This document tracks completed features, system architecture status, technical debt resolution, and upcoming milestones for the Portfolio ecosystem.

---

## 1. Foundation & Design System (`GEMINI.md` Core Mandates)

- [x] **Next.js 16 App Router & Turbopack Setup**
- [x] **Tailwind CSS v4 Integration** (`@theme` in `app/globals.css`, border beam keyframes)
- [x] **Glassmorphic Surface Design** (`GlassCard.tsx`, backdrop blur, `bg-white/5`)
- [x] **View Mode Logic** (Quick-Pitch vs Deep Dive mode managed via `useViewModeStore` and `?mode` parameter)
- [x] **Responsive Custom Arcane Cursor** (`ArcaneCursor.tsx` with gold-warming and rune particles)

---

## 2. Bento Grid System (`components/bento/`)

- [x] **12-Column Dynamic Grid Layout** (`BentoGrid.tsx`)
- [x] **Universal Tile Wrapper & 3D Tilt** (`BentoTile.tsx` and `useTilt.ts`)
- [x] **Interactive Terminal Tile** (`TerminalTile.tsx`, decomposed into `lib/cli/terminalCommands.ts`, `TerminalHeader.tsx`, `TerminalHistory.tsx`)
- [x] **Hero 3D HexCore Artifact** (3x3 Rubik's Cube shell with 54 pyramids, Runic dust streams, lightning arcs, spell bridge)
- [x] **Feature Bento Tiles**:
  - [x] `TileCategoryTag.tsx` (unified frosted category pill badge for `ExperienceTile`, `EducationTile`, and `ProjectTile`)
  - [x] `HeroTile.tsx` (upgraded headline and description typography scale)
  - [x] `ContactTile.tsx`
  - [x] `ExperienceTile.tsx` (mobile typography/spacing balance, `View Details →` hover cue, `RoleHeading` single-line overflow compaction)
    - [x] `ExperienceSpellbook.tsx` (3D/2D arcane spellbook with leaf page-turn engine)
    - [x] `SpellPageSpread.tsx` & `PageFlipLeaf.tsx` (dual-face 3D perspective flip physics)
    - [x] `BookCoverFace.tsx` & `BookBackCoverFace.tsx` (gold runic filigree & crests)
    - [x] `SpellOpeningFlourish.tsx` & `SpellAmbientMana.tsx` (mana particle bursts)
    - [x] Handcrafted Career Spells (`lib/content/experienceSpells.ts` for DBS Bank & TTP)
    - [x] Spatial Audio System (`lib/experience/bookAudio.ts` with book open & page flip SFX)
  - [x] `EducationTile.tsx` (unified `TileCategoryTag`, `p-4 sm:p-5` padding, `View Details →` hover cue)
  - [x] `ProjectTile.tsx` (unified `TileCategoryTag`, `p-4 sm:p-5` padding, `View Details →` hover cue)
  - [x] `SkillsTile.tsx`
  - [x] `AwardTile.tsx`
  - [x] `StatTile.tsx`
  - [x] `EasterEggTile.tsx`

---

## 3. Database & Admin Portal (`/admin`)

- [x] **SQLite Fallback & Supabase Schema Sync** (`lib/db/index.ts` & `lib/supabase/seed.sql`)
- [x] **Admin Authentication & Session Protection** (`app/actions/auth.ts`, session cookies, lockout security)
- [x] **Environment-based Initial Admin Seeding** (`INITIAL_ADMIN_EMAIL` & `INITIAL_ADMIN_PASSWORD`)
- [x] **Detailed Items Admin CRUD** (`/admin/detailed-items`)
- [x] **Modular Admin Item Form** (`DetailedItemForm.tsx`, decomposed into `BasicInfoFields.tsx`, `TypePayloadEditor.tsx`, `RawJsonEditor.tsx`)
- [x] **User Management Portal** (`/admin/users`)

---

## 4. Code Hygiene & Refactoring Milestones

- [x] **UI Casing Standardization** (`components/ui/Button.tsx` and `components/ui/button.tsx` re-export)
- [x] **Centralized Type Definitions** (`types/admin.ts`, `types/bento.ts`, `types/supabase.ts`)
- [x] **Git Hygiene & Superpowers Doc Isolation Mandate** (Strict artifact isolation: zero generated docs in git, session-scoped staging only, verified push scope in `AGENTS.md`, `GEMINI.md`, and Superpowers plugin skills)
- [x] **Security & Hardening Audit** (`safeHref` URL sanitization, production `ENCRYPTION_SECRET` enforcement, DB-backed HMAC session revocation outside serverless, `safeParseJson`, security headers)
- [x] **SEO & Asset Optimization** (`sitemap.ts`, `robots.ts`, `manifest.ts`, route metadata, WebP education imagery ~9.05 MB → ~579 KB, `app/(public)` layout isolation)
- [x] **Test & ESLint Recovery** (0 ESLint errors, all 62 Bun test suites green)
- [x] **Database Seed Extraction** (Extracted `SEED_TILES` and `SEED_DETAILED_ITEMS` into `lib/db/seed-data.ts`)
- [ ] **HexCore 3D Canvas Modularization** (Planned decomposition of `PolyhedronCanvas.tsx` into `components/canvas/hexcore/`)
- [ ] **Database Access Layer Split** (Planned split of remaining `lib/db/index.ts` queries into `core.ts`, `tiles.ts`, `items.ts`, `admin.ts`)

---
*Maintained in accordance with `GEMINI.md` and `AGENTS.md` mandates.*
