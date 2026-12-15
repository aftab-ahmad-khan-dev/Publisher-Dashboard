# Publisher Suite — Platform Guide

Technical reference for the Publisher Suite monorepo (product name in UI: **Publisher Suite** / Pulse Publisher).
All facts below are taken from the source in `web.publisher.com/`, `api.publisher.com/` and `extensions/`.

---

## 1. Overview

Publisher Suite is a multi-tenant SaaS dashboard to:

- **Compose once, publish everywhere** — LinkedIn, Facebook, Instagram, Threads, Reddit, Pinterest and Quora (guided).
- **Schedule and bulk-schedule** posts from a pasted content calendar.
- **Run email outreach** (Mail Box) through the user's own Gmail, with open/click tracking, nudges and meeting booking.
- **Track sales** in a lightweight CRM (Sales Tracker) for setters and closers.
- **Bill** via manual payment receipts reviewed by the platform admin.

The web app is a React PWA; the API is an Express server that runs as a long-lived Node process locally and as a Vercel serverless function in production.

---

## 2. Architecture

```mermaid
flowchart LR
  subgraph Client
    U[Browser / PWA] -->|Clerk session| W[web.publisher.com<br/>React + Vite]
    X[Chrome extension<br/>LinkedIn Export] -->|CSV| U
  end

  W -->|REST /api + Bearer token| A[api.publisher.com<br/>Express 5]
  W <-->|SSE /api/events| A
  W -->|auth| C[Clerk]
  A -->|verify session| C

  A --> M[(MongoDB Atlas<br/>Mongoose)]
  A --> S[Scheduler tick<br/>30s local / 1 min Vercel Cron]
  S --> P[Publishers]
  S --> E[Email worker]

  P --> FB[Meta Graph<br/>Facebook + Instagram]
  P --> TH[Threads API]
  P --> LI[LinkedIn REST]
  P --> RD[Reddit OAuth API]
  P --> PI[Pinterest API]
  P --> QU[Quora guided]

  E --> GM[Gmail API]
  A --> GC[Google Calendar]
  A --> GS[Google Sheets]
  A --> CL[Cloudinary]
  A --> SM[SMTP / Nodemailer]
```

---

## 3. Tech stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js **26.15.0** (pinned in `.nvmrc`; `engines.node >=26.15.0`) |
| Web | React 19, Vite 6, React Router 7, Tailwind CSS 4, Framer Motion, GSAP, Recharts, dnd-kit, Sonner (toasts) |
| PWA | `vite-plugin-pwa` (`injectManifest`, custom `src/sw.js`, auto-update) |
| Auth | Clerk (`@clerk/clerk-react` on web, `@clerk/express` on API) |
| API | Express 5, `cors`, `dotenv` |
| Database | MongoDB via Mongoose 8 |
| Email | Gmail API (OAuth) for campaigns; Nodemailer SMTP for system mail |
| Spreadsheets | ExcelJS (xlsx parse/export), Google Sheets API |
| Hosting | Vercel (static build for web, `@vercel/node` for API, Vercel Cron) |

---

## 4. Repository layout

```
.
├── .nvmrc                      # Node 26.15.0
├── package.json                # monorepo helper scripts
├── vercel.json                 # single-project deploy (web + API)
├── .github/workflows/          # malware-guard.yml (signature scan, bash only)
├── .githooks/pre-push          # local signature scan hook
├── docs/                       # this guide
├── extensions/linkedin-export/ # Chrome MV3 extension
├── api.publisher.com/
│   ├── api/index.js            # Vercel serverless entry (exports Express app)
│   ├── vercel.json             # API-only deploy + cron
│   ├── scripts/meta-catalog/   # one-off Meta catalog upload helpers
│   └── src/
│       ├── server.js           # app bootstrap, auth, public endpoints
│       ├── routes.js           # mounts all route groups under /api
│       ├── routes/             # admin, auth, billing, bulk, cron, data, email, events, health, media, publish, sales
│       ├── middleware/         # workspace.js, planGate.js, admin.js
│       ├── models/             # Mongoose schemas
│       ├── lib/                # scheduler, emailWorker, OAuth, integrations, helpers
│       │   └── publishers/     # meta, threads, linkedin, reddit, pinterest, quora
│       └── views/healthPage.js # HTML health page
└── web.publisher.com/
    ├── build.mjs, vite.config.js, index.html
    └── src/
        ├── App.jsx             # routes + Clerk provider
        ├── sw.js               # service worker (notifications)
        ├── contexts/           # AuthContext, AppDataContext
        ├── layouts/            # Marketing, Auth, Dashboard
        ├── pages/              # dashboard pages + marketing/
        ├── components/         # composer, previews, email/, sales/, dashboard/
        ├── routes/ProtectedRoute.jsx
        └── lib/                # api client, plans, parsers, utils
```

