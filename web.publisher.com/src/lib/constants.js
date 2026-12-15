export const COMMUNITY_PLATFORMS = ['reddit', 'quora']

/** Platforms with native poll publishing in this app. */
export const POLL_PLATFORMS = ['linkedin', 'reddit']

/** Social / community networks for Compose publish targets. Marketplace stores stay on /marketplace. */
export const PLATFORM_ORDER = [
  'instagram',
  'facebook',
  'linkedin',
  'x',
  'threads',
  'youtube',
  'reddit',
  'pinterest',
  'quora',
]

export const DEFAULT_PLATFORMS = {
  instagram: true,
  facebook: true,
  linkedin: true,
  x: false,
  threads: true,
  youtube: false,
  reddit: false,
  pinterest: false,
  quora: false,
}

/** Platforms that can include the attached image when publishing. */
export const IMAGE_VISIBILITY_PLATFORMS = [
  'instagram',
  'facebook',
  'linkedin',
  'x',
  'reddit',
  'threads',
  'pinterest',
  'youtube',
]

export const DEFAULT_IMAGE_VISIBILITY = {
  instagram: true,
  facebook: true,
  linkedin: true,
  x: true,
  reddit: false,
  pinterest: true,
  threads: true,
  youtube: true,
}

/** Max images per composer or bulk upload batch. */
export const MAX_UPLOAD_IMAGES = 30

export const PLATFORM_META = {
  instagram: {
    key: 'instagram',
    label: 'Instagram',
    short: 'IG',
    color: 'from-[#E1306C] to-[#F77737]',
    solid: '#E1306C',
    suite: 'Meta Suite',
    gradient: true,
  },
  facebook: {
    key: 'facebook',
    label: 'Facebook',
    short: 'FB',
    color: 'bg-[#1877F2]',
    solid: '#1877F2',
    suite: 'Meta Suite',
  },
  linkedin: {
    key: 'linkedin',
    label: 'LinkedIn',
    short: 'LI',
    color: 'bg-[#0A66C2]',
    solid: '#0A66C2',
    suite: 'Professional',
    supportsPoll: true,
  },
  reddit: {
    key: 'reddit',
    label: 'Reddit',
    short: 'RD',
    color: 'bg-[#FF4500]',
    solid: '#FF4500',
    suite: 'Community',
    community: true,
    supportsPoll: true,
    policyHint: 'Share experiences, guides, and honest takes, not ads or link spam.',
  },
  quora: {
    key: 'quora',
    label: 'Quora',
    short: 'Q',
    color: 'bg-[#B92B27]',
    solid: '#B92B27',
    suite: 'Community',
    community: true,
    policyHint: 'Write expertise-driven answers, Quora penalizes promotional posts.',
  },
  pinterest: {
    key: 'pinterest',
    label: 'Pinterest',
    short: 'PIN',
    color: 'bg-[#E60023]',
    solid: '#E60023',
    suite: 'Visual',
    needsImage: true,
    policyHint: 'Pinterest Pins require an image — attach one before publishing.',
  },
  threads: {
    key: 'threads',
    label: 'Threads',
    short: 'TH',
    color: 'bg-black',
    solid: '#000000',
    suite: 'Social',
  },
  youtube: {
    key: 'youtube',
    label: 'YouTube',
    short: 'YT',
    color: 'bg-[#FF0000]',
    solid: '#FF0000',
    suite: 'Video',
    needsVideo: true,
    policyHint: 'YouTube uploads need an MP4 attached before publishing.',
  },
  x: {
    key: 'x',
    label: 'X',
    short: 'X',
    color: 'bg-black',
    solid: '#000000',
    suite: 'Social',
  },
  shopify: {
    key: 'shopify',
    label: 'Shopify',
    short: 'SH',
    color: 'bg-[#96BF48]',
    solid: '#96BF48',
    suite: 'Marketplace',
    marketplace: true,
    policyHint: 'Shopify publishes catalog products via Marketplace sync, not social captions.',
  },
  woocommerce: {
    key: 'woocommerce',
    label: 'WooCommerce',
    short: 'WC',
    color: 'bg-[#96588A]',
    solid: '#96588A',
    suite: 'Marketplace',
    marketplace: true,
    policyHint: 'WooCommerce publishes catalog products via Marketplace sync, not social captions.',
  },
  etsy: {
    key: 'etsy',
    label: 'Etsy',
    short: 'E',
    color: 'bg-[#F56400]',
    solid: '#F56400',
    suite: 'Marketplace',
    marketplace: true,
  },
  gumroad: {
    key: 'gumroad',
    label: 'Gumroad',
    short: 'G',
    color: 'bg-[#FF90E8]',
    solid: '#FF90E8',
    suite: 'Marketplace',
    marketplace: true,
  },
  whop: {
    key: 'whop',
    label: 'Whop',
    short: 'W',
    color: 'bg-[#101010]',
    solid: '#101010',
    suite: 'Marketplace',
    marketplace: true,
  },
  ebay: {
    key: 'ebay',
    label: 'eBay',
    short: 'eB',
    color: 'bg-[#E53238]',
    solid: '#E53238',
    suite: 'Marketplace',
    marketplace: true,
  },
  gmail: {
    key: 'gmail',
    label: 'Gmail',
    short: 'GM',
    color: 'bg-white',
    solid: '#EA4335',
    suite: 'Email',
  },
  tiktok: {
    key: 'tiktok',
    label: 'TikTok',
    short: 'TT',
    color: 'bg-black',
    solid: '#010101',
    suite: 'Social',
  },
}

