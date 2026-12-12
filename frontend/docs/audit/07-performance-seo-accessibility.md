# 07 — Performance, SEO & Accessibility Audit

## Performance

- [PASS] **Next.js Image Optimization:** `Hero` uses `next/image` with `priority` and responsive `sizes`; `QrPlaceholder` uses `next/image` with local SVG (`public/qr-placeholder.svg`).
- [PASS] **Fonts:** `Inter` and `Plus Jakarta Sans` loaded via `next/font/google` in `src/lib/fonts.ts` with CSS variables.
- [PASS] **Code Splitting & Bundle Sizes:** Production build (`npm run build`) succeeded (`31/31` routes); shared JS chunk is `87.3 kB`, page chunks `151 B`–`6.34 kB`.
- [PASS] **Idempotent External Scripts:** Razorpay Checkout (`https://checkout.razorpay.com/v1/checkout.js`) is loaded lazily on payment click and cached globally in `src/hooks/use-razorpay.ts`.

## SEO

- [PASS] **Root & Page Metadata:** `src/app/layout.tsx` configures title template `%s · NEXLOOP` and description; `/verify`, `/about`, `/contact`, `/register`, `/login`, `/verify-email`, `/reset-password` define page metadata.
- [PASS] **Robots & Sitemap:** Added `src/app/robots.ts` (disallowing `/student/`, `/admin/`, `/api/`, `/reset-password`, `/verify-email`) and `src/app/sitemap.ts` (listing `/`, `/internships`, `/verify`, `/about`, `/contact`).
- [PARTIAL] **Dynamic Metadata on `/internships/[slug]`:** Currently a client component without `generateMetadata`; server-side dynamic metadata would require a `GET /api/v1/internships/{slug}/` endpoint.

## Accessibility

- [PASS] **Form Labels & Errors:** All form inputs use `<Label htmlFor="...">` and render `<FormFieldError>` messages; `Input` forwards `ref` cleanly in React 18.
- [PASS] **Icon-Only Buttons:** `ThemeToggle`, `MobileNav`, `AdminMobileNav`, `PasswordInput` eye toggle, and notification bell triggers include explicit `aria-label` attributes.
- [PASS] **Status Regions:** `StatusPill` and `VerifyResult` use `role="status"`.
- [PASS] **Heading Hierarchy:** Pages use a single `<h1>` (or topbar `<h1>` + section `<h2>` inside student/admin shells).