---

## 5. Authentication & tenancy

- **Clerk** handles sign-in/sign-up (`/sign-in`, `/sign-up`). The web app refuses to boot without `VITE_CLERK_PUBLISHABLE_KEY`.
- The web client sends the Clerk session token as `Authorization: Bearer`. For `EventSource` (SSE) and OAuth-start navigations, which cannot set headers, it passes `?__token=`; the API promotes it to a Bearer header before Clerk verifies it.
- `requireApiAuth` protects every `/api` route except `/api/cron/*` (checked with `CRON_SECRET`) and OAuth `*/callback` routes (verified with a signed `state`).
- **workspaceId** (`middleware/workspace.js`): every signed-in user's data lives under `user_<clerkUserId>`. Switching Clerk organizations never hides data; the active org is exposed separately as `req.orgId`.
- Every model is keyed by `workspaceId`; SSE events are filtered per workspace so tenants never see each other's activity.
- **Fallback mode:** when `CLERK_SECRET_KEY` is unset the API runs single-tenant and reads `X-Workspace-Id`. Use for local development only.
- **Workspace migration** (`lib/workspaceMigration.js`): a one-time move of pre-Clerk workspace data into `user_<clerkUserId>`, recorded in `WorkspaceMigration`.
- **Platform admin:** a single owner account, matched by `ADMIN_EMAIL` against the Clerk primary email (`middleware/admin.js`).
- **Dev auth bypass:** `VITE_DEV_BYPASS_AUTH=true` skips the login screen, but only in a Vite dev build (`import.meta.env.DEV`). Production builds ignore it.

---

## 6. Plans & feature gating

Plans are defined in `api.publisher.com/src/lib/plans.js` and mirrored in `web.publisher.com/src/lib/plans.js`.

| Plan | Price (USD/mo) | Features |
|------|---------------|----------|
| none | 0 | Billing only |
| starter | 19.99 | compose, bulk |
| growth | 39.99 | compose, bulk, email (Mail Box + Sales Tracker) |
| pro | 49.99 | everything: drafts, scheduled, calendar, api (Integrations), guide |

- **Effective plan:** admin is always `pro`. Otherwise the plan counts only when `Subscription.status === 'active'`.
- **Web gating:** `PATH_FEATURE` maps each route to a feature. Locked nav items show a `PlanGate` upsell.
- **API gating:** `requirePlanFeature(feature)` guards write endpoints (email campaigns, nudges, calendar, sales CRM writes and `/bulk/schedule`). It returns `403 PLAN_REQUIRED`.
- **AI credits:** each plan has a monthly AI credit allowance (`AI_CREDIT_ALLOWANCES` in `lib/plans.js`: starter 250, growth 800, pro 1800). Credits reset each period with no rollover; costs per action are `AI_CREDIT_COSTS` in `lib/credits.js` (post pack 2, image 6, template video 3, AI video 100, trend scan 1, X post 2, X post with link 25). Only AI actions spend credits: at zero they return `402 CREDITS_EXHAUSTED`, and publishing and scheduled posts are never blocked by credits.
- **Activation:** the user uploads a payment receipt (`/billing/receipt`, `/billing/submit`). The admin reviews it and activates or rejects it in **Platform Admin**.
- **Payment details:** bank and wallet details are a platform setting (`PlatformSetting` key `billing.bankDetails`, encrypted at rest with `ENCRYPTION_KEY`) that the admin edits in **Platform Admin > Bank details** (`loadBankDetails()` in `lib/bankSettings.js`, 30s cache). `BANK_DETAILS_JSON` is only a legacy fallback used while no database record exists; copy it once with `node scripts/seed-bank-details.js --apply` (dry run by default). Every settings change is written to `AuditLog` (who, when, key; never values).

---

## 7. Web routes & pages

### Public (MarketingLayout / AuthLayout)

| Route | Page | Purpose |
|-------|------|---------|
| `/` | LandingPage | Product landing |
| `/pricing` | PricingPage | Plan comparison |
| `/products` | ProductsPage | Product showcase |
| `/about`, `/contact` | AboutPage, ContactPage | Company info / contact |
| `/privacy`, `/terms` | PrivacyPage, TermsPage | Legal |
| `/sign-in/*`, `/sign-up/*` | LoginPage, SignUpPage | Clerk auth flows |

### Dashboard (ProtectedRoute → DashboardLayout)

