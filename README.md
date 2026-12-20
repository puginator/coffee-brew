# Coffee Brew Lab (Next.js + Convex + Clerk)

Coffee Brew Lab is a Next.js app for creating, publishing, sharing, remixing, and brewing step-by-step coffee recipes.

## Stack

- Frontend: Next.js (App Router), React, TypeScript
- Backend: Convex
- Auth: Clerk (JWT template `convex`)
- File storage: Convex storage
- Testing: Vitest + Playwright

## Project Scripts

- `npm run dev`: start Next.js dev server
- `npm run build`: production build
- `npm run start`: run production server
- `npm run lint`: lint
- `npm run test`: unit tests (Vitest)
- `npm run test:e2e`: Playwright end-to-end tests
- `npm run convex:dev`: run Convex dev deployment/codegen
- `npm run convex:deploy`: deploy Convex functions
- `npm run migrate:supabase`: import Supabase data into Convex

## Environment Setup

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

### Required for Convex app mode

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_CONVEX_URL`

### Required for Clerk hosted auth mode

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `CLERK_JWT_ISSUER_DOMAIN`

### Required only for Supabase import

- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY`
- `MIGRATION_SECRET`

Optional:

- `SUPABASE_TO_CLERK_MAP` (JSON map of Supabase user IDs to Clerk user IDs)
- `MIGRATION_FORCE_PUBLIC_FOR_UNMAPPED_OWNERS` (`true`/`false`)

## Clerk + Convex Auth Configuration

1. Create a Clerk JWT template named `convex`.
2. Set audience/application ID to `convex` in Clerk template.
3. Set `CLERK_JWT_ISSUER_DOMAIN` in `.env.local`.
4. Set Convex server env vars:

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN "https://your-issuer-domain"
npx convex env set MIGRATION_SECRET "your-secret"
```

5. Start Convex:

```bash
npm run convex:dev
```

## Local Dev Modes

### Mode A: Local fallback mode (no Clerk)

Use this for quick local UI testing without hosted auth.

1. Set `NEXT_PUBLIC_CONVEX_URL`.
2. Leave Clerk keys empty.
3. Run:

```bash
npm run convex:dev
npm run dev
```

Behavior:

- App uses local author identity.
- Owner-scoped writes use localStorage fallback.
- Public reads can still come from Convex.

### Mode B: Full hosted mode (Clerk + Convex)

Use this for production-like behavior.

1. Set Convex and Clerk env vars.
2. Ensure Clerk JWT template `convex` exists.
3. Run:

```bash
npm run convex:dev
npm run dev
```

Behavior:

- Auth uses Clerk session.
- Convex mutations enforce ownership via `ctx.auth.getUserIdentity()`.
- Uploads use Convex file storage.

## Supabase -> Convex Migration

### 1. Prepare mapping (recommended)

If you want old owner data editable by current Clerk users, map Supabase user IDs to Clerk user IDs.

Example `SUPABASE_TO_CLERK_MAP`:

```json
{"11111111-1111-1111-1111-111111111111":"user_2abcXYZ"}
```

### 2. Dry run

```bash
npm run migrate:supabase -- --dry-run
```

This validates Supabase reads and conversion without writing to Convex.

### 3. Execute import

```bash
npm run migrate:supabase
```

What gets imported:

- `recipes`
- `recipe_versions`
- `recipe_steps`
- `share_links`

Safety:

- Upserts by recipe ID and share token.
- Protected by `MIGRATION_SECRET` checked inside Convex migration mutations.

## Testing Guide (Detailed)

### 1. Static checks

```bash
npm run lint
npm run test
npm run build
```

Expected: all commands pass.

### 2. Automated browser tests

Install browser once:

```bash
npx playwright install --with-deps chromium
```

Run:

```bash
npm run test:e2e
```

Expected:

- `create -> publish -> share -> brew -> remix flow` passes
- `seed recipe share pages stay accessible` passes

### 3. Manual test pass: hosted auth mode

Preconditions:

- Convex running (`npm run convex:dev`)
- Clerk keys set
- Clerk JWT template `convex` configured

Steps:

1. Open `/profile`.
2. Click `Sign In` and authenticate with Clerk.
3. Go to `/studio/new`.
4. Edit title/slug, add at least one step, click `Save Draft`.
5. Click `Publish + Copy Share URL`.
6. Open generated `/share/[token]` URL in a new tab.
7. Click `Start Brew`; confirm guided brew page loads.
8. Return to share page and click `Remix Into My Studio`.
9. Confirm redirect to `/studio/[id]/edit` and title contains `Remix`.
10. Upload a custom image in editor and verify preview updates.
11. Go to `/studio`, revoke share link, then verify shared URL no longer resolves.

Expected outcomes:

- Signed-in user can create/publish/revoke own recipes.
- Share link works before revoke and fails after revoke.
- Remix creates a new owner-scoped draft.
- File upload returns a usable Convex URL.

### 4. Manual test pass: local fallback mode

Preconditions:

- Convex URL set
- Clerk keys not set

Steps:

1. Open `/studio/new`.
2. Create and save a draft.
3. Publish and open share link.
4. Remix shared recipe.

Expected:

- App remains usable with local fallback state.
- Core recipe flows continue to work locally.

## Key Files

- Convex schema: `convex/schema.ts`
- Convex auth config: `convex/auth.config.ts`
- Convex functions: `convex/recipes.ts`, `convex/shares.ts`, `convex/files.ts`, `convex/migrations.ts`
- Data layer: `src/lib/repository.ts`
- Convex client wrapper: `src/lib/convex/client.ts`
- Auth hook: `src/components/auth/useAuthState.ts`
- Supabase import script: `scripts/migrate-supabase-to-convex.mjs`