export const NAV_ITEMS = [
  { path: '/overview', label: 'Overview', icon: 'overview' },
  { path: '/compose', label: 'Compose', icon: 'compose' },
  { path: '/ai-studio', label: 'AI studio', icon: 'aiStudio' },
  { path: '/marketplace', label: 'Marketplace', icon: 'marketplace' },
  { path: '/email', label: 'Mail Box', icon: 'email' },
  { path: '/sales', label: 'Sales', icon: 'sales' },
  { path: '/bulk', label: 'Bulk Upload', icon: 'bulk' },
  { path: '/drafts', label: 'Drafts', icon: 'drafts' },
  { path: '/scheduled', label: 'Scheduled', icon: 'scheduled' },
  { path: '/calendar', label: 'Calendar', icon: 'calendar' },
  { path: '/connect', label: 'Connect', icon: 'connect' },
  { path: '/usage', label: 'Usage', icon: 'usage' },
  { path: '/billing', label: 'Billing', icon: 'billing' },
  { path: '/guide', label: 'Setup Guide', icon: 'guide' },
]

/** Grouped sidebar navigation for premium SaaS layout. */
export const NAV_GROUPS = [
  {
    id: 'home',
    label: 'Home',
    items: [
      {
        path: '/overview',
        label: 'Overview',
        icon: 'overview',
        description: 'Stats & follow-ups',
      },
    ],
  },
  {
    id: 'create',
    label: 'Create',
    items: [
      { path: '/compose', label: 'Compose', icon: 'compose', description: 'Write & publish' },
      { path: '/ai-studio', label: 'AI studio', icon: 'aiStudio', description: 'AI post ideas' },
      { path: '/marketplace', label: 'Marketplace', icon: 'marketplace', description: 'Products & store sync' },
      { path: '/bulk', label: 'Bulk Upload', icon: 'bulk', description: 'Multi-post days' },
      { path: '/email', label: 'Mail Box', icon: 'email', description: 'Outreach & campaigns' },
      { path: '/sales', label: 'Sales', icon: 'sales', description: 'Pipeline & CRM' },
    ],
  },
  {
    id: 'library',
    label: 'Content',
    items: [
      { path: '/drafts', label: 'Drafts', icon: 'drafts', description: 'Saved work' },
      { path: '/scheduled', label: 'Scheduled', icon: 'scheduled', description: 'Queue' },
      { path: '/calendar', label: 'Calendar', icon: 'calendar', description: 'Timeline' },
    ],
  },
  {
    id: 'workspace',
    label: 'Workspace',
    items: [
      { path: '/connect', label: 'Connect', icon: 'connect', description: 'All integrations' },
      { path: '/usage', label: 'Usage', icon: 'usage', description: 'AI credits & activity' },
      { path: '/billing', label: 'Billing', icon: 'billing', description: 'Plans & payment' },
      { path: '/guide', label: 'Setup Guide', icon: 'guide', description: 'Onboarding' },
    ],
  },
]
