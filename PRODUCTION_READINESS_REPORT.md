# Rento – Production Readiness Report

Date: 28 Nov 2026

## Summary

The app was not production-ready. The configured Supabase project no longer exists (its domain does not resolve), and the app hid every failure behind a local fallback. That fallback meant:

- any email and password could "sign in";
- nothing was ever saved to the cloud;
- secrets were shipped to the browser;
- tenant ID documents were stored in a public form;
- the database rules let any signed-in user grant themselves access to anyone's property.

All of these issues are fixed in code. The app now fails closed: if the backend is unreachable, users see a clear error and get no access.

**Go-live is blocked on configuration only I can't do for you** (section 7): a working Supabase project, auth settings, Google OAuth credentials and a Gmail account for sending email. No domain or payment is needed.

## 1. Issues found

| # | Severity | Issue |
|---|----------|-------|
| 1 | Critical | **Auth bypass.** If Supabase failed (network error, rate limit, or sign-up not finishing), the app created a local "demo" user. Random or invalid emails got straight in, and a production build without config let anyone in. |
| 2 | Critical | **Supabase project is gone.** `VITE_SUPABASE_URL` points to a domain that returns NXDOMAIN, so Google sign-in, email sign-in and sync could never work. |
| 3 | Critical | **The Resend API key was bundled into the JavaScript** (`VITE_RESEND_API_KEY`), so anyone could read it and send email as you. A hardcoded web3forms key was also bundled. |
| 4 | Critical | **Privilege escalation in RLS.** Any user could insert a `property_shares` row for any house and grant themselves editor access. Editors could also overwrite `houses.user_id` and take ownership. |
| 5 | Critical | **Tenant ID documents (Aadhaar and similar)** were stored as base64 in a DB column and the storage bucket was public. |
| 6 | High | **Plaintext passwords stored in localStorage** (`rentledger_registered_accounts_v1`). |
| 7 | High | **No cloud persistence at all.** Client IDs (`house_…`) don't match the UUID column, so saves were silently ignored, and all errors were swallowed. |
| 8 | High | **Cross-user data leaks in the browser.** The dashboard fell back to an unscoped localStorage key, the profile was shared by every user of the browser, and settings export/import used the wrong user's data. |
| 9 | High | **No email verification enforcement, no password reset, no password policy** (6 characters minimum). |
| 10 | High | **Sharing was broken:** wrong `onConflict` keys, a NOT NULL `shared_with_user_id`, a dead invite-token flow, and an email that reported "sent" even when it wasn't. |
| 11 | Medium | **Unvalidated user input could reach the database and email.** Invite email HTML wasn't escaped, PostgREST filters were built by string interpolation, and uploads had no file size or type checks. |
| 12 | Medium | **Spreadsheet formula injection** in CSV and XLSX exports. |
| 13 | Medium | **Viewer role not enforced in Payment History.** Editors were shown Share and Delete buttons that the backend rejects. |
| 14 | Medium | **Payments limited to 1,000 rows per fetch** (the Supabase default). There was no pagination, so older records would silently disappear. |
| 15 | Low | **Single 1.29 MB bundle.** There was no error boundary and no security headers. |

## 2. Issues fixed

**Authentication** (`AuthModal.tsx`, `authService.ts`, `App.tsx`)
- Removed every local-auth fallback. Demo mode exists only in `npm run dev` with no Supabase config; production builds show "Sign-in is temporarily unavailable" instead.
- Only verified accounts get a session. Unverified sessions are signed out. Sign-in shows "Please verify your email" with a "Resend verification email" button (60 s cooldown).
- Sign-up:
  - Password policy: 8–72 characters with a letter and a number, plus a live checklist.
  - Email validation.
  - Duplicate-account detection.
  - A "Check your email" screen.
- **Forgot password:** sends a reset email without revealing whether the account exists. The `PASSWORD_RECOVERY` link opens a "Choose a new password" modal.
- **Google OAuth:**
  - Uses the correct redirect and `prompt=select_account`.
  - Checks the project's auth settings first. The button is hidden if the Google provider is disabled.
  - Shows a friendly error if the server is unreachable.
- **Friendly error messages** for wrong password, rate limits, network failures and expired links. Raw Supabase errors are never shown.
- **Sign-out:**
  - Revokes the session, falling back to a local sign-out when offline.
  - Clears the user's cached data and resets in-memory state.
