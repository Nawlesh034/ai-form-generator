# AI Form Builder

AI Form Builder creates, edits, publishes, and collects responses to forms. The landing page runs without external credentials. Clerk, the database, Gemini, and Stripe are only needed for their respective sign-in, form, AI, and billing features.

## Run with Docker

Requirements: Docker with the Compose plugin.

```bash
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). Compose publishes port `3000`; no `.env` file or secret is needed to start and view the landing page. The page explains that Clerk keys are needed to enable sign-in and form creation.

Stop the app with `Ctrl+C`, or run `docker compose down` in another terminal.

## Enable app features

Copy `.env.example` to `.env.local` for local development, or to `.env` for Docker Compose, then replace the placeholders for the services you want to use. Compose forwards these values when present; if `.env` is absent, the landing page still runs:

- Clerk: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`
- Neon/Postgres: `NEXT_PUBLIC_DRIZZLE_DATABASE_URL`
- Google Gemini: `GEMINI_API_KEY`
- Stripe billing: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- Public URL override: `NEXT_PUBLIC_BASE_URL`

The site remains available without these values. Authentication and database backed routes require Clerk and database configuration; AI generation also requires a Gemini key. Stripe settings are only required for paid checkout and webhooks.

## Local development

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
