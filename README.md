# Coffee Brew Lab (Next.js + Convex)

Coffee Brew Lab is a Next.js app for creating, publishing, sharing, remixing, and brewing step-by-step coffee recipes.

## Stack

- Frontend: Next.js (App Router), React, TypeScript
- Backend: Convex
- Auth: Convex Auth v2, Google sign-in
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

## Environment Setup

```bash
cp .env.example .env.local
npm run convex:dev   # writes NEXT_PUBLIC_CONVEX_URL to .env.local
```

Leave `NEXT_PUBLIC_CONVEX_URL` empty to run in local-only mode: one local author, recipes kept in localStorage, no sign-in.

## Google Sign-In Setup

1. In Google Cloud Console, create an OAuth client ID (type: Web application).
2. Authorized redirect URI: `<CONVEX_SITE_URL>/oauth/google/callback`
   - Get the site URL with `npx convex env get CONVEX_SITE_URL`
   - Local dev: `http://127.0.0.1:3211/oauth/google/callback`
3. Set the credentials and the app origins sign-in may return to:

```bash
npx convex env set AUTH_GOOGLE_CLIENT_ID <client id>
npx convex env set AUTH_GOOGLE_CLIENT_SECRET <client secret>
npx convex env set SITE_URLS http://localhost:3000,https://your-production-domain
```

Convex refuses to deploy until both Google variables are set (any value works until you have real ones).

## Local Dev

```bash
npm run convex:dev
npm run dev
```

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
- Google sign-in configured (see above)

Steps:

1. Open `/profile`.
2. Click `Sign in with Google`.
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

- `NEXT_PUBLIC_CONVEX_URL` empty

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
- Convex functions: `convex/recipes.ts`, `convex/shares.ts`, `convex/files.ts`, `convex/users.ts`
- Convex Auth: `convex/convex.config.ts`, `convex/auth.ts`, `src/lib/serverAuth.ts`, `src/lib/convexAuth.tsx`, `src/proxy.ts`, `src/app/auth/*`
- Data layer: `src/lib/repository.ts`
- Convex client wrapper: `src/lib/convex/client.ts`
- Auth hook: `src/components/auth/useAuthState.ts`
