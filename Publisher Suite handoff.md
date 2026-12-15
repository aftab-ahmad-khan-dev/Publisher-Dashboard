# Publisher Suite expansion: full handoff

Prepared 14 December 2026 for Aftab (Synaptrix Solution, Asia/Karachi). Updated 14 December 2026 to the **approved revision** of the plan, after a code review of the repo. Updated again **15 December 2026** with the admin panel, the Connect layer (Zernio), the SaaS env model, Zernio setup steps and the ordered open tasks. **Last updated 15 December 2026** (later the same day) with the unified Connect page, the dev environment and dev database move, the Zernio key status, the owner's pending requests, working rules and the test state. This file captures everything decided, found and built so far, so work can resume in a new session with zero chat context.

## Quick resume

1. **Read first:** this section, then sections 24 (open tasks), 26 (Connect page), 27 (dev environment), 28 (Zernio status), 29 (owner requests) and 30 (working rules). Deeper detail: `docs/PLATFORM.md` sections 7 to 10.
2. **Run:** API `cd api.publisher.com && node src/server.js` (port 3001), web `cd web.publisher.com && npx vite --host 127.0.0.1` (port 5173). Tests: `node --test` in `api.publisher.com` (baseline **106 passing**).
3. **Do not:** commit, print or paste any secret or key value, type passwords, use em dashes, or point `DATABASE` at production. Keys go only in `api.publisher.com/.env`.
4. **Next 1:** try `/marketplace` in the browser (save a Whop key, create a product, sync), section 35.
5. **Next 2:** finish the real X test through Zernio (complete consent, schedule a post, disconnect), section 28.
6. **Next 3:** check the Connect page in a browser (never done yet), section 31.
7. **Next 4:** owner decisions on Meta one-click (option a recommended) and plan account limits ("20 of 20"), section 29.

The product is a **multi-tenant SaaS**: per-customer credentials live in MongoDB **per workspace, encrypted at rest**. Only platform-level secrets are env variables (section 22).

All costs, timelines and odds marked "my estimate" or "estimate" are planning judgments, not measured data. Prices were read from public pages in December 2026 and change often.

---

## Changes since first draft (14 December 2026)

The first draft was written before the code was seen. The code review found a different stack, so the plan now targets the **real stack**:

- **Server:** Express 5 (`api.publisher.com/`), Mongoose on **MongoDB Atlas**.
- **Auth:** Clerk.
- **Web:** React 19 with Vite (`web.publisher.com/`).
- **Hosting:** Vercel.
- **Queue:** Mongo is the queue. Posts are `ScheduledPost` documents, polled by a **per-minute Vercel Cron**.
- **Connections:** only LinkedIn, Reddit and Gmail use OAuth. Meta (Facebook, Instagram), Threads and Pinterest need **pasted tokens**.
- **Billing:** manual bank transfer, the customer uploads a receipt, the owner approves it.
- **Security state found:** stored tokens were **plaintext**, and OAuth state was kept **in memory** (lost between serverless invocations, not signed).

Dropped from the lean release: the Postgres, pg-boss, DigitalOcean move and Windows Droplet assumptions. A long-running worker host stays a **later option**, only if jobs outgrow Vercel.

Goal reframed as **seamless**:
1. **One Connect screen:** hosted connect for every channel, no pasted tokens.
2. **One product record:** add a product once, use it for listings and posts.
3. **One approval inbox:** every AI draft, sync change and failed post waits in one place.

Decisions made by the owner this session:
- Keep **Mongo and Vercel** for now.
- Use a **unified posting API first**: **Zernio** recommended, **Ayrshare** as fallback, **Blotato** judged not suited. The adapter stays swappable, so own direct apps can replace it later.
- **Do the security fixes** (done in code, uncommitted, see section 19).
- The bank details on the public pricing page are **public on purpose**.

Sections changed in this revision: 2, 3, 4, 5, 6, 8, 9, 12, 13, 15, 16, 17, 18, plus new sections 19 (code work), 20 (deploy checklist) and 21 (known gaps).

## Changes since the approved revision (15 December 2026)

Work done after the approved revision, all **uncommitted** (details in section 19):

- **Admin panel:** new `PlatformSetting` and `AuditLog` models, `src/routes/adminSettings.js` (`GET/PUT /api/admin/settings/bank-details`, `GET /api/admin/audit-log`). **Bank details moved to the database** (`PlatformSetting` key `billing.bankDetails`, encrypted at rest). `BANK_DETAILS_JSON` is now only a **legacy seed fallback**, copied once with `scripts/seed-bank-details.js`. The admin page at `/admin/users` now has tabs: Payments, Bank details, Subscriptions, Users, Audit log.
- **Connect layer:** `src/connectors/*` with **one adapter contract**, a **Zernio adapter** (TikTok and X), a **native OAuth wrapper** (LinkedIn, Reddit, Gmail), new models `ChannelConnection`, `ConnectorProfile`, `WebhookEvent`, `src/routes/connect.js`, a public `POST /api/webhooks/zernio` mounted with a raw body **before** `express.json()`, per-plan account limits `ZERNIO_ACCOUNT_LIMITS` (starter 3, growth 8, pro 20, **owner to confirm**), and a web `/connect` page.
- **Tests:** **102 passing** at that point with `node --test` in `api.publisher.com`. Now **106** after the Connect unification (section 31).
- **Verified by a local run this session:** tokens encrypted at rest, signed OAuth state, the plan gate returns 403, and the connect routes respond. At that point real Zernio calls were **not** tested (the client is mocked in tests). One real call has since succeeded (section 28).
- **Plan page:** published **public** as version `1797274288-bea6`, but **not yet updated** for the admin panel or the Connect layer (open task, section 24).
- **Nothing is committed.** Do not commit until the owner says so.

Sections changed on 15 December 2026: header, this list, 2, 15, 17, 19, 20, 21, plus new sections 22 (env var model for SaaS), 23 (Zernio setup steps for the owner), 24 (open tasks, in order) and 25 (browser tool note).

## Changes later on 15 December 2026

All still **uncommitted**:

- **Unified Connect page:** `/connect` now lists all **12 integrations** in three groups (Social, Email and Google, Guided), with one-click, paste-token and guided methods, help panels and inline Test connection forms. **Integrations** (`/api-config`) is gone from the nav and kept for advanced use only. In-app links now point to Connect. Details in section 26.
- **Dev database moved:** `DATABASE` in `api.publisher.com/.env` now points to a **separate Atlas dev cluster** (database `Publisher-Dashboard`), not production, in the standard non-SRV format to avoid SRV DNS timeouts. Details in section 27.
- **Zernio key set:** `ZERNIO_API_KEY` is in `api.publisher.com/.env` (rotated once), and the first real call `POST /api/connect/x/start` returned an X authorize URL. Details in section 28.
- **Tests:** **106 passing**. Production web build passes. Live payload secret scan found 0 secret-like strings (section 31).
- **Nothing is committed.**

