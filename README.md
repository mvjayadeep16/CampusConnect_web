# CampusConnect

**CampusConnect** is a university student community and resource platform built with **Next.js (App Router)**, **React**, **TypeScript**, and **Tailwind CSS**, paired with a hardened **Supabase PostgreSQL** schema (`supabase_schema.sql`) and an out-of-the-box `localStorage` persistence mode for instant local testing.

It brings three core campus workflows together under one roof:
1. **Issue Reporter** — Report and upvote campus maintenance or infrastructure issues and track repair status.
2. **Educational Exchange** — Read interview/placement experiences from seniors & alumni or ask academic and technical preparation questions.
3. **Competence Hub** — Discover campus hackathons and workshops, mark interest, and recruit hackathon teammates.

---

## Table of Contents

- [Project Structure](#project-structure)
- [Upgrade Mapping (Legacy to Next.js)](#upgrade-mapping-legacy-to-nextjs)
- [Which File Does What](#which-file-does-what)
- [How the Code Works](#how-the-code-works)
  - [1. App Shell, Fonts & Routing (`app/layout.tsx` & `app/page.tsx`)](#1-app-shell-fonts--routing-applayouttsx--apppagetsx)
  - [2. Styling & Design System (`app/globals.css` & `tailwind.config.ts`)](#2-styling--design-system-appglobalscss--tailwindconfigts)
  - [3. State Management & Persistence (`services/storageService.ts`)](#3-state-management--persistence-servicesstorageservicets)
  - [4. Authentication & Role-Based Access Control (`services/authService.ts`)](#4-authentication--role-based-access-control-servicesauthservicets)
  - [5. Module 1 — Issue Reporter (`components/IssuesView.tsx`)](#5-module-1--issue-reporter-componentsissuesviewtsx)
  - [6. Module 2 — Educational Exchange (`components/ExchangeView.tsx`)](#6-module-2--educational-exchange-componentsexchangeviewtsx)
  - [7. Module 3 — Competence Hub (`components/CompetenceView.tsx`)](#7-module-3--competence-hub-componentscompetenceviewtsx)
  - [8. Admin Moderation & Safety Rules (`components/ModerationView.tsx`)](#8-admin-moderation--safety-rules-componentsmoderationviewtsx)
  - [9. Hardened Database Schema & RLS (`supabase_schema.sql`)](#9-hardened-database-schema--rls-supabase_schemasql)
- [Running the Project](#running-the-project)
- [Authentication Notes](#authentication-notes)
- [Setting Up Supabase + Google OAuth (Step-by-Step)](#setting-up-supabase--google-oauth-step-by-step)

---

## Project Structure

```text
Campusconnect_web/
├── app/
│   ├── globals.css              # Tailwind CSS layers + CampusConnect design tokens & component classes
│   ├── layout.tsx               # Root layout, Google Inter font loader, and metadata
│   └── page.tsx                 # Main SPA client page orchestrating views, modals, toasts, and state
├── components/
│   ├── AuthView.tsx             # Google-only Sign-In card & first-time college profile completion form
│   ├── CampusModals.tsx         # All 8 modal dialogs (New Issue, Duplicate, Edu Post, Edit, Event, Teammate, Report, Notifications)
│   ├── CompetenceView.tsx       # Module 3: Hackathons & Workshops feed, interest toggle, teammate finder
│   ├── DashboardView.tsx        # Home hub with 3 module cards and live activity overview counters
│   ├── ExchangeView.tsx         # Module 2: Experience/Request feed, topic pills, threaded replies
│   ├── IssuesView.tsx           # Module 1: Issue feed, filters, upvotes, admin status selector
│   ├── Modal.tsx                # Reusable modal overlay & dialog container
│   ├── ModerationView.tsx       # Admin-only moderation queue and 3-rejection flagged users table
│   ├── Navbar.tsx               # Sticky navigation bar, user chip, role badge, notifications & logout
│   ├── ProfileView.tsx          # User profile card with credentials, rejected report counter, standing
│   └── ToastContainer.tsx       # Floating toast notifications with slide-in/out animations
├── services/
│   ├── authService.ts           # Login, signup, password reset, and logout (Supabase Auth + local profiles)
│   ├── campusService.ts         # Domain logic & persistence for issues, posts, events, teammates, moderation
│   ├── profanityService.ts      # Word-boundary profanity scanner (PROFANITY_LIST)
│   ├── seedData.ts              # Default demo accounts, issues, educational posts, replies, events, teammates
│   ├── storageService.ts        # Typed localStorage hydration and save helpers (cc_* keys)
│   └── supabaseClient.ts        # Configured Supabase client factory using NEXT_PUBLIC_* env variables
├── types/
│   └── campus.ts                # Shared TypeScript interfaces and union types across UI and services
├── supabase_schema.sql          # Hardened PostgreSQL schema, security helpers, strict RLS policies, triggers, seed data
├── package.json                 # Next.js 15, React 19, TypeScript, Tailwind CSS, lucide-react, @supabase/supabase-js
├── next.config.ts               # Next.js configuration
├── tailwind.config.ts           # Tailwind theme colors, font mapping, and content paths
├── postcss.config.mjs           # PostCSS pipeline for Tailwind + Autoprefixer
├── tsconfig.json                # Strict TypeScript compiler config with @/* path alias
├── .env.example                 # Template for NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
└── README.md                    # Project documentation (this file)
```

---

## Upgrade Mapping (Legacy to Next.js)

| Legacy File | Upgraded To |
| :--- | :--- |
| `index.html` | `app/layout.tsx` + `app/page.tsx` + `components/*` |
| `style.css` | `app/globals.css` (Tailwind CSS + preserved component styles) + `tailwind.config.ts` |
| `script.js` | `types/campus.ts` + `services/*` + TypeScript React components in `components/` |
| `package.json` | Updated for Next.js App Router, React 19, TypeScript, Tailwind CSS, `lucide-react` |
| `supabase_schema.sql` | Retained and upgraded with hardened, non-recursive RLS policies & triggers |
| `README.md` | Updated for the Next.js architecture |

---

## Which File Does What

| File | Responsibility |
| :--- | :--- |
| **`app/layout.tsx`** | Configures `next/font/google` (`Inter` weights 300–800), attaches `globals.css`, and sets document `<title>` and `<meta>` description. |
| **`app/page.tsx`** | `"use client"` SPA root component. Hydrates initial state from `storageService`, handles view switching (`auth`, `dashboard`, `issues`, `exchange`, `competence`, `moderation`, `profile`), wires all user actions to `services/*`, and renders the active view, `CampusModals`, and `ToastContainer`. |
| **`app/globals.css`** | Imports `@tailwind base/components/utilities`, defines `:root` CSS custom properties, and places all CampusConnect component classes in `@layer components` plus `@keyframes` and mobile media queries so the UI matches the original design pixel-for-pixel. |
| **`types/campus.ts`** | Central TypeScript definitions (`UserProfile`, `Issue`, `EduPost`, `EduReply`, `CampusEvent`, `TeammateRequest`, `ModerationItem`, `AppSection`, `ToastMessage`). |
| **`services/supabaseClient.ts`** | Instantiates `@supabase/supabase-js` from `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` when real credentials are provided, and returns `null` cleanly in local demo mode. |
| **`services/storageService.ts`** | SSR-safe wrapper around browser `localStorage` using `cc_*` keys (`cc_user_profiles`, `cc_current_user`, `cc_issues`, `cc_issue_upvotes`, `cc_edu_posts`, `cc_edu_replies`, `cc_events`, `cc_teammates`, `cc_mod_queue`, `cc_event_interests`). |
| **`services/seedData.ts`** | Provides default demo users, sample issues, educational posts/replies, events, and teammate cards when `localStorage` is empty. |
| **`services/authService.ts`** | Handles Google OAuth sign-in (`signInWithGoogle`), session/profile resolution (`resolveSupabaseSessionProfile`), first-time college profile onboarding (`completeGoogleOnboarding`), and `logoutUser()`. |
| **`services/campusService.ts`** | Pure/modular business operations for duplicate issue detection, issue creation, upvoting, admin status changes + the 3-rejection rule, educational posts/replies/verification, events/interests/teammates, and moderation queue actions. |
| **`services/profanityService.ts`** | Scans text against `PROFANITY_LIST` using word-boundary regex (`checkProfanity()`). |
| **`supabase_schema.sql`** | Full Postgres schema with 10 tables, `SECURITY DEFINER` role helpers, hardened Row Level Security (RLS) policies, column-guard and upvote/rejection triggers, and initial event seed data. |

---

## How the Code Works

### 1. App Shell, Fonts & Routing (`app/layout.tsx` & `app/page.tsx`)

- `app/layout.tsx` loads the `Inter` Google Font via `next/font/google` and wraps `{children}`.
- `app/page.tsx` preserves the exact single-page view architecture: all 7 `<section className="app-section">` views are mounted inside `<main className="container">`, and only the active section receives the `.active` class (`display: block` + `fadeIn` animation).
- `navigateTo(sectionId)` guards protected views (redirecting unauthenticated users to `auth` and non-admins away from `moderation` back to `dashboard`).

### 2. Styling & Design System (`app/globals.css` & `tailwind.config.ts`)

All visual tokens and component styles remain identical to the original design:
- **Neutral Surfaces**: `#FAFAFA` primary background, `#FFFFFF` surface cards, `#F3F4F6` subtle panels, `#1A1A1A` primary text, `#6B7280` muted text.
- **Module Color Coding**:
  - Issue Reporter: Amber (`#F59E0B`)
  - Educational Exchange: Blue (`#3B82F6`)
  - Competence Hub: Violet (`#8B5CF6`)
  - Moderation & Status: Rose (`#E11D48`) & Emerald (`#10B981`)
- Icons are rendered via `lucide-react` components (`<Wrench />`, `<BookOpen />`, `<Rocket />`, `<Search />`, etc.), with `.search-input-wrap svg` positioned inside search inputs.

### 3. State Management & Persistence (`services/storageService.ts`)

On client mount (`useEffect` in `app/page.tsx`), `loadOrSeedStore()` reads existing `cc_*` keys from `localStorage` or seeds default demo data from `services/seedData.ts`. Every mutation calls the corresponding `campusService` helper, updates React state, and persists back to `localStorage`.

### 4. Authentication & Role-Based Access Control (`services/authService.ts`)

- **Google-Only Sign-In (`signInWithGoogle`)**: Launches Supabase Google OAuth (`supabase.auth.signInWithOAuth({ provider: "google" })`) allowing verified Google / `@gmail.com` accounts.
- **First-Time Onboarding (`completeGoogleOnboarding`)**: When a Google user logs in for the first time (`profile_completed = false`), `AuthView` displays a 1-step **Complete Your College Profile** form to set Full Name, Course / Branch, Year of Study, and Role (`Student` or `Senior/Alumni`).
- **Role Capabilities**:
  - `Student`: Report/upvote issues, ask questions, reply, mark event interest, post hackathon teammate cards.
  - `Senior/Alumni`: All Student capabilities + **Share Experience (Senior)** in Educational Exchange.
  - `Admin`: All capabilities + **Moderation** navbar tab, inline issue status dropdowns, **Verify** button on Exchange posts, and **Post Event** in Competence Hub. (Admins can only be promoted in Supabase SQL Editor, never from the client.)

### 5. Module 1 — Issue Reporter (`components/IssuesView.tsx`)

- Filter issues live by search text, Building, or Category.
- Submit issues with a device photo preview (`FileReader.readAsDataURL` in `CampusModals.tsx`), profanity filtering (`checkProfanity`), and duplicate detection (`findDuplicateIssue` matching building + category + 2+ shared words > 3 chars).
- Duplicate matches open the **Possible Duplicate Detected** modal offering **Upvote Existing Issue Instead** or **Submit Duplicate Anyway**.
- Upvote button enforces 1 vote per user per issue via `issueId_userId` keys in `issueUpvotes`.

### 6. Module 2 — Educational Exchange (`components/ExchangeView.tsx`)

- Displays `Experience` (blue accent border) and `Request` (orange accent border) cards.
- Supports company search, post type filtering, and topic pill filtering (`DSA`, `DAA`, `OOPs`, `DBMS`, `OS`, `Networks`, `HR`, `Aptitude`, `System Design`).
- Enforces at least one category tag (`#Company`, `#Aptitude`, `#Coding`, `#HR`, `#Technical`) before publishing.
- Includes inline threaded replies, admin **Verify** toggle, **Suggest Edit** (routes to moderation queue), and **Report**.

### 7. Module 3 — Competence Hub (`components/CompetenceView.tsx`)

- Lists `Hackathon` and `Workshop` events with type/search filters and an **Interested** toggle counter.
- Admins can publish new events via **Post Event**.
- `Hackathon` cards include a **Looking for Teammates** section where students can post teammate cards with role needed, project idea, and contact info.

### 8. Admin Moderation & Safety Rules (`components/ModerationView.tsx`)

- **Flagged Content Reports**: Displays user abuse flags and edit suggestions with **Approve**, **Remove** (deletes the flagged issue/post), and **Warn User** actions.
- **3-Rejection Rule**: When an Admin sets an issue's status to `Rejected — Invalid`, `updateIssueStatusRecord()` increments the author's `rejected_reports_count`. At `>= 3`, `is_flagged` becomes `true`, surfacing the user in the flagged users table with **Clear Flag** and **Issue Warning** actions.

### 9. Hardened Database Schema & RLS (`supabase_schema.sql`)

`supabase_schema.sql` includes 10 tables (`profiles`, `issues`, `issue_upvotes`, `edu_posts`, `edu_replies`, `edu_edit_suggestions`, `events`, `event_interests`, `teammate_requests`, `moderation_queue`) with strengthened Row Level Security:

- **Non-recursive `SECURITY DEFINER` helpers**: `public.is_admin()`, `public.is_senior_or_admin()`, and `public.is_flagged_user()` prevent Postgres RLS infinite recursion when policies inspect `profiles`.
- **No anonymous scraping**: `SELECT` policies require `auth.role() = 'authenticated'`.
- **Zero privilege escalation**:
  - `handle_new_user()` ignores client-supplied `Admin` roles on signup (`is_admin` always defaults to `FALSE`).
  - `guard_profile_sensitive_columns` trigger prevents non-admins from changing `role`, `is_admin`, `email`, `rejected_reports_count`, or `is_flagged`.
- **Owner & state integrity**:
  - `issues` inserts require `auth.uid() = user_id`, `status = 'Reported'`, `upvotes_count = 0`, and `!is_flagged_user()`.
  - `guard_issue_sensitive_columns` trigger blocks non-admins from forging `status` or `upvotes_count`.
  - `sync_issue_upvotes_count` trigger maintains `issues.upvotes_count` automatically from `issue_upvotes`.
  - `handle_issue_rejection_flag` trigger enforces the 3-rejection rule server-side on `Rejected — Invalid`.
  - `edu_posts` inserts enforce `is_verified = FALSE`, `>= 1` category tag, and `Senior/Alumni` or `Admin` role for `Experience` posts.
  - `events` `INSERT`/`UPDATE`/`DELETE` restricted strictly to `public.is_admin()`.
  - `moderation_queue` `SELECT` restricted to `public.is_admin() OR auth.uid() = reported_by`; `UPDATE`/`DELETE` restricted strictly to `public.is_admin()`.

---

## Running the Project

Install dependencies and start the Next.js development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

Available npm scripts in `package.json`:

```bash
npm run dev        # Start Next.js dev server
npm run build      # Create optimized production build
npm run start      # Run production server (after build)
npm run typecheck  # Run TypeScript type checking (tsc --noEmit)
```

> **Windows PowerShell tip:** If `npm` is blocked by execution policy, use `npm.cmd` (e.g., `npm.cmd run dev`).

---

## Authentication Notes

Google OAuth via Supabase is the sole login method. Once signed in with Google, sample issues, educational posts, events, and teammate cards from `seedData.ts` are hydrated into `localStorage` automatically so you can explore every module immediately.

---

## Setting Up Supabase + Google OAuth (Step-by-Step)

1. **Create a free Supabase project** at [supabase.com](https://supabase.com) (no credit card required).
2. Open **SQL Editor** in Supabase, paste the entire contents of `supabase_schema.sql`, and click **Run**.
3. Open **Authentication → URL Configuration** in Supabase:
   - Set **Site URL** to `http://localhost:3000` (for local development).
   - Add `http://localhost:3000` to **Redirect URLs**.
4. **Create free Google Cloud OAuth credentials** at [console.cloud.google.com](https://console.cloud.google.com):
   - Create a project (no billing/card required).
   - Go to **APIs & Services → OAuth consent screen**, choose **External**, fill in App Name (`CampusConnect`) and your support/developer email, keep default `email` / `profile` / `openid` scopes, and click **Publish App** (switch from *Testing* to *In Production* so any `@gmail.com` user can sign in).
   - Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID** → **Web application**.
   - Under **Authorized redirect URIs**, add your Supabase callback URL from **Supabase → Authentication → Providers → Google**:
     `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`
   - Copy the generated **Client ID** and **Client Secret**.
5. In **Supabase → Authentication → Providers → Google**, toggle **Enable Sign in with Google** ON, paste your Google **Client ID** and **Client Secret**, and save.
6. Copy `.env.example` to `.env.local` in your project root and add your Supabase project URL and anon key (found under **Project Settings → API**):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR-SUPABASE-ANON-KEY
   ```
7. Restart the dev server (`npm run dev`).
8. **Promote your Gmail account to Admin** (after signing in once with Google):
   ```sql
   UPDATE public.profiles
   SET role = 'Admin', is_admin = TRUE, profile_completed = TRUE
   WHERE email = 'your.email@gmail.com';
   ```
9. *(Optional next step for full cloud persistence)*: Update the CRUD functions in `services/campusService.ts` to query and mutate tables via `getSupabaseClient()` instead of `localStorage`.