| Route | Page | Feature | Purpose |
|-------|------|---------|---------|
| `/overview` | OverviewPage | compose | Metrics, platform pulse, link mix, activity charts |
| `/compose` | ComposePage | compose | Write once, preview each platform, publish now or schedule; `⌘S` saves a draft |
| `/bulk` | BulkUploadPage | bulk | Paste a "Day N" content calendar, match images by number, bulk schedule |
| `/email` | EmailPage (Mail Box) | email | Tabs: Inbox, Campaigns, Templates, People, Meetings |
| `/sales` | SalesPage | email | CRM tabs: Board, Lead Log, Dashboard, Projection; team settings |
| `/drafts` | DraftsPage | drafts | Saved compositions |
| `/scheduled` | ScheduledPage | scheduled | Queue of auto-publishing posts; edit, reschedule missed, delete |
| `/calendar` | CalendarPage | calendar | Visual publishing timeline |
| `/api-config` | ApiConfigPage (API Config) | api | Advanced: own OAuth app keys, webhooks, scheduling defaults. Not in the nav any more; reached from Connect cards and the redirect after LinkedIn, Reddit or Gmail OAuth |
| `/connect` | ConnectPage | compose | Every integration in one place, grouped (Social, Email and Google, Guided): summary strip, card per integration with status chip, one primary action, "How it works" help panel, and inline save and Test connection forms for paste-token channels; handles `?connected=` and `?error=` on return |
| `/guide` | GuidePage | guide | Step-by-step credential setup per platform |
| `/billing` | BillingPage | billing | Choose a plan and upload a receipt (admin: review receipts) |
| `/admin/users` | AdminUsersPage | admin | Platform Admin: payments, bank details editor, subscriptions, users, audit log |

Unknown dashboard paths redirect to `/overview`; unknown public paths redirect to `/`.

---

## 8. Backend API (all under `/api`)

| Group | File | Endpoints (summary) |
|-------|------|--------------------|
| Health | `routes/health.js`, `server.js` | `GET /`, `GET /health` (HTML), `GET /api/health` (JSON: db, scheduler, runtime) |
| Data | `routes/data.js` | `GET /bootstrap`; `GET/PUT /config` and `PUT /config/{linkedin,meta,reddit,quora,pinterest,threads,defaults}`; drafts CRUD; scheduled list/update/delete, `reschedule-missed`, `fix-media`, `/scheduled/:id/image`; `GET /published` |
| Publish | `routes/publish.js` | `POST /publish`, `POST /schedule`, `POST /connections/{meta,reddit,quora,pinterest,threads,linkedin}/test` |
| Bulk | `routes/bulk.js` | `POST /bulk/schedule` |
| Media | `routes/media.js`, `server.js` | `POST /media/upload`; public `GET /api/media/:id` (image host for Instagram) |
| OAuth | `routes/auth.js` | `GET /auth/{linkedin,gmail,reddit}` (+ `/setup` for Gmail and Reddit, `/callback` for each) |
| Email | `routes/email.js` | Recipient parsing; Gmail config + test; lead sources (upload, Sheets link, export, reparse); mailbox (list, bulk, junk, restore, delete); overview and processed people; nudges and reminders; meetings; campaigns (create, send, pause, resume, reset, cancel, delete, `export.csv`, `kick-queued`); calendar invite and sync; settings (nudges, calendar); template library and template draft |
| Tracking | `server.js` (public) | `GET /api/email/open/:trackingId.gif`; `GET /api/email/click/:trackingId[/meeting]` |
| Sales | `routes/sales.js` | Leads CRUD, importable leads, metrics, projection, team (get, update, accept invite), activity log |
| Billing | `routes/billing.js` | `GET /billing/me`, payment methods, receipt upload, submit, payments review |
| Admin | `routes/admin.js` | `GET /admin/{users,signups,payments}`, `POST /admin/payments/:id/{activate,reject}` |
| Admin settings | `routes/adminSettings.js` | `GET/PUT /admin/settings/bank-details`, `GET /admin/audit-log` |
| Events | `routes/events.js` | `GET /events` (SSE stream, per workspace) |
| Cron | `routes/cron.js` | `GET /cron/run-scheduler` (Bearer `CRON_SECRET`) |
| Connect | `routes/connect.js` | `GET /connect/channels` (`?refresh=1` re-syncs from Zernio), `POST /connect/:provider/start` → `{ authUrl }` (active plan, per-plan account limit), `DELETE /connect/:provider` (`?accountId=` optional, no plan needed) |
| AI studio | `routes/ai.js` | `GET /ai/credits`, `POST /ai/ideas`, `GET /ai/ideas?status=`, `PATCH /ai/ideas/:id`, `POST /ai/ideas/:id/approve`, `POST /ai/ideas/:id/reject`, `GET /ai/usage?days=30` (all need an active plan with compose; see below) |
| Webhooks | `server.js` → `routes/connect.js` (public) | `POST /api/webhooks/zernio`: raw body, `X-Zernio-Signature` checked, de-duplicated by event id |

