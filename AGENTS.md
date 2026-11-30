# Shubh Maithil — Agent Instructions

> **Read `progress.txt` first.** It records exactly where work stopped, what is
> broken, and what the next action is.
> **Update `progress.txt` before you end any turn** — even a turn that only
> investigated. Never leave a session without recording state.

## Product boundaries

- The storefront (`/` and `/products/[slug]`) is **100% login-free**.
- Customers use a temporary `sessionStorage` cart (Zustand) and check out with `wa.me` WhatsApp links.
- Never add customer accounts, `orders` tables, or `carts` tables.
- Owner-only surfaces: `/login` and `/manage`.
- `/login` is owner-only, but always offers a no-account exit back to the storefront ("Explore as a buyer"). Someone who lands there by mistake must never be left wondering whether shopping needs an account.
- The storefront footer carries a low-key "Owner sign in" link to `/manage` — the only navigation affordance for the portal. `/manage` handles both states: it redirects to `/login` when signed out and shows the dashboard when signed in. `/login` and `/manage` are `noindex`; keep them out of search results.

## Admin security

- Access requires an authenticated Supabase Auth user whose `id` exists in `public.admins`.
- Enforce it server-side at **every** entry point — the `/manage` layout, `/api/cloudinary-sign`, and `/api/revalidate`. Hiding UI controls is not authorization.
- Admin-only routes also reject cross-origin requests. `/api/revalidate` is the reference implementation: it checks `Origin` + `Sec-Fetch-Site` first, then answers **401** when nobody is signed in and **403** when the user is not in `public.admins`. Copy that shape for any new admin endpoint.
- RLS is enabled on all tables. Visitors may `SELECT` products and store settings. Writes are admin-only through the `security definer` `is_admin()` function. `public.admins` has RLS on with **zero policies**, so it is reachable only from the dashboard or SQL editor.

### Granting admin access (one-time, per person)

1. Supabase → Authentication → Users → Add user (email + password, tick "Auto Confirm User").
2. Copy the new user's UUID.
3. SQL Editor: `insert into public.admins (user_id) values ('<uuid>');`
4. That person signs in at `/login` → lands on `/manage`.

Revoke with `delete from public.admins where user_id = '<uuid>';` — the Auth user survives, access dies.

### Password recovery is deliberately not implemented

The shop has two owners. A forgotten password is reset by the developer from
Supabase → Authentication → Users. Supabase's built-in email sender is capped at
**2 emails per hour project-wide**, which makes a self-service reset flow less
reliable than the dashboard, not more.

`/forgot-password`, `/reset-password` and `/auth/confirm` were built, evaluated
and **removed on 2026-11-29**. Do not reintroduce them without an explicit
product decision.

## Supabase client architecture — read before touching any data code

| Module | Cookies | Use for |
| --- | --- | --- |
| `src/lib/supabase/public.ts` | no | **All storefront reads** — anonymous `createClient` |
| `src/lib/supabase/queries.ts` | no | Cached `cache()` wrappers over public reads |
| `src/lib/supabase/server.ts` | yes | Auth checks only — `getUser()`, `rpc("is_admin")` |
| `src/lib/supabase/client.ts` | yes (browser) | `/manage` writes, sign-in / sign-out |

**Never call the cookie-backed client from `src/app/layout.tsx` or any public page.** A `cookies()` call anywhere in the root layout forces *every* route to render dynamically. That silently disables `revalidate` and turns `/api/revalidate` into a no-op — the storefront still works, so the regression is invisible.

This is the single most important architectural rule in this repo. It was violated until Phase 1 (completed 2026-11-29), which is why it is stated so bluntly.

Proof, from `npm run build` after Phase 1: `/` and `/login` render as `○ (Static)`, `/products/[slug]` as `● (SSG)` via `generateStaticParams`, and only `/manage` and the API routes remain `ƒ (Dynamic)`. A `next start` smoke test returns `x-nextjs-cache: HIT` on both `/` and `/products/[slug]`.

If a future change reintroduces a cookie read into a public page, that build output reverts to `ƒ` for every route. **Treat `ƒ` on `/` as a failing build**, not a cosmetic detail.

## Data and caching

- Supabase `products` and `store_settings` are the live source of truth.
- `src/lib/catalog.ts` is legacy seed/reference data. **Never import it for storefront reads.**
- `src/lib/catalog-meta.ts` holds the canonical category list (`CATEGORY_ORDER`) plus badge and colour metadata. The `/manage` category dropdown reads from it, so adding a category is a code change: append to `CATEGORY_ORDER`, and add a `CATEGORY_META` entry if it needs its own badge colour.
- Every successful admin write must call `POST /api/revalidate`.
- `/` and `/products/[slug]` must remain statically renderable.

## Cart and checkout

- The cart lives in `sessionStorage` (Zustand `persist`) and stores a **full snapshot** of each product: `{ ...product, quantity }`. It does not update itself when the owner edits a product.
- `CartDrawer` refreshes on open: `GET /api/cart?id=…` returns the current rows, and `syncItems` re-bases every item on them — quantities are kept, prices/stock/names are replaced, and products that were deleted are dropped. The WhatsApp message is built after that, so it always quotes current prices.
- The refresh must never block checkout. If `/api/cart` fails, the cart keeps its last known values and the owner confirms the total on WhatsApp.
- The checkout link is held — "Checking latest prices…", `aria-disabled`, navigation prevented — while the refresh is in flight, so a stale total cannot be quoted. The request aborts after 5 seconds and the link is re-enabled on success, failure or timeout; a slow network must never trap the customer.
- Checkout never depends on `store_settings` alone: `resolveWhatsAppNumber` prefers the saved number and falls back to the shop's own number in `src/lib/whatsapp.ts`, so an empty or malformed row cannot disable ordering. If even the fallback is invalid, the drawer explains that checkout is temporarily unavailable instead of showing a silent disabled button.
- Do **not** import the browser Supabase client into the storefront to do this. The route handler keeps `@supabase/supabase-js` out of the storefront bundle and keeps storefront reads on `public.ts`.

