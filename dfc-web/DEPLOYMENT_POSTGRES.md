# Deploying DFC to Live HTTPS + Postgres (Vercel + Neon / Supabase)

Right now `dfc-web` runs locally with SQLite (`prisma/dev.db`) so it works out-of-the-box with zero external setup.
When moving to production (for Play Store & App Store release), switch Prisma to managed PostgreSQL (Neon or Supabase) and deploy on Vercel:

## 1. Provision PostgreSQL (Neon or Supabase)
Create a free Postgres database and copy the `DATABASE_URL` (`postgresql://user:pass@host/db?sslmode=require`).

## 2. Switch Prisma Provider (1-line edit)
In `dfc-web/prisma/schema.prisma`, update:
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

## 3. Push Schema & Seed Branches/Menu
```bash
cd dfc-web
DATABASE_URL="postgresql://..." npx prisma db push
DATABASE_URL="postgresql://..." npx tsx prisma/seed.ts
```

## 4. Deploy Backend & Website on Vercel (HTTPS)
Set these environment variables in Vercel Project Settings:
- `DATABASE_URL` — your Neon/Supabase Postgres connection string
- `ADMIN_JWT_SECRET` — strong 32+ char random secret

Then deploy:
```bash
vercel --prod
```

## 5. Point Flutter App to Your Live HTTPS Domain
```bash
cd dfc-app
flutter build apk --release --split-per-abi --dart-define=API_BASE_URL=https://your-dfc-domain.com
flutter build ipa --release --dart-define=API_BASE_URL=https://your-dfc-domain.com
```

## 6. Play Store & App Store Privacy URL
Your live privacy policy is already served at:
`https://your-dfc-domain.com/privacy`
