# ClubPulse — Club & Event Management Platform

ClubPulse is a full-stack university club and event management monorepo built by **Sai Sujith Vanaparthi**. It provides a student and club coordinator web portal, an administrative oversight console, and an optional asynchronous background worker for queued event registrations.

Repository: [https://github.com/v-sai-sujith/club-managment](https://github.com/v-sai-sujith/club-managment)

## Tech Stack
* **Monorepo Manager**: [Turborepo](https://turbo.build/)
* **Frontend**: Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS
* **Database, Auth & Storage**: [Supabase](https://supabase.com/) (PostgreSQL + RLS + Storage)
* **Background Queue (Optional)**: [BullMQ](https://bullmq.io/) with [Redis](https://redis.io/)

---

## Project Structure
* `apps/web`: Next.js portal for students and club coordinators (`http://localhost:3000`)
* `apps/admin`: Next.js admin console for approvals, club/event moderation, and audit oversight (`http://localhost:3001`)
* `apps/worker`: Node.js BullMQ worker for asynchronous event registration processing
* `packages/supabase`: Shared typed Supabase client helpers and PostgreSQL database types
* `packages/redis`: Shared Redis connection and caching utilities
* `packages/ui`: Shared React UI components
* `supabase/migrations/20260722000000_schema.sql`: Database schema, RLS policies, and API role grants

---

## Getting Started (Local Development)

### 1. Clone the Repository
```bash
git clone https://github.com/v-sai-sujith/club-managment.git
cd club-managment
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Set Up Supabase Database
Open your Supabase project's **SQL Editor** and run `supabase/migrations/20260722000000_schema.sql` to create all tables, Row Level Security policies, and role grants.

### 4. Configure Environment Variables
Copy `.env.example` to `.env` in the repository root and fill in your credentials:
```bash
cp .env.example .env
```

```env
# --- SUPABASE CONFIGURATION ---
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SUPABASE_URL=your_supabase_project_url

# --- REDIS CONFIGURATION (Optional) ---
REDIS_URL=your_redis_url
```

> Without `REDIS_URL`, `apps/web` falls back to direct Supabase queries and registrations cleanly.

### 5. Run Locally
Start the web portal and admin console:
```bash
npx dotenv -e .env -- npm --workspace=web run dev
npx dotenv -e .env -- npm --workspace=admin run dev
```

Or run the full monorepo (including the background worker when `REDIS_URL` is configured):
```bash
npm run dev
```

### 6. Access the Applications
* **Web Portal (Students & Coordinators)**: [http://localhost:3000](http://localhost:3000)
* **Admin Console**: [http://localhost:3001](http://localhost:3001)

---

## Author
**Sai Sujith Vanaparthi** — [@v-sai-sujith](https://github.com/v-sai-sujith)