---

## 9. Connectivity & integrations

| Service | Used for | Where | Auth |
|---------|----------|-------|------|
| Clerk | User auth, sessions, admin email lookup | web `App.jsx`, API `server.js`, `middleware/` | Publishable key (web), secret key (API) |
| MongoDB Atlas | All persistent data | `db.js`, `lib/dbInit.js`, `models/` | Connection string `DATABASE` |
| Meta Graph (v21.0) | Facebook Page feed, Instagram media publish, token debug | `publishers/meta.js`, `metaImageUrl.js` | App ID/secret + Page token |
| Threads | Threads posts | `publishers/threads.js` (`graph.threads.net`) | Access token + user ID |
| LinkedIn | Member/org posts, image upload, org ACLs | `publishers/linkedin.js`, `linkedinOAuth.js` | OAuth 2.0 with signed `state` (auto refresh) |
| Reddit | Subreddit submissions | `publishers/reddit.js`, `redditOAuth.js` | OAuth refresh token |
| Pinterest | Pins to a board | `publishers/pinterest.js` | Access token + board ID |
| Quora | Guided posting (no public write API) | `publishers/quora.js` | Profile URL only |
| Google OAuth | Gmail, Calendar and Sheets consent | `gmailOAuth.js` | OAuth 2.0 with signed `state` |
| Gmail API | Campaign sending, mailbox read | `gmailSend.js`, `emailWorker.js` | `gmail.send`, `gmail.readonly` |
| Google Calendar | Invites, booking sync, Meet links, reminders | `googleCalendar.js`, `meetingNotify.js` | `calendar.events`, `calendar.readonly` |
| Google Sheets | Lead import and status write-back | `googleSheets.js`, `leadWriteback.js` | `spreadsheets` |
| Cloudinary | Payment receipt image upload | `lib/cloudinary.js` | Signed upload or upload preset |
| SMTP (Nodemailer) | System and notification mail | `lib/mailer.js` | SMTP host, user and password |
| PWA / Service Worker | Installable app, OS notifications | `vite.config.js`, `src/sw.js`, `lib/notifications.js` | Browser Notification API (no third-party push SDK) |
| SSE | Real-time publish, email and campaign events | `routes/events.js`, `lib/events.js` | Clerk token via `?__token=` |

Per-workspace credentials are stored in the `ApiConfig` model, with secret and token fields encrypted at rest (AES-256-GCM, `ENCRYPTION_KEY`, `lib/tokenVault.js`). Environment variables act as server-wide defaults.

### Connectors (`api.publisher.com/src/connectors/`)

One adapter contract for every channel, documented at the top of `connectors/index.js`: `capabilities()`, `connect(ctx) → { authUrl }`, `handleCallback()`, `status(ctx)`, `publish(ctx, post)`, `disconnect(ctx)`. The registry is keyed by channel id.

| Channel | Adapter | How it connects | Publishing |
|---------|---------|-----------------|-----------|
| TikTok, X | `zernio.js` | Zernio hosted connect (`GET /v1/connect/{platform}`), one Zernio profile per workspace (`externalId` = workspaceId) | Scheduler calls the adapter (`POST /v1/posts`) from `lib/publishers/index.js` |
| Instagram, Facebook, Threads, Pinterest | `zernio.js` (optional) | Off (`ENABLE_OPTIONAL_CHANNELS = false`) until their publishing moves to Zernio | Legacy paste-token publishers, unchanged |
| LinkedIn, Reddit, Gmail | `native.js` | Existing OAuth code in `lib/*OAuth.js`; callback lands on `/api-config` | Existing publishers, unchanged |

- Zernio holds the platform tokens. We store only ids (`ChannelConnection`, `ConnectorProfile`). Only `ZERNIO_API_KEY` and `ZERNIO_WEBHOOK_SECRET` are env values.
- Account limits per plan come from `ZERNIO_ACCOUNT_LIMITS` in `lib/plans.js` (starter 3, growth 8, pro 20; owner to confirm) and are checked when a connect starts.
- Webhook events `account.connected` and `account.disconnected` update the workspace that owns the Zernio profile. `GET /connect/channels?refresh=1` also pulls `GET /v1/accounts`, so local setups without a public webhook URL still update.

#### Integration catalog (`connectors/catalog.js`)

`GET /connect/channels` lists every integration, not only adapters. Adapter channels come first (existing fields unchanged), then catalog entries for ids no adapter lists. When `ENABLE_OPTIONAL_CHANNELS` is switched on, the Zernio adapter replaces the paste-token entry for that id.

