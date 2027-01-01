# CampusMart

CampusMart is a student-first marketplace built with Next.js and Supabase.

## Development

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local`
3. Set the Supabase project URL and publishable/anon key.
4. Start the app: `npm run dev`

## Environment variables

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Never commit service-role keys or other secrets.

## Deployment

GitHub `main` is the source of truth. Vercel builds and deploys commits from the connected repository.
