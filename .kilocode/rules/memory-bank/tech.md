# Technical Context: Kedu Holdings Website

## Stack

- Next.js 16 App Router and React 19.
- TypeScript for the application shell and metadata; JavaScript/JSX for the current shared site component and route wrappers.
- CSS in `src/app/globals.css`, Lucide React icons, and Bun package management.
- Vercel production hosting through the connected GitHub repository.

## Commands and release rules

```bash
bun install --frozen-lockfile
bun typecheck
bun lint
bun run build
```

Repository-specific rule: do not run `next dev` or `bun dev`; commit and push completed changes after checks. The `main` branch is connected to the Kedu Vercel project and should trigger the production deployment.

## Assets

Optimized representative WebP images live in `public/images/`. They are illustrative generated assets, not verified Kedu-owned documentary photography. Replace them with approved company photography before treating them as official location or product photos.

## Runtime and integrations

The public website portfolio is static and its contact flow opens WhatsApp without persisting enquiries. Separate Kwetu Connect API routes and Supabase migrations exist, but its architecture document reports production setup as incomplete and live sales disabled. Kedu OS source now exists in `src/app/os/`, `src/app/api/os/` and `src/lib/kedu-os/`; it is a local demo only. Fictional portal changes persist in browser `localStorage` per demo account. Demo login uses short-lived signed cookies with a demo fallback key, and origin checks compare the request origin host with request/proxy host headers for compatibility with the HTTPS forwarding layer. This is not a production identity or database setup. No Slack integration or time-tracking system is connected.

## Kedu OS proposal

The draft recommends a separate authenticated application/deployment and a dedicated cloud database project, with the current Vercel and Supabase stack evaluated rather than assumed. Use a modular monolith, PostgreSQL domain boundaries, database-enforced authorization, RLS tests, transactional outbox workers and provider-neutral adapters. Keep OS credentials and data separate from the public website and Kwetu Connect. The draft is documented in `docs/os/KEDU-OS-PRD.md` and `docs/os/KEDU-OS-ENTERPRISE-ARCHITECTURE.md`; production infrastructure described there is not implemented. Current Kedu OS changes are local and uncommitted and have not been deployed.