Response: `{ ok, plan, limit, used, channels: [...] }`. Each channel:

| Field | Meaning |
|-------|---------|
| `id`, `label`, `description` | `tiktok`, `x`, `linkedin`, `reddit`, `gmail`, `facebook`, `instagram`, `threads`, `pinterest`, `google`, `quora`, `linkedin-export` |
| `via`, `feature`, `available`, `countsTowardLimit`, `accounts` | As before. Catalog entries use `via` `config` (paste token), `guide`, or `native` (Google via Gmail) |
| `status` | `connected`, `needs_reconnect`, `not_connected`; catalog entries add `incomplete` (some values saved) and `not_applicable` (guide only) |
| `group` | `Social`, `Email and Google`, `Guided` |
| `method` | `oneclick`, `token`, `guided` |
| `configSection` | ApiConfig section the card's inline form edits (`meta`, `threads`, `pinterest`, `quora`, `reddit` subreddit) |
| `connectVia` | Google Calendar and Sheets connect through the `gmail` adapter |
| `appReady` | Native OAuth only: true when the app id (Reddit: id, secret and subreddit) is available, so Connect can start |
| `help` | `{ needs[], steps[], unlocks, note?, docUrl?, docLabel? }`, wording from the Setup Guide and API Config page |

Statuses come from `getWorkspaceConfig` with the same readiness checks the `/connections/:platform/test` routes use. Only booleans and non-secret labels are returned; tests in `test/connectCatalog.test.js` check that no secret value appears and that workspaces stay isolated. The Connect page's inline forms reuse the API Config save and test calls (`PUT /config/:section`, `POST /connections/:section/test`) through `AppDataContext`; Disconnect on a paste-token card clears the stored token (`__CLEAR__`).

---

### AI studio (`routes/ai.js`, `src/ai/`, `lib/credits.js`)

- **Gateway** (`src/ai/gateway.js`): `generateText()` calls Claude through the Messages API (`POST https://api.anthropic.com/v1/messages`, headers `x-api-key` and `anthropic-version: 2023-06-01`) with structured JSON output (`output_config.format` json_schema), a 60 second timeout and one retry on timeouts, network errors, 429 and 5xx. Models: `claude-sonnet-5-5` for ideas (with the server-side refusal fallback, `fallbacks: "default"`), `claude-haiku-5-5` for bulk. Errors map to codes: `AI_NOT_CONFIGURED` (503, no `ANTHROPIC_API_KEY`), `AI_PROVIDER_ERROR` / `AI_PROVIDER_AUTH` (502), `AI_TIMEOUT` (504), `AI_REFUSED` (422), `AI_INVALID_OUTPUT` (502). `generateImage()` is a stub that throws `NOT_IMPLEMENTED` (501) until an image provider is added.
- **Prompt hygiene** (`src/ai/ideas.js`): topic, tone and product text are untrusted. Control characters and fake delimiters are stripped, the text sits inside `<untrusted_input>` tags, and the system prompt tells the model to treat it as data only and answer only with JSON. Output is validated again on the server (per-channel length limits, X 280; ideas that break a limit are dropped). Prompts and keys are never logged; info logs carry model, token counts and duration only.
- **Credits** (`lib/credits.js`, `lib/creditStore.js`): one `CreditAccount` per workspace with a lazily started monthly period (rolled forward on first use after it ends). `reserve()` is a single conditional `findOneAndUpdate` (period open and `allowance + topups - used - reserved >= cost`), so concurrent jobs cannot overdraft. `settle()` and `refund()` append exactly one closing ledger entry per reservation (unique `finalOf` index) and are idempotent. The credits payload includes `alert`: `none`, `80` (80 percent spent) or `100`.
- **Ideas and approval:** `POST /ai/ideas` validates input, then reserves one post pack (2 credits per call), generates, saves `AiIdea` rows as `draft`, and settles; any failure refunds. Nothing publishes on its own: `POST /ai/ideas/:id/approve` turns an idea into Drafts (no `scheduledAt`) or ScheduledPosts (with `scheduledAt`) through `lib/postCreate.js`, the same code `PUT /drafts/:clientId` and `POST /schedule` use, with the same checks. Channels whose copy differs get one post each; the response is `{ ok, kind, id, ids }` where `id` is the first post. Tags are appended to every channel except X and Reddit.
- **Usage:** `GET /ai/usage` returns the period, credits used, settled credits by action, the last 50 ledger entries in the window, and posts published and scheduled (created) in the window.

---

## 10. Environment variables (names only)

### API — `api.publisher.com/.env`

