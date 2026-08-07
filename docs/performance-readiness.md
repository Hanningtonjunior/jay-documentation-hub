# Performance Readiness

## Lighthouse 95+ Target

The codebase is designed for a high Lighthouse score through:

- Static rendering for public marketing pages.
- Dynamic rendering only for protected admin/portal pages.
- Next Image for branded images.
- Minimal client JavaScript on content pages.
- Security headers and sitemap/robots generation.

## Image Optimization

- Keep `public/jay-logo.png` compressed.
- Use `next/image` for new raster assets.
- Avoid remote image patterns wider than required.
- Prefer WebP/AVIF assets for future hero imagery.

## Bundle Analysis

Run:

```bash
npm run analyze
```

Review:

- Large client components.
- Duplicate chart/utility libraries.
- Unexpected server libraries in client bundles.

## Caching Strategy

- Public static pages: Vercel/Next static cache.
- API responses containing private data: no public caching.
- Signed document URLs: 60-second expiration.
- Blog/service content: can use revalidation once loaded directly from Supabase.

## Monitoring Performance

- Run Lighthouse after production env vars are configured.
- Track Core Web Vitals in Vercel Analytics or GA4.
- Watch admin/portal route cold starts after launch.