- **Leftover browser data removed on load:** old plaintext passwords, the leaked API key, and the unscoped profile and share keys.
- The **owner profile** (name, phone, location) is now stored on the account (Supabase `user_metadata`), so it follows the user and isn't shared across browser users.

**Database** (`supabase/schema.sql`, which replaces the two old SQL files)
- Access goes through one helper, `accessible_house_ids()`: owned houses plus houses shared with the user's verified email.
- Only a house owner can share it, and nobody can share with themselves. Collaborators can leave a share; owners can revoke one.
- **Triggers:**
  - The owner of a house is always its creator, and ownership can't change.
  - Rooms and payments always belong to the house owner.
  - The share email is normalised, and the owner email and `created_at` can't be spoofed.
- **CHECK constraints** cover lengths, due day, amounts, status and email format. A unique share per house and email is enforced.
- **Indexes** on every foreign key and access path.
- The `anon` role is revoked from all tables.
- **Verified by executing the schema in PGlite** (real Postgres compiled to WebAssembly) with mocked Supabase `auth` and `storage` schemas: **34/34 access tests pass**. They cover strangers, viewers, editors, unverified emails, anonymous users, spoofing, storage access, revocation and cascade deletes. The script is idempotent: running it twice works.

**Data layer** (`supabaseService.ts`, `storageService.ts`, `App.tsx`)
- UUID ids; cloud is the source of truth.
- Every write is optimistic, then confirmed. On failure it shows a specific error toast and reloads the server state.
- Rooms are upserted, removed rooms are deleted, and payments are paginated.
- **One-time migration:** properties saved only in this browser by earlier versions are uploaded to the account on first sign-in. It saves progress after each property, so a retry never creates duplicates.
- The cloud cache is keyed by user id and never stores document bytes.

**Tenant ID documents**
- Private `address-proofs` bucket: 5 MB limit; PDF, JPG, PNG or WebP only.
- The path is `<house_id>/<room_id>/<file>`, and storage policies reuse the same house-access rules.
- Uploads are validated in the form.
- Documents open through 5-minute signed URLs.
- Replaced or removed documents are deleted, and the viewer only renders safe data URLs.

**Sharing and email**
- The new Edge Function `supabase/functions/send-invite-email`:
  - Verifies the caller's JWT and that they own the share, under RLS.
  - Escapes the HTML and uses a server-side `APP_URL` for the link.
  - Rate-limits invites (30 per hour) and only emails newly created shares.
  - Returns real errors.
- The client never holds an email key. The share modal says honestly whether the email was sent.
- The dead invite-token flow is removed.
- Collaborators can leave a shared property.
- Share and Delete are shown to owners only, and viewers get "View only" in Payment History.

**Settings:** export and import use the data you're looking at. Imports are validated and sanitised, get fresh ids, and are uploaded to the account. The profile is saved to the account.

## 3. Missing features implemented

- Password reset (forgot password → email → set a new password)
- Resending the verification email
- Email-verification gate
- Password strength policy and checklist
- Leaving a shared property
- Server-side invite emails
- Error boundary
- Load-error screen with a "Try again" button
- Migration of legacy local data

## 4. Security improvements

- **Secrets:** the Resend and web3forms keys are removed from the bundle. I scanned `dist/` for both keys and for `re_` tokens and found none.
- **Database access:** RLS closes the self-grant and ownership-takeover holes, and the anonymous role has no table access.
- **Tenant documents:** private storage with short-lived signed URLs, plus MIME and size limits enforced by both the server and the client.
- **Response headers** (`vercel.json`):
  - Content-Security-Policy
  - X-Frame-Options DENY and `frame-ancestors 'none'`
  - nosniff
  - Referrer-Policy and Permissions-Policy
  - HSTS
- **Input handling:**
  - HTML escaping in emails.
  - No interpolated query filters.
  - Sanitised imports, with caps on record counts.
  - CSV and XLSX formula-injection guards.
  - Length limits in the UI and in DB constraints.
- **Error messages:** errors shown to users never include raw backend messages.

## 5. Performance and scalability improvements

- **Bundle size:** the initial JS dropped from **364 KB to 146 KB gzipped**. Landing, Analytics and Payment History are lazy-loaded, and `xlsx` loads only when you export.
- **Fewer, faster queries:**
  - Houses and rooms load in one query, with shares and payments fetched in parallel.
  - Payments are paginated, so no record is dropped after 1,000.