| Area | Variables |
|------|-----------|
| Server | `PORT`, `NODE_ENV`, `LOG_LEVEL`, `NO_COLOR`, `API_PUBLIC_URL`, `WEB_URL`, `WEBHOOK_URL` |
| Database | `DATABASE` |
| Auth | `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_SITE`, `OAUTH_STATE_SECRET`, `ENCRYPTION_KEY` |
| Cron / worker | `CRON_SECRET`, `EMAIL_WORKER_MAX_MS` |
| SMTP | `SMTP_HOST`, `SMTP_PORT`, `SMTP_EMAIL`, `SMTP_PASSWORD`, `FROM_EMAIL` |
| Meta | `META_APP_ID`, `META_APP_SECRET`, `META_ACCESS_TOKEN`, `META_PAGE_TOKEN` |
| Threads | `THREADS_ACCESS_TOKEN`, `THREADS_USER_ID` |
| LinkedIn | `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_REDIRECT_URI`, `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_TOKEN`, `LINKEDIN_ORG_URN`, `LINKEDIN_ENABLE_ORG_SCOPES`, `LINKEDIN_API_VERSION` |
| Reddit | `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `REDDIT_REDIRECT_URI`, `REDDIT_REFRESH_TOKEN`, `REDDIT_SUBREDDIT`, `REDDIT_USER_AGENT` |
| Pinterest | `PINTEREST_ACCESS_TOKEN`, `PINTEREST_BOARD_ID` |
| Quora | `QUORA_PROFILE_URL`, `QUORA_DEFAULT_TOPIC` |
| Google | `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REDIRECT_URI`, `GMAIL_ACCESS_TOKEN`, `GMAIL_REFRESH_TOKEN`, `GMAIL_FROM_EMAIL`, `GMAIL_SHEETS_WRITEBACK`, `GOOGLE_CALENDAR_BOOKING_URL` |
| Cloudinary | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_PRESET` |
| Zernio | `ZERNIO_API_KEY` (platform key; unset hides TikTok and X as "Not available yet"), `ZERNIO_WEBHOOK_SECRET` (unset makes the webhook return 503) |
| AI studio | `ANTHROPIC_API_KEY` (platform key for AI ideas; unset makes AI generation return 503 `AI_NOT_CONFIGURED`, credits and usage still work), `OPENAI_API_KEY` (reserved for AI images, not read yet) |
| Billing | `BANK_DETAILS_JSON` (legacy fallback only, used when no `billing.bankDetails` database setting exists; JSON array served by `GET /billing/banks`; ids must be `jazzcash`, `ubl`, `nayapay` or `meezan`; unset means the billing page shows "payment details unavailable, contact support") |
| Platform (auto) | `VERCEL`, `VERCEL_REGION`, `AWS_REGION`, `AWS_LAMBDA_FUNCTION_NAME` |

### Web — `web.publisher.com/.env.local`

| Variable | Purpose |
|----------|---------|
| `VITE_API_BASE_URL` | API base, e.g. `http://localhost:3001/api` |
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk frontend key (required) |
| `VITE_DEV_BYPASS_AUTH` | Dev-only login bypass (ignored in production builds) |
| `VITE_LINKEDIN_CLIENT_ID`, `VITE_LINKEDIN_ORG_URN` | Integration form defaults |
| `VITE_META_APP_ID`, `VITE_GMAIL_CLIENT_ID`, `VITE_WEBHOOK_URL` | Integration form defaults |
| `VITE_LINKEDIN_CLIENT_SECRET`, `VITE_LINKEDIN_ACCESS_TOKEN`, `VITE_META_APP_SECRET`, `VITE_META_PAGE_TOKEN`, `VITE_GMAIL_CLIENT_SECRET` | Legacy prefills. Leave these empty, because every `VITE_*` value is bundled into the public JS (see §16). |

`.env`, `.env.local` and other local env files are git-ignored. Only `*.example` templates belong in the repo.

---

## 11. Data models (`api.publisher.com/src/models`)

