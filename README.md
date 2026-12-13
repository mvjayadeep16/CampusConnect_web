# CampusConnect

**CampusConnect** is a university student community and resource platform built as a single-page application (SPA) using vanilla HTML, CSS, and JavaScript, paired with a PostgreSQL/Supabase database schema (`supabase_schema.sql`) and an out-of-the-box `localStorage` persistence mode for instant local testing.

It brings three core campus workflows together under one roof:
1. **Issue Reporter** — Report and upvote campus maintenance or infrastructure issues and track repair status.
2. **Educational Exchange** — Read interview/placement experiences from seniors & alumni or ask academic and technical preparation questions.
3. **Competence Hub** — Discover campus hackathons and workshops, mark interest, and recruit hackathon teammates.

---

## Table of Contents

- [Project Structure](#project-structure)
- [Which File Does What](#which-file-does-what)
- [How the Code Works](#how-the-code-works)
  - [1. Application Shell & Routing (`index.html` + `script.js`)](#1-application-shell--routing-indexhtml--scriptjs)
  - [2. State Management & Persistence (`state` & `localStorage`)](#2-state-management--persistence-state--localstorage)
  - [3. Authentication & Role-Based Access Control](#3-authentication--role-based-access-control)
  - [4. Module 1 — Issue Reporter](#4-module-1--issue-reporter)
  - [5. Module 2 — Educational Exchange](#5-module-2--educational-exchange)
  - [6. Module 3 — Competence Hub](#6-module-3--competence-hub)
  - [7. Admin Moderation Dashboard & Safety Rules](#7-admin-moderation-dashboard--safety-rules)
  - [8. Styling & Design System (`style.css`)](#8-styling--design-system-stylecss)
  - [9. Database Schema (`supabase_schema.sql`)](#9-database-schema-supabase_schemasql)
- [Running the Project](#running-the-project)
- [Demo Accounts](#demo-accounts)
- [Connecting Your Own Supabase Project](#connecting-your-own-supabase-project)

---

## Project Structure

```text
Campusconnect_web/
├── index.html           # SPA HTML shell, navigation bar, all 7 views, modal & toast containers
├── style.css            # Design tokens, layout, responsive styles, and module-specific theming
├── script.js            # CampusConnectApp class: state, auth, routing, CRUD, filters, moderation
├── supabase_schema.sql  # Complete PostgreSQL schema, RLS policies, auth trigger, and seed data
├── package.json         # Project metadata, Vite dev/build scripts, and npm dependencies
└── README.md            # Project documentation (this file)
```

---

## Which File Does What

| File | Role | Key Contents |
| :--- | :--- | :--- |
| **`index.html`** | **UI Shell & Views** | Loads Google Fonts (`Inter`), `style.css`, Supabase JS SDK v2 (CDN), Lucide Icons (CDN), and `script.js`. Defines the sticky navbar (`#main-navbar`), 7 `<section class="app-section">` views (`view-auth`, `view-dashboard`, `view-issues`, `view-exchange`, `view-competence`, `view-moderation`, `view-profile`), the reusable modal overlay (`#modal-overlay`), and the toast container (`#toast-container`). |
| **`style.css`** | **Design System & Layout** | Defines `:root` CSS custom properties for neutral surfaces and module accent colors (Amber for Issues, Blue for Exchange, Violet for Competence, Rose/Emerald for Moderation/Status). Styles cards, forms, tag pills, status badges, upvote pop animation, moderation tables, modals, toasts, and mobile breakpoints (`@media (max-width: 768px)`). |
| **`script.js`** | **SPA Engine & Business Logic** | Holds `CONFIG` (Supabase URL/key), the global `state` store, `PROFANITY_LIST`, and the `CampusConnectApp` class (instantiated as `window.app`). Manages initialization, demo data seeding, authentication, view switching, dynamic HTML rendering for every feed, duplicate detection, profanity checks, and admin moderation. |
| **`supabase_schema.sql`** | **Backend Database Blueprint** | Creates 10 PostgreSQL tables with foreign keys and `CHECK` constraints, enables Row Level Security (RLS) with read/write policies on every table, defines the `handle_new_user()` trigger on `auth.users` to auto-populate `profiles`, and seeds 2 initial events. |
| **`package.json`** | **Tooling & Dependencies** | Configures Vite (`npm run dev`, `npm run build`, `npm run preview`) and lists `@supabase/supabase-js`, `lucide`, and `vite`. *(Note: `index.html` currently loads Supabase and Lucide via CDN `<script>` tags and loads `script.js` as a standard script.)* |

---

## How the Code Works

### 1. Application Shell & Routing (`index.html` + `script.js`)

CampusConnect is a **Single-Page Application (SPA)** without page reloads. All views live inside `<main class="container">` in `index.html` as `<section id="view-..." class="app-section">`:

- `view-auth` — Login and Sign Up tabs (`#form-login`, `#form-signup`)
- `view-dashboard` — Home hub with 3 clickable module cards and live activity counters
- `view-issues` — Module 1: Campus Issue Reporter
- `view-exchange` — Module 2: Educational Resource Exchange
- `view-competence` — Module 3: Competence Hub (Hackathons & Workshops)
- `view-moderation` — Admin-only Moderation Queue & Flagged Users table
- `view-profile` — Logged-in user's profile details, rejected reports counter, and standing

**How routing works (`app.navigateTo(sectionId)` in `script.js`):**
1. Guards protected views: if `state.currentUser` is `null`, it forces navigation to `'auth'`.
2. Toggles the `.active` CSS class on `.app-section` elements so only `#view-${sectionId}` is displayed (`display: block` with a `fadeIn` keyframe).
3. Highlights the matching `#nav-${sectionId}` button in the top navbar.
4. Calls the matching feed renderer (`renderIssuesFeed()`, `renderExchangeFeed()`, `renderCompetenceFeed()`, or `renderModerationDashboard()`), scrolls smoothly to the top, and re-initializes Lucide SVG icons via `window.lucide.createIcons()`.

On startup (`DOMContentLoaded`), `window.app.init()` runs:
```text
init()
 ├── initSupabaseClient()        -> Creates window.supabase client from CONFIG
 ├── loadLocalStorageFallback()  -> Loads or seeds users, issues, posts, replies, events, teammates, queue
 ├── checkSession()              -> Restores cc_current_user from localStorage or navigates to 'auth'
 └── setupEventListeners()       -> Initializes Lucide icons
```

---

### 2. State Management & Persistence (`state` & `localStorage`)

In `script.js`, all runtime data is held in a central `state` object:
- `currentUser` — Active user object (`id`, `name`, `email`, `role`, `course`, `year`, `is_admin`, `rejected_reports_count`, `is_flagged`)
- `issues` & `issueUpvotes` (`Set` of `"issueId_userId"` strings)
- `eduPosts`, `eduReplies`, and `selectedEduTopic`
- `events`, `eventInterests` (`Set` of `"eventId_userId"` strings), and `teammateRequests`
- `moderationQueue` & `flaggedUsers`
- Temporary modal state (`selectedPostTags`, `selectedCategories`, `pendingIssueData`, `currentUploadedPhotoDataUrl`)

Changes are saved to browser `localStorage` under the following keys:

| `localStorage` Key | Stored Data |
| :--- | :--- |
| `cc_user_profiles` | Map of registered user profiles keyed by lowercase email |
| `cc_current_user` | Currently signed-in user session object |
| `cc_issues` | Array of reported campus issues |
| `cc_issue_upvotes` | Array of `"issueId_userId"` strings tracking 1-upvote-per-user |
| `cc_edu_posts` | Array of Educational Exchange posts (`Experience` / `Request`) |
| `cc_edu_replies` | Array of threaded replies linked by `post_id` |
| `cc_events` | Array of Hackathons & Workshops |
| `cc_event_interests` | Array of `"eventId_userId"` strings tracking interested users |
| `cc_teammates` | Array of teammate finder cards linked by `event_id` |
| `cc_mod_queue` | Array of flagged content items and edit suggestions awaiting admin action |

> **Important architectural note:** Right now, `script.js` calls Supabase Auth methods (`signInWithPassword`, `signUp`, `resetPasswordForEmail`, `signOut`) when `isSupabaseConnected` is true, while all application data reads/writes (issues, posts, events, moderation) operate against `state` + `localStorage`. `CONFIG.SUPABASE_URL` and `CONFIG.SUPABASE_ANON_KEY` in `script.js` are placeholder values.

---

### 3. Authentication & Role-Based Access Control

Implemented in `handleLogin()`, `handleSignup()`, `logout()`, and `onUserLoggedIn()`:

- **Login (`handleLogin`)**: Attempts Supabase `signInWithPassword` if available, then strictly checks the email and password against `cc_user_profiles` in `localStorage`.
- **Sign Up (`handleSignup`)**: Calls `supabase.auth.signUp` (passing `full_name`, `course`, `year`, `role` in metadata), creates a local profile in `cc_user_profiles`, and marks `is_admin = true` if the email address contains `'admin'`.
- **Role-based UI (`onUserLoggedIn`)**:
  - **Student**: Can report/upvote issues, post `Request` questions, reply, mark event interest, and post teammate cards. Cannot see the Moderation nav tab, the **Share Experience (Senior)** button (`#btn-share-exp`), or the **Post Event** button (`#btn-create-event`).
  - **Senior/Alumni**: Same as Student, plus unlocks posting `Experience` stories in Educational Exchange.
  - **Admin**: Unlocks everything above, plus:
    - **Moderation** tab in the navbar (`#nav-mod-item`)
    - Issue status dropdown directly on every issue card (`Reported`, `Acknowledged`, `In Progress`, `Fixed`, `Rejected — Invalid`)
    - **Verify** button on unverified Educational Exchange posts
    - **Post Event** button in Competence Hub

---

### 4. Module 1 — Issue Reporter

Functions in `script.js`: `renderIssuesFeed()`, `openNewIssueModal()`, `handleImageFileSelect()`, `processIssueSubmission()`, `findDuplicateIssue()`, `toggleIssueUpvote()`, `handleAdminStatusChange()`.

- **Filtering**: Live filtering by search text (description/building/category), Building (`Tech Park`, `University Building`, `Hostel Block A/B/C`, `Academic Block 1/2`, `Library`), and Category (`Electrical`, `Plumbing`, `WiFi`, `Cleanliness`, `Safety`, `Other`).
- **Photo Upload**: `handleImageFileSelect()` uses `FileReader.readAsDataURL()` to preview and store an uploaded image as a base64 Data URL (falling back to a default Unsplash URL if none is selected).
- **Profanity Check**: `checkProfanity(text)` checks descriptions against `PROFANITY_LIST` using word-boundary regex (`\b<word>\b`).
- **Duplicate Detection (`findDuplicateIssue`)**: Before saving a new issue, checks existing issues in the same `building` and `category`. If at least 2 words longer than 3 characters overlap in the description, it opens a **"Possible Duplicate Detected"** modal letting the user upvote the existing issue instead (`upvoteAndCloseDuplicate()`) or submit anyway (`forceSubmitPendingIssue()`).
- **Upvoting (`toggleIssueUpvote`)**: Uses `state.issueUpvotes` (`issueId_userId`) to enforce 1 upvote per user per issue, updating `upvotes_count`.

---

### 5. Module 2 — Educational Exchange

Functions in `script.js`: `renderExchangeFeed()`, `toggleEduTopicFilter()`, `openNewEduPostModal()`, `processEduPostSubmission()`, `handlePostReply()`, `togglePostVerified()`, `openSuggestEditModal()`, `processSuggestEdit()`.

- **Post Types**:
  - `Experience` (blue left border) — Restricted to `Senior/Alumni` or `Admin`. Includes optional company name and role/position.
  - `Request` (orange left border) — Open to all users for asking course/interview questions.
- **Filtering**: Search by company name, filter by post type (`All`, `Experience`, `Request`), and filter by clickable topic pills (`DSA`, `DAA`, `OOPs`, `DBMS`, `OS`, `Networks`, `HR`, `Aptitude`, `System Design`).
- **Category Enforcement**: In `processEduPostSubmission()`, every post **must** select at least one category tag (`#Company`, `#Aptitude`, `#Coding`, `#HR`, `#Technical`), otherwise submission is blocked with an error toast.
- **Duplicate Request Hint**: For `Request` posts, if an existing request has the same `company_name`, a toast notifies the user that a similar thread exists.
- **Threaded Replies & Suggest Edit**: Every post card renders nested `.reply-card` items and an inline reply form (`handlePostReply`). Clicking **Suggest Edit** submits an entry into `state.moderationQueue` for admin review.

---

### 6. Module 3 — Competence Hub

Functions in `script.js`: `renderCompetenceFeed()`, `toggleEventInterest()`, `openNewEventModal()`, `processEventSubmission()`, `openTeammateRequestModal()`, `processTeammateSubmission()`.

- **Events Feed**: Displays `Hackathon` (violet badge) and `Workshop` (blue badge) cards with date, team size requirement, domain tags, and an **Interested** toggle button (`toggleEventInterest`) that tracks count via `state.eventInterests`.
- **Admin Event Creation**: Admins can click **Post Event** to publish new Hackathons or Workshops with comma-separated domain tags.
- **Hackathon Teammate Finder**: Cards of type `Hackathon` automatically render a **Looking for Teammates** section where any user can click **Post Teammate Card** (`openTeammateRequestModal`) to specify a needed role (`Frontend Dev`, `Backend Dev`, `Designer`, `ML/AI Specialist`, `Fullstack`), project pitch, and contact info.

---

### 7. Admin Moderation Dashboard & Safety Rules

Functions in `script.js`: `renderModerationDashboard()`, `openReportAbuseModal()`, `processReportAbuse()`, `actOnModItem()`, `resetUserFlag()`, `warnUserAccount()`.

- **Reporting Content**: Any issue card or educational post has a **Report** button that opens `openReportAbuseModal()`, adding a `Pending` item to `state.moderationQueue`.
- **Queue Actions (`actOnModItem`)**: Admins can **Approve**, **Remove** (deletes the target issue or post from `state.issues` / `state.eduPosts`), or **Warn User**, then removes the item from the pending queue.
- **3-Rejection Rule (`handleAdminStatusChange`)**:
  - When an Admin sets an issue's status to `'Rejected — Invalid'`, the author's `rejected_reports_count` increments by `1`.
  - Once `rejected_reports_count >= 3`, `is_flagged` is set to `true`, and the user appears in the **"Users Flagged for Invalid Reports"** table in `view-moderation`, where an admin can **Clear Flag** (`resetUserFlag`) or **Issue Warning** (`warnUserAccount`).

---

### 8. Styling & Design System (`style.css`)

`style.css` implements a clean light-mode UI using CSS variables in `:root`:
- **Surfaces & Text**: `--bg-primary: #FAFAFA`, `--bg-surface: #FFFFFF`, `--bg-subtle: #F3F4F6`, `--text-main: #1A1A1A`, `--text-muted: #6B7280`.
- **Module Color Coding**:
  - Issue Reporter: `--accent-amber` (`#F59E0B`)
  - Educational Exchange: `--accent-blue` (`#3B82F6`)
  - Competence Hub: `--accent-violet` (`#8B5CF6`)
  - Alerts & Moderation: `--accent-rose` (`#E11D48`) & `--accent-emerald` (`#10B981`)
- **Components**: Reusable `.card`, `.btn` variants, `.badge-*` status pills, `.tag-pill-option` toggles, `.modal-overlay` / `.modal-box` with backdrop blur, `.toast` slide-in notifications, and `.spinner`.

---

### 9. Database Schema (`supabase_schema.sql`)

`supabase_schema.sql` defines 10 tables in the `public` schema with Row Level Security (RLS) enabled on each:

1. **`profiles`** — Linked 1:1 to `auth.users(id)`. Stores `full_name`, `email`, `course`, `year`, `role` (`Student` | `Senior/Alumni` | `Admin`), `is_admin`, `rejected_reports_count`, `is_flagged`.
2. **`issues`** — Module 1 issue reports with `status` (`Reported`, `Acknowledged`, `In Progress`, `Fixed`, `Rejected — Invalid`) and `upvotes_count`.
3. **`issue_upvotes`** — Composite primary key `(issue_id, user_id)` enforcing one upvote per user.
4. **`edu_posts`** — Module 2 posts (`Experience` | `Request`), `topics TEXT[]`, `categories TEXT[]`, `is_verified`, `is_outdated`.
5. **`edu_replies`** — Threaded replies referencing `edu_posts(id)` on cascade delete.
6. **`edu_edit_suggestions`** — Edit/outdated suggestions referencing `edu_posts(id)`.
7. **`events`** — Module 3 `Hackathon` and `Workshop` listings with `domains TEXT[]`. *(Includes 2 seeded demonstration events.)*
8. **`event_interests`** — Composite primary key `(event_id, user_id)` tracking interested users.
9. **`teammate_requests`** — Teammate cards referencing `events(id)` with `role_needed`, `message`, `contact_info`.
10. **`moderation_queue`** — Unified moderation table for `issue`, `edu_post`, or `edu_reply` reports (`Pending`, `Approved`, `Removed`, `Warned`).

It also includes the `public.handle_new_user()` trigger (`on_auth_user_created` on `auth.users`) which automatically creates/updates a row in `public.profiles` whenever a new user signs up via Supabase Auth.

---

## Running the Project

### Option A: Using Vite (Recommended)
Make sure [Node.js](https://nodejs.org/) is installed, then run:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`) in your browser.

Other available scripts in `package.json`:
```bash
npm run build    # Build production assets with Vite
npm run preview  # Preview the production build locally
```

### Option B: Static File / Live Server
Because `index.html`, `style.css`, and `script.js` rely on CDN imports and plain browser JavaScript, you can also serve the folder with any static server (e.g., VS Code **Live Server** or `npx serve .`).

---

## Demo Accounts

On first launch, `loadLocalStorageFallback()` in `script.js` seeds three test accounts in `localStorage` so you can immediately test all roles:

| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Student** | `student@univ.edu` | `password123` | Report/upvote issues, ask Exchange questions, reply, join events & post teammate cards |
| **Senior / Alumni** | `senior.alumni@univ.edu` | `password123` | All Student features + publish `Experience` posts in Educational Exchange |
| **Admin** | `admin@univ.edu` | `admin123` | All features + update issue statuses, verify posts, create events, access Moderation Dashboard |

---

## Connecting Your Own Supabase Project

1. Create a project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard, paste the contents of `supabase_schema.sql`, and execute it to create all 10 tables, RLS policies, the auth trigger, and seed events.
3. Open `script.js` and replace the placeholder values in `CONFIG`:
   ```javascript
   const CONFIG = {
     SUPABASE_URL: "https://YOUR-PROJECT-REF.supabase.co",
     SUPABASE_ANON_KEY: "YOUR-SUPABASE-ANON-KEY"
   };
   ```
4. *(Next step if moving from demo mode to full cloud persistence)*: Update the data methods in `script.js` (`saveNewIssue`, `toggleIssueUpvote`, `processEduPostSubmission`, `handlePostReply`, `processEventSubmission`, `actOnModItem`, etc.) to read/write via `this.supabase.from('<table>')` instead of `localStorage`.
