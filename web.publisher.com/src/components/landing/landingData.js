export const PLATFORMS = [
  { key: 'linkedin', label: 'LinkedIn', solid: '#0A66C2', blurb: 'Posts & articles' },
  { key: 'facebook', label: 'Facebook', solid: '#1877F2', blurb: 'Page feed' },
  { key: 'instagram', label: 'Instagram', solid: '#E1306C', blurb: 'Feed & Reels' },
  { key: 'youtube', label: 'YouTube', solid: '#FF0000', blurb: 'Videos & Shorts' },
  { key: 'reddit', label: 'Reddit', solid: '#FF4500', blurb: 'Subreddit posts' },
  { key: 'pinterest', label: 'Pinterest', solid: '#E60023', blurb: 'Image Pins' },
  { key: 'threads', label: 'Threads', solid: '#101010', blurb: 'Text posts' },
  { key: 'gmail', label: 'Gmail', solid: '#EA4335', blurb: 'Mail Box + CRM' },
]

export const FEATURES = [
  {
    icon: 'compose',
    title: 'Compose once, publish everywhere',
    body: 'Write a single post and push it to LinkedIn, Meta, YouTube, Reddit, Pinterest, and Threads with live previews per platform.',
    tag: 'Publish',
  },
  {
    icon: 'bolt',
    title: 'AI Studio that stays in your control',
    body: 'Generate channel drafts, video scripts, and product descriptions with credits. Review and approve before anything publishes.',
    tag: 'AI',
  },
  {
    icon: 'workspace',
    title: 'Marketplace catalog, many stores',
    body: 'One product record with SKU, stock, and package size. Sync to Shopify, WooCommerce, Etsy, eBay, Gumroad, and Whop.',
    tag: 'Commerce',
  },
  {
    icon: 'shield',
    title: 'Connect hub for every channel',
    body: 'OAuth social accounts and store credentials in one place. Plan gates keep publishing unlocked when billing is active.',
    tag: 'Connect',
  },
  {
    icon: 'email',
    title: 'Mail Box + Sales Tracker',
    body: 'Gmail campaigns with open and click tracking, then a Kanban CRM for setters and closers with forecasts from the same cards.',
    tag: 'Growth+',
  },
  {
    icon: 'bulk',
    title: 'Bulk schedule and calendar',
    body: 'Drop a month of captions and images, queue the batch, and manage drafts and scheduled posts from one calendar.',
    tag: 'Scale',
  },
]

export const PAINS = [
  {
    icon: 'repeat',
    title: 'Copy-paste chaos',
    body: 'Reformat the same post five times for five networks, every single time.',
  },
  {
    icon: 'clock',
    title: 'Missed prime time',
    body: 'Manually posting means you miss the windows that actually drive reach.',
  },
  {
    icon: 'scattered',
    title: 'Catalogs in five shops',
    body: 'Updating price, stock, and package size across Shopify, Etsy, and eBay by hand.',
  },
  {
    icon: 'inbox',
    title: 'Tools do not talk',
    body: 'Social, AI drafts, stores, and CRM live in separate products so nothing stays in sync.',
  },
]

export const STATS = [
  ['8+', 'social channels'],
  ['3', 'AI studio tools'],
  ['6', 'storefronts'],
  ['3', 'plans from $19.99'],
]

export const TESTIMONIALS = [
  {
    quote:
      'Cut our posting time from two hours to ten minutes across five networks. The per-platform previews mean nothing ships looking broken.',
    name: 'Marcus R.',
    role: 'Marketing Lead, B2B SaaS',
    avatar: 'MR',
    color: '#6d0808',
    source: 'trustpilot',
  },
  {
    quote:
      'AI Studio drafts go into Compose after we approve them. Video scripts and product listings finally live next to our social queue.',
    name: 'Sara P.',
    role: 'Agency Owner',
    avatar: 'SP',
    color: '#2D0000',
    source: 'google',
  },
  {
    quote:
      'Marketplace keeps SKU and package size in one place, then we push to Shopify and Woo without retyping inventory.',
    name: 'James L.',
    role: 'Solopreneur',
    avatar: 'JL',
    color: '#5a6b52',
    source: 'trustpilot',
  },
  {
    quote:
      'Reddit, LinkedIn, and email from one composer. Connect hub replaced a messy spreadsheet of tokens.',
    name: 'Aisha K.',
    role: 'Growth, Early-stage Startup',
    avatar: 'AK',
    color: '#0A66C2',
    source: 'google',
  },
  {
    quote:
      'The email campaigns send from my own Gmail with open tracking. I cancelled a $40/mo newsletter tool the same day.',
    name: 'Tom M.',
    role: 'Founder & Creator',
    avatar: 'TM',
    color: '#FF4500',
    source: 'trustpilot',
  },
  {
    quote:
      'Credits and Usage make AI spend visible. Bank transfer activation was straightforward for our team in Pakistan.',
    name: 'Nina B.',
    role: 'Content Manager',
    avatar: 'NB',
    color: '#B92B27',
    source: 'google',
  },
]