| Model | Purpose | Key fields |
|-------|---------|-----------|
| ApiConfig | Per-workspace integration credentials and defaults | `workspaceId`, `meta`, `linkedin`, `reddit`, `quora`, `pinterest`, `threads`, `gmail` |
| Draft | Saved compositions | `workspaceId`+`clientId` (unique), `title`, `body`, `platforms`, `hashtags`, `poll`, `imageMeta` |
| ScheduledPost | Publish queue | `body`, `platforms`, `scheduledAt`, `timezone`, `status`, `postState`, `platformResults` |
| PublishedPost | Publish history | `platforms`, `publishedAt`, `status`, `platformResults`, `source`, `scheduledPostId` |
| Media | Binary image store (public URL for Instagram) | `workspaceId`, `contentType`, `data` |
| EmailCampaign | Outreach campaign | `subject`, `htmlBody`, `templates`, `status`, `batchSize`, `batchDelayMs`, `cooldownMs`, `dailyCap`, `stats` |
| EmailRecipient | Per-recipient send and tracking | `campaignId`, `email`, `mergeData`, `status`, `trackingId`, open/click counters, `meetingStatus` |
| EmailTemplate / EmailTemplateDraft | Template library / in-progress template | `category`, `subject`, `body`, `meetingLink`, `templateType` |
| LeadSource | Imported Excel or Sheets leads | `type`, `spreadsheetId`, `columnMap`, `selectedSheets`, `stats`, `lastSyncAt` |
| SalesTeam | CRM team, members, invites, revenue goal | `ownerWorkspaceId`, `members[]`, `invites[]` |
| SalesActivity | Daily setter activity log | `date`, `setterName`, `dials`, `dmsSent`, `conversations` |
| Subscription | Workspace plan | `plan`, `status`, `activatedAt`, `activatedBy` |
| PaymentSubmission | Receipt awaiting review | `planRequested`, `receiptUrl`, `status`, `reviewedBy`, `rejectReason` |
| WorkspaceMigration | One-time tenant migration record | `clerkUserId`+`fromWorkspaceId` (unique) |
| ChannelConnection | One connected account per workspace and channel | `workspaceId`+`provider`+`externalAccountId` (unique), `via`, `status`, `displayName`, `externalProfileId`, `metadata`, `secretData` (encrypted, unused by Zernio) |
| ConnectorProfile | Workspace to Zernio profile map | `workspaceId`+`provider` (unique), `externalProfileId` |
| WebhookEvent | Processed webhook ids (replay guard, 14-day TTL) | `provider`+`eventId` (unique) |
| CreditAccount | AI credit balance per workspace | `workspaceId` (unique), `plan`, `periodStart`, `periodEnd`, `monthlyAllowance`, `used`, `reserved`, `topupBalance`, `topupExpiresAt` |
| CreditLedger | Append-only AI credit entries | `workspaceId`, `type` (reserve, settle, refund, grant, topup), `action`, `credits`, `refId` (reservation id), `channel`, `status`, `finalOf` (unique, one close per reservation) |
| AiIdea | AI post idea awaiting approval | `workspaceId`, `batchId`, `topic`, `productRef`, `angle`, `channels`, `copy` (per channel), `tags`, `status` (draft, approved, rejected, scheduled), `creditsCharged` (per generation call), `model`, `result` |

---

## 12. Scheduler, cron & email worker

**Triggers**
- Local or long-lived server: `startScheduler()` runs `runDuePosts()` at boot and then every **30 s**.
- Vercel: Cron calls `GET /api/cron/run-scheduler` **every minute** (`api.publisher.com/vercel.json`).

**Each tick (`lib/scheduler.js → runDuePosts`)**
1. Meeting reminders, about 10 minutes before a meeting (`meetingNotify.js`).
2. Google Calendar booking sync, at most every 2 minutes, for up to 20 Gmail-connected workspaces.
3. Email worker: resume campaigns paused by the daily cap, kick queued campaigns, resume campaigns that are sending.
4. Auto-nudges for engaged leads who have not booked (Final Call → Reason → Follow Up).
5. Publish up to 10 due `ScheduledPost`s through `publishToAllPlatforms`, record a `PublishedPost` and broadcast an SSE event.

On a Mongo network error, the tick marks the DB as disconnected and resets the connection.

**Email worker (`lib/emailWorker.js`)**
- Sends through the Gmail API, with randomized gaps between emails (up to 8 s), batch rests and cooldowns.
- A **rolling 24 h daily cap** applies per workspace (default 200). When the cap is hit, the campaign pauses and resumes automatically when the window frees.
- Each invocation stops after `EMAIL_WORKER_MAX_MS` (default 50 s) so serverless runs exit cleanly. The next tick continues the work.
- Open pixel and click redirect tracking. Clicks are classified (calendar, portfolio, other), and meeting CTAs always point to the booking URL.
- Lead status is written back to the source workbook or Google Sheet (debounced).

---

## 13. Productivity features