## Cloudflare and uploads

- The app targets Cloudflare Workers compatibility (`@opennextjs/cloudflare`).
- Never install or import the `cloudinary` Node SDK.
- Sign upload parameters with Web Crypto: `crypto.subtle.digest("SHA-1", ...)`.
- `CLOUDINARY_API_SECRET` is server-only. Never prefix it with `NEXT_PUBLIC_`.
- In production the three Cloudinary values must be set as **Worker secrets** (`wrangler secret put`). `.env.local` is never deployed.
- The upload UI surfaces Cloudinary's own `error.message`. Keep it that way — a generic "upload failed" is what hid a wrong `CLOUDINARY_CLOUD_NAME` on 2026-11-29.

## Verification — non-negotiable

```powershell
npx.cmd tsc --noEmit   # after any TypeScript change
npm run build          # after any caching or routing change
```

`npx` is blocked by PowerShell execution policy on this machine — always use `npx.cmd`.

After adding or removing a route or layout, `npx.cmd tsc --noEmit` can fail inside `.next/dev/types/validator.ts` with a stale route union. That is generated code, not a real error: delete `.next/dev` and re-run.

`npm run build` is the only proof that a route is genuinely static. A typecheck alone will not catch the `cookies()` regression described above.

## Roadmap

Work in phase order. Each phase is independently shippable and independently verifiable.

### Phase 0 — Reproducibility — COMPLETE

Get the database into the repo.

1. `supabase/schema.sql` — tables, RLS, `is_admin()`, policies, seed row. **Verified against the live project on 2026-11-29.**
2. Re-run this diff whenever the database is changed by hand:

```sql
select tablename, policyname, cmd, qual, with_check
from pg_policies where schemaname = 'public' order by tablename;

select proname, prosrc from pg_proc where proname = 'is_admin';
```

### Phase 1 — Make revalidation real — COMPLETE (2026-11-29)

Remove the `cookies()` violation so `/api/revalidate` does something.

3. `src/lib/supabase/public.ts` — cookie-free `createClient` using the publishable key. **Done.**
4. Move `src/lib/supabase.ts` → `src/lib/supabase/queries.ts` and wrap each read in React `cache()`. The move also removes the ambiguity between the `supabase.ts` file and the `supabase/` directory. **Done.**
5. Update imports in `layout.tsx`, `page.tsx`, `products/[slug]/page.tsx`, `manage/page.tsx`. **Done.**
6. `export const revalidate = 300;` on the product page, as a staleness ceiling for edits made directly in the dashboard (which bypass `/manage` and therefore never call `/api/revalidate`). **Done.**

Plus one addition not in the original plan: `generateStaticParams()` on the product page. `revalidate` alone does nothing on a dynamic segment with no params to prerender — the route stayed `ƒ` until this was added. `dynamicParams` stays at its default, so new products still render on demand.

**Done when:** `npm run build` shows `/` and `/products/[slug]` as static or ISR rather than `ƒ (Dynamic)`. **Verified 2026-11-29:** `/` is `○` with 1m revalidate, the product page is `●` with 5m revalidate (one page per slug present at build time), and both answer `x-nextjs-cache: HIT`.

### Phase 2 — Hardening — COMPLETE (2026-11-30)

7. `/api/revalidate` — 401 when unauthenticated, 403 when non-admin, plus a same-origin check (`origin` header, `Sec-Fetch-Site`). **Done** — 2026-11-30.
8. `/login` — call `rpc("is_admin")` after sign-in; if false, `signOut()` and show "This account is not an approved admin." **Done** — 2026-11-30.
9. `src/lib/whatsapp.ts` — never dead-end checkout when the number is missing. `formatIndianPhone` returns `null` for unusable input, and checkout falls back to the shop's own number (`918210359490`) when `store_settings.whatsapp_number` is empty. A valid database value always wins. **Done** — 2026-11-30.
10. `Number(product.price).toLocaleString("en-IN")` in the product page and manager list. **Done** — 2026-11-30.

### Phase 3 — Acceptance and deploy

11. Run the manual acceptance tests below.
12. Deploy.

## Manual acceptance tests

1. Private window → `/` shows the Supabase catalog with no sign-in prompt.
2. Private window → `/manage` redirects to `/login`.
3. Sign in as an Auth user **not** in `public.admins` → rejected with a clear message, not a silent loop.
4. Sign in as an admin → add, edit, toggle stock, delete, save the WhatsApp number, upload a photo.
5. Each save is visible on the storefront immediately.
6. `CLOUDINARY_API_SECRET` exists only in `.env.local` and deployment secrets.

## Environment

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Only the Supabase URL and publishable key are public.

## Local development

```powershell
npm run dev
npx.cmd tsc --noEmit
```

This folder is not a Git repository, so there is no history to fall back on. `progress.txt` is the substitute — treat it as the project's memory.
