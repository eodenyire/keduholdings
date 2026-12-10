# Architecture: Kedu Holdings Website

## Overview

The production site uses Next.js App Router. Route-level `page.jsx` modules in `src/app/` select a page view and render the shared client component `src/components/KeduSite.jsx`. The component owns the shared header/footer, presentation, static portfolio catalogue, navigation state and WhatsApp enquiry form behavior.

## Routes

- `/` — home and portfolio overview.
- `/about` — verified company overview.
- `/businesses` — portfolio directory.
- `/businesses/[slug]` — shared business profile template.
- `/locations` — headquarters and owner-provided town/city locations, without unverified street directions.
- `/careers` — general opportunity enquiries; no current vacancies implied.
- `/contact` — phone, WhatsApp and a client-side form that opens a pre-filled WhatsApp message.

## Current data and integrations

Business data is a static front-end array in `src/components/KeduSite.jsx`. No database, API, form persistence, analytics, customer portal, ERP, CRM, Slack or time-tracking integration is active. The public site must not query internal ERP data directly. Future public-to-internal integrations require an approved server-side API with validation, spam controls, consent handling and least-privilege data exposure.

## Components and conventions

The shared file includes header/footer, reusable page hero, section heading, business card, contact band and page views. Use `next/link` for route navigation. Keep page content factual and mark representative generated photography as illustrative until replaced by Kedu-approved assets. Keep phone and WhatsApp destinations aligned with the owner-provided number.
