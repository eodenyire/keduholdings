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

The current site has no required environment variables, database, API routes or external system integration. The contact flow opens WhatsApp with a pre-filled message; it does not persist enquiries. No ERP, Slack or timekeeping system is connected.
