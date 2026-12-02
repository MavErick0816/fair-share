# Fair Share

Fair Share helps a household share chores, balance effort, and keep everyone in the loop.

## Run it locally

1. Install dependencies with `npm install`.
2. Keep the existing `DATABASE_URL` and `DIRECT_URL` values in your private `.env` file. They connect Prisma to the current Postgres database.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the Supabase project settings. A legacy anon key can be used as `NEXT_PUBLIC_SUPABASE_ANON_KEY` if that is what your project provides.
4. In Supabase Auth URL configuration, allow the local callback URLs you use, such as `http://localhost:3000/auth/callback` and `http://localhost:3001/auth/callback`.
5. Generate the Prisma client with `npx prisma generate`.
6. Apply the household schema migration to the configured database with `npx prisma migrate deploy`.
7. Start the app with `npm run dev` and open the local address printed in the terminal.

The migration adds household membership and household ownership to the existing chore data model. Review the target database before applying it. Legacy chores remain in the database without a household and are not shown in new household boards.

## Deploy on Vercel

Set `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the Vercel project's environment settings. Add the deployed site's `/auth/callback` URL to Supabase Auth's allowed redirect URLs, then deploy the current branch.

## Product notes

- The homepage's household board is an illustrative sample, not user research.
- Household members join using a 12-character invite code.
- Chore lists, assignments, completions, and household membership are private to the authenticated household in the application layer.