export const PLATFORM_SEO = [
  {
    key: 'linkedin',
    h: 'Schedule LinkedIn posts and articles',
    p: 'Plan a week of LinkedIn content, preview it as your network will see it, and auto-publish at peak times.',
  },
  {
    key: 'facebook',
    h: 'Publish to your Facebook Page',
    p: 'Push updates to your Facebook Page feed with image previews and scheduling from the same composer.',
  },
  {
    key: 'instagram',
    h: 'Plan Instagram feed posts and Reels',
    p: 'Draft captions and visuals, attach MP4 when you need video, and queue posts on your content calendar.',
  },
  {
    key: 'youtube',
    h: 'Upload YouTube videos and Shorts',
    p: 'Attach an MP4, write the title and description, and schedule uploads to your YouTube channel from the same calendar.',
  },
  {
    key: 'reddit',
    h: 'Auto-post to Reddit subreddits',
    p: 'Share to the subreddits that matter with community-content checks that keep posts compliant.',
  },
  {
    key: 'pinterest',
    h: 'Publish Pins to Pinterest',
    p: 'Push image Pins to your boards with title and description, scheduled alongside the rest of your content.',
  },
  {
    key: 'threads',
    h: 'Post to Threads',
    p: 'Share text posts to Threads from the same composer, with live preview, scheduling, and auto-publish.',
  },
  {
    key: 'gmail',
    h: 'Mail Box and Sales Tracker',
    p: 'Run outreach from Gmail, sync meetings, then import booked leads onto a Kanban CRM with revenue and forecasts.',
  },
]

export const COMPETITORS = {
  cols: ['Publisher Suite', 'Buffer', 'Hootsuite', 'HubSpot'],
  rows: [
    ['Social publish and schedule', [true, true, true, true]],
    ['AI drafts, video scripts, listing copy', [true, false, false, true]],
    ['Marketplace sync to major stores', [true, false, false, false]],
    ['YouTube + Reddit + Threads + Pinterest', [true, false, false, false]],
    ['Gmail outreach + Sales Kanban', [true, false, false, true]],
    ['Per-platform live previews', [true, true, true, false]],
    ['From $19.99/mo', [true, true, false, false]],
  ],
}

export const FAQS = [
  {
    q: 'Which platforms does Publisher Suite support?',
    a: 'LinkedIn, Facebook and Instagram (Meta), YouTube, Reddit, Pinterest, and Threads for posts, plus Gmail for Mail Box. Marketplace syncs Shopify, WooCommerce, Etsy, eBay, Gumroad, and Whop when connected.',
  },
  {
    q: 'What is AI Studio?',
    a: 'A credit-based workspace for Content Writer drafts, Video Scripts, and Product Descriptions. You review every idea and only approved copy moves into Compose. Nothing publishes on its own.',
  },
  {
    q: 'How does Marketplace work?',
    a: 'Create one catalog product with title, price, SKU, quantity, and optional package weight and dimensions. Push that record to connected storefronts without re-entering inventory on each site.',
  },
  {
    q: 'Is scheduling really automatic?',
    a: 'Yes. The scheduler checks for due posts and publishes them live, even if your browser is closed.',
  },
  {
    q: 'How do billing and credits work?',
    a: 'Plans activate by bank transfer after you send a receipt. AI usage draws from monthly credits and optional top-ups on Usage and Billing.',
  },
  {
    q: 'How are my credentials stored?',
    a: 'Platform and store tokens live encrypted against your workspace, scoped to your tenant. Authentication is handled by Clerk.',
  },
]

export const HOW_IT_WORKS = [
  ['1', 'Connect', 'Link social channels and store credentials in Connect, then confirm your plan on Billing.'],
  ['2', 'Create', 'Compose posts, generate AI drafts, or add Marketplace products with SKU and package fields.'],
  ['3', 'Ship', 'Publish now, schedule the queue, or sync listings. Setup Guide walks new teams through each step.'],
]