Sections changed in this update: header, new Quick resume, this list, 2, 15, 17, 19, 21, 22, 23, 24, 25, plus new sections 26 (unified Connect page), 27 (dev environment), 28 (Zernio status), 29 (owner's pending requests and open questions), 30 (working rules and preferences) and 31 (test and verification state).

---

## 1. The ask

Product: **Publisher Suite / Publisher Dashboard** (https://publisher-dashboard.vercel.app/), owned by Aftab.

Requested expansion, in order of the conversation:

1. Add **TikTok and X** as publishing channels.
2. **Marketplace catalog sync** from one click: Gumroad, Etsy, eBay, Whop and similar.
3. A **stronger foundation**, and the product will be sold as **SaaS**, so the architecture must be multi-tenant.
4. An **AI layer**: check trends for the user's products, suggest post ideas (image or video) with copy and tags, one-click publish, and scheduled publish.
5. Answers on: video and image models, trend sources, AI cost, challenges and fixes, competitors and how to stand out, project cost, success odds, hosting and domain cost.
6. A **client-facing page** (HTML and CSS, not a doc), in the Publisher Suite theme, 90vw wide, with competitors, pricing plans, credits (tokens), a Usage tab, hosting, and a "built today vs expansion" view. (The first draft named DigitalOcean hosting. The approved revision keeps Vercel.)
7. This handoff in Markdown.
8. Code review of the repo, the security fixes it found, and this approved revision.

Team assumption: a lead developer working with Claude, plus one junior developer, full time.

---

## 2. Deliverables and where they live

| Item | Location | Status |
|---|---|---|
| Client-facing plan page (HTML artifact) | https://claude.ai/artifact/WpyZSPBrP8A3ARX3qnQvsv | Live and **PUBLIC** (anyone with the link can open it). Title "Publisher Suite expansion plan", slug `f18bd58f-4eba-4274-bd52-1144c52b80e5`. Latest known version id (15 December 2026): `1797274288-bea6`. It does **not** yet cover the admin panel or the Connect layer (open task l, section 24). Read the live artifact to get the current version before any edit |
| Empty Claude Doc from a wrong first attempt | https://claude.ai/artifact/YB4mY9UcRR4PnVN7ge9KQM (slug `fc730ee6-0d5c-4005-8b37-0f8c168331c2`) | Unwanted, only a title and empty sections. Not deleted. Delete only if the user asks |
| Local HTML source | `/home/claude/publisher-suite-plan.html` | **Not on this Mac.** It lived in an earlier sandbox and was already out of date (edits were made through `edit_version` after it was written). The live artifact is the only source of truth. Never republish an old local copy |
| Code changes | `api.publisher.com/`, `web.publisher.com/`, `docs/PLATFORM.md` | Uncommitted, see sections 19 and 26. `docs/PLATFORM.md` sections 6 to 11 and 16 describe the admin settings, connectors (including the integration catalog in section 9) and env variables in detail |

To change the page: read the live artifact, then use `edit_version` with the latest `base_version`. The artifact is public, so every edit must pass `shared_live: "public"` and `artifact_title: "Publisher Suite expansion plan"`. Edits go live to anyone with the link at once.

Page sections in order: Summary, Scope (with "Built today and what we add"), Platform access and approvals, Architecture, AI studio, Roadmap, Market (competition bar, how we stand out, success ratio), Running costs, Pricing (plans, comparison, credits, Usage tab), Challenges and resolutions, Next steps, References.

Design: Publisher Suite theme read from the live site (see section 14), 90vw content width, sticky top bar, light and dark palettes, no em dashes.

---

## 3. What exists today (read from the live app, public pages and the code)

The signed-in dashboard was explored in Chrome (Overview, Mail, Bulk, Billing, and the plan-lock dialog). Sales and Calendar were not opened.

- **Top bar:** Overview, Compose, Mail, Sales, Bulk, Drafts, Scheduled, Calendar, More. Search with a Cmd+K shortcut, notification bell, avatar.
- **Plans** (feature-gated, flat price, USD):
  - **Starter $19.99:** Compose, bulk upload and schedule, multi-platform publish, image-ready posts.
  - **Growth $39.99:** everything in Starter, plus Mail Box campaigns and templates, lead import (Excel or Sheets), open, click and meeting tracking, Google Calendar booking links, Sales Tracker.
  - **Pro $49.99:** everything in Growth, plus Drafts and Scheduled queue, Content Calendar, Integrations hub and Setup Guide, priority activation support.
- **Locking:** locked tabs open an "Upgrade to unlock" dialog with a "View plans and pay" button. The account explored was on Growth, so Drafts, Scheduled and Calendar were locked.
- **Billing:** bank transfer (JazzCash, UBL, NayaPay, Meezan), customer uploads a receipt, plan is activated manually after review. No card payments. Bank details are on the public pricing page **on purpose**. They are still not copied into this file or the client page.
- **Mail Box:** SMTP, inbox, campaigns, templates, people, meetings, status filters, daily send cap of 200.
- **Bulk upload:** paste a content calendar ("Post 1 (Day 1)" format), match images by number, schedules at noon, 4 platforms, "View queue".
- **Overview:** mail stats, meetings, scheduled posts, drafts, link clicks, platform pulse by network. It showed "3 platforms connected" and listed LinkedIn, Facebook, Instagram and **Quora**, among others (Quora is not in the landing page text and not in any plan here).
- **Channels named on the landing page:** LinkedIn, Meta (Facebook, Instagram), Reddit, Pinterest, Threads. In code, only LinkedIn, Reddit and Gmail connect by OAuth. Meta, Threads and Pinterest need pasted tokens.
- **Auth:** sign-in with Google or email, through Clerk. Landing page says "one workspace per team".
- **Stack (from the code review):** Express 5, Mongoose on MongoDB Atlas, Clerk, React 19 with Vite, Vercel. `ScheduledPost` documents are the queue, polled by a per-minute Vercel Cron.
- **Hosting:** Vercel. It stays for now.

Things seen that are worth checking in code:
- The "Upgrade to unlock" dialog is dark blue and purple, while the rest of the app is maroon and cream. Brand mismatch.
- A "Receipt uploaded" message was visible on the Billing page during the review. It was not triggered by Claude. It may be a leftover from the user's own session.
- The page changed sections by itself while being read, so the user may have been clicking in the same window.

---

## 4. Scope: built today versus expansion

| Area | Built today | Expansion |
|---|---|---|
| Social publishing | Compose, bulk upload, drafts, queue, calendar. OAuth for LinkedIn and Reddit, pasted tokens for Meta, Threads, Pinterest | One Connect screen through hosted connect (no pasted tokens), TikTok and X, per-channel previews, retries, failed-post queue |
| Approvals | None | One approval inbox for AI drafts, sync changes and failed posts |
| Outreach | Mail Box over SMTP, Gmail by OAuth | Unchanged this phase |
| Sales | Sales Tracker | Unchanged this phase |
| Accounts and billing | Google or email sign-in, workspaces, three plans, bank transfer with receipt approval | Roles and seats, credit ledger, Usage tab, card payments through a merchant of record later. Bank transfer stays |
| Stores | None | Catalog tab, one product record, sync to Whop, Etsy, Gumroad, eBay, drift detection |
| AI | None | AI studio: trends, ideas, captions, images, video, credits, approval step |
| Security | Plaintext tokens, in-memory OAuth state | Encrypted tokens and signed OAuth state (done in code, section 19) |
| Hosting | Vercel and MongoDB Atlas | Unchanged for now. Long-running worker host is a later option |

---

## 5. Platform feasibility and approvals

Approvals are the slow part. Start them in week one.

**Social channels go through a unified posting API first: Zernio** (recommended), behind our own adapter so it can be swapped.

What Zernio offers (from its public pages, December 2026):
- Pricing per connected account a month: **first 2 accounts free, $6 each for accounts 3 to 10, $3 each for 11 to 100, $1 each beyond 100.**
- **A profile per customer**, tagged with our own `externalId` (our workspace id), so each tenant's accounts stay separate.
- **Hosted connect:** the customer connects each channel on a Zernio-hosted screen, which removes pasted tokens.
- **Webhooks** for post status, so the queue can update without polling the vendor.
- **X is pass-through:** $0.015 per post, $0.20 per post with a link.

Fallback: **Ayrshare**. Business plan from **$599 a month**, and X needs our own developer app and prepaid credit. Workable but far more expensive at small scale.

**Blotato** was reviewed and judged not suited.

Vendor data came from vendor pages and rival marketing, not from contracts. **Get these in writing from Zernio before launch:**
1. TikTok: is posting through Zernio fully public for third-party tenants (audited app), or limited like an unaudited app?
2. Resale terms: may we resell posting as part of our SaaS under our own brand?
3. Rate limits per account and per profile.
4. X fees: billed to us, and may we rebill them to customers as credits?

| Platform | What it takes | Main constraint | Approach |
|---|---|---|---|
| TikTok | Through Zernio hosted connect. Own developer app and audit later | Unaudited own apps post privately only, up to 5 users per day. Audit takes several days to two weeks. Zernio's status for third-party tenants is unverified | Launch through Zernio once the TikTok answer is in writing. Apply for own app in week one as a fallback |
| X | Through Zernio, pass-through fees | $0.015 per post, $0.20 with a link. Free tier is gone | Pass cost through as credits, warn before link posts |
| LinkedIn, Reddit, Meta, Threads, Pinterest | Through Zernio hosted connect | Current LinkedIn and Reddit OAuth stays until the move is tested | Move every social channel to the Connect screen, then retire pasted tokens |
| Gmail | Own OAuth (stays) | Used for Mail Box, not posting | Unchanged |
| Whop | API key, products and plans endpoints, sandbox | Few | First marketplace to ship |
| Etsy | Personal app, then Commercial Access | Manual review, no sandbox. Own-shop use needs no commercial access | Launch on the owner's shop with draft listings for testing, apply for Commercial Access in parallel |
| Gumroad | OAuth app | Public docs conflict on whether product creation exists through the API | Test with a real token in week 1. If it fails, ship an "assisted" mode (prepare the listing, open it for a final click) |
| eBay | Developer keyset, seller opt-in to business policies | Payment, return and shipping policies plus an inventory location must exist before publishing. Heaviest to build | Guided onboarding that creates the policies. Ships last |

Notes:
- Some products suit only some channels (downloads versus physical goods). The catalog should store per-channel capabilities and block invalid combinations before publishing.
- Trend data: Google Trends API is an alpha you apply for. TikTok has no official trends API (Research API is non-commercial, scrapers carry terms risk). Etsy demand data can come from the user's Alura connection. **Version one should be "trend-aware", not claim live TikTok trend detection.**

---

## 6. Architecture (SaaS foundation)

Recommendation: keep the **existing stack** (Express 5, Mongoose on MongoDB Atlas, Clerk, React 19 with Vite, Vercel) as a **modular monolith**, with firm module boundaries so parts can be split later.

- **Entry points:** web app, public API, webhooks (Zernio post status, marketplaces).
- **Core modules:** Tenancy (workspaces, roles, plans), Catalog (one product record, channel mapping), Publishing (posts, schedules, approval inbox), AI studio (trends, credits, review).
- **Job runner: Mongo is the queue.** `ScheduledPost` documents, polled by the per-minute Vercel Cron. Harden it with an atomic claim (a lease field set by `findOneAndUpdate`, so two cron runs cannot take the same post), retries with backoff, idempotency keys, and per-connection rate limits. Long jobs (AI video, eBay onboarding) must be async, driven by provider webhooks, because serverless functions have time limits. If that stops being enough, add a long-running worker host later.
- **Adapters, one contract each:** social through one **unified posting adapter** (Zernio first, Ayrshare or own direct apps can replace it), marketplaces (Whop, Etsy, Gumroad, eBay), AI gateway with swappable text, image and video models.
- **Shared data:** MongoDB Atlas. Every document carries a workspace id, enforced in one shared query helper and covered by tenant isolation tests (Mongo does not enforce it for us). Object storage for media (provider to choose). Tokens encrypted at rest with the new token vault (section 19).

Adapter contract: `capabilities()`, `validate()`, `publish()`, `update()`, `delist()`, `fetchStatus()`, `refreshToken()`.

Post state machine: `draft`, `awaiting_approval`, `queued`, `publishing`, `published`, `failed`, `needs_attention`. Idempotency keys, per-connection rate limits, circuit breakers, a failed queue with one-click retry, and a sweeper that catches missed schedules.

Other foundations: token vault (AES-256-GCM now, per-workspace keys and key rotation later), signed OAuth state, audit log, append-only AI credit ledger (reserve then settle), entitlements (plan gate on publish and schedule is done), canonical product schema with per-channel overrides, drift detection by hash, one-way push sync first.

---

## 7. AI studio

Five-step loop: find trends, draft ideas, create media, review, publish (now or scheduled). Nothing auto-posts without an approval setting the customer controls. AI-made media can carry a label.

| Job | Choice | Expected cost |
|---|---|---|
| Captions, ideas, tags | Claude Sonnet 5.5, Haiku 5.5 for bulk | 1 to 2 cents per post pack |
| Images | OpenAI image API | $0.025 to $0.21 per image, plan on 5 to 7 cents |
| AI video | fal.ai gateway with Veo 3.1 Lite or Kling 3.0 | $0.03 to $0.10 per second, about $1 per 10-second clip after retries |
| Template video | FFmpeg or Remotion from product images | Close to zero |
| Trend data | Google Trends API (alpha), marketplace keyword data, the customer's own results | Free to low |

Typical AI cost per customer: $2 to $3 a month without video, $10 to $14 for heavy users with video. Make AI video a paid add-on (credits). Sora's API shuts down 24 September 2026, so do not build on it.

User preference to honour in the product: every AI-generated image should get adjustable photo filters (highlights, sharpness, brightness and similar) so it loses the AI look. This came from the user's stored preferences. It is a good fit for the AI studio's image step.

---

## 8. Roadmap (estimate, lead dev with Claude plus one junior)

The first draft's 6 to 7 weeks lean and 12 to 14 weeks full scope assumed a move to DigitalOcean and a new queue. Keeping Mongo and Vercel, and using Zernio for social channels, removes that work. **Platform review time, vendor answers and real-account testing do not shrink.**

| Phase | Weeks (estimate) |
|---|---|
| Deploy the security fixes (section 20), Zernio account and written answers, posting adapter, queue hardening | 1 |
| One Connect screen (Zernio hosted connect, TikTok and X included), webhooks into post status | 1 to 2 |
| One product record (Catalog) and the approval inbox | 2 to 3 |
| Whop and Etsy sync, AI text and images, credits and Usage tab | 3 to 5 |
| **Lean release** | **about 5** |
| Gumroad and eBay | 6 to 9 |
| AI video and trend engine | 7 to 10 |
| Closed loop and hardening | 10 to 12 |
| **Full scope** | **about 12** |

These are planning estimates, not commitments. "Closed loop" means a newly synced product automatically gets draft launch posts waiting in the approval inbox. Apply for Etsy, eBay, the Google Trends alpha and an own TikTok app (as fallback) in week one.

Cash cost earlier estimated: lean MVP about $500 to $1,200, full vision about $2,000 to $4,000 (excluding the user's own time). With no new host these may come down; re-estimate after the Zernio answers. Development fees for the client are not decided and are marked "quoted separately" on the page.

---

## 9. Hosting and running costs (Vercel and MongoDB Atlas, for now)

Decision: **keep Vercel and MongoDB Atlas.** The existing **Windows Droplet in the UK** (London) is not part of the lean release. A long-running worker host (for example a small Linux Droplet) is a later option if jobs outgrow serverless limits.

| Item | Choice | Cost |
|---|---|---|
| Hosting | Vercel (existing) | Current plan, unchanged. Confirm the tier covers per-minute cron and function duration needs |
| Database and queue | MongoDB Atlas (existing) | Current tier, unchanged. Review the tier as post volume grows |
| Media storage | Object storage, provider to choose | Low at launch (estimate) |
| Domain | Cloudflare Registrar | From $7.85 a year |
| Social posting (all channels) | Zernio | First 2 accounts free, $6 each for 3 to 10, $3 each for 11 to 100, $1 each beyond |
| X posts | Zernio pass-through | $0.015 per post, $0.20 with a link, rebilled as credits |
| Card payments (later) | Merchant of record (Paddle or Lemon Squeezy) | About 5% plus 50 cents per sale, **from memory, verify** |

Zernio cost example (my estimate, assuming the tiers are graduated, which needs confirming): 50 connected accounts cost about $168 a month (about $3.40 per account), 500 accounts about $718 a month (about $1.45 per account). A Starter customer with 4 or 5 accounts can cost $10 to $17 a month at small scale, so account limits per plan matter for margin.

Total before launch: existing Vercel and Atlas bills plus a few dollars, not counting AI usage. Vendor cost grows with connected accounts.

Later option, only if needed: a long-running worker host beside Vercel. Stand it up beside the current deploy, test with a copy of data, keep Vercel as fallback.

---

## 10. Pricing plans, credits and the Usage tab

Keep today's three tiers and price points, and the same feature split. The expansion drops into them. AI is metered with **credits**, so one heavy user cannot erase the margin. One credit is about one cent of real cost. Customers never see model tokens.

### Plans

| | Starter $19.99 | Growth $39.99 (most popular) | Pro $49.99 |
|---|---|---|---|
| Existing | Compose, bulk upload, multi-platform publish | Everything in Starter, Mail Box, lead import, Sales Tracker, meetings and calendar links | Everything in Growth, drafts and queue, content calendar, integrations hub, priority activation |
| New | TikTok and X, 1 store up to 25 products, AI captions, tags and images | 3 stores up to 200 products, daily trend ideas, AI video clips | All 4 stores up to 1,000 products, usage export, public API |
| AI credits a month | 250 | 800 | 1,800 |
| Seats | 1 | 3 | 10 |

**Seats** are people who can log into one workspace. Seats cost almost nothing to provide, so they work as an upgrade lever. Buffer's Team plan includes unlimited users and Essentials includes one. Predis lists unlimited team members on all plans.

### Credit costs

| Action | Credits | Real cost |
|---|---|---|
| Post pack (captions and tags for chosen channels) | 2 | 1 to 2 cents |
| AI image | 6 | 5 to 7 cents |
| Template video | 3 | Close to zero |
| AI video, 10 seconds | 100 | About $1 |
| Trend scan, one product | 1 | Under a cent to a few cents |
| X post | 2 | 1.5 cents |
| X post with a link | 25 | 20 cents |

### Margin check (worst case, every credit spent)

| Plan | Price | Credits buy about | Worst-case AI cost | Left over |
|---|---|---|---|---|
| Starter | $19.99 | 60 post packs and 20 images | $2.50 | $17.49 |
| Growth | $39.99 | 150 post packs, 60 images, 1 AI video | $8.00 | $31.99 |
| Pro | $49.99 | 300 post packs, 100 images, 6 AI videos | $18.00 | $31.99 |

Left over is before hosting, posting-vendor and card fees. Monthly credits reset and do not roll over. Top-up packs: 400 credits for $10, 1,200 for $25, valid 12 months. Top-ups use the same bank-transfer receipt flow as plans, with card payments added later.

### Metering rules

- Reserve credits when an AI job starts, settle when it ends, return them if it fails.
- At zero credits, AI actions pause but scheduled posts keep publishing. Alerts at 80% and 100%.
- Owners see usage per member and per channel, with export.

### Usage tab

New tabs beside the existing top bar: **Catalog**, **AI studio**, **Usage**. The Usage tab shows a credit meter with an 80% alert line, a breakdown by action, posts published and scheduled, products synced, channels connected, and a recent-activity list. Plan limits reuse the existing "Upgrade to unlock" dialog. Billing shows plan, remaining credits and top-up packs together.

---

## 11. Competitors, price comparison and positioning

Three groups that rarely overlap. Nobody seen covers the whole loop from product to listing to promotion.

| Group | Examples | Price from | Strength | Gap |
|---|---|---|---|---|
| Social schedulers | Buffer, Publer | About $5 to $6 per channel or account | Cheap, polished, trusted | Know nothing about products or stores |
| AI content tools | Predis.ai, Ocoya | $19 to $29 and up | Generate posts and creatives | No catalog, no marketplace listings |
| Listing tools | Vendoo, List Perfectly, Crosslist, Sellbrite, LitCommerce | $14.99 to about $29 and up | Sync one item to many stores | No promotion layer. The lists seen did not include Gumroad or Whop (**verify before using in marketing**) |

Price detail for a seller with 6 social accounts and 2 stores:

- **Buffer:** Essentials about $6 per channel, about $36 for 6 channels, price per channel falls above 10 channels. Free plan for 3 channels. Team plan about $12 per channel with unlimited users.
- **Publer:** Professional $5 for 1 account and $4 per extra, about $25 for 6. Business $10 plus $7 per extra account. Free plan for 3 accounts without X.
- **Predis.ai:** Core $19 a month billed yearly or $32 billed monthly, 1,300 credits, 1 brand, 10 channels. Rise about $40 yearly, $79 monthly. Extra credits $29 a month. Images 15 credits each.
- **Ocoya:** restructured on 7 October 2026 to Starter $29 (1 user, 5 profiles, 300 credits), Team $79 (5 users, 20 profiles, 1,500 credits), Agency $199. A sixth profile pushes to Team at $79.
- **Vendoo:** from $14.99, volume-based, Etsy on higher plans. Sources conflict on exact tiers.
- **Crosslist:** $29.99 to $44.99 by listing volume. **List Perfectly:** $29 to $99 and up, feature-based.
- **Three tools together** (Publer, Predis annual, Vendoo): about $59 on three bills. **Publisher Suite Pro at $49.99** is one bill, about $9 less, with more included. Gap widens as sellers grow because rivals price by channel or listing volume.

### How to stand out

1. Own the loop: add a product once, list everywhere, get launch posts drafted from the same record.
2. Pick a narrow customer: sellers of digital and handmade goods on Etsy, Gumroad, Whop (big tools ignore them).
3. Do not fight on scheduler price. Price on outcomes, keep the scheduler as the base.
4. Proof from real stores: run it first on the owner's Etsy, Gumroad and eBay shops.
5. Easy payment: cards through a merchant of record plus local bank transfer.
6. Move fast: with Claude and a small team, new marketplaces can ship in days.

Avoid: copying every scheduler feature, claiming live TikTok trend detection no API supports, launching with every marketplace at once.

### Success odds (my judgment, internal, not data)

For a new product from zero customers, chance of reaching **$1,000 a month within 12 months**: generic scheduler about 5 to 10%, niche seller loop about 20 to 30%. Chance of $10,000 a month for the niche loop: about 5%.

Raises the odds: winning the first 20 paying sellers by hand, publishing real results from the owner's shops, shipping Whop and Etsy first. Lowers them: launching as another scheduler, slow approvals with no fallback, AI video costs outrunning price.

Early signals suggested by me (not benchmarks): 20 trial sign-ups a week, 30% of trials listing a product, 10% of trials paying, measured about 12 weeks after launch.

The client page includes these odds. If the client should not see them, move that block to an internal note. The page is now public, so this matters more.

---

## 12. Challenges and resolutions

| Challenge | Level | Resolution |
|---|---|---|
| TikTok approval delay | High | Post through Zernio once its TikTok status for third-party tenants is confirmed in writing. Apply for an own app in week one as fallback |
| Dependence on one posting vendor | High | One adapter contract, Ayrshare as fallback, own direct apps later. Keep our own post records and status, not only the vendor's |
| Posting vendor cost per account | Medium | Per-plan account limits, watch cost per account as tiers change, confirm whether tiers are graduated |
| Etsy and eBay access rules | High | Etsy on the owner's shop with draft listings. Guided eBay policy setup |
| Gumroad API gaps | Medium | Test with a real token in week 1. Assisted mode as fallback |
| X posting cost | Medium | Zernio pass-through, rebill as credits (confirm rebilling is allowed), warn before link posts |
| APIs and AI models change or shut down | High | Adapters, model gateway, daily contract tests, per-channel kill switches |
| AI video cost eats margin | High | Credits, cheaper tier by default, template video for most posts |
| Duplicate or lost posts with Mongo as the queue | High | Atomic claim with a lease field, idempotency keys, fixed states, sweeper, failed queue with retry |
| Serverless time limits for long jobs | Medium | Async jobs driven by webhooks, small steps per cron run. Long-running worker host later if needed |
| Catalog drift between stores | Medium | Hash-based drift detection, one-way push first, "changed elsewhere" flag |
| Customer tokens exposed | High | Tokens now encrypted at rest (AES-256-GCM), signed OAuth state, minimum scopes, audit log, tenant isolation tests. Key rotation and browser-bound OAuth state still open (section 21) |
| Code quality with a junior and AI | Medium | Lead reviews every merge, one adapter contract with a shared test suite, nothing ships without sandbox or draft-account tests |
| AI posts break platform rules or mislead | Medium | Approval inbox by default, AI labels where required, per-platform checks. One source flagged EU AI Act Article 50 on AI content disclosure (verify) |
| Upkeep of many integrations | Medium | Budget one to two days a week once 8 or more are live. Zernio carries most social upkeep |
| Bank-transfer billing does not scale | Medium | Keep for local customers, add cards, auto-activate credit packs on confirmed payment |
| Winning customers | Medium | Target underserved sellers, sell the product-to-post loop |

Other risks raised earlier: distribution is the hard part, not code.

---

## 13. Flags about the current public site

- The landing page showed social-proof claims (3,000+ creators, a Trustpilot 4.9 score with 1,800+ reviews, a Google 4.8 score with 600+ reviews). These could not be verified. Remove them if they are not real, since false proof is a legal and trust risk.
- Bank-transfer-only payment will not scale internationally.
- The bank details on the public pricing page are public on purpose (owner decision).
- The "Upgrade to unlock" dialog styling does not match the brand.

---

## 14. Publisher Suite theme (read from the live site)

- Background `#f7f7f7`, surfaces white, text `#1a1a1a`, secondary `#2e2a28`, muted `#5c5650`.
- Accent maroon `#6d0808`, strong maroon `#2d0000` (headings), soft accent `#6d08081a`, muted accent `#a86a64`.
- Success `#5a6b52`, warning `#b45309`, danger `#6d0808`.
- Headings in Outfit 800 with tight tracking, body in Plus Jakarta Sans. Cards have 4px radius (`.25rem`), buttons are pills with cream text `#eeead7` on maroon.
- Hairline borders `#1a1a1a1a`. No dark theme was found on the site, so the dark palette on the client page is an invention.

---

## 15. Decisions

Decided this session:
1. Hosting and data: keep **Vercel and MongoDB Atlas** for now. Long-running worker host later, if needed.
2. Social posting: **Zernio first**, Ayrshare fallback, Blotato not used, adapter swappable.
3. Security fixes: do them (done in code, deploy pending, section 20).
4. Bank details on the public pricing page stay public on purpose.

Still open:
1. Confirm launch order (Whop and Etsy first, then Gumroad and eBay) and the target customer.
2. Approve plan names, limits, seat counts, connected-account limits per plan (code uses starter 3, growth 8, pro 20 as placeholders) and credit prices.
3. Card payments: merchant of record, and when.
4. Whether the success odds stay on the client page (the page is public).
5. Whether Quora is a supported channel today and belongs in the plan.
6. Whether to delete the empty Claude Doc.
7. When to commit the uncommitted code work (section 19). Nothing is committed yet.
8. What "Plan accounts 20 of 20" should mean (section 29). **Undecided.**
9. Facebook, Instagram, Threads and Pinterest in one click: option a (Zernio) or option b (own Meta OAuth) (section 29). **Undecided**, option a recommended first.
10. When to fully retire the old API Config page (section 29). **Undecided.**

Done since: the owner signed up at Zernio and an API key is set locally (section 28).

---

## 16. Next steps

Week one, in parallel:
- Run the deploy checklist (section 20) for the security fixes.
- Open a Zernio account and get the four unverified items (section 5) answered in writing: TikTok audit status for third-party tenants, resale terms, rate limits, X fee rebilling.
- Build the posting adapter against Zernio, with one profile per workspace (`externalId` set to our workspace id).
- Harden the Mongo queue (atomic claim, idempotency keys, sweeper).
- Apply for Etsy Personal App (then Commercial Access), eBay developer keyset, Google Trends API alpha, and an own TikTok app as fallback.
- Test the Gumroad create-product API with a real token.
- Confirm the merchant-of-record fee before quoting card payments.

---

## 17. Working notes for the next session

- User preferences: no em dashes in written content anywhere. Images use ChatGPT image generation, and AI images need adjustable photo filters (applies to eBay listings first, then future images).
- Chrome extension: up to three browsers were connected at times, with names that shifted between calls. On 14 December the signed-in dashboard session worked in the browser whose extension was selected last (deviceId `b316f75d-ef15-4f8f-83d6-b061fd7f3155`), after the user signed in. Device ids change between sessions, so do not rely on that id (see section 25). Do not type passwords. "Continue with Google" in an unregistered profile opens a create-account form: stop and ask.
- Connected tools seen in this session include Alura (Etsy research, the user's own shops), Canva, Google Drive, Notion and Picsart. Alura could supply Etsy demand data for the trend layer.
- Artifact rules: new pages need `<title>`, a `claude:search` meta, light and dark tokens, reduced-motion rule, no remote images. Edit through `edit_version` with the latest base version. The plan page is public, so pass `shared_live: "public"` and `artifact_title: "Publisher Suite expansion plan"` on every edit.
- Code work is uncommitted. Do not commit unless the user asks.
- Full list of working rules and preferences: section 30.

## 18. Sources used

TikTok content sharing guidelines; X API pricing; Etsy Open API docs; eBay Inventory API; Whop API; Gumroad API; Google Trends API alpha; OpenAI image pricing summaries; AI video API pricing summaries; Zernio, Ayrshare and Blotato public pricing and docs pages, plus rival marketing pages comparing them (vendor claims, not contracts); DigitalOcean pricing pages (first draft only); Buffer, Publer, Predis.ai, Ocoya, Vendoo, Crosslist and List Perfectly public pricing pages and trackers; the live Publisher Suite site and dashboard; the Publisher Dashboard repo (code review).

---

## 19. Code work done so far (uncommitted, 14 and 15 December 2026)

All in `api.publisher.com/` unless stated. **Nothing is committed. Do not commit until the owner says so.**

### Security fixes (14 December)

- **`src/lib/tokenVault.js` (new):** AES-256-GCM encryption for stored tokens. Encrypted values carry an `enc:v1` prefix. Values without the prefix pass through as plaintext, so old data keeps working until it is migrated. Key from `ENCRYPTION_KEY`.
- **`src/lib/oauthState.js` (new):** HMAC-signed OAuth state, valid for 10 minutes, bound to the provider and the workspace. Secret from `OAUTH_STATE_SECRET`. Replaces the in-memory state, which did not survive serverless invocations.
- **`src/lib/linkedinOAuth.js`, `src/lib/redditOAuth.js`, `src/lib/gmailOAuth.js`:** now use the signed state.
- **`src/lib/configStore.js`:** wired to the token vault, so tokens are encrypted on write and decrypted on read.
- **`scripts/encrypt-existing-tokens.js` (new):** migrates stored tokens. Dry run by default, `--apply` to write, `--decrypt` (with `--apply`) to reverse.
- **`src/routes/publish.js`:** `requirePlanFeature('compose')` added on `POST /publish` and `POST /schedule`, so only active subscriptions with Compose can publish or schedule.

### Admin panel (15 December)

- **Models (new):** `src/models/PlatformSetting.js` (platform-wide settings by key, values encrypted at rest) and `src/models/AuditLog.js` (who, when, which key; never the values).
- **`src/lib/platformSettings.js`, `src/lib/bankSettings.js`, `src/lib/auditLog.js` (new):** read and write settings, load bank details (`loadBankDetails()`, 30 second cache), write audit entries.
- **`src/routes/adminSettings.js` (new):** `GET/PUT /api/admin/settings/bank-details` and `GET /api/admin/audit-log`, admin only.
- **Bank details moved to the database** (`PlatformSetting` key `billing.bankDetails`). `BANK_DETAILS_JSON` is now only a **legacy seed fallback**, used while no database record exists. `src/lib/plans.js` and `src/routes/billing.js` read from the database first.
- **`scripts/seed-bank-details.js` (new):** copies `BANK_DETAILS_JSON` into the database once. Dry run by default, `--apply` to write.
- **Web:** `/admin/users` (`web.publisher.com/src/pages/AdminUsersPage.jsx`) now has tabs **Payments, Bank details, Subscriptions, Users, Audit log**, built from `web.publisher.com/src/components/admin/*` and `web.publisher.com/src/lib/adminApi.js`. `BillingPage.jsx` reads bank details from the API.

### Connect layer (15 December)

- **`src/connectors/` (new):** `index.js` (registry keyed by channel id, and the **one adapter contract**: `capabilities()`, `connect(ctx)` returning `{ authUrl }`, `handleCallback()`, `status(ctx)`, `publish(ctx, post)`, `disconnect(ctx)`), `zernio.js` and `zernioClient.js` (Zernio adapter for TikTok and X), `native.js` (wraps the existing LinkedIn, Reddit and Gmail OAuth), `store.js`, `errors.js`.
- **Models (new):** `ChannelConnection` (one connected account per workspace and channel; we store **ids only** for Zernio), `ConnectorProfile` (workspace to Zernio profile map, `externalId` is our workspace id), `WebhookEvent` (processed webhook ids, replay guard, 14-day TTL).
- **`src/routes/connect.js` (new):** `GET /api/connect/channels` (`?refresh=1` re-syncs from Zernio), `POST /api/connect/:provider/start` returning `{ authUrl }` (needs an active plan and checks the per-plan account limit), `DELETE /api/connect/:provider` (`?accountId=` optional).
- **Webhook:** public `POST /api/webhooks/zernio` in `src/server.js`, mounted with `express.raw()` **before** `express.json()` and Clerk, so the signature is checked on the raw body. Events are de-duplicated by event id. `account.connected` and `account.disconnected` are applied today.
- **Account limits:** `ZERNIO_ACCOUNT_LIMITS` in `src/lib/plans.js`: starter 3, growth 8, pro 20. **Owner TODO: confirm these numbers.**
- **Publishing:** `src/lib/publishers/index.js` sends TikTok and X posts through the Zernio adapter. Instagram, Facebook, Threads and Pinterest stay on the legacy paste-token publishers (`ENABLE_OPTIONAL_CHANNELS = false`).
- **Web:** new `/connect` page (`web.publisher.com/src/pages/ConnectPage.jsx`, `web.publisher.com/src/lib/connectApi.js`) with status, Connect and Disconnect, and toasts for `?connected=` and `?error=` on return. The first version had cards for TikTok, X, LinkedIn, Reddit and Gmail only; it now lists all 12 integrations (section 26). The Connect nav entry is in `App.jsx`, `TopBar.jsx`, `BottomNav.jsx`, `navIcons.jsx` and `constants.js`, and it **replaced** the old Integrations entry.

### Connect unification (15 December, later)

- **`src/connectors/catalog.js` (new):** integration catalog with groups, methods, help copy and status rules for every integration that is not an adapter. `listChannels()` in `src/connectors/index.js` now returns adapter channels first, then catalog entries. Full description in section 26.
- **Web (new):** `web.publisher.com/src/components/connect/*` (`ConnectSummary.jsx`, `IntegrationCard.jsx`, `HowItWorks.jsx`, `CredentialForm.jsx`, `connectUi.jsx`) and the shared `web.publisher.com/src/components/integrations/CredentialFields.jsx` (now used by both Connect and API Config).
- **Web (changed):** `ApiConfigPage.jsx` retitled "API Config" with an "Advanced" subtitle and a banner pointing to Connect. In-app links in `OverviewPage.jsx`, `EmailPage.jsx`, `GuidePage.jsx` and `PlatformPulse.jsx` now go to `/connect`.
- **Test (new):** `test/connectCatalog.test.js` (no secret value in the payload, workspace isolation).

### Tests and docs

- **Tests (`test/`):** token vault, OAuth state, provider OAuth, config store, publish plan gate, bank details, platform settings, admin settings, connect routes, connect catalog, Zernio connector. **106 passing** with `node --test` in `api.publisher.com` (re-run 15 December 2026, counts per file in section 31). The Zernio client is **mocked** in tests. One real Zernio call has been made by hand (section 28).
- **Local run verified this session:** stored tokens are encrypted at rest, OAuth state is signed, the plan gate returns 403 without an active plan, and the connect routes respond.
- **Docs:** `docs/PLATFORM.md` covers admin settings (section 6), web routes including `/connect` and `/api-config` (7), API routes (8), connectors and the integration catalog (9), env variables (10), models (11) and security (16). `api.publisher.com/.env.example` and `web.publisher.com/.env.example` were updated but `api.publisher.com/.env.example` still lists legacy per-customer variables (section 22).

---

## 20. Deploy checklist (at deploy time, not now)

None of these steps run now. Run them only when the owner decides to deploy.

1. **Set env variables** in Vercel for both **Production and Preview** before deploying (names only, values never in this file):
   - `ENCRYPTION_KEY`. Save a backup copy in a password manager first. Losing it makes every encrypted token and the encrypted bank details unreadable.
   - `OAUTH_STATE_SECRET`.
   - `ZERNIO_API_KEY` and `ZERNIO_WEBHOOK_SECRET` (when Connect should go live).
   - `BANK_DETAILS_JSON` only if the database has no bank details yet (it is a one-time seed source).
2. **Activate pending receipts first.** The plan gate blocks publishing, scheduling and connecting for any subscription that is not active, so approve waiting bank-transfer receipts before the deploy.
3. **Deploy.**
4. **Migrate tokens:** run `scripts/encrypt-existing-tokens.js` as a dry run, read the counts, then run it with `--apply`. Run the dry run again and confirm **plaintext 0**.
5. **Seed bank details:** run `scripts/seed-bank-details.js` as a dry run, then with `--apply`. Check the Bank details tab at `/admin/users`. After that, `BANK_DETAILS_JSON` can be removed from Vercel.
6. **Test:** check an existing connection still publishes, complete one fresh LinkedIn connect, and open `/connect`.
7. **Rollback, if needed:** promote the previous Vercel deployment, then run `scripts/encrypt-existing-tokens.js --decrypt --apply` so the old code can read the tokens again. The old code reads bank details from `BANK_DETAILS_JSON`, so keep it set until the new code is confirmed.

---

## 21. Known gaps

- **OAuth state is not bound to the browser.** It is signed and tied to provider and workspace, but not to the user's browser. Needs a nonce cookie checked on callback (task k).
- **No upgrade dialog on PLAN_REQUIRED.** The web client does not open the "Upgrade to unlock" dialog when publish, schedule or connect returns a `PLAN_REQUIRED` 403 (task h).
- **Admin email in two places.** Hardcoded in `web.publisher.com/src/lib/admin.js`, `ADMIN_EMAIL` on the server. They can drift apart.
- **`configStore.js` is over 400 lines** (685). Split it in a later task (task i).
- **Bank account numbers remain in git history.** They were in code before this work. Public on purpose, so no history rewrite is planned. They are no longer in code or the web bundle.
- **No key rotation** for `ENCRYPTION_KEY` yet. The `enc:v1` prefix leaves room for a v2 key.
- **In-flight connects at deploy:** a Reddit or Gmail connect started before the deploy fails once, because its old in-memory state is gone. The user just retries.
- **Real Zernio calls are mostly untested.** Tests use a mocked client. Only one real call (`POST /api/connect/x/start`) has been made; consent, publishing, disconnect and webhooks are untested (section 28).
- **Native OAuth still returns to `/api-config`.** LinkedIn, Reddit and Gmail callbacks in `src/routes/auth.js` redirect to `/api-config`, not `/connect`, so the old page cannot be retired yet (section 29).
- **Zernio's X consent screen asks broad scopes** (including DMs, likes and follows), because it is Zernio's own X app. Customers will see this.
- **`ZERNIO_WEBHOOK_SECRET` is empty locally**, so `POST /api/webhooks/zernio` returns 503 in dev. Fine until a tunnel is set up.
- **Native app readiness in the dev workspace:** the live payload shows `appReady` true for LinkedIn and false for Reddit and Gmail. Reddit needs id, secret and subreddit in the workspace config; Gmail needs a client id in the workspace config. Checked from the payload only, not investigated further.
- **Other large files:** besides `configStore.js`, these touched files are over 400 lines (pre-existing size): `ApiConfigPage.jsx` 1,338, `EmailPage.jsx` 3,388, `OverviewPage.jsx` 551, `BillingPage.jsx` 519.
- **Account limit on the hosted screen:** the limit is checked when a connect starts, not when the customer picks extra accounts on Zernio's hosted screen (task d).
- **Post status webhooks:** `post.published` and `post.failed` are received but not applied to `ScheduledPost` yet (task e).
- **Payment approvals are not in the audit log.** Only settings changes are logged (task j).
- **Pricing margins ignore Zernio cost.** Section 10's margin check does not subtract the per-account Zernio fee (task m).
- **Legacy per-customer env fallbacks** still exist in code and in `.env.example` (section 22, tasks a and g).

---

## 22. Env var model for SaaS

Rule: **env variables hold platform-level values only.** Every per-customer credential lives in MongoDB, per workspace, encrypted at rest (`ApiConfig`, `ChannelConnection`, `PlatformSetting`), or with Zernio, where we store ids only. **Per-customer values must never be env variables.**

Platform-level (names only, never write values in this file or the repo):

| Area | Variables |
|---|---|
| Database | `DATABASE` |
| Auth | `CLERK_*` (`CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`) |
| Encryption and OAuth state | `ENCRYPTION_KEY`, `OAUTH_STATE_SECRET` |
| Cron | `CRON_SECRET` |
| Our own OAuth apps | LinkedIn, Reddit and Gmail client ids and secrets (`LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, plus their redirect URIs) |
| Unified posting | `ZERNIO_API_KEY`, `ZERNIO_WEBHOOK_SECRET` |
| Media and receipts | Cloudinary (`CLOUDINARY_*`) |
| System mail | SMTP (`SMTP_*`, `FROM_EMAIL`) |
| Server basics | `PORT`, `NODE_ENV`, `API_PUBLIC_URL`, `WEB_URL`, `ADMIN_EMAIL` and similar, see `docs/PLATFORM.md` section 10 |

Legacy single-tenant leftovers: per-customer env fallbacks such as `META_PAGE_TOKEN`, `META_ACCESS_TOKEN`, `LINKEDIN_TOKEN`, `LINKEDIN_ACCESS_TOKEN`, `REDDIT_REFRESH_TOKEN`, `PINTEREST_*`, `THREADS_*`, `GMAIL_ACCESS_TOKEN`, `GMAIL_REFRESH_TOKEN` and the `VITE_*` secret prefills in the web app. They let one server-wide account act as every customer's default, which is wrong for SaaS. **Remove them from code once Connect replaces them** (tasks f and g).

`BANK_DETAILS_JSON` is platform-level but now only a one-time seed source for the database (section 19).

**Open task:** `api.publisher.com/.env.example` still lists the legacy per-customer variables. Trim it to platform-level values and move the rest under a clearly marked legacy block (task a).

State of `api.publisher.com/.env.example` checked on 15 December 2026 (names only):
- **No legacy block yet.** Per-customer values still sit in their provider sections marked OPTIONAL: `META_ACCESS_TOKEN`, `META_PAGE_TOKEN`, `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_TOKEN`, `LinkedIn_Token`, `LINKEDIN_ORG_URN`, `REDDIT_REFRESH_TOKEN`, `REDDIT_SUBREDDIT`, `PINTEREST_ACCESS_TOKEN`, `PINTEREST_BOARD_ID`, `THREADS_ACCESS_TOKEN`, `THREADS_USER_ID`, `QUORA_PROFILE_URL`, `QUORA_DEFAULT_TOPIC`, `GMAIL_ACCESS_TOKEN`, `GMAIL_REFRESH_TOKEN`, `GMAIL_FROM_EMAIL`, `GOOGLE_CALENDAR_BOOKING_URL`. The `META_BUSINESS_ID`, `META_CATALOG_ID`, `META_CATALOG_TOKEN` and `META_WABA_ID` lines are for one-off catalog scripts only.
- The header line still says per-workspace credentials "win over/fall back to these", which describes the single-tenant fallback.
- The `DATABASE` comment does not mention the non-SRV format needed locally (section 27).
- The Zernio section title says "TikTok, X" only.
- `web.publisher.com/.env.example` already has a "DEPRECATED legacy prefills" block for the `VITE_*` secrets, marked "leave empty".

The local `api.publisher.com/.env` (git-ignored) has generated `ENCRYPTION_KEY`, `OAUTH_STATE_SECRET` and `BANK_DETAILS_JSON` values for **development only**, plus `ZERNIO_API_KEY` (section 28). `ZERNIO_WEBHOOK_SECRET` and `CLERK_SECRET_KEY` are empty. `DATABASE` points to the Atlas dev cluster (section 27). The old `MONGODB_URI` and `DB_NAME` lines are not read by any code (the database name comes from the `DATABASE` path). Production needs its own values, set in Vercel at deploy time.

---

## 23. Zernio setup steps for the owner

No key values go in this file, the repo, or chat.

1. **Sign up** at Zernio. **Done** by the owner.
2. **Create an API key** in the Zernio dashboard, in the API keys section. **Done** (rotated once, section 28).
3. **Put it in `api.publisher.com/.env`** as `ZERNIO_API_KEY`. **Done** locally. Later, set the same name in Vercel (at deploy time).
4. **Optional webhook:** in Zernio, add a webhook for `account.connected` and `account.disconnected`, pointing to a public tunnel to `/api/webhooks/zernio` on the local API. Use a signing secret and put the same value in `ZERNIO_WEBHOOK_SECRET`. Without a webhook, `GET /api/connect/channels?refresh=1` (the Connect page refresh) still syncs accounts. Without `ZERNIO_WEBHOOK_SECRET` the webhook returns 503. **Not done** (no tunnel yet, secret empty).
5. **Restart the API** so it reads the new env values. **Done** (the real X start call worked).

Manual test, in order (status on 15 December 2026: step 1 done through the dev database, step 2 confirmed in the live payload, step 3 started (authorize URL returned, consent not completed), steps 4 to 10 not done):

1. Sign in with a workspace on an **active Starter plan**, or as admin.
2. Open `/connect`. TikTok and X should show as available (they show "Not available yet" when `ZERNIO_API_KEY` is unset).
3. **Connect X** through the Zernio hosted screen.
4. On return, check the **toast** and that the **X card** shows connected.
5. In MongoDB, check collections **`connectorprofiles`** and **`channelconnections`**: they must hold **ids only**, no tokens.
6. **Schedule a post** with `platforms: ['x']` and check it publishes.
7. **Disconnect** X and check the card and the `channelconnections` record update.
8. **Limit check:** on Starter, connect up to **3 accounts**, then confirm the fourth connect is refused.
9. **Isolation:** sign in as a **second user** and confirm none of the first user's accounts appear.
10. **Webhook:** replay a received event and confirm it returns **duplicate**; send a **tampered body** and confirm it returns **401**.

Still open before launch:

- **Real Zernio calls are mostly untested.** The tests use a mocked client. Only the X start call has run for real (section 28), so the rest of this manual test is still the first real run.
- **Questions to get answered in writing** (section 5): TikTok audit status for third-party tenants, resale terms, rate limits, X fee rebilling.
- **Zernio pricing figures are unverified.** The numbers in sections 5 and 9 came from public pages and rival marketing, and the cost examples are estimates.

---

## 24. Open tasks, in order

Do these one at a time, verify each, and keep changes surgical.

Done on 15 December 2026 (uncommitted):
- **Connect unification:** all 12 integrations on `/connect`, Integrations removed from the nav, in-app links moved to Connect (section 26).
- **Dev database fix:** separate Atlas dev cluster, non-SRV connection string, no more SRV timeouts or 503s (section 27).
- **Zernio key:** created, rotated once, set in `api.publisher.com/.env`, first real call succeeded (section 28).

Next, in this order: **p, q, r, s, t**, then a, then the rest by letter unless the owner reprioritises.

- **p.** **Finish the real Zernio X test:** complete the X consent, check the card and `channelconnections`, schedule a post, disconnect (section 23 steps 3 to 7, section 28).
- **q.** **Check the Connect page in a browser** (all 12 cards, groups, help panels, inline forms, toasts). Never done yet (section 31).
- **r.** **Meta one-click decision** (owner): option a or b for Facebook, Instagram, Threads and Pinterest (section 29). If option a, this becomes task f.
- **s.** **Plan account limits decision** (owner): what "Plan accounts 20 of 20" should mean and the final per-plan numbers (section 29).
- **t.** **Webhook test:** set up a public tunnel, a Zernio webhook and `ZERNIO_WEBHOOK_SECRET`, then run section 23 step 10.
- **u.** **Retire the old API Config page:** change the LinkedIn, Reddit and Gmail callbacks in `src/routes/auth.js` to land on `/connect`, move the remaining advanced settings, then remove `/api-config` (section 29). Owner decision on timing.
- **v.** **AI Studio tab:** does not exist in code yet (section 29). Plan: trends, ideas, captions, images with adjustable photo filters, video, credits, approval step, plus **Catalog** and **Usage** tabs.
- **a.** Trim `api.publisher.com/.env.example` to platform-level variables and move the rest under a clearly marked legacy block. What is still stale is listed in section 22.
- **b.** Composer offers **TikTok and X** as targets.
- **c.** **TikTok privacy level and consent UI** in the composer (TikTok requires the creator to pick privacy and confirm consent).
- **d.** **Enforce the account limit** when extra accounts are picked on Zernio's hosted screen, not only at connect start.
- **e.** Apply **`post.published` and `post.failed`** webhooks to post status.
- **f.** Enable **Instagram, Facebook, Threads and Pinterest via Zernio** and change `src/routes/publish.js` to use the adapter, then retire pasted tokens.
- **g.** Remove the **legacy `VITE_*` secret readers** in the web app (and the per-customer env fallbacks in the API, section 22).
- **h.** Handle the **`PLAN_REQUIRED` 403** in the web client so it opens the "Upgrade to unlock" dialog.
- **i.** **Split `configStore.js`** (685 lines) into files of about 400 lines or fewer.
- **j.** Log **payment approvals and rejections** in the audit log.
- **k.** Add a **nonce cookie** for OAuth state, checked on callback.
- **l.** **Update the public plan page** for the admin panel and the unified Connect page. Read the live artifact first, then `edit_version` with the latest `base_version`, `shared_live: "public"` and `artifact_title: "Publisher Suite expansion plan"`. Edits go live to anyone with the link at once.
- **m.** **Zernio per-account cost vs plan prices:** subtract the Zernio per-account cost in section 10 and on the page (estimates). Example (my estimate, from the tier prices in section 5): a Starter customer ($19.99) using all 3 accounts costs $18 a month at the $6 tier, $9 at the $3 tier, $3 at the $1 tier. A Pro customer ($49.99) using all 20 accounts costs $60 at the $3 tier and $20 at the $1 tier, so Pro at 20 accounts can lose money until volume is high. Settle together with task s.
- **n.** **Store adapters:** Whop, Etsy, Gumroad and eBay live (section 35). Next polish: Whop variants/price, Connect entries for store keys, launch-posts into AI Studio, real-key smoke tests.
- **o.** **AI studio** (section 7, task v).

At deploy time, not now (section 20):

- Set Vercel env variables `ENCRYPTION_KEY` and `OAUTH_STATE_SECRET` (plus `ZERNIO_*` when Connect goes live).
- Back up `ENCRYPTION_KEY` in a password manager.
- Activate pending receipts.
- Deploy.
- Run `scripts/encrypt-existing-tokens.js` and `scripts/seed-bank-details.js`, each as a dry run first, then with `--apply`.

Ground rules:

- **Nothing is committed.** Do not commit until the owner says so.
- The local `.env` (git-ignored) already has generated `ENCRYPTION_KEY`, `OAUTH_STATE_SECRET` and `BANK_DETAILS_JSON` for **development only**, plus `ZERNIO_API_KEY` and the dev `DATABASE`.
- Run `node --test` in `api.publisher.com` after each task. The baseline is **106 passing**.
- After web changes, run a production build to a temp folder: `npx vite build --outDir <tmp>` in `web.publisher.com`.

---

## 25. Browser tool note

- Several Chrome browsers connect to the Claude in Chrome extension at once, and **device ids change between sessions**. List connected browsers each session and confirm with the owner which one to use.
- In the 15 December session, the extension's **Connect prompt did not reach the owner's browser** after repeated tries.
- The **Zernio dashboard session was open in a different Chrome** than the one selected, so the assistant could not see it. The owner will finish the Zernio setup through the Chrome extension themselves.
- The assistant must **never type passwords** or paste key values. The owner signs in and copies keys into `.env` by hand.
- Later on 15 December: **no browser was selected** for the extension, the extension's Connect prompt **never arrived**, and the owner's Zernio-signed-in Chrome is **not connected** to the extension. So the Connect page has **not** been checked in a browser yet (task q).

---

## 26. Unified Connect page

Route `/connect` (`web.publisher.com/src/pages/ConnectPage.jsx`) is now the one place for every integration. Verified against the code and a live `GET /api/connect/channels` call on 15 December 2026.

**The 12 integrations, by group and method:**

| Group | Integration (id) | Method | Source today |
|---|---|---|---|
| Social | TikTok (`tiktok`) | oneclick | Zernio adapter |
| Social | X (`x`) | oneclick | Zernio adapter |
| Social | LinkedIn (`linkedin`) | oneclick | Native OAuth adapter |
| Social | Reddit (`reddit`) | oneclick | Native OAuth adapter, needs a saved subreddit first (`configSection: 'reddit'`) |
| Social | Facebook (`facebook`) | token | Catalog entry, paste-token form (`configSection: 'meta'`) |
| Social | Instagram (`instagram`) | token | Catalog entry, paste-token form (`configSection: 'meta'`, shared with Facebook) |
| Social | Threads (`threads`) | token | Catalog entry, paste-token form |
| Social | Pinterest (`pinterest`) | token | Catalog entry, paste-token form |
| Email and Google | Gmail (`gmail`) | oneclick | Native OAuth adapter |
| Email and Google | Google Calendar and Sheets (`google`) | oneclick | Catalog entry, `connectVia: 'gmail'` (same Google consent) |
| Guided | Quora (`quora`) | guided | Catalog entry, profile URL form, answers pasted by hand |
| Guided | LinkedIn contact export (`linkedin-export`) | guided | Catalog entry, browser extension steps, status `not_applicable` |

Methods: **oneclick** (hosted or OAuth sign-in), **token** (paste in an inline form, then Test connection), **guided** (step-by-step help).

**`GET /api/connect/channels` payload:** top level `ok`, `plan`, `limit`, `used`, `channels`. Each channel has the existing fields `id`, `label`, `description`, `via` (`zernio`, `native`, `config` or `guide`), `feature`, `available`, `countsTowardLimit`, `status`, `accounts`, plus the new fields:
- `group`: `Social`, `Email and Google` or `Guided`.
- `method`: `oneclick`, `token` or `guided`.
- `help`: `{ needs, steps, unlocks, docUrl?, docLabel?, note? }` plain help copy.
- `appReady`: native OAuth only, true when the app id (Reddit: id, secret and subreddit) is available.
- `configSection`: which `ApiConfig` section the inline form saves (`meta`, `threads`, `pinterest`, `quora`, `reddit`).
- `connectVia`: Google connects through `gmail`.

Catalog statuses add `incomplete` (some values saved) and `not_applicable` (guide only). Statuses come from flags only; no secret value leaves the API.

**Code:**
- **API:** `api.publisher.com/src/connectors/catalog.js` (groups, help copy, `adapterMeta()`, `nativeAppReady()`, `configChannels()`), used by `listChannels()` in `src/connectors/index.js`. Adapter channels first, then catalog entries for ids no adapter lists.
- **Web:** `web.publisher.com/src/components/connect/`: `ConnectSummary.jsx` (summary strip: connected x of y, needs attention, plan account limit used), `IntegrationCard.jsx` (card with status chip, one primary action, help toggle, inline form), `HowItWorks.jsx` (what you need, steps, what it unlocks, doc link), `CredentialForm.jsx` (inline save and Test connection for one `ApiConfig` section, reusing `PUT /api/config/:section` and `POST /api/connections/:section/test`), `connectUi.jsx` (focus ring, group order and copy, status chips, icons).
- **Shared:** `web.publisher.com/src/components/integrations/CredentialFields.jsx` (`Field`, `SecretField`), used by Connect and API Config. Stored secrets show only as placeholders.

**Navigation and links:**
- **Integrations is removed from the nav.** `constants.js` `NAV_ITEMS` and `NAV_GROUPS` now have Connect ("All integrations") where Integrations was.
- **`/api-config` is kept for advanced use only** (own app keys, webhooks, scheduling defaults). It is titled "API Config" with a banner pointing to Connect. Connect cards link to it when a native app needs keys.
- **In-app links now go to Connect** (Overview, Mail Box, Setup Guide, Platform Pulse).
- **`ENABLE_OPTIONAL_CHANNELS` is still `false`** in `src/connectors/index.js`, so Facebook, Instagram, Threads and Pinterest are paste-token catalog entries, not Zernio adapters.
- **LinkedIn, Reddit and Gmail OAuth still return to `/api-config`** (`src/routes/auth.js`), not to `/connect`.

---

## 27. Dev environment

**Local servers:**
- API on port 3001: `cd api.publisher.com && node src/server.js`.
- Web on port 5173: `cd web.publisher.com && npx vite --host 127.0.0.1`.
- **Correction:** Vite does **not** proxy `/api`. `vite.config.js` has no proxy. The web app calls the API directly at `http://localhost:3001/api` (`VITE_API_BASE_URL` in `.env.development` and `.env.local`, with the same dev default in `src/lib/apiBaseUrl.js`).

**Auth in dev:**
- `CLERK_SECRET_KEY` is empty in `api.publisher.com/.env`, so **Clerk is off on the API**. Every request falls back to the single-tenant default workspace id **`joseph-morgan`** (`src/middleware/workspace.js`), unless an `X-Workspace-Id` header or `workspaceId` query is sent.
- The web `.env.local` still has a Clerk publishable key and `VITE_DEV_BYPASS_AUTH` false, so the web may still show Clerk sign-in. Not checked in a browser.
- The dev workspace has an **active Starter plan**, set directly in the dev database (`subscriptions`: workspace `joseph-morgan`, plan `starter`, status `active`; verified 15 December 2026).
- **Admin routes return 403 in dev without Clerk** (`src/middleware/admin.js`), unless the `X-Admin-Email` header matches `ADMIN_EMAIL` (the web app only sends it for a signed-in admin).

**Database:**
- `DATABASE` now points to a **separate MongoDB Atlas dev cluster**, database name **`Publisher-Dashboard`**, **not production**. It was empty at the start and now holds the app's collections (20 on 15 December 2026).
- The connection string must use the **standard non-SRV format**: `mongodb://host1,host2,host3/Publisher-Dashboard?ssl=true&authSource=admin&replicaSet=...` (plus `retryWrites` and `w`). Reason: the `mongodb+srv://` SRV DNS lookup (`querySrv ETIMEOUT`) kept timing out on this machine and caused **35 to 44 second stalls and 503s**. With the non-SRV string the connection takes about 1 second.
- **How the hosts and replica set were found:** SRV and TXT DNS lookups for the cluster host against public DNS (8.8.8.8 or 1.1.1.1). The SRV record gives the three shard hosts and port; the TXT record gives `authSource` and `replicaSet`.
- **Atlas network access** (IP allowlist) must permit this machine's IP, or the connection fails.
- The old `MONGODB_URI` line in `.env` (an SRV string) is **unused**; no code reads it. `DB_NAME` is unused too.
- The previous **local Mongo option** is still available: point `DATABASE` at a local `mongodb://` instance if Atlas is unreachable.
- Never write the connection string with credentials into this file, the repo or chat.

---

## 28. Zernio status (15 December 2026)

- The owner **signed up** at Zernio.
- An **API key was created and rotated once.** The first key was accidentally pasted into `api.publisher.com/.env.example` and printed in a tool result, then moved to `.env` and rotated. **Lesson:** keys go only in `.env`, and checks must use masked output (names, lengths or `<set>`, never values).
- `ZERNIO_API_KEY` is now in `api.publisher.com/.env`. The `.env.example` line is empty again.
- **First real call succeeded:** `POST /api/connect/x/start` returned an X authorize URL.
- A **Zernio profile exists for the dev workspace** (`connectorprofiles`: provider `zernio`, workspace `joseph-morgan`; verified). `channelconnections` is still empty, so no account is connected yet.
- Zernio's **own X app asks broad scopes** (including DMs, likes and follows). Customers will see these on the X consent screen.
- Zernio's default **"Default Key"** also exists in the Zernio dashboard (reported by the owner, not checked by the assistant).
- **Not yet tested:** completing the X consent, scheduling a post, disconnect, and the webhook (needs a public tunnel and `ZERNIO_WEBHOOK_SECRET`).

---

## 29. Owner's pending requests and open questions

Recorded as asked. Items marked **undecided** need the owner's answer.

1. **AI Studio tab:** the owner expects it, but it **does not exist in code yet**. Planned scope: trends, ideas, captions, images with adjustable photo filters, video, credits, approval step, plus **Catalog** and **Usage** tabs (sections 7 and 10, task v).
2. **"Plan accounts 20 of 20":** unclear what the owner saw or wants. The dev workspace is on Starter (limit 3); Pro's limit is 20. Options: switch the dev workspace to Pro, raise the limits, or something else. **Undecided.**
3. **Facebook, Instagram, Threads (and Pinterest) in one click via Meta.** **Undecided.**
   - **Option a (recommended first):** enable the Zernio versions by turning `ENABLE_OPTIONAL_CHANNELS` on and moving their publishing in `src/routes/publish.js` to Zernio (task f).
   - **Option b:** our own Meta OAuth with our own Meta app and Meta app review.
4. **Fully retire the old API Config page.** Needs the LinkedIn, Reddit and Gmail callbacks to land on `/connect` first (task u). Timing **undecided.**
5. **How to ask:** the owner dislikes being asked repeated questions, but wants questions asked when something is genuinely uncertain.

---

## 30. Working rules and preferences

- **Do not commit** until the owner says so.
- **No em dashes** (or en dashes) in any written content.
- **AI images must get adjustable photo filters** (highlights, sharpness, brightness and similar).
- **Never enter passwords.** The owner signs in.
- **Never print secrets.** Check env files with masked output only. Keys go only in `api.publisher.com/.env`.
- **Keep files under about 400 lines.** `configStore.js` is 685 lines and flagged (task i). Other large files are listed in section 21.
- **Dispatch sub-agents** per the routing table in the project `CLAUDE.md`.
- The project `CLAUDE.md` was **changed outside this work** (a master instruction block was added at the top). Take it as current.
- The untracked **`.reticle/`** folder is tool state and **safe to delete**.
- A Claude usage limit once **interrupted an agent mid-task**. Resume such an agent with `SendMessage` instead of starting over.

---

## 31. Test and verification state

Checked on 15 December 2026:

- **API tests:** **106 passing**, 0 failing, with `node --test` in `api.publisher.com`. Per file: adminSettings 10, bankDetails 7, configStore 7, connectCatalog 4, connectRoutes 8, oauthState 10, platformSettings 12, providerOAuth 10, publishPlanGate 10, tokenVault 12, zernioConnector 15.
- **Production web build passes:** `npx vite build --outDir <tmp>` in `web.publisher.com` (build to a temp folder so `dist` is untouched).
- **Live payload secret scan:** `GET /api/connect/channels` on the local API returned all 12 integrations and **0 secret-like strings**.
- **Connect page NOT checked in a browser** (section 25, task q).
- **Mocked vs real:**
  - Mocked: the Zernio client in all tests, and an in-memory connector store (`test/_memoryConnectorStore.js`).
  - Real: the dev Atlas database, the local API and web servers, the live channels payload, and one Zernio call (`POST /api/connect/x/start`).
  - Not run: X consent, Zernio publishing, disconnect, webhooks, native OAuth round trips after the Connect change.

---

## 32. Marketplace page

First slice is **built in code** (uncommitted). See section 35. `Design/` still has no Marketplace screen.

- **Purpose (from section 4):** one product record, synced to Whop, Etsy, Gumroad and eBay, with drift detection. A newly synced product should later get draft launch posts in the approval inbox ("closed loop", section 8). That closed loop is **not** built yet.
- **Launch order (section 15):** Whop first (done as first adapter), then Etsy, then Gumroad, then eBay.
- **Back end today:** Product and StoreListing models, store adapter contract under `src/stores/`, Whop adapter (real HTTP, mocked in tests), Etsy/Gumroad/eBay stubs, `/api/marketplace/*` routes. Credentials for Whop can be saved on the Marketplace page (encrypted in ChannelConnection via `store`).
- **Needs from the owner:** a design screen (`Design/page-marketplace.png`), whether plan limits should differ by store, and "make launch posts" into AI Studio.
- **Approvals to start in parallel (section 5):** Etsy personal app then Commercial Access, eBay developer keyset.

---

## 33. Design reference screens (`Design/`, renamed 15 December 2026)

The owner's mockups. Dark navy sidebar, purple accent, "Platform Admin" group at the bottom of the sidebar.

| Page | File |
|---|---|
| Overview | `page-overview.png` |
| Compose | `page-compose.png` |
| AI Studio | `page-ai-studio.png` |
| Mail | `page-mail-v1-inbox-report.png`, `page-mail-v2-inbox-reply.png`, `page-mail-v3-sent-campaigns.png` |
| Sales | `page-sales-v1.png`, `page-sales-v2-funnel.png` |
| Bulk Upload | `page-bulk-upload-v1-csv.png`, `page-bulk-upload-v2-platforms.png` |
| Drafts | `page-drafts.png` |
| Scheduled | `page-scheduled-v1-week-calendar.png`, `page-scheduled-v2-queue-list.png` |
| Calendar | `page-calendar.png` |
| Connect | `page-connect.png` |
| Billing | `page-billing.png` |
| Setup Guide | `page-setup-guide.png` |
| Admin | `admin-01-control-panel.png`, `admin-02-audit-log.png`, `admin-03-users.png`, `admin-04-subscriptions.png`, `admin-05-payments.png` |

- **No screen yet:** Marketplace, Usage, public Pricing, and the admin pages Bank Details, Module Management, Plans & Pricing, AI & Credits, Integrations, Roles & Permissions, System Settings, Maintenance, Reports.
- **Pick one version:** Mail (3), Sales (2), Bulk Upload (2) and Scheduled (2) each have competing designs. The owner must choose.
- **Mismatches with the app:** the designs show Starter $9, Pro $19, Business $49 (the app has Starter $19.99, Growth $39.99, Pro $49.99). The design admin nav lists Billing & Payments, Users, Subscriptions, Bank Details, Audit Log as separate pages (the app has one `/admin/users` page with tabs). The design shows connected accounts as "12 / 20" on Pro.
- **Design work is not started.** The web app has not been restyled to these screens.

---

## 34. AI Studio and Usage build (15 December 2026, uncommitted)

- **Back end:** `src/ai/gateway.js` (Claude over fetch), `ai/ideas.js`, `ai/ideaStore.js`, `lib/credits.js`, `lib/creditStore.js`, `lib/postCreate.js`, `routes/ai.js`, models `CreditAccount`, `CreditLedger`, `AiIdea`. Credit allowances per plan are in `lib/plans.js`.
- **Routes:** GET `/api/ai/credits`, POST and GET `/api/ai/ideas`, PATCH `/api/ai/ideas/:id`, POST `/api/ai/ideas/:id/approve` (accepts `timezone`), POST `/api/ai/ideas/:id/reject`, GET `/api/ai/usage`.
- **Errors:** `AI_NOT_CONFIGURED` 503, `CREDITS_EXHAUSTED` 402, `PLAN_REQUIRED` 403, `VALIDATION` 400. One generate call costs 2 credits whatever the idea count. A failed call is refunded.
- **Ledger:** reserve, settle, refund, append-only. 200 parallel reserves against Atlas gave exactly 125 successes and no overdraft.
- **Web:** `pages/AiStudioPage.jsx` (`/ai-studio`), `pages/UsagePage.jsx` (`/usage`), `components/ai/*`, `components/usage/*`, `lib/aiApi.js`. The images section is a placeholder (`generateImage` throws `NOT_IMPLEMENTED`).
- **To test real generation:** the owner adds `ANTHROPIC_API_KEY` to `api.publisher.com/.env`. Without it, generate returns `AI_NOT_CONFIGURED` and charges nothing.
- **Not built:** AI images with adjustable photo filters (OpenAI), trends, video.
- **Unverified:** the gateway sends `anthropic-version: 2023-06-01`. An agent said a newer version exists. Check the Anthropic docs before deploy. A refusal fallback beta header on Sonnet calls is one constant to remove if unwanted.
- **Tests:** **151 passing**, 0 failing (this replaces the 106 in section 31). New files: `credits`, `aiGateway`, `aiRoutes`. Not viewed in a browser.
- **Admin panel and local dev:** the panel is at `/admin/users`. With Clerk off locally the API returns 403 on admin routes and the nav hides the item (web check is by email in `lib/admin.js`). Options: add the dev Clerk secret key, or a dev-only admin flag (undecided).

---

## 35. Marketplace catalog slice (15 December 2026, uncommitted)

Continues task n from section 24. Prior Claude agent started models and store helpers, then hit a usage limit. Finished in a later session.

- **Models:** `Product`, `StoreListing`. `ChannelConnection.via` includes `store` for marketplace keys.
- **Stores:** `src/stores/` (`errors.js`, `catalogStore.js`, `products.js`, `credentialFields.js`, `storeHttp.js`, `whop.js`, `etsy.js`, `gumroad.js`, `ebay.js`, `index.js`). All four are live adapters (no stubs).
- **Routes:** `src/routes/marketplace.js` (compose plan gate): products CRUD, sync, stores list, drift, PUT/DELETE store credentials (per-store field schemas). Mounted in `routes.js`.
- **Web:** `/marketplace` (`MarketplacePage.jsx`), `components/marketplace/*`, `lib/marketplaceApi.js`. Nav under Create. Product list, create/edit, sync to any connected store, drift banner, Connect forms for all four stores.
- **Tests:** **166 passing**. Marketplace HTTP mocked for Whop, Etsy, Gumroad, eBay.
- **Mocked vs real:** store HTTP mocked in tests. Real Atlas for the running API. No real vendor keys tested yet.
- **Gaps:** Whop price/variants still thin; Etsy creates download drafts (taxonomy id required); eBay needs business policies + inventory location saved with credentials; no Connect catalog entries yet; no launch-posts into AI Studio; no design screen; delete product does not delete live store listings.
- **Verify:** `node --test` in `api.publisher.com`, `npx vite build --outDir /tmp/mkt-build` in `web.publisher.com`. Nothing committed.
