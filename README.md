# Ballot

Institutional online voting platform for schools, universities, and organizations. Voters sign in with an institutional email, cast a secret ballot, and receive a one-time receipt code that can be checked publicly without revealing their identity or choices.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 (dark/light, "Obsidian & Electric Amber" design system in `app/globals.css`)
- PostgreSQL via `pg`, NextAuth v5 (JWT sessions), `bcrypt`

## Getting started

Requirements: Node.js, PostgreSQL.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local`:

   ```env
   DATABASE_URL=postgresql://user:password@localhost:5432/voteapplication
   AUTH_SECRET=your-random-secret
   ```

3. Create the database schema by running the SQL files in `server/query/` in this order:

   ```bash
   psql postgresql://user:password@localhost:5432/postgres -f server/query/createdb.sql   # only if the DB does not exist yet
   psql "$DATABASE_URL" -f server/query/user.sql
   psql "$DATABASE_URL" -f server/query/election.sql
   psql "$DATABASE_URL" -f server/query/position.sql
   psql "$DATABASE_URL" -f server/query/candidate.sql
   psql "$DATABASE_URL" -f server/query/voters.sql
   psql "$DATABASE_URL" -f server/query/ballot.sql
   ```

   The table scripts drop and recreate their tables, so use them on a fresh or reset database only.

4. Start the dev server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Database tables

| Table | Purpose |
|---|---|
| `users` | Accounts, password hashes, institutional domain |
| `elections` | Election config, code, domain patterns, schedule, `results_visibility` (`REAL_TIME` / `POST_ELECTION`) |
| `positions` | Offices, single/multiple choice limits, candidate application windows |
| `candidates` | Candidates per position, manifesto, approval `status` |
| `voters` | Election membership, approval `status`, `has_voted`, `voted_at` |
| `ballots` | One anonymous ballot per vote, `cast_at`, SHA-256 `receipt_hash` |
| `ballot_selections` | Candidate choices per ballot |

Only `voters` links a user to an election; `ballots` and `ballot_selections` carry no `user_id`. The 16-character receipt code is shown once on submission and only its hash is stored.

## Main routes

- `/` — landing page; `/verify` — public receipt verification (no login)
- `/login`, `/register` — authentication
- `/dashboard` — stats and election list; `/dashboard/create` — election wizard
- `/dashboard/created`, `/dashboard/joined` — elections by role
- `/dashboard/elections/[electionId]/*` — ballot, positions, candidates, voters, settings, results
- `/dashboard/history`, `/dashboard/analytics`, `/dashboard/settings` — voting history, turnout, account settings

## Scripts

`npm run dev`, `npm run build`, `npm run start`, `npm run lint`.

Product requirements, design system, and copy specs live in `docs/prd.md`, `design.md`, and `textcopy.md`.