- **Composer:** per-platform live previews (Facebook, Instagram, LinkedIn, Threads, Reddit, Pinterest, Quora), character counters, hashtag manager, polls, image crop/edit, content sanitizing and policy checks, `⌘S` to save a draft.
- **Bulk upload:** parses "Post N (Day N)" or "Day N" blocks (including Unicode bold headers), matches images by number and schedules each day at the default time.
- **Scheduling:** timezone-aware date/time picker, edit-in-place modal, "reschedule missed" (one post per day), media repair.
- **Calendar:** visual timeline of the publishing schedule.
- **Mail Box:** lead import from Excel or Google Sheets, spintax and paragraph shuffle per recipient, merge fields with niche-specific pain points, template library with seed data, meeting tracking (Invited, Scheduled, Completed), auto-nudges, CSV export.
- **Sales Tracker:** drag-and-drop Kanban board (dnd-kit), lead log (earnings, leaks), metrics dashboard, revenue projection, team invites with commission percentages, daily activity log.
- **Real-time:** SSE live updates, an in-app notification panel and OS notifications through the service worker.
- **Overview:** metric cards, platform pulse, link-mix bars, segment gauges and order stats charts.

---

## 14. Chrome extension — LinkedIn Export

`extensions/linkedin-export/` is a Chrome Manifest V3 extension.

- **Permissions:** `activeTab`, `scripting`, `storage`. **Host permissions:** `linkedin.com` only.
- **What it does:** it reads only the **visible** profile or search-result contacts on the current tab and downloads a CSV (Name, Email, Company, Designation, Location, LinkedIn). It does not scrape in bulk or look up emails.
- **Install:** open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and select the folder.
- **Use:** upload the CSV as a lead source in **Mail Box → Campaigns**.

---

## 15. Local development & deployment

### Prerequisites
- Node **26.15.0** (`nvm use` reads `.nvmrc`).
- A MongoDB connection string, Clerk keys and any integration credentials you need.

### Local
```bash
npm run install:all       # installs web + api
npm run dev:api           # API on http://localhost:3001
npm run dev:web           # Web on http://localhost:5173
```
`VITE_API_BASE_URL` defaults to `http://localhost:3001/api` in dev. A production build without it runs in demo mode with no backend.

### Vercel

| Option | Setup |
|--------|-------|
| A: one project | Root `vercel.json` builds `web.publisher.com` (static, `dist`) and `api.publisher.com/api/index.js` (`@vercel/node`). `/api/*` goes to the API; everything else falls back to the SPA `index.html`. `sw.js` is served with no-cache; `/assets/*` is cached immutably. |
| B: two projects (recommended) | Web project with root `web.publisher.com`. API project with root `api.publisher.com` (60 s max duration, 1024 MB, cron every minute). |

- Set `CRON_SECRET` on the API project so that only Vercel Cron can trigger the scheduler.
- OAuth redirect URIs must match the production API, for example `https://<api-host>/api/auth/linkedin/callback`.
- Add the Vercel egress IPs, or allow access from anywhere, in the MongoDB Atlas IP allowlist.

---

## 16. Security notes

- **Secrets:** never commit `.env` or `.env.local`. Rotate any credential that has ever been in git history or shared in chat.
- **Client bundle:** every `VITE_*` value is public. Keep secret-type `VITE_*` variables empty and store secrets server-side in `ApiConfig` or API env.
- **Auth bypass:** works only in dev builds (`import.meta.env.DEV && VITE_DEV_BYPASS_AUTH === 'true'`). Keep it `false` in `.env.local` unless you need it.
- **Clerk required in production:** without `CLERK_SECRET_KEY`, the API trusts the `X-Workspace-Id` and `X-Admin-Email` headers.
- **Cron:** `/api/cron/run-scheduler` is open when `CRON_SECRET` is unset. Always set it in production.
- **OAuth state:** LinkedIn, Reddit and Gmail all use the same stateless HMAC-SHA256 `state` (`lib/oauthState.js`). It carries the workspace, the provider, a nonce and a 10-minute expiry, signed with `OAUTH_STATE_SECRET` or a key derived from `ENCRYPTION_KEY`. In production, starting a connect throws if neither is set. The state is not yet tied to the user's browser (no nonce cookie).
- **Token encryption:** set `ENCRYPTION_KEY` (32 bytes, hex or base64) on the API. Without it, production refuses to store new secrets. Run `node scripts/encrypt-existing-tokens.js --apply` once to encrypt values saved before encryption.
- **Public endpoints:** tracking pixel and click redirect, `/api/media/:id` (by ObjectId) and health. Do not store sensitive images in `Media`.
- **Plan enforcement:** the server enforces plans on email, sales and bulk writes. Publish and schedule endpoints are gated only in the UI.
- **CORS** reflects any origin (`origin: true`). Auth relies on Bearer tokens, not cookies.
- **Supply chain:** the `malware-guard` workflow and `.githooks/pre-push` scan for known payload signatures. Turn on the hook with `git config core.hooksPath .githooks`. Install dependencies with `--ignore-scripts` and review them first.
