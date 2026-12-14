# AGENTS.md

This file provides guidance to Codex (Codex.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start Next.js dev server
npm run build        # Typecheck + production build
npm run start        # Start the production server on 0.0.0.0
npm run lint         # ESLint (flat config, eslint.config.js)
npm run typecheck    # TypeScript without emitting files
npm run preview      # Preview the production build locally
```

Run `npm test` against a local production build on 127.0.0.1:3448 (see README). Verify changes by building (`npm run build`) to catch type errors before pushing.

## Architecture Overview

**Next.js App Router + React**. Routes live under `src/app/`, with reusable screen components under `src/views/`. URLs are locale-prefixed (`/ja/...`, `/en/...`). `src/proxy.ts` chooses the language for bare paths from the locale cookie or Accept-Language and forwards it to the root layout.

### Routing & i18n

- App Router route files live under `src/app/`; view components live under `src/views/`
- i18n is `react-i18next` (NOT next-intl, despite some leftover compat-shim naming) — messages live in `messages/*.json` (8 locales), loaded in `src/i18n/config.ts`
- `useTranslations(namespace)` (`src/hooks/useTranslations.ts`) is a thin wrapper that also supports next-intl-style dotted sub-namespaces (e.g. `useTranslations('Dashboard.active')`) by splitting off the root namespace and prefixing keys — react-i18next's own namespace arg does NOT walk dotted paths, so don't bypass this hook
- Interpolation uses single-brace `{var}` placeholders (configured in `src/i18n/config.ts`), not i18next's default `{{var}}` — matches the existing message files
- `src/i18n/routing.tsx` provides the app's locale-aware wrapper around `next/link` and `next/navigation`

### Appwrite

Single Appwrite project. Content, auth, and Storage calls happen directly from the browser; server-only integrations such as Tailscale, Beszel, and GitHub run through App Router route handlers.

- `src/lib/appwrite/client.ts` exports `tablesDB`, `account`, `storage`, plus hardcoded IDs: `DATABASE_ID` (`portfolio`), `PROJECTS_TABLE_ID`, `ACTIVE_PROJECTS_TABLE_ID`, `ASSETS_BUCKET_ID` (`portfolio-assets`)
- Public read: `src/lib/content/publicContent.ts` — read-only queries filtered by `is_published` only, no auth required. `status` (idea/design/development/running/completed/on_hold) is just a badge (`src/lib/projectStatus.ts`); `kind` is `project` or `service` (services may have `service_url`, shown as a "try it" button); `tags` filter the archive via `?tag=` and `?kind=`. `projects` and `active_projects` use row security: saving a row sets `read("any")` only when it is published (`publicReadPermissions` in `adminContent.ts`), so drafts are not readable through the public Appwrite API
- Admin read/write: `src/lib/content/adminContent.ts` — full CRUD, requires an Appwrite session whose user carries the `admin` label. Every table and the `portfolio-assets` bucket grant writes only to `label:admin`; `projects`/`active_projects` also grant table-level read only to `label:admin`, so admins see drafts while the public sees only rows with `read("any")`. Give a new admin user the `admin` label in the console (Auth > user > Labels)
- Self-hosted Appwrite instance — when adding a new deploy target/domain, it must be registered as a Web Platform in the Appwrite console (Project > Overview > Platforms) or browser requests get a 403 `Invalid Origin`

### Admin Area (`/admin`)

The dashboard tabs have separate routes. `src/views/AdminDashboardShell.tsx` renders `LoginForm` or the selected tab. The admin root redirects to the projects tab.

- Auth: Appwrite Account API (`account.createEmailPasswordSession`), single/few admin users created manually via the Appwrite console — there is no public signup
- `RequireAuth` (`src/components/auth/RequireAuth.tsx`) gates `/admin/projects/new` and `/admin/projects/:id`, redirecting to `/admin` if unauthenticated
- The dashboard has 5 tabs (projects, active, profile, mutual links, inbox) — no audit-log tab (that depended on Supabase-only rate-limit/audit infra that no longer exists)
- `ProjectEditorForm` mirrors the live article page's typography (`.article-content`) so editing looks like the published result. It autosaves a draft to `localStorage` (debounced) and warns on unsaved navigation/tab-close
- Thumbnails go through a crop step (`react-easy-crop`, locked 16:9) before upload
- Active Projects use `@dnd-kit` for drag-to-reorder (no manual priority field — `display_order` is set automatically)
- Admin editor routes import BlockNote/Mantine CSS only on the editor pages that need them
- Inbox (`src/components/dashboard/ContactInbox.tsx`): contact form messages from the `contact_messages` table, newest first, status new/read/replied (opening marks read, the reply button opens a `mailto:` and a separate action marks replied). The table grants read/update/delete to `label:admin` only and no create permission; rows are created only by `/api/contact` with a server key

### Content Storage

Projects store content in two fields:
- `content_json` — BlockNote JSON (source of truth, stored as a JSON **string** column in Appwrite; parse with `parseContentJson` from `publicContent.ts`)
- `content_md` — lossy markdown fallback

Article display (`src/views/ProjectDetailPage.tsx`) prefers `content_json` when present, rendered by `src/components/content/BlockNoteContent.tsx`.

**Storage cleanup**: deleting or updating a project walks `content_json` (including nested block `children`) to find uploaded file URLs. Project deletion removes body assets plus the thumbnail; project updates remove assets no longer referenced by the saved content. Thumbnail/avatar/banner replacements also remove the previous file. Cleanup rechecks references in saved projects, links and the avatar after the change succeeds. Read failures skip deletion.

### Styling

- Tailwind CSS 4, configured in CSS (`@theme` in `src/app/globals.css`, no `tailwind.config`), on top of CSS custom properties (`--background`, `--foreground`, `--muted`, `--border`, etc.)
- The site's own CSS sits in `@layer utilities`; never add element-wide resets there (a `* { margin: 0 }` cancels `space-y-*`, whose selectors have zero specificity)
- Dark mode via a local `ThemeProvider` shim (`src/components/providers/ThemeProvider.tsx`), not the `next-themes` package
- **Tailwind Preflight resets heading and list styles** — `.article-content` in `globals.css` carries the typography for rendered/edited article content (also used directly by the admin editor — see above)
- Mantine + BlockNote CSS imported directly in the admin pages that need them (`NewProjectPage.tsx`/`EditProjectPage.tsx`), not globally

### Removed vs. the old Next.js version

The CSP is enforced through `next.config.ts`. Reports go to `/api/csp-report`. There is no app-level login rate limiter or auth audit-log table. Appwrite permissions remain the enforcement boundary for content administration.

## Key Environment Variables

```
NEXT_PUBLIC_APPWRITE_ENDPOINT
NEXT_PUBLIC_APPWRITE_PROJECT_ID
NEXT_PUBLIC_SITE_URL          # SEO/OGP base URL fallback
```

See `.env.example` for the full list (contact form, GitHub activity card, Tailscale status). The contact form posts to `/api/contact`, which verifies Turnstile with `TURNSTILE_SECRET_KEY`, saves the message to `contact_messages` with `APPWRITE_CONTACT_API_KEY` (rows.write only) and posts a notification to ntfy (`NTFY_URL`, `NTFY_CONTACT_TOKEN`, topic `contact`). Either succeeding counts as delivered; if saving fails, the ntfy message carries the full text.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