- **Policies are cheap to evaluate:** they use per-statement-cached helper functions, `(select auth.uid())`, and indexes on every access path. That's well within Supabase free and Pro tier limits for 100–200 users.
- Long-term caching headers for hashed assets.

## 6. Testing performed

- `tsc --noEmit` and `vite build` pass.
- Database: 34 automated RLS and integrity tests pass (PGlite).
- **Browser, demo mode:** all 11 steps passed:
  - Sign-up validation (bad email, short password, password with no number).
  - Mandatory onboarding with phone validation.
  - Creating a property, including rejecting duplicate room names.
  - Recording a payment, then reloading with data persisting.
  - Editing the profile and exporting a backup.
  - Sharing hidden in demo mode.
  - Sign-out, after which no legacy secret keys remain.
- **Browser, cloud mode against the dead backend:**
  - Sign-in, sign-up, password reset and Google all show "Can't reach the server…".
  - No session is ever created, which proves the auth bypass is closed.
- **Not testable here:** real email delivery, a real Google login, and the Edge Function. These need the live project from section 7.

## 7. What I need from you (blocking go-live)

1. **A working Supabase project.** The current URL in `.env` is dead. Create a project (or tell me the right one) and give me the **Project URL** and **anon public key**. I'll put them in `.env` and Vercel as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. **Run `supabase/schema.sql`** in the SQL editor. I can do this if you give me access.
3. **Auth settings** (Dashboard → Authentication):
   - **Enable "Confirm email".** This is required: with it off, any email address could get in.
   - Set the minimum password length to 8.
   - Set **Site URL** to your production domain, and add **Redirect URLs** for `http://localhost:5173` and your production domain. *I need your production domain.*
4. **Google sign-in:**
   - Create an OAuth client in Google Cloud Console (Web application).
   - Set its authorized redirect URI to `https://<project-ref>.supabase.co/auth/v1/callback`.
   - Paste the Client ID and Secret into Supabase → Auth → Providers → Google.
   - *Decision needed: do you want Google sign-in at launch?*
5. **Auth emails:** Supabase's built-in mailer only delivers to the project's own team members, so verification and reset emails need **custom SMTP**. For the ₹0, no-domain plan, use **Gmail SMTP**. Under Auth → SMTP:
   - Host `smtp.gmail.com`, port `465`.
   - Username: the full Gmail address. Password: a Google App Password.
   - Then raise Auth → Rate Limits → emails per hour from 30 to about 100. Gmail allows about 500 a day.
6. **Invite emails:** the Edge Function now sends through the same Gmail account over port 465. Resend is no longer used, because it can't email other people without a verified domain.
   - Deploy the function:
     ```
     supabase functions deploy send-invite-email
     supabase secrets set SMTP_USER=you@gmail.com SMTP_PASS=<app password> APP_URL=https://<name>.vercel.app
     ```
   - Delete the old Resend API key in the Resend dashboard, because it was public in the bundle. Then delete `VITE_RESEND_API_KEY` from `.env` and Vercel.
   - If email fails, sharing still works: the invitee gets access the next time they sign in with that email, and the owner is told the email wasn't sent.
7. **Revoke the web3forms key** `04930122-…`. It was public, too.

**Hosting:** Vercel Hobby on a free `https://<name>.vercel.app` address, imported from the GitHub repo. Set the environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` there. Every service in this plan has a free tier that needs no card. Image proofs are compressed in the browser (to about 1800 px JPEG) before upload, so they fit the free 1 GB storage.

## 8. Remaining issues / recommendations

- **Cloud flows haven't been run against a live project.** End-to-end checks of real verification, reset and Google login, sharing between two accounts, and document upload and viewing should be done once item 7.1 is ready. I can run them.
- **`xlsx@0.18.5`** has published advisories for parsing untrusted files. The app only writes spreadsheets, so the exposure is low. You could switch to SheetJS's CDN build (0.20.x) later.
- **There is no in-app account deletion.** It may be needed for privacy compliance, since you store tenant ID documents.
- **Minor UI items from testing:**
  - The "Due Date" label on property cards shows the current month's date even after it has passed.
  - Modals don't make the background inert for screen readers.
  - The asterisks on Settings' required fields aren't consistent.
- **Existing accounts:** because the old Supabase project is gone, every user must sign up again. Their properties stored in the browser are uploaded automatically when they first sign in on the same browser with the same email.
- The repo has no automated tests. The PGlite RLS test harness could be added to CI.
