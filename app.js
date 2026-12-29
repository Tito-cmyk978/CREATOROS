/* =========================================================================
   CREATOROS — Vanilla JavaScript Bento Dashboard & Workflow Engine
   Pure ES Module JS | Zero React | Zero TypeScript | Zero Tailwind
   Persistence: localStorage ('creatoros_mvp_state_v1' & 'creatoros_theme_v1')
   ========================================================================= */

const STORAGE_KEY = 'creatoros_mvp_state_v1';
const THEME_KEY = 'creatoros_theme_v1';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'NGN'];

// Static indicative rates used only for cross-currency summary totals in this prototype.
const FX_TO_USD = {
  USD: 1,
  EUR: 1.09,
  GBP: 1.27,
  NGN: 0.00063,
};

const CURRENCY_SYMBOLS = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  NGN: '₦',
};

const DEAL_STAGES = [
  'New Opportunity',
  'Contacted',
  'Negotiating',
  'Agreement Pending',
  'Confirmed',
  'In Progress',
  'Completed',
  'Closed',
];

const DELIVERABLE_ORDER = [
  'Not Started',
  'In Progress',
  'Submitted',
  'Under Review',
  'Changes Requested',
  'Approved',
  'Published',
  'Completed',
];

const PLATFORMS = [
  'YouTube Integration',
  'YouTube Dedicated',
  'YouTube Short',
  'Instagram Reel',
  'TikTok UGC',
  'Paid Ad Cutdown',
];

const TEAM_MEMBERS = [
  { name: 'Maya Okafor', role: 'Owner', title: 'Creator & Principal' },
  { name: 'David Chen', role: 'Manager', title: 'Partnerships Manager' },
  { name: 'Amara Bello', role: 'Editor', title: 'Lead Video Editor' },
];

const SOLO_USER = { name: 'Maya Okafor', role: 'Owner', title: 'Independent Creator' };

const AVATAR_COLORS = [
  '#EA580C',
  '#334155',
  '#F97316',
  '#059669',
  '#D97706',
  '#E11D48',
  '#0F172A',
];

/* =========================================================================
   Security & Formatting Helpers
   ========================================================================= */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function brandColor(name) {
  const s = String(name || 'C');
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function brandInitials(name) {
  const parts = String(name || 'CO').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function toUSD(amount, currency) {
  const rate = FX_TO_USD[currency] ?? 1;
  return Number(amount || 0) * rate;
}

function formatMoney(amount, currency = 'USD', compact = false) {
  const num = Number(amount || 0);
  const symbol = CURRENCY_SYMBOLS[currency] || '$';
  const isNGN = currency === 'NGN';
  if (compact && Math.abs(num) >= 1_000_000) {
    return `${symbol}${(num / 1_000_000).toFixed(2)}M`;
  }
  if (compact && Math.abs(num) >= 10_000) {
    return `${symbol}${Math.round(num / 1_000)}K`;
  }
  return `${symbol}${num.toLocaleString('en-US', {
    minimumFractionDigits: isNGN ? 0 : num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: isNGN ? 0 : 2,
  })}`;
}

function addDaysISO(offsetDays, base) {
  const d = base ? new Date(base) : new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

function hoursAgoISO(hours) {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function daysUntil(dateISO) {
  if (!dateISO) return 0;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(`${dateISO}T00:00:00`);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function formatDate(dateISO) {
  if (!dateISO) return '—';
  const d = new Date(dateISO.length === 10 ? `${dateISO}T12:00:00` : dateISO);
  if (Number.isNaN(d.getTime())) return String(dateISO);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatShortDate(dateISO) {
  if (!dateISO) return '—';
  const d = new Date(dateISO.length === 10 ? `${dateISO}T12:00:00` : dateISO);
  if (Number.isNaN(d.getTime())) return String(dateISO);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatRelativeTime(isoString) {
  if (!isoString) return '—';
  const then = new Date(isoString).getTime();
  const diffMin = Math.floor((Date.now() - then) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatShortDate(isoString);
}

function makeId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

function computeShortHash(seed) {
  let h1 = 0xdeadbeef ^ seed.length;
  let h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const full = `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
  return `sha256:${full.slice(0, 4)}…${full.slice(-4)}`;
}

async function computeFileSha256Short(file) {
  try {
    if (window.crypto?.subtle) {
      const buf = await file.arrayBuffer();
      const digest = await window.crypto.subtle.digest('SHA-256', buf);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `sha256:${hex.slice(0, 4)}…${hex.slice(-4)}`;
    }
  } catch {
    // Fallback hash below
  }
  return computeShortHash(`${file.name}:${file.size}:${file.lastModified}`);
}

function getInvoicePaidTotal(inv) {
  return (inv.payments || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);
}

function getInvoiceBalance(inv) {
  return Math.max(0, Number(inv.amount || 0) - getInvoicePaidTotal(inv));
}

function getActiveActor() {
  if (state.workspaceMode === 'solo') return SOLO_USER;
  return TEAM_MEMBERS.find((m) => m.role === state.activeRole) || SOLO_USER;
}

function canPerform(action) {
  const role = state.activeRole;
  if (role === 'Owner') return true;
  if (role === 'Manager') {
    return !['reset-demo', 'delete-deal'].includes(action);
  }
  // Editor permissions: focused on deliverables & reading records
  return ['submit-deliverable', 'view'].includes(action);
}

function statusClass(status) {
  const s = String(status || '').toLowerCase();
  if (['overdue', 'expired', 'rejected', 'failed', 'closed'].includes(s)) return 'overdue';
  if (['under review', 'review', 'changes requested', 'unverified draft', 'pending review', 'renewal open', 'expiring'].includes(s)) return 'review';
  if (['paid', 'completed', 'approved', 'verified', 'published', 'active', 'renewed', 'signed'].includes(s)) return 'completed';
  if (['draft', 'not started'].includes(s)) return 'draft';
  return 'pending';
}

/* =========================================================================
   Crisp Inline SVG Icons
   ========================================================================= */
const ICONS = {
  logo: `<svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M17.6 4.2c2.8-.2 6.8.7 9.4 2 .5.3.8.8.7 1.4l-.2 1.1c-.1.5-.5.8-1 .9l-4.5.7 3.2 1.4c.5.2.7.8.4 1.3-.3.5-.9.9-1.6.9l-4.5-.1c-.3 1.4-.2 2.7.2 3.8l1.6.7c.4.2.5.7.2 1.1-.3.3-.8.4-1.2.2l-1.5-.6c-.4 1.7-.9 3.6-1.2 5.2l.4 2.4c.1.7-.4 1.3-1.1 1.3h-4c-.6 0-1-.5-1-1.1l.1-2.8c-2.6-.1-6.5-1.1-9.3-3.1-.6-.4-.4-1.3.3-1.4 3.4-.3 6.3-1.2 8.2-3.5 1.8-2.2 2.2-5 2.4-8.1.1-1.8 1.3-3.1 3-3.2Z"/></svg>`,
  overview: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>`,
  deals: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  campaigns: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>`,
  finances: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`,
  agreements: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
  rights: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M14.83 14.83a4 4 0 1 1 0-5.66"/></svg>`,
  activity: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
  sparkle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/></svg>`,
  dollar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
  checkCircle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  briefcase: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
  upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
  print: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
  more: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>`,
  chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
};

/* =========================================================================
   Seed Data (Exact Numbers Preserved)
   ========================================================================= */
function createSeedState() {
  return {
    workspaceMode: 'solo',
    activeRole: 'Owner',
    deals: [
      {
        id: 'deal-northbeam',
        brand: 'Northbeam Audio',
        title: 'Studio ANC Headphones Launch Integration',
        contactName: 'Hannah Gallagher',
        contactRole: 'Senior Creator Partnerships Lead',
        contactEmail: 'h.gallagher@northbeamaudio.com',
        stage: 'In Progress',
        proposedFee: 6500,
        currency: 'USD',
        platformScope: '1 YouTube mid-roll (90s) + 2 vertical cutdowns',
        expectedCloseDate: addDaysISO(-18),
        owner: 'Maya Okafor',
        source: 'Inbound Email',
        notes: 'Focus on acoustic testing workflow inside the home studio. Legal cleared 6-month paid whitelisting.',
        createdAt: hoursAgoISO(540),
        updatedAt: hoursAgoISO(6),
        campaignId: 'cmp-northbeam',
      },
      {
        id: 'deal-kestrel',
        brand: 'Kestrel Cloud',
        title: 'Q1 Developer Workflow Series',
        contactName: 'Marcus Lindqvist',
        contactRole: 'Head of Developer Marketing',
        contactEmail: 'marcus@kestrelcloud.io',
        stage: 'Confirmed',
        proposedFee: 8400,
        currency: 'USD',
        platformScope: '2 YouTube integrations (60–90s) + pinned link',
        expectedCloseDate: addDaysISO(-3),
        owner: 'Maya Okafor',
        source: 'Agency Referral',
        notes: 'Signed SOW received. Ready to convert into active campaign and assign kickoff brief.',
        createdAt: hoursAgoISO(420),
        updatedAt: hoursAgoISO(12),
      },
      {
        id: 'deal-verbena',
        brand: 'Verbena Skincare',
        title: 'Morning Barrier Routine UGC + Paid Cutdowns',
        contactName: 'Chloe Bennett',
        contactRole: 'Brand Partnerships Manager',
        contactEmail: 'chloe.bennett@verbenaskin.co.uk',
        stage: 'In Progress',
        proposedFee: 3600,
        currency: 'GBP',
        platformScope: '2 TikTok UGC videos + 1 IG Reel + 90-day Spark Ads',
        expectedCloseDate: addDaysISO(-26),
        owner: 'David Chen',
        source: 'Direct DM -> Email',
        notes: '50% deposit cleared via Wise. Balance due upon final asset approval. Ad usage window closes soon.',
        createdAt: hoursAgoISO(680),
        updatedAt: hoursAgoISO(4),
        campaignId: 'cmp-verbena',
      },
      {
        id: 'deal-solis',
        brand: 'Solis Espresso',
        title: 'Compact Burr Grinder Launch Review',
        contactName: 'Matteo Conti',
        contactRole: 'Marketing Director',
        contactEmail: 'm.conti@solisespresso.eu',
        stage: 'Agreement Pending',
        proposedFee: 2800,
        currency: 'EUR',
        platformScope: '1 YouTube integration + 1 Instagram Reel',
        expectedCloseDate: addDaysISO(9),
        owner: 'Maya Okafor',
        source: 'Inbound Inquiry',
        notes: 'Draft PDF received from Solis legal. Need to run review and verify revision cap and exclusivity clause.',
        createdAt: hoursAgoISO(240),
        updatedAt: hoursAgoISO(19),
      },
      {
        id: 'deal-paystack',
        brand: 'Paystack Creator Studio',
        title: 'Cross-Border Creator Payout Mini-Doc',
        contactName: 'Tunde Adeyemi',
        contactRole: 'Content Partnerships Lead',
        contactEmail: 'tunde.a@paystackstudio.example',
        stage: 'Completed',
        proposedFee: 2400000,
        currency: 'NGN',
        platformScope: '1 YouTube dedicated feature + 3 UGC clips',
        expectedCloseDate: addDaysISO(-48),
        owner: 'Maya Okafor',
        source: 'Repeat Brand',
        notes: 'All deliverables published and completed. Final invoice is overdue; follow up with AP desk.',
        createdAt: hoursAgoISO(1300),
        updatedAt: hoursAgoISO(52),
        campaignId: 'cmp-paystack',
      },
      {
        id: 'deal-alder',
        brand: 'Alder Desk Systems',
        title: 'Standing Desk Studio Makeover Feature',
        contactName: 'Rachel Kim',
        contactRole: 'Partnerships Associate',
        contactEmail: 'rachel@alderdesks.com',
        stage: 'Negotiating',
        proposedFee: 4800,
        currency: 'USD',
        platformScope: '1 YouTube integration + desk setup Reel',
        expectedCloseDate: addDaysISO(18),
        owner: 'David Chen',
        source: 'Outbound Pitch',
        notes: 'Brand countered at $4,200 + product value (~$1,100). Pushing to keep cash fee at $4,800 with 60-day usage.',
        createdAt: hoursAgoISO(96),
        updatedAt: hoursAgoISO(28),
      },
    ],
    agreements: [
      {
        id: 'agr-northbeam',
        dealId: 'deal-northbeam',
        title: 'Northbeam Audio — Creator Sponsorship MSA',
        brand: 'Northbeam Audio',
        status: 'Signed',
        verificationStatus: 'Verified',
        verifiedBy: 'Maya Okafor',
        verifiedAt: hoursAgoISO(420),
        attachment: {
          name: 'Northbeam_SOW_Signed_2026.pdf',
          sizeLabel: '412 KB',
          uploadedAt: hoursAgoISO(430),
          mimeType: 'application/pdf',
          versionLabel: 'v2',
          shortHash: 'sha256:9f4c…e821',
          status: 'Current',
        },
        attachmentHistory: [
          {
            name: 'Northbeam_SOW_Redline_v1.pdf',
            sizeLabel: '398 KB',
            uploadedAt: hoursAgoISO(468),
            mimeType: 'application/pdf',
            versionLabel: 'v1',
            shortHash: 'sha256:3a12…b09d',
            status: 'Superseded',
          },
          {
            name: 'Northbeam_SOW_Signed_2026.pdf',
            sizeLabel: '412 KB',
            uploadedAt: hoursAgoISO(430),
            mimeType: 'application/pdf',
            versionLabel: 'v2',
            shortHash: 'sha256:9f4c…e821',
            status: 'Current',
          },
        ],
        terms: {
          compensation: '6500',
          currency: 'USD',
          paymentTerms: 'Net 15 upon invoice issued after rough cut approval',
          revisionLimits: '2 rounds of reasonable factual/brand edits',
          exclusivity: '30-day category exclusivity (over-ear ANC headphones)',
          licensingDuration: '6 months from first publish date',
          permittedUsage: 'Organic reposting + Paid social whitelisting (Meta, YouTube)',
          territory: 'Global (English-language placements)',
        },
        extractionHistory: [
          {
            id: 'EXT-102',
            timestamp: hoursAgoISO(424),
            sourceFileName: 'Northbeam_SOW_Signed_2026.pdf',
            fileVersionLabel: 'v2',
            fileHash: 'sha256:9f4c…e821',
            status: 'Confirmed',
            reviewedBy: 'Maya Okafor',
            reviewedAt: hoursAgoISO(420),
            summaryNote: 'All 6 commercial clauses verified against executed PDF.',
            fields: [
              { key: 'compensation', label: 'Compensation', extractedValue: '6500', reviewedValue: '6500', confidence: 'High', confidenceScore: 98, pageRef: 'p. 2, §3.1', sourceSnippet: '“Sponsor shall pay Creator a total flat fee of $6,500 for the Deliverables listed in Exhibit A.”', decision: 'Accepted' },
              { key: 'currency', label: 'Currency', extractedValue: 'USD', reviewedValue: 'USD', confidence: 'High', confidenceScore: 99, pageRef: 'p. 2, §3.1', sourceSnippet: '“All amounts referenced herein are denominated in United States Dollars (USD).”', decision: 'Accepted' },
              { key: 'paymentTerms', label: 'Payment Terms', extractedValue: 'Net 15 upon rough cut approval', reviewedValue: 'Net 15 upon invoice issued after rough cut approval', confidence: 'Medium', confidenceScore: 81, pageRef: 'p. 2, §3.2', sourceSnippet: '“Invoices issued following rough-cut approval are payable within fifteen (15) days.”', decision: 'Edited' },
              { key: 'revisionLimits', label: 'Revision Limit', extractedValue: '2 rounds of reasonable factual/brand edits', reviewedValue: '2 rounds of reasonable factual/brand edits', confidence: 'High', confidenceScore: 94, pageRef: 'p. 3, §4.1', sourceSnippet: '“Fee includes up to two (2) rounds of reasonable factual or brand-guideline edits.”', decision: 'Accepted' },
              { key: 'exclusivity', label: 'Exclusivity', extractedValue: '30-day category exclusivity (over-ear ANC headphones)', reviewedValue: '30-day category exclusivity (over-ear ANC headphones)', confidence: 'High', confidenceScore: 92, pageRef: 'p. 4, §6.1', sourceSnippet: '“Creator will refrain from promoting competing over-ear ANC headphones for 30 days post-publish.”', decision: 'Accepted' },
              { key: 'licensingDuration', label: 'Licensing Duration', extractedValue: '6 months from first publish date', reviewedValue: '6 months from first publish date', confidence: 'High', confidenceScore: 95, pageRef: 'p. 5, §7.2', sourceSnippet: '“Usage license expires six (6) months from the initial publication date unless renewed in writing.”', decision: 'Accepted' },
            ],
            auditLog: [
              { id: 'fa-nb-1', runId: 'EXT-102', fieldKey: 'compensation', fieldLabel: 'Compensation', decision: 'Accepted', reviewedValue: '6500', actor: 'Maya Okafor', role: 'Owner', timestamp: hoursAgoISO(420) },
              { id: 'fa-nb-2', runId: 'EXT-102', fieldKey: 'paymentTerms', fieldLabel: 'Payment Terms', decision: 'Edited', previousValue: 'Net 15 upon rough cut approval', reviewedValue: 'Net 15 upon invoice issued after rough cut approval', actor: 'Maya Okafor', role: 'Owner', timestamp: hoursAgoISO(420) },
            ],
          },
        ],
        fieldAuditLog: [
          { id: 'fa-nb-1', runId: 'EXT-102', fieldKey: 'compensation', fieldLabel: 'Compensation', decision: 'Accepted', reviewedValue: '6500', actor: 'Maya Okafor', role: 'Owner', timestamp: hoursAgoISO(420) },
          { id: 'fa-nb-2', runId: 'EXT-102', fieldKey: 'paymentTerms', fieldLabel: 'Payment Terms', decision: 'Edited', previousValue: 'Net 15 upon rough cut approval', reviewedValue: 'Net 15 upon invoice issued after rough cut approval', actor: 'Maya Okafor', role: 'Owner', timestamp: hoursAgoISO(420) },
        ],
        notes: 'Signed copy archived. Usage rights tracked in Register.',
        updatedAt: hoursAgoISO(420),
      },
      {
        id: 'agr-kestrel',
        dealId: 'deal-kestrel',
        title: 'Kestrel Cloud — Q1 Integration SOW',
        brand: 'Kestrel Cloud',
        status: 'Signed',
        verificationStatus: 'Verified',
        verifiedBy: 'Maya Okafor',
        verifiedAt: hoursAgoISO(28),
        attachment: {
          name: 'Kestrel_Q1_Creator_SOW_Final.pdf',
          sizeLabel: '286 KB',
          uploadedAt: hoursAgoISO(34),
          mimeType: 'application/pdf',
          versionLabel: 'v1',
          shortHash: 'sha256:4d7e…1a90',
          status: 'Current',
        },
        attachmentHistory: [
          { name: 'Kestrel_Q1_Creator_SOW_Final.pdf', sizeLabel: '286 KB', uploadedAt: hoursAgoISO(34), mimeType: 'application/pdf', versionLabel: 'v1', shortHash: 'sha256:4d7e…1a90', status: 'Current' },
        ],
        terms: {
          compensation: '8400',
          currency: 'USD',
          paymentTerms: '50% deposit on signing (Net 10), 50% on final publish',
          revisionLimits: '1 script review + 1 video rough cut review',
          exclusivity: 'None (standard conflict check on publish week)',
          licensingDuration: '12 months organic reposting only',
          permittedUsage: 'Organic brand social reposting & embed on docs page',
          territory: 'Worldwide',
        },
        extractionHistory: [],
        fieldAuditLog: [],
        notes: 'Clean terms — no paid ad usage granted without separate addendum.',
        updatedAt: hoursAgoISO(28),
      },
      {
        id: 'agr-verbena',
        dealId: 'deal-verbena',
        title: 'Verbena Skincare — UGC & Whitelisting Addendum',
        brand: 'Verbena Skincare',
        status: 'Signed',
        verificationStatus: 'Manual Entry',
        attachment: {
          name: 'Verbena_UGC_Agreement_UK.pdf',
          sizeLabel: '528 KB',
          uploadedAt: hoursAgoISO(610),
          mimeType: 'application/pdf',
          versionLabel: 'v1',
          shortHash: 'sha256:c2b8…77f4',
          status: 'Current',
        },
        attachmentHistory: [
          { name: 'Verbena_UGC_Agreement_UK.pdf', sizeLabel: '528 KB', uploadedAt: hoursAgoISO(610), mimeType: 'application/pdf', versionLabel: 'v1', shortHash: 'sha256:c2b8…77f4', status: 'Current' },
        ],
        terms: {
          compensation: '3600',
          currency: 'GBP',
          paymentTerms: '50% upfront, 50% Net 14 after final approval',
          revisionLimits: '2 rounds (lighting/caption edits only)',
          exclusivity: '45-day facial skincare exclusivity',
          licensingDuration: '90 days paid ad Spark Ads',
          permittedUsage: 'Paid Ad whitelisting (TikTok Spark Ads, Meta) + Organic',
          territory: 'UK & EU',
        },
        extractionHistory: [
          {
            id: 'EXT-101',
            timestamp: hoursAgoISO(604),
            sourceFileName: 'Verbena_UGC_Agreement_UK.pdf',
            fileVersionLabel: 'v1',
            fileHash: 'sha256:c2b8…77f4',
            status: 'Rejected',
            reviewedBy: 'David Chen',
            reviewedAt: hoursAgoISO(601),
            summaryNote: 'Rejected automated run because UK addendum table split Spark Ads term across two pages. Entered manually instead.',
            fields: [
              { key: 'compensation', label: 'Compensation', extractedValue: '3600', reviewedValue: '3600', confidence: 'High', confidenceScore: 95, pageRef: 'p. 1, Schedule 1', sourceSnippet: '“Fee: GBP 3,600 (excluding VAT, where applicable).”', decision: 'Rejected' },
              { key: 'currency', label: 'Currency', extractedValue: 'EUR', reviewedValue: 'EUR', confidence: 'Low', confidenceScore: 44, pageRef: 'p. 1, Header', sourceSnippet: '“EU & UK distribution rates referenced in cover memo.”', decision: 'Rejected' },
              { key: 'paymentTerms', label: 'Payment Terms', extractedValue: 'Net 30', reviewedValue: 'Net 30', confidence: 'Low', confidenceScore: 51, pageRef: 'p. 2, §2.4', sourceSnippet: '“Standard agency settlement terms apply unless superseded.”', decision: 'Rejected' },
              { key: 'revisionLimits', label: 'Revision Limit', extractedValue: 'Unlimited minor edits', reviewedValue: 'Unlimited minor edits', confidence: 'Medium', confidenceScore: 62, pageRef: 'p. 3, §5', sourceSnippet: '“Brand may request reasonable minor caption adjustments.”', decision: 'Rejected' },
              { key: 'exclusivity', label: 'Exclusivity', extractedValue: '45-day facial skincare exclusivity', reviewedValue: '45-day facial skincare exclusivity', confidence: 'High', confidenceScore: 89, pageRef: 'p. 4, §7', sourceSnippet: '“No paid facial skincare partnerships for 45 days.”', decision: 'Rejected' },
              { key: 'licensingDuration', label: 'Licensing Duration', extractedValue: 'Perpetual', reviewedValue: 'Perpetual', confidence: 'Low', confidenceScore: 39, pageRef: 'p. 5, §9.1', sourceSnippet: '“Archive retention on brand organic feed... paid usage capped at 90 days.”', decision: 'Rejected' },
            ],
            auditLog: [
              { id: 'fa-vb-1', runId: 'EXT-101', fieldKey: 'licensingDuration', fieldLabel: 'Licensing Duration', decision: 'Rejected', previousValue: 'Perpetual', reviewedValue: '90 days paid ad Spark Ads', actor: 'David Chen', role: 'Manager', timestamp: hoursAgoISO(601) },
            ],
          },
        ],
        fieldAuditLog: [
          { id: 'fa-vb-1', runId: 'EXT-101', fieldKey: 'licensingDuration', fieldLabel: 'Licensing Duration', decision: 'Rejected', previousValue: 'Perpetual', reviewedValue: '90 days paid ad Spark Ads', actor: 'David Chen', role: 'Manager', timestamp: hoursAgoISO(601) },
        ],
        notes: 'Manually entered after rejecting low-confidence extraction run EXT-101.',
        updatedAt: hoursAgoISO(600),
      },
      {
        id: 'agr-solis',
        dealId: 'deal-solis',
        title: 'Solis Espresso — Draft Sponsorship Agreement',
        brand: 'Solis Espresso',
        status: 'Pending Review',
        verificationStatus: 'Unverified Draft',
        attachment: {
          name: 'Solis_Espresso_Sponsor_Draft_v2.pdf',
          sizeLabel: '640 KB',
          uploadedAt: hoursAgoISO(22),
          mimeType: 'application/pdf',
          versionLabel: 'v2',
          shortHash: 'sha256:e51b…40cf',
          status: 'Current',
        },
        attachmentHistory: [
          { name: 'Solis_Espresso_Scan_v1.pdf', sizeLabel: '1.8 MB', uploadedAt: hoursAgoISO(46), mimeType: 'application/pdf', versionLabel: 'v1', shortHash: 'sha256:1b08…d31a', status: 'Superseded' },
          { name: 'Solis_Espresso_Sponsor_Draft_v2.pdf', sizeLabel: '640 KB', uploadedAt: hoursAgoISO(22), mimeType: 'application/pdf', versionLabel: 'v2', shortHash: 'sha256:e51b…40cf', status: 'Current' },
        ],
        terms: {
          compensation: '2800',
          currency: 'EUR',
          paymentTerms: 'TBD — review draft PDF',
          revisionLimits: 'TBD — check clause 4.2',
          exclusivity: 'TBD — verify category scope',
          licensingDuration: 'TBD — verify perpetual vs fixed term',
          permittedUsage: 'TBD',
          territory: 'EU & UK',
        },
        extractionHistory: [
          {
            id: 'EXT-103',
            timestamp: hoursAgoISO(44),
            sourceFileName: 'Solis_Espresso_Scan_v1.pdf',
            fileVersionLabel: 'v1',
            fileHash: 'sha256:1b08…d31a',
            status: 'Failed',
            failureReason: 'Document appears to be a low-DPI rasterized scan with skewed text layers. OCR could not reliably parse clauses. Request a clean PDF or enter terms manually.',
            fields: [],
            auditLog: [],
          },
        ],
        fieldAuditLog: [],
        notes: 'v2 clean PDF uploaded after v1 scan failed extraction. Ready for field-by-field verification.',
        updatedAt: hoursAgoISO(19),
      },
      {
        id: 'agr-paystack',
        dealId: 'deal-paystack',
        title: 'Paystack Creator Studio — Feature Production Agreement',
        brand: 'Paystack Creator Studio',
        status: 'Expired',
        verificationStatus: 'Verified',
        verifiedBy: 'Maya Okafor',
        verifiedAt: hoursAgoISO(1100),
        attachment: {
          name: 'Paystack_Creator_Feature_Signed.pdf',
          sizeLabel: '355 KB',
          uploadedAt: hoursAgoISO(1120),
          mimeType: 'application/pdf',
          versionLabel: 'v1',
          shortHash: 'sha256:7c9d…28ab',
          status: 'Current',
        },
        attachmentHistory: [
          { name: 'Paystack_Creator_Feature_Signed.pdf', sizeLabel: '355 KB', uploadedAt: hoursAgoISO(1120), mimeType: 'application/pdf', versionLabel: 'v1', shortHash: 'sha256:7c9d…28ab', status: 'Current' },
        ],
        terms: {
          compensation: '2400000',
          currency: 'NGN',
          paymentTerms: '100% Net 21 upon completion & invoice delivery',
          revisionLimits: '2 editorial review rounds',
          exclusivity: 'None',
          licensingDuration: '6 months paid & organic clips',
          permittedUsage: 'Organic reposting + Paid social acquisition cutdowns',
          territory: 'Nigeria, Ghana, Kenya, Global YouTube',
        },
        extractionHistory: [],
        fieldAuditLog: [],
        notes: 'Initial 6-month usage term expired recently. Renewal discussion logged in Usage Rights.',
        updatedAt: hoursAgoISO(1100),
      },
    ],
    campaigns: [
      { id: 'cmp-northbeam', dealId: 'deal-northbeam', brand: 'Northbeam Audio', title: 'Northbeam ANC Headphones Launch', budget: 6500, currency: 'USD', startDate: addDaysISO(-16), targetEndDate: addDaysISO(6), manager: 'Maya Okafor', summary: 'Demonstrate studio desk acoustic testing and transit ANC performance with transparent mic test.', createdAt: hoursAgoISO(400) },
      { id: 'cmp-verbena', dealId: 'deal-verbena', brand: 'Verbena Skincare', title: 'Verbena Morning Barrier UGC', budget: 3600, currency: 'GBP', startDate: addDaysISO(-24), targetEndDate: addDaysISO(10), manager: 'David Chen', summary: 'Natural-light morning routine assets tailored for UK paid social testing and organic IG Reel.', createdAt: hoursAgoISO(580) },
      { id: 'cmp-paystack', dealId: 'deal-paystack', brand: 'Paystack Creator Studio', title: 'Cross-Border Payouts Mini-Doc', budget: 2400000, currency: 'NGN', startDate: addDaysISO(-60), targetEndDate: addDaysISO(-28), manager: 'Maya Okafor', summary: 'Documentary breakdown of how independent African creators receive international brand deal payouts.', createdAt: hoursAgoISO(1150) },
    ],
    deliverables: [
      {
        id: 'del-nb-1',
        campaignId: 'cmp-northbeam',
        title: 'YouTube 90s Mid-Roll Integration',
        platform: 'YouTube Integration',
        deadline: addDaysISO(2),
        brief: 'Unscripted acoustic test at studio desk. Highlight 32-hour battery and multipoint Bluetooth switch. Avoid reading spec sheet verbatim.',
        assignee: 'Amara Bello',
        submissionLink: 'https://frame.io/creatoros-demo/northbeam-yt-v2',
        status: 'Submitted',
        revisionHistory: [{ id: 'rev-nb-1a', author: 'Amara Bello', role: 'Editor', createdAt: hoursAgoISO(6), type: 'Submission', message: 'Uploaded rough cut v2 with color-graded desk A-roll and cleaned mic comparison.', link: 'https://frame.io/creatoros-demo/northbeam-yt-v2' }],
        updatedAt: hoursAgoISO(6),
      },
      {
        id: 'del-nb-2',
        campaignId: 'cmp-northbeam',
        title: 'Vertical Cutdown #1 (ANC Mic Test)',
        platform: 'YouTube Short',
        deadline: addDaysISO(5),
        brief: '45-second vertical excerpt isolating outdoor wind-noise test. Captions burned in cleanly.',
        assignee: 'Amara Bello',
        submissionLink: '',
        status: 'In Progress',
        revisionHistory: [{ id: 'rev-nb-2a', author: 'Maya Okafor', role: 'Owner', createdAt: hoursAgoISO(48), type: 'Note', message: 'Use alternate B-roll clip from café window shot.' }],
        updatedAt: hoursAgoISO(24),
      },
      {
        id: 'del-vb-1',
        campaignId: 'cmp-verbena',
        title: 'TikTok UGC Routine #1 (Texture Hook)',
        platform: 'TikTok UGC',
        deadline: addDaysISO(1),
        brief: '30–40s direct-to-camera hook showing gel texture in natural daylight. Include brand mention within first 3 seconds.',
        assignee: 'Maya Okafor',
        submissionLink: 'https://drive.google.com/file/d/demo-verbena-tt1',
        status: 'Under Review',
        revisionHistory: [{ id: 'rev-vb-1a', author: 'Maya Okafor', role: 'Owner', createdAt: hoursAgoISO(30), type: 'Submission', message: 'Submitted edited cut with hook caption variation.', link: 'https://drive.google.com/file/d/demo-verbena-tt1' }],
        updatedAt: hoursAgoISO(14),
      },
      {
        id: 'del-vb-2',
        campaignId: 'cmp-verbena',
        title: 'Paid Ad Cutdown (15s Hook Variant)',
        platform: 'Paid Ad Cutdown',
        deadline: addDaysISO(3),
        brief: 'Fast-paced 15-second ad variation without trending audio for Meta Ads whitelisting.',
        assignee: 'Amara Bello',
        submissionLink: 'https://frame.io/creatoros-demo/verbena-ad-v1',
        status: 'Changes Requested',
        revisionHistory: [
          { id: 'rev-vb-2a', author: 'Amara Bello', role: 'Editor', createdAt: hoursAgoISO(40), type: 'Submission', message: 'Initial 15s cut uploaded for internal and brand check.', link: 'https://frame.io/creatoros-demo/verbena-ad-v1' },
          { id: 'rev-vb-2b', author: 'David Chen', role: 'Manager', createdAt: hoursAgoISO(10), type: 'Change Request', message: 'Brand requested replacing end-card font with higher-contrast CTA and removing music bed in first 2s.' },
        ],
        updatedAt: hoursAgoISO(10),
      },
      {
        id: 'del-vb-3',
        campaignId: 'cmp-verbena',
        title: 'Instagram Reel (Evening Reset)',
        platform: 'Instagram Reel',
        deadline: addDaysISO(8),
        brief: 'Calm 45s evening routine Reel with pinned disclosure tag.',
        assignee: 'Maya Okafor',
        submissionLink: 'https://frame.io/creatoros-demo/verbena-reel-final',
        status: 'Approved',
        revisionHistory: [
          { id: 'rev-vb-3a', author: 'Maya Okafor', role: 'Owner', createdAt: hoursAgoISO(72), type: 'Submission', message: 'Submitted final graded master.', link: 'https://frame.io/creatoros-demo/verbena-reel-final' },
          { id: 'rev-vb-3b', author: 'David Chen', role: 'Manager', createdAt: hoursAgoISO(26), type: 'Approval', message: 'Approved by Verbena brand team. Scheduled for posting next week — not yet published.' },
        ],
        updatedAt: hoursAgoISO(26),
      },
      {
        id: 'del-ps-1',
        campaignId: 'cmp-paystack',
        title: 'YouTube Dedicated Mini-Doc',
        platform: 'YouTube Dedicated',
        deadline: addDaysISO(-32),
        brief: '11-minute breakdown of invoice workflows, FX fees, and international payouts.',
        assignee: 'Maya Okafor',
        submissionLink: 'https://frame.io/creatoros-demo/paystack-doc-final',
        publishedUrl: 'https://youtube.com/watch?v=creatoros-demo-doc',
        status: 'Completed',
        revisionHistory: [{ id: 'rev-ps-1a', author: 'Maya Okafor', role: 'Owner', createdAt: hoursAgoISO(820), type: 'Published', message: 'Published live on YouTube and shared analytics snapshot.', link: 'https://youtube.com/watch?v=creatoros-demo-doc' }],
        updatedAt: hoursAgoISO(740),
      },
    ],
    invoices: [
      { id: 'inv-101', number: 'INV-2026-101', dealId: 'deal-paystack', campaignId: 'cmp-paystack', brand: 'Paystack Creator Studio', title: 'Mini-Doc Production & 3 UGC Clips (Final)', amount: 2400000, currency: 'NGN', status: 'Overdue', issueDate: addDaysISO(-37), dueDate: addDaysISO(-16), payments: [], notes: 'Net 21 payment window lapsed. Sent reminder to AP contact.', createdAt: hoursAgoISO(890), updatedAt: hoursAgoISO(52) },
      { id: 'inv-102', number: 'INV-2026-102', dealId: 'deal-northbeam', campaignId: 'cmp-northbeam', brand: 'Northbeam Audio', title: 'Studio ANC Headphones Integration Fee', amount: 6500, currency: 'USD', status: 'Overdue', issueDate: addDaysISO(-24), dueDate: addDaysISO(-9), payments: [], notes: 'Net 15 invoice issued on SOW kickoff. Awaiting wire confirmation.', createdAt: hoursAgoISO(576), updatedAt: hoursAgoISO(36) },
      {
        id: 'inv-103', number: 'INV-2026-103', dealId: 'deal-verbena', campaignId: 'cmp-verbena', brand: 'Verbena Skincare', title: 'Morning Barrier UGC Package & 90d Spark Ads', amount: 3600, currency: 'GBP', status: 'Partially Paid', issueDate: addDaysISO(-21), dueDate: addDaysISO(7),
        payments: [{ id: 'pay-103a', amount: 1800, date: addDaysISO(-18), method: 'Wise Transfer', reference: 'WISE-VB-88241', note: '50% booking deposit', recordedBy: 'Maya Okafor', recordedAt: hoursAgoISO(430) }],
        notes: 'Remaining £1,800 due Net 14 following final asset approval.', createdAt: hoursAgoISO(504), updatedAt: hoursAgoISO(430),
      },
      { id: 'inv-104', number: 'INV-2026-104', dealId: 'deal-kestrel', brand: 'Kestrel Cloud', title: 'Q1 Developer Series — 50% Signing Deposit', amount: 4200, currency: 'USD', status: 'Sent', issueDate: addDaysISO(-4), dueDate: addDaysISO(6), payments: [], notes: 'Deposit invoice issued upon SOW signature (Net 10).', createdAt: hoursAgoISO(96), updatedAt: hoursAgoISO(24) },
      { id: 'inv-105', number: 'INV-2026-105', dealId: 'deal-solis', brand: 'Solis Espresso', title: 'Compact Burr Grinder Review (Draft)', amount: 2800, currency: 'EUR', status: 'Draft', issueDate: addDaysISO(0), dueDate: addDaysISO(30), payments: [], notes: 'Hold in Draft until Solis agreement is verified and countersigned.', createdAt: hoursAgoISO(12), updatedAt: hoursAgoISO(12) },
      {
        id: 'inv-106', number: 'INV-2026-106', brand: 'Monolith Gear', title: 'Desk Audio Rack Feature (Prior Q4 Deal)', amount: 3200, currency: 'USD', status: 'Paid', issueDate: addDaysISO(-55), dueDate: addDaysISO(-40),
        payments: [{ id: 'pay-106a', amount: 3200, date: addDaysISO(-43), method: 'ACH Bank Transfer', reference: 'ACH-MG-44902', note: 'Paid in full', recordedBy: 'Maya Okafor', recordedAt: hoursAgoISO(1032) }],
        notes: 'Closed out smoothly.', createdAt: hoursAgoISO(1320), updatedAt: hoursAgoISO(1032),
      },
    ],
    expenses: [
      { id: 'exp-1', description: 'Freelance color grading — Northbeam mid-roll', category: 'Contractor', vendor: 'Amara Bello Studio', amount: 450, currency: 'USD', date: addDaysISO(-4), campaignId: 'cmp-northbeam', notes: 'Includes 2 revision rounds', createdAt: hoursAgoISO(96) },
      { id: 'exp-2', description: 'Daylight studio backdrop & diffuser rental', category: 'Production', vendor: 'Westside Rental House', amount: 220, currency: 'GBP', date: addDaysISO(-19), campaignId: 'cmp-verbena', createdAt: hoursAgoISO(456) },
      { id: 'exp-3', description: 'Annual cloud media review & storage plan', category: 'Software', vendor: 'Frame Review Inc.', amount: 348, currency: 'USD', date: addDaysISO(-27), createdAt: hoursAgoISO(648) },
      { id: 'exp-4', description: 'Contract template review (attorney hour)', category: 'Legal & Admin', vendor: 'Halcyon Media Law', amount: 185, currency: 'EUR', date: addDaysISO(-31), createdAt: hoursAgoISO(744) },
    ],
    usageRights: [
      { id: 'ur-northbeam', assetTitle: 'Northbeam ANC Headphones — 90s Integration & Cutdowns', licensee: 'Northbeam Audio', campaignId: 'cmp-northbeam', agreementId: 'agr-northbeam', platforms: 'YouTube, Instagram, Meta Ads', usageType: 'Organic + Paid Ad', exclusivity: '30-day ANC headphones exclusivity', startDate: addDaysISO(-168), expiryDate: addDaysISO(12), renewalStatus: 'Renewal Open', renewalFeeNote: 'Quote $1,600 for 6-month paid whitelisting extension', notes: 'Expiring within 14 days — prompt brand before ad spend extends past licence.', updatedAt: hoursAgoISO(16) },
      { id: 'ur-verbena', assetTitle: 'Verbena Morning Routine — Spark Ads UGC Pack', licensee: 'Verbena Skincare', campaignId: 'cmp-verbena', agreementId: 'agr-verbena', platforms: 'TikTok, Meta Ads', usageType: 'Paid Ad', exclusivity: '45-day facial skincare exclusivity', startDate: addDaysISO(-66), expiryDate: addDaysISO(24), renewalStatus: 'Active', renewalFeeNote: 'Standard 90-day extension: £1,200', notes: 'Ensure TikTok Spark code expires cleanly unless renewed.', updatedAt: hoursAgoISO(120) },
      { id: 'ur-paystack', assetTitle: 'Paystack Mini-Doc — 3 Paid Acquisition Clips', licensee: 'Paystack Creator Studio', campaignId: 'cmp-paystack', agreementId: 'agr-paystack', platforms: 'YouTube Ads, LinkedIn, Meta', usageType: 'Organic + Paid Ad', exclusivity: 'None', startDate: addDaysISO(-191), expiryDate: addDaysISO(-11), renewalStatus: 'Expired', renewalFeeNote: 'Proposed 6-month renewal at ₦900,000', notes: 'Paid acquisition rights lapsed 11 days ago. Confirm brand paused active boosts or issue renewal addendum.', updatedAt: hoursAgoISO(48) },
      { id: 'ur-kestrel', assetTitle: 'Kestrel Cloud — Organic Embeds & Reposts', licensee: 'Kestrel Cloud', agreementId: 'agr-kestrel', platforms: 'YouTube, X/LinkedIn, Docs Site', usageType: 'Organic', exclusivity: 'None', startDate: addDaysISO(-3), expiryDate: addDaysISO(362), renewalStatus: 'Active', notes: 'No paid media whitelisting permitted under base SOW.', updatedAt: hoursAgoISO(28) },
    ],
    activityLog: [
      { id: 'act-1', timestamp: hoursAgoISO(4), actor: 'David Chen', role: 'Manager', category: 'Campaigns', summary: 'Moved "TikTok UGC Routine #1" (Verbena Skincare) to Under Review.', entityType: 'deliverable', entityId: 'del-vb-1' },
      { id: 'act-2', timestamp: hoursAgoISO(6), actor: 'Amara Bello', role: 'Editor', category: 'Campaigns', summary: 'Submitted "YouTube 90s Mid-Roll Integration" (Northbeam Audio) with review link.', entityType: 'deliverable', entityId: 'del-nb-1' },
      { id: 'act-3', timestamp: hoursAgoISO(10), actor: 'David Chen', role: 'Manager', category: 'Campaigns', summary: 'Requested changes on "Paid Ad Cutdown (15s Hook Variant)" (Verbena Skincare).', entityType: 'deliverable', entityId: 'del-vb-2' },
      { id: 'act-4', timestamp: hoursAgoISO(12), actor: 'Maya Okafor', role: 'Owner', category: 'Finances', summary: 'Created draft invoice INV-2026-105 for Solis Espresso (€2,800).', entityType: 'invoice', entityId: 'inv-105' },
      { id: 'act-5', timestamp: hoursAgoISO(16), actor: 'Maya Okafor', role: 'Owner', category: 'Usage Rights', summary: 'Marked Northbeam ANC Headphones licence as Renewal Open (expires in 12 days).', entityType: 'usage-right', entityId: 'ur-northbeam' },
      { id: 'act-6', timestamp: hoursAgoISO(22), actor: 'Maya Okafor', role: 'Owner', category: 'Agreements', summary: 'Uploaded "Solis_Espresso_Sponsor_Draft_v2.pdf" to Solis Espresso agreement.', entityType: 'agreement', entityId: 'agr-solis' },
      { id: 'act-7', timestamp: hoursAgoISO(26), actor: 'David Chen', role: 'Manager', category: 'Campaigns', summary: 'Approved "Instagram Reel (Evening Reset)" (Verbena Skincare) — ready to publish.', entityType: 'deliverable', entityId: 'del-vb-3' },
      { id: 'act-8', timestamp: hoursAgoISO(28), actor: 'Maya Okafor', role: 'Owner', category: 'Deals', summary: 'Moved Kestrel Cloud — Q1 Developer Workflow Series to Confirmed.', entityType: 'deal', entityId: 'deal-kestrel' },
      { id: 'act-9', timestamp: hoursAgoISO(36), actor: 'Maya Okafor', role: 'Owner', category: 'Finances', summary: 'Flagged INV-2026-102 (Northbeam Audio, $6,500) as Overdue.', entityType: 'invoice', entityId: 'inv-102' },
      { id: 'act-10', timestamp: hoursAgoISO(430), actor: 'Maya Okafor', role: 'Owner', category: 'Finances', summary: 'Recorded partial payment of £1,800 on INV-2026-103 (Verbena Skincare) via Wise Transfer.', entityType: 'invoice', entityId: 'inv-103' },
    ],
  };
}

function normalizeState(raw) {
  const seed = createSeedState();
  if (!raw || typeof raw !== 'object') return seed;
  return {
    workspaceMode: raw.workspaceMode === 'team' ? 'team' : 'solo',
    activeRole: ['Owner', 'Manager', 'Editor'].includes(raw.activeRole) ? raw.activeRole : 'Owner',
    deals: Array.isArray(raw.deals) ? raw.deals : seed.deals,
    agreements: Array.isArray(raw.agreements) ? raw.agreements.map((a) => ({
      ...a,
      attachmentHistory: Array.isArray(a.attachmentHistory) ? a.attachmentHistory : a.attachment ? [a.attachment] : [],
      extractionHistory: Array.isArray(a.extractionHistory) ? a.extractionHistory : [],
      fieldAuditLog: Array.isArray(a.fieldAuditLog) ? a.fieldAuditLog : [],
    })) : seed.agreements,
    campaigns: Array.isArray(raw.campaigns) ? raw.campaigns : seed.campaigns,
    deliverables: Array.isArray(raw.deliverables) ? raw.deliverables.map((d) => ({
      ...d,
      revisionHistory: Array.isArray(d.revisionHistory) ? d.revisionHistory : [],
    })) : seed.deliverables,
    invoices: Array.isArray(raw.invoices) ? raw.invoices.map((i) => ({
      ...i,
      payments: Array.isArray(i.payments) ? i.payments : [],
    })) : seed.invoices,
    expenses: Array.isArray(raw.expenses) ? raw.expenses : seed.expenses,
    usageRights: Array.isArray(raw.usageRights) ? raw.usageRights : seed.usageRights,
    activityLog: Array.isArray(raw.activityLog) ? raw.activityLog : seed.activityLog,
  };
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return createSeedState();
    return normalizeState(JSON.parse(saved));
  } catch {
    return createSeedState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota failures
  }
}

function logActivity(category, summary, entityType, entityId) {
  const actor = getActiveActor();
  state.activityLog.unshift({
    id: makeId('act'),
    timestamp: new Date().toISOString(),
    actor: actor.name,
    role: actor.role,
    category,
    summary,
    entityType,
    entityId,
  });
  if (state.activityLog.length > 80) {
    state.activityLog = state.activityLog.slice(0, 80);
  }
}

/* =========================================================================
   App Runtime State & UI State
   ========================================================================= */
let state = loadState();

const ui = {
  route: 'overview',
  searchQuery: '',
  dateRange: 'Dec 2026',
  chartRange: 'Jul – Dec 2026',
  queueFilter: 'all', // all | week | Invoice | Deliverable | Licence
  dealsView: 'table', // table | pipeline
  dealStageFilter: 'All',
  financesTab: 'invoices', // invoices | expenses
  invoiceStatusFilter: 'All',
  activityFilter: 'All',
  openPopover: null, // null | 'notif' | 'profile'
  drawer: null, // { type, id }
  modal: null, // { type, data? }
  theme: 'light',
  extractionDraft: null,
};

function syncThemeColorMeta() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', ui.theme === 'dark' ? '#0B1120' : '#F4F6FA');
}

function initTheme() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    ui.theme = stored === 'dark' ? 'dark' : 'light';
  } catch {
    ui.theme = 'light';
  }
  document.documentElement.classList.toggle('dark', ui.theme === 'dark');
  syncThemeColorMeta();
}

function toggleTheme() {
  ui.theme = ui.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.classList.toggle('dark', ui.theme === 'dark');
  syncThemeColorMeta();
  try {
    localStorage.setItem(THEME_KEY, ui.theme);
  } catch {
    // Ignore
  }
  render();
}

/* =========================================================================
   Toast Feedback
   ========================================================================= */
function showToast(message, tone = 'default') {
  let wrap = document.getElementById('toast-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'toast-wrap';
    wrap.className = 'toast-container';
    document.body.appendChild(wrap);
  }
  const el = document.createElement('div');
  el.className = `toast ${tone}`;
  el.textContent = message;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    setTimeout(() => el.remove(), 220);
  }, 2900);
}

/* =========================================================================
   KPI & Derived Metrics
   ========================================================================= */
function computeMetrics() {
  const activeDeals = state.deals.filter((d) => d.stage !== 'Completed' && d.stage !== 'Closed');
  const readyToConvertDeals = state.deals.filter((d) => d.stage === 'Confirmed' && !d.campaignId);
  const expectedRevenueUSD = state.deals
    .filter((d) => ['Confirmed', 'In Progress', 'Agreement Pending', 'Negotiating'].includes(d.stage))
    .reduce((sum, d) => sum + toUSD(d.proposedFee, d.currency), 0);

  const collectedRevenueUSD = state.invoices.reduce(
    (sum, inv) => sum + toUSD(getInvoicePaidTotal(inv), inv.currency),
    0
  );
  const paidPaymentCount = state.invoices.reduce((sum, inv) => sum + (inv.payments || []).length, 0);

  const overdueInvoices = state.invoices.filter((i) => i.status === 'Overdue' && getInvoiceBalance(i) > 0);
  const overdueUSD = overdueInvoices.reduce((sum, i) => sum + toUSD(getInvoiceBalance(i), i.currency), 0);

  const expensesUSD = state.expenses.reduce((sum, e) => sum + toUSD(e.amount, e.currency), 0);
  const licencesExpiring = state.usageRights.filter((u) => {
    const d = daysUntil(u.expiryDate);
    return u.renewalStatus !== 'Renewed' && d <= 30;
  });
  const pendingReviewDeliverables = state.deliverables.filter((d) =>
    ['Submitted', 'Under Review', 'Changes Requested'].includes(d.status)
  );
  const unverifiedAgreements = state.agreements.filter((a) => a.verificationStatus === 'Unverified Draft');

  return {
    activeDeals,
    readyToConvertDeals,
    expectedRevenueUSD,
    collectedRevenueUSD,
    paidPaymentCount,
    overdueInvoices,
    overdueUSD,
    expensesUSD,
    licencesExpiring,
    pendingReviewDeliverables,
    unverifiedAgreements,
    alertCount: overdueInvoices.length + licencesExpiring.length + pendingReviewDeliverables.length + unverifiedAgreements.length,
  };
}

function buildActionQueueRows() {
  const rows = [];
  state.invoices.forEach((inv) => {
    const bal = getInvoiceBalance(inv);
    rows.push({
      key: `inv-${inv.id}`,
      entityType: 'invoice',
      entityId: inv.id,
      brand: inv.brand,
      title: inv.brand,
      subtitle: `${inv.number} · ${inv.title}`,
      amountLabel: formatMoney(bal > 0 ? bal : inv.amount, inv.currency),
      amountTone: inv.status === 'Overdue' ? 'amt-neg' : inv.status === 'Paid' ? 'amt-pos' : 'amt-neu',
      category: 'Invoice',
      dateISO: inv.dueDate,
      dateLabel: formatShortDate(inv.dueDate),
      status: inv.status,
      priority: inv.status === 'Overdue' ? 1 : inv.status === 'Sent' ? 3 : inv.status === 'Partially Paid' ? 4 : inv.status === 'Draft' ? 6 : 8,
    });
  });

  state.deliverables.forEach((del) => {
    const cmp = state.campaigns.find((c) => c.id === del.campaignId);
    const brand = cmp?.brand || 'Campaign';
    rows.push({
      key: `del-${del.id}`,
      entityType: 'deliverable',
      entityId: del.id,
      brand,
      title: brand,
      subtitle: del.title,
      amountLabel: del.platform.replace('YouTube ', 'YT '),
      amountTone: 'amt-neu',
      category: 'Deliverable',
      dateISO: del.deadline,
      dateLabel: formatShortDate(del.deadline),
      status: del.status === 'Under Review' ? 'Review' : del.status,
      priority: ['Submitted', 'Under Review', 'Changes Requested'].includes(del.status) ? 2 : 5,
    });
  });

  state.usageRights.forEach((ur) => {
    const d = daysUntil(ur.expiryDate);
    rows.push({
      key: `ur-${ur.id}`,
      entityType: 'usage-right',
      entityId: ur.id,
      brand: ur.licensee,
      title: ur.licensee,
      subtitle: ur.usageType + ' Licence',
      amountLabel: d < 0 ? `${Math.abs(d)}d past` : `${d}d left`,
      amountTone: d < 0 ? 'amt-neg' : d <= 14 ? 'amt-neg' : 'amt-neu',
      category: 'Licence',
      dateISO: ur.expiryDate,
      dateLabel: formatShortDate(ur.expiryDate),
      status: ur.renewalStatus === 'Renewed' ? 'Renewed' : d < 0 ? 'Expired' : d <= 30 ? 'Expiring' : 'Active',
      priority: d < 0 ? 1.5 : d <= 14 ? 2.5 : 7,
    });
  });

  return rows.sort((a, b) => a.priority - b.priority);
}

function getCashFlowSeries(range) {
  const m = computeMetrics();
  const baseMonths = [
    { label: 'Jul', inflow: 4200, expected: 6800 },
    { label: 'Aug', inflow: 5100, expected: 7400 },
    { label: 'Sep', inflow: 3900, expected: 8100 },
    { label: 'Oct', inflow: 6400, expected: 9200 },
    { label: 'Nov', inflow: 4850, expected: 10900 },
    { label: 'Dec', inflow: Math.round(m.collectedRevenueUSD), expected: Math.round(m.expectedRevenueUSD * 0.45) },
  ];
  if (range === 'Last 3 Months') return baseMonths.slice(3);
  if (range === 'All 2026') {
    return [
      { label: 'Jan', inflow: 2900, expected: 4800 },
      { label: 'Feb', inflow: 3500, expected: 5200 },
      { label: 'Mar', inflow: 4600, expected: 6100 },
      { label: 'Apr', inflow: 3800, expected: 6500 },
      { label: 'May', inflow: 5400, expected: 7200 },
      { label: 'Jun', inflow: 4700, expected: 6900 },
      ...baseMonths,
    ];
  }
  return baseMonths;
}

/* =========================================================================
   Inline SVG Charts
   ========================================================================= */
function renderDonutChart(metrics) {
  const slices = [
    { label: 'Active Pipeline', val: Math.round(metrics.expectedRevenueUSD), color: '#EA580C', route: 'deals' },
    { label: 'Collected', val: Math.round(metrics.collectedRevenueUSD), color: '#10B981', route: 'finances' },
    { label: 'Overdue', val: Math.round(metrics.overdueUSD), color: '#F43F5E', route: 'finances' },
    { label: 'Expenses', val: Math.round(metrics.expensesUSD), color: '#64748B', route: 'finances' },
  ];
  const total = slices.reduce((s, x) => s + x.val, 0) || 1;
  const radius = 74;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const arcs = slices
    .map((s) => {
      const pct = s.val / total;
      const dash = Math.max(0, pct * circumference - 4);
      const html = `<circle class="donut-segment" cx="100" cy="100" r="${radius}" fill="none" stroke="${s.color}" stroke-width="20" stroke-linecap="round" stroke-dasharray="${dash} ${circumference}" stroke-dashoffset="${-offset}" transform="rotate(-90 100 100)" data-action="goto-route" data-route="${s.route}"><title>${escapeHtml(s.label)}: ${escapeHtml(formatMoney(s.val, 'USD'))}</title></circle>`;
      offset += pct * circumference;
      return html;
    })
    .join('');

  const centerVal = formatMoney(metrics.expectedRevenueUSD, 'USD', true);
  return {
    svg: `
      <div class="donut-wrap">
        <svg class="donut-svg" viewBox="0 0 200 200" role="img" aria-label="Revenue and expense breakdown chart">
          <circle cx="100" cy="100" r="${radius}" fill="none" stroke="var(--bg-subtle)" stroke-width="20"></circle>
          ${arcs}
        </svg>
        <div class="donut-center">
          <div class="donut-center-val">${escapeHtml(centerVal)}</div>
          <div class="donut-center-lbl">USD Pipeline</div>
        </div>
      </div>
    `,
    legend: slices
      .map(
        (s) => `
        <div class="legend-row" data-action="goto-route" data-route="${s.route}">
          <div class="legend-left">
            <span class="legend-swatch" style="background:${s.color}"></span>
            <span>${escapeHtml(s.label)}</span>
          </div>
          <span class="legend-val">${escapeHtml(formatMoney(s.val, 'USD'))}</span>
        </div>`
      )
      .join(''),
  };
}

function buildSmoothPath(pts) {
  if (!pts.length) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const cpx = (prev.x + curr.x) / 2;
    d += ` C ${cpx.toFixed(1)} ${prev.y.toFixed(1)}, ${cpx.toFixed(1)} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }
  return d;
}

function renderCashFlowChart() {
  const data = getCashFlowSeries(ui.chartRange);
  const w = 560;
  const h = 210;
  const padL = 44;
  const padR = 14;
  const padT = 16;
  const padB = 30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxVal = Math.max(...data.map((d) => Math.max(d.inflow, d.expected)), 1000) * 1.18;
  const xAt = (i) => (data.length === 1 ? padL + plotW / 2 : padL + (i / (data.length - 1)) * plotW);
  const yAt = (v) => padT + plotH - (v / maxVal) * plotH;

  const inflowPts = data.map((d, i) => ({ x: xAt(i), y: yAt(d.inflow), ...d }));
  const expectedPts = data.map((d, i) => ({ x: xAt(i), y: yAt(d.expected), ...d }));

  const inflowLine = buildSmoothPath(inflowPts);
  const expectedLine = buildSmoothPath(expectedPts);
  const inflowArea = `${inflowLine} L ${inflowPts[inflowPts.length - 1].x.toFixed(1)} ${padT + plotH} L ${inflowPts[0].x.toFixed(1)} ${padT + plotH} Z`;
  const expectedArea = `${expectedLine} L ${expectedPts[expectedPts.length - 1].x.toFixed(1)} ${padT + plotH} L ${expectedPts[0].x.toFixed(1)} ${padT + plotH} Z`;

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const y = padT + plotH - f * plotH;
      const val = Math.round(maxVal * f);
      const lbl = val >= 1000 ? `$${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : `$${val}`;
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="var(--border-strong)" stroke-dasharray="3 4" stroke-width="1"></line>
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--text-faint)" font-family="var(--font-mono)">${lbl}</text>`;
    })
    .join('');

  const xLabels = data
    .map((d, i) => `<text x="${xAt(i).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="11" fill="var(--text-muted)" font-weight="500">${escapeHtml(d.label)}</text>`)
    .join('');

  const hoverCols = data
    .map((d, i) => {
      const x = xAt(i);
      const colW = plotW / Math.max(data.length, 1);
      return `<rect class="chart-hit-area" x="${(x - colW / 2).toFixed(1)}" y="${padT}" width="${colW.toFixed(1)}" height="${plotH}" fill="transparent"
        data-idx="${i}" data-label="${escapeHtml(d.label)}" data-inflow="${d.inflow}" data-expected="${d.expected}"
        data-px="${((x / w) * 100).toFixed(2)}" data-py="${((yAt(Math.max(d.inflow, d.expected)) / h) * 100).toFixed(2)}" style="cursor:crosshair"></rect>`;
    })
    .join('');

  const dots = inflowPts
    .map((p, i) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" fill="#EA580C" stroke="var(--bg-card)" stroke-width="2" class="cf-dot cf-inflow-${i}"></circle>`)
    .join('') +
    expectedPts
      .map((p, i) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" fill="#64748B" stroke="var(--bg-card)" stroke-width="2" class="cf-dot cf-expected-${i}"></circle>`)
      .join('');

  return `
    <div class="line-chart-container" id="cashflow-wrap">
      <svg class="line-chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Monthly cash flow dual-line area chart">
        <defs>
          <linearGradient id="gradInflow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#F97316" stop-opacity="0.24"></stop>
            <stop offset="100%" stop-color="#EA580C" stop-opacity="0"></stop>
          </linearGradient>
          <linearGradient id="gradExpected" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#64748B" stop-opacity="0.14"></stop>
            <stop offset="100%" stop-color="#64748B" stop-opacity="0"></stop>
          </linearGradient>
        </defs>
        ${gridLines}
        <path d="${expectedArea}" fill="url(#gradExpected)"></path>
        <path d="${inflowArea}" fill="url(#gradInflow)"></path>
        <path d="${expectedLine}" fill="none" stroke="#64748B" stroke-width="2.3" stroke-dasharray="6 4" stroke-linecap="round"></path>
        <path d="${inflowLine}" fill="none" stroke="#EA580C" stroke-width="2.8" stroke-linecap="round"></path>
        <line id="cf-crosshair" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" stroke="#EA580C" stroke-width="1" stroke-dasharray="3 3" opacity="0"></line>
        ${dots}
        ${xLabels}
        ${hoverCols}
      </svg>
      <div id="cf-tooltip" class="chart-tooltip" aria-hidden="true"></div>
    </div>
  `;
}

/* =========================================================================
   CSV Export Helper
   ========================================================================= */
function exportOverviewCsv() {
  const rows = buildActionQueueRows();
  const lines = [['Brand', 'Title', 'Amount/Scope', 'Category', 'Date', 'Status'].join(',')];
  rows.forEach((r) => {
    lines.push([r.brand, r.subtitle, r.amountLabel, r.category, r.dateISO, r.status]
      .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','));
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `creatoros-report-${getTodayISO()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Exported CSV report.', 'success');
}

/* =========================================================================
   Print Report (Export PDF via @media print)
   ========================================================================= */
function renderPrintReport() {
  const container = document.getElementById('print-report');
  if (!container) return;
  const m = computeMetrics();
  container.innerHTML = `
    <h1>CREATOROS — Business Health Report</h1>
    <p>Generated ${escapeHtml(formatDate(getTodayISO()))} · Workspace: ${escapeHtml(state.workspaceMode === 'team' ? 'Small Team' : 'Solo Creator')} · Role: ${escapeHtml(state.activeRole)} · Demo Data (static indicative FX rates).</p>
    <div class="print-kpi-row">
      <div class="print-kpi-box"><strong>Expected Revenue</strong><br/>${escapeHtml(formatMoney(m.expectedRevenueUSD, 'USD'))} USD eq.</div>
      <div class="print-kpi-box"><strong>Collected Revenue</strong><br/>${escapeHtml(formatMoney(m.collectedRevenueUSD, 'USD'))} USD eq.</div>
      <div class="print-kpi-box"><strong>Overdue Invoices</strong><br/>${escapeHtml(formatMoney(m.overdueUSD, 'USD'))} (${m.overdueInvoices.length})</div>
      <div class="print-kpi-box"><strong>Active Deals</strong><br/>${m.activeDeals.length} (${m.readyToConvertDeals.length} ready)</div>
    </div>
    <h2>Invoices Ledger</h2>
    <table>
      <thead><tr><th>Number</th><th>Brand</th><th>Status</th><th>Due</th><th>Amount</th><th>Balance</th></tr></thead>
      <tbody>
        ${state.invoices.map((i) => `<tr><td>${escapeHtml(i.number)}</td><td>${escapeHtml(i.brand)}</td><td>${escapeHtml(i.status)}</td><td>${escapeHtml(formatDate(i.dueDate))}</td><td>${escapeHtml(formatMoney(i.amount, i.currency))}</td><td>${escapeHtml(formatMoney(getInvoiceBalance(i), i.currency))}</td></tr>`).join('')}
      </tbody>
    </table>
    <h2>Deals Pipeline</h2>
    <table>
      <thead><tr><th>Brand</th><th>Title</th><th>Stage</th><th>Fee</th></tr></thead>
      <tbody>
        ${state.deals.map((d) => `<tr><td>${escapeHtml(d.brand)}</td><td>${escapeHtml(d.title)}</td><td>${escapeHtml(d.stage)}</td><td>${escapeHtml(formatMoney(d.proposedFee, d.currency))}</td></tr>`).join('')}
      </tbody>
    </table>
    <p style="font-size:10px;margin-top:16px;">Note: Agreement review tooling is workflow assistance only and does not constitute legal advice.</p>
  `;
}

/* =========================================================================
   Header, Navigation & Popovers
   ========================================================================= */
function renderTopNav(metrics) {
  const navItems = [
    { id: 'overview', label: 'Overview', icon: ICONS.overview },
    { id: 'deals', label: 'Deals', icon: ICONS.deals },
    { id: 'campaigns', label: 'Campaigns', icon: ICONS.campaigns },
    { id: 'finances', label: 'Finances', icon: ICONS.finances },
    { id: 'agreements', label: 'Agreements', icon: ICONS.agreements },
    { id: 'usage-rights', label: 'Usage Rights', icon: ICONS.rights },
    { id: 'activity', label: 'Activity', icon: ICONS.activity },
  ];

  const actor = getActiveActor();
  const notifItems = [];
  metrics.overdueInvoices.forEach((inv) => {
    notifItems.push({ tone: 'danger', title: `${inv.brand} overdue`, sub: `${inv.number} · ${formatMoney(getInvoiceBalance(inv), inv.currency)}`, entityType: 'invoice', entityId: inv.id });
  });
  metrics.licencesExpiring.forEach((ur) => {
    const d = daysUntil(ur.expiryDate);
    notifItems.push({ tone: d < 0 ? 'danger' : 'warning', title: `${ur.licensee} licence`, sub: d < 0 ? `Expired ${Math.abs(d)}d ago` : `Expires in ${d}d`, entityType: 'usage-right', entityId: ur.id });
  });
  metrics.pendingReviewDeliverables.slice(0, 2).forEach((del) => {
    notifItems.push({ tone: 'info', title: del.title, sub: `Status: ${del.status}`, entityType: 'deliverable', entityId: del.id });
  });

  const notifPopover = ui.openPopover === 'notif'
    ? `
      <div class="popover wide" role="dialog" aria-label="Notifications">
        <div class="popover-header">
          <span class="popover-title">Attention Queue (${notifItems.length})</span>
          <button class="btn-ghost" data-action="close-popover">Close</button>
        </div>
        ${notifItems.length ? notifItems.map((n) => `
          <button class="notif-item" data-action="open-entity" data-entity-type="${n.entityType}" data-entity-id="${n.entityId}">
            <span class="notif-icon ${n.tone}">${n.tone === 'info' ? ICONS.checkCircle : ICONS.alert}</span>
            <div>
              <div class="notif-text">${escapeHtml(n.title)}</div>
              <div class="notif-sub">${escapeHtml(n.sub)}</div>
            </div>
          </button>
        `).join('') : `<div class="empty-state" style="padding:18px"><p style="margin:0">All caught up.</p></div>`}
      </div>
    ` : '';

  const profilePopover = ui.openPopover === 'profile'
    ? `
      <div class="popover" role="dialog" aria-label="Workspace and role menu">
        <div class="popover-header">
          <div>
            <div class="popover-title">${escapeHtml(actor.name)}</div>
            <div class="notif-sub">${escapeHtml(actor.title)} · ${escapeHtml(state.activeRole)}</div>
          </div>
        </div>
        <div class="popover-section-label">Workspace Mode</div>
        <div class="menu-choice-group">
          <button class="menu-choice ${state.workspaceMode === 'solo' ? 'active' : ''}" data-action="set-workspace" data-mode="solo">Solo Creator ${state.workspaceMode === 'solo' ? '✓' : ''}</button>
          <button class="menu-choice ${state.workspaceMode === 'team' ? 'active' : ''}" data-action="set-workspace" data-mode="team">Small Team ${state.workspaceMode === 'team' ? '✓' : ''}</button>
        </div>
        <div class="popover-section-label">RBAC Role View</div>
        <div class="menu-choice-group">
          ${['Owner', 'Manager', 'Editor'].map((role) => `
            <button class="menu-choice ${state.activeRole === role ? 'active' : ''}" data-action="set-role" data-role="${role}">${role} ${state.activeRole === role ? '✓' : ''}</button>
          `).join('')}
        </div>
        <div class="menu-note">
          ${state.activeRole === 'Owner' ? 'Full access: deals, contracts, payments, renewals, and demo reset.' : state.activeRole === 'Manager' ? 'Can manage deals, campaigns, reviews, and drafts.' : 'Editor focus: deliverable updates and submissions; financial edits are locked.'}
        </div>
      </div>
    ` : '';

  const mobileTitles = {
    overview: 'Overview',
    deals: 'Deals',
    campaigns: 'Campaigns',
    finances: 'Finances',
    agreements: 'Agreements',
    'usage-rights': 'Usage Rights',
    activity: 'Activity',
  };

  return `
    <header class="top-nav">
      <button class="brand-lockup" data-action="goto-route" data-route="overview" aria-label="CREATOROS Home">
        <span class="brand-mark">${ICONS.logo}</span>
        <span class="brand-wordmark">CREATOROS</span>
        <span class="mobile-view-title">${escapeHtml(mobileTitles[ui.route] || 'CREATOROS')}</span>
      </button>

      <nav class="nav-pills" aria-label="Primary navigation">
        ${navItems.map((item) => `
          <button class="nav-pill ${ui.route === item.id ? 'active' : ''}" data-action="goto-route" data-route="${item.id}" aria-current="${ui.route === item.id ? 'page' : 'false'}">
            ${item.icon}<span>${escapeHtml(item.label)}</span>
          </button>
        `).join('')}
      </nav>

      <div class="nav-actions">
        <button class="icon-circle-btn" data-action="focus-search" title="Search workspace" aria-label="Search workspace">${ICONS.search}</button>
        <button class="icon-circle-btn desktop-only-btn" data-action="toggle-theme" title="Toggle light or dark theme" aria-label="Toggle light or dark theme">${ui.theme === 'dark' ? ICONS.sun : ICONS.moon}</button>
        <button class="icon-circle-btn" data-action="toggle-popover" data-popover="notif" title="Notifications" aria-label="Notifications">
          ${ICONS.bell}
          ${metrics.alertCount > 0 ? `<span class="notif-dot" aria-label="${metrics.alertCount} alerts"></span>` : ''}
        </button>
        <button class="avatar-btn" data-action="toggle-popover" data-popover="profile" title="Workspace & role switcher (${escapeHtml(state.activeRole)})" aria-label="Account and role switcher">
          ${escapeHtml(brandInitials(actor.name))}
        </button>
        ${notifPopover}
        ${profilePopover}
      </div>
    </header>
  `;
}

function renderMobileBottomNav() {
  const tabs = [
    { id: 'overview', label: 'Overview', icon: ICONS.overview },
    { id: 'deals', label: 'Deals', icon: ICONS.deals },
    { id: 'finances', label: 'Finances', icon: ICONS.finances },
    { id: 'agreements', label: 'Agreements', icon: ICONS.agreements },
  ];
  const isMoreActive = ['campaigns', 'usage-rights', 'activity'].includes(ui.route) || ui.modal?.type === 'more-sheet';
  return `
    <nav class="mobile-bottom-nav" aria-label="Mobile navigation">
      ${tabs.map((t) => `
        <button class="bottom-nav-item ${ui.route === t.id ? 'active' : ''}" data-action="goto-route" data-route="${t.id}" aria-current="${ui.route === t.id ? 'page' : 'false'}">
          <span class="bottom-nav-icon-wrap">${t.icon}</span>
          <span>${escapeHtml(t.label)}</span>
        </button>
      `).join('')}
      <button class="bottom-nav-item ${isMoreActive ? 'active' : ''}" data-action="open-more-sheet" aria-label="More navigation and actions">
        <span class="bottom-nav-icon-wrap">${ICONS.more}</span>
        <span>More</span>
      </button>
    </nav>
  `;
}

function renderPageHeader() {
  const copy = {
    overview: { title: 'Dashboard Overview', sub: 'Your creator business health at a glance, with AI-driven insights and trends.' },
    deals: { title: 'Deals Pipeline', sub: 'Track sponsor opportunities from inbound pitch through confirmed campaign kickoff.' },
    campaigns: { title: 'Campaigns & Deliverables', sub: 'Strict review gating ensures Submitted, Approved, and Published stay distinct.' },
    finances: { title: 'Finances Ledger', sub: 'Multi-currency invoices, recorded payments, and production expenses.' },
    agreements: { title: 'Agreements & Contracts', sub: 'Versioned PDF hashes, extraction history, and field-level verification logs.' },
    'usage-rights': { title: 'Usage Rights Register', sub: 'Monitor organic and paid ad licensing windows before rights lapse.' },
    activity: { title: 'Activity Audit Log', sub: 'Chronological record of actions across deals, deliverables, contracts, and payments.' },
  }[ui.route] || { title: 'Dashboard Overview', sub: '' };

  const primaryActionBtn = ui.route === 'deals'
    ? `<button class="btn-primary" data-action="open-new-deal" ${!canPerform('create-deal') ? 'disabled' : ''}>${ICONS.plus} New Deal</button>`
    : ui.route === 'finances'
      ? `<button class="btn-primary" data-action="${ui.financesTab === 'expenses' ? 'open-new-expense' : 'open-new-invoice'}" ${!canPerform('edit-finance') ? 'disabled' : ''}>${ICONS.plus} ${ui.financesTab === 'expenses' ? 'Log Expense' : 'New Invoice'}</button>`
      : ui.route === 'campaigns'
        ? `<button class="btn-primary" data-action="open-new-deliverable" ${!canPerform('create-deliverable') ? 'disabled' : ''}>${ICONS.plus} Add Deliverable</button>`
        : ui.route === 'usage-rights'
          ? `<button class="btn-primary" data-action="open-new-licence" ${!canPerform('edit-rights') ? 'disabled' : ''}>${ICONS.plus} Add Licence</button>`
          : '';

  return `
    <section class="page-header">
      <div class="page-heading">
        <h1 class="page-title">${escapeHtml(copy.title)}</h1>
        <p class="page-subtitle">${escapeHtml(copy.sub)}</p>
      </div>
      <div class="page-controls">
        <form class="search-pill" data-form="global-search" role="search">
          <input id="global-search-input" type="search" placeholder="Ask me anything..." value="${escapeHtml(ui.searchQuery)}" aria-label="Search brands, invoices, deals, or deliverables" />
          <button type="submit" class="search-submit-btn" aria-label="Run search">${ICONS.search}</button>
        </form>
        <select class="pill-select" data-action="set-date-range" aria-label="Select date range">
          ${['Dec 2026', 'Last 30 Days', 'Q4 2026', 'All 2026'].map((opt) => `<option value="${opt}" ${ui.dateRange === opt ? 'selected' : ''}>${opt}</option>`).join('')}
        </select>
        ${primaryActionBtn}
        <button class="icon-circle-btn" data-action="export-pdf" title="Export PDF report" aria-label="Export PDF report">${ICONS.print}</button>
        <button class="icon-circle-btn" data-action="open-reset-modal" title="Reset demo data" aria-label="Reset demo data">${ICONS.refresh}</button>
      </div>
    </section>
  `;
}

/* =========================================================================
   Overview — 12-Column Bento Grid
   ========================================================================= */
function renderOverview(metrics) {
  const donut = renderDonutChart(metrics);

  // Deal stage breakdown
  const stageCounts = {
    negotiating: state.deals.filter((d) => ['New Opportunity', 'Contacted', 'Negotiating'].includes(d.stage)).length,
    pending: state.deals.filter((d) => d.stage === 'Agreement Pending').length,
    confirmed: state.deals.filter((d) => d.stage === 'Confirmed').length,
    inprogress: state.deals.filter((d) => d.stage === 'In Progress').length,
    completed: state.deals.filter((d) => d.stage === 'Completed').length,
  };
  const totalDeals = state.deals.length || 1;
  const readyDeal = metrics.readyToConvertDeals[0] || null;
  const urgentInv = metrics.overdueInvoices[0] || null;

  // Filtered Action Queue / Latest Transactions table
  const q = ui.searchQuery.trim().toLowerCase();
  const filteredRows = buildActionQueueRows().filter((r) => {
    if (ui.queueFilter === 'Invoice' && r.category !== 'Invoice') return false;
    if (ui.queueFilter === 'Deliverable' && r.category !== 'Deliverable') return false;
    if (ui.queueFilter === 'Licence' && r.category !== 'Licence') return false;
    if (ui.queueFilter === 'week') {
      const diff = daysUntil(r.dateISO);
      if (diff > 10 && diff < -20) return false;
    }
    if (q) {
      return `${r.brand} ${r.subtitle} ${r.category} ${r.status}`.toLowerCase().includes(q);
    }
    return true;
  });

  const aiMsg = urgentInv
    ? `You have ${formatMoney(metrics.overdueUSD, 'USD')} past due across ${metrics.overdueInvoices.length} invoice${metrics.overdueInvoices.length === 1 ? '' : 's'}. Follow up with ${urgentInv.brand} to clear your overdue balance.`
    : `All invoices are current! You have ${metrics.pendingReviewDeliverables.length} deliverables waiting for review and ${metrics.licencesExpiring.length} licences nearing expiry.`;

  return `
    <div class="bento-grid">
      <!-- KPI 1: Expected Revenue -->
      <article class="card kpi-card col-kpi-1" data-action="goto-route" data-route="deals">
        <div class="kpi-top">
          <span class="kpi-label">Expected Revenue</span>
          <span class="kpi-icon-badge">${ICONS.dollar}</span>
        </div>
        <div class="kpi-value">${escapeHtml(formatMoney(Math.round(metrics.expectedRevenueUSD), 'USD'))}</div>
        <div class="kpi-footer">
          <span class="delta-pill positive">USD eq. estimate</span>
          <span class="kpi-hint">${metrics.activeDeals.length} active deals</span>
        </div>
      </article>

      <!-- KPI 2: Collected Revenue -->
      <article class="card kpi-card col-kpi-2" data-action="goto-route" data-route="finances">
        <div class="kpi-top">
          <span class="kpi-label">Collected Revenue</span>
          <span class="kpi-icon-badge">${ICONS.checkCircle}</span>
        </div>
        <div class="kpi-value">${escapeHtml(formatMoney(Math.round(metrics.collectedRevenueUSD), 'USD'))}</div>
        <div class="kpi-footer">
          <span class="delta-pill positive">+${metrics.paidPaymentCount} cleared</span>
          <span class="kpi-hint">Recorded payouts</span>
        </div>
      </article>

      <!-- KPI 3: Overdue Invoices -->
      <article class="card kpi-card col-kpi-3" data-action="open-overdue-first">
        <div class="kpi-top">
          <span class="kpi-label">Overdue Invoices</span>
          <span class="kpi-icon-badge">${ICONS.alert}</span>
        </div>
        <div class="kpi-value">${escapeHtml(formatMoney(Math.round(metrics.overdueUSD), 'USD'))}</div>
        <div class="kpi-footer">
          <span class="delta-pill ${metrics.overdueInvoices.length ? 'negative' : 'positive'}">
            ${metrics.overdueInvoices.length} past due
          </span>
          <span class="kpi-hint">${metrics.overdueInvoices.length ? 'Follow up now' : 'All settled'}</span>
        </div>
      </article>

      <!-- Top-Right Column: Revenue & Expense Breakdown Donut -->
      <article class="card col-breakdown">
        <div class="card-head">
          <div>
            <h2 class="card-title">Revenue &amp; Expenses</h2>
            <p class="card-sub">Cross-currency USD eq.</p>
          </div>
          <button class="icon-circle-btn sm" data-action="goto-route" data-route="finances" title="Open Finances" aria-label="Open Finances">${ICONS.arrowRight}</button>
        </div>
        ${donut.svg}
        <div class="legend-list">${donut.legend}</div>
        <div class="soft-insight-foot">
          ${ICONS.sparkle}
          <span>Indicative FX rates used for summary math. Actual payouts settle in invoice currency.</span>
        </div>
      </article>

      <!-- Middle Row Left: Monthly Cash Flow Dual-Line Area Chart -->
      <article class="card col-cashflow">
        <div class="card-head">
          <div>
            <h2 class="card-title">Monthly Cash Flow</h2>
            <p class="card-sub">Collected payouts vs. expected schedule</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <select class="pill-select compact" data-action="set-chart-range" aria-label="Chart date range">
              ${['Jul – Dec 2026', 'Last 3 Months', 'All 2026'].map((opt) => `<option value="${opt}" ${ui.chartRange === opt ? 'selected' : ''}>${opt}</option>`).join('')}
            </select>
            <button class="icon-circle-btn sm" data-action="export-csv" title="Download CSV" aria-label="Download CSV">${ICONS.download}</button>
          </div>
        </div>
        <div class="chart-legend-inline">
          <span><i class="chart-dot" style="background:#EA580C"></i>Collected Inflow</span>
          <span><i class="chart-dot" style="background:#64748B"></i>Expected / Pending</span>
        </div>
        ${renderCashFlowChart()}
      </article>

      <!-- Middle Row Center: Featured Orange-Gradient AI Insight Card -->
      <article class="ai-featured-card col-ai-featured">
        <svg class="ai-wave-bg" viewBox="0 0 360 320" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-20 220 C80 140, 180 280, 380 150 L380 340 L-20 340 Z" fill="rgba(255,255,255,0.22)"></path>
          <path d="M-20 270 C110 190, 220 310, 380 210 L380 340 L-20 340 Z" fill="rgba(255,255,255,0.16)"></path>
          <circle cx="310" cy="44" r="78" fill="rgba(255,255,255,0.14)"></circle>
        </svg>
        <div class="ai-featured-content">
          <div>
            <span class="ai-pill-tag">${ICONS.sparkle} AI Insight</span>
          </div>
          <div>
            <p class="ai-featured-msg">${escapeHtml(aiMsg)}</p>
            <p class="ai-featured-sub">Simulated assistant insight computed from local workspace records.</p>
          </div>
          <div class="ai-featured-actions">
            ${urgentInv
              ? `<button class="btn-white" data-action="open-entity" data-entity-type="invoice" data-entity-id="${urgentInv.id}">Record payment</button>`
              : `<button class="btn-white" data-action="goto-route" data-route="campaigns">Review queue</button>`}
          </div>
        </div>
      </article>

      <!-- Bottom Row Left: Pipeline / Active Deals Card -->
      <article class="card col-pipeline">
        <div class="card-head">
          <div style="display:flex;align-items:center;gap:12px;">
            <span class="kpi-icon-badge" style="width:40px;height:40px;border-radius:12px;">${ICONS.briefcase}</span>
            <div>
              <h2 class="card-title">Pipeline / Active Deals</h2>
              <p class="card-sub">Stage distribution</p>
            </div>
          </div>
          <button class="btn-secondary btn-sm" data-action="goto-route" data-route="deals">View all</button>
        </div>

        <div class="pipeline-metric-row">
          <span class="pipeline-big">${metrics.activeDeals.length} Active Deals</span>
          <span class="pipeline-big-sub">${metrics.readyToConvertDeals.length} ready to convert</span>
        </div>

        <div class="segmented-bar" role="group" aria-label="Deal stages distribution">
          ${stageCounts.negotiating ? `<button class="seg-slice seg-negotiating" style="flex:${stageCounts.negotiating}" data-action="filter-deals-stage" data-stage="Negotiating" title="Negotiating (${stageCounts.negotiating})"></button>` : ''}
          ${stageCounts.pending ? `<button class="seg-slice seg-pending" style="flex:${stageCounts.pending}" data-action="filter-deals-stage" data-stage="Agreement Pending" title="Agreement Pending (${stageCounts.pending})"></button>` : ''}
          ${stageCounts.confirmed ? `<button class="seg-slice seg-confirmed" style="flex:${stageCounts.confirmed}" data-action="filter-deals-stage" data-stage="Confirmed" title="Confirmed (${stageCounts.confirmed})"></button>` : ''}
          ${stageCounts.inprogress ? `<button class="seg-slice seg-inprogress" style="flex:${stageCounts.inprogress}" data-action="filter-deals-stage" data-stage="In Progress" title="In Progress (${stageCounts.inprogress})"></button>` : ''}
          ${stageCounts.completed ? `<button class="seg-slice seg-completed" style="flex:${stageCounts.completed}" data-action="filter-deals-stage" data-stage="Completed" title="Completed (${stageCounts.completed})"></button>` : ''}
        </div>

        <div class="stage-legend">
          <button class="stage-chip-btn" data-action="filter-deals-stage" data-stage="Negotiating"><i class="stage-dot" style="background:#fed7aa"></i>Negotiating (${stageCounts.negotiating})</button>
          <button class="stage-chip-btn" data-action="filter-deals-stage" data-stage="Agreement Pending"><i class="stage-dot" style="background:#fb923c"></i>Pending (${stageCounts.pending})</button>
          <button class="stage-chip-btn" data-action="filter-deals-stage" data-stage="Confirmed"><i class="stage-dot" style="background:#f97316"></i>Confirmed (${stageCounts.confirmed})</button>
          <button class="stage-chip-btn" data-action="filter-deals-stage" data-stage="In Progress"><i class="stage-dot" style="background:#ea580c"></i>Active (${stageCounts.inprogress})</button>
          <button class="stage-chip-btn" data-action="filter-deals-stage" data-stage="Completed"><i class="stage-dot" style="background:#10b981"></i>Done (${stageCounts.completed})</button>
        </div>

        <div class="mini-ai-box">
          <div>
            <div class="mini-ai-title">${ICONS.sparkle} AI Insight</div>
            <div class="mini-ai-text">
              ${readyDeal
                ? `<strong>${escapeHtml(readyDeal.brand)}</strong> (${escapeHtml(formatMoney(readyDeal.proposedFee, readyDeal.currency))}) is confirmed with a signed SOW. Convert it to launch deliverables.`
                : `Every confirmed deal has been converted into an active campaign.`}
            </div>
          </div>
          ${readyDeal
            ? `<button class="btn-primary btn-sm" data-action="convert-deal" data-id="${readyDeal.id}" ${!canPerform('convert-deal') ? 'disabled' : ''}>Convert Deal</button>`
            : `<button class="btn-primary btn-sm" data-action="open-new-deal" ${!canPerform('create-deal') ? 'disabled' : ''}>New Deal</button>`}
        </div>
      </article>

      <!-- Bottom Row Right: Latest Transactions / Action Queue -->
      <article class="card col-transactions">
        <div class="card-head">
          <div>
            <h2 class="card-title">Latest Transactions &amp; Action Queue</h2>
            <p class="card-sub">Click any row to inspect, record payment, review, or renew</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <select class="pill-select compact" data-action="set-queue-filter" aria-label="Filter action queue">
              <option value="all" ${ui.queueFilter === 'all' ? 'selected' : ''}>All Items</option>
              <option value="week" ${ui.queueFilter === 'week' ? 'selected' : ''}>Last Week</option>
              <option value="Invoice" ${ui.queueFilter === 'Invoice' ? 'selected' : ''}>Invoices</option>
              <option value="Deliverable" ${ui.queueFilter === 'Deliverable' ? 'selected' : ''}>Deliverables</option>
              <option value="Licence" ${ui.queueFilter === 'Licence' ? 'selected' : ''}>Licences</option>
            </select>
            <button class="icon-circle-btn sm" data-action="export-csv" title="Export queue CSV" aria-label="Export queue CSV">${ICONS.download}</button>
          </div>
        </div>

        ${filteredRows.length ? `
          <div class="aq-table-view">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th class="num">Amount</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${filteredRows.slice(0, 7).map((row) => `
                  <tr data-action="open-entity" data-entity-type="${row.entityType}" data-entity-id="${row.entityId}">
                    <td>
                      <div class="row-entity">
                        <span class="brand-avatar" style="background:${brandColor(row.brand)}">${escapeHtml(brandInitials(row.brand))}</span>
                        <div style="min-width:0">
                          <div class="row-name">${escapeHtml(row.title)}</div>
                          <div class="row-sub">${escapeHtml(row.subtitle)}</div>
                        </div>
                      </div>
                    </td>
                    <td class="num ${row.amountTone}">${escapeHtml(row.amountLabel)}</td>
                    <td>${escapeHtml(row.category)}</td>
                    <td class="tabular">${escapeHtml(row.dateLabel)}</td>
                    <td><span class="status-pill ${statusClass(row.status)}">${escapeHtml(row.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="aq-list-view" role="list">
            ${filteredRows.slice(0, 7).map((row) => `
              <button type="button" class="aq-card" role="listitem" data-action="open-entity" data-entity-type="${row.entityType}" data-entity-id="${row.entityId}">
                <div class="aq-card-left">
                  <span class="brand-avatar" style="background:${brandColor(row.brand)}">${escapeHtml(brandInitials(row.brand))}</span>
                  <div class="aq-card-mid">
                    <div class="aq-card-name">${escapeHtml(row.title)}</div>
                    <div class="aq-card-meta">${escapeHtml(row.category)} · ${escapeHtml(row.dateLabel)}</div>
                  </div>
                </div>
                <div class="aq-card-right">
                  <div class="aq-card-figures">
                    <span class="aq-card-amount ${row.amountTone}">${escapeHtml(row.amountLabel)}</span>
                    <span class="status-pill ${statusClass(row.status)}">${escapeHtml(row.status)}</span>
                  </div>
                  <span class="aq-card-chevron" aria-hidden="true">${ICONS.chevronRight}</span>
                </div>
              </button>
            `).join('')}
          </div>
        ` : `<div class="empty-state"><h3>No matching records</h3><p>Try clearing your search or switching category filter.</p></div>`}
      </article>
    </div>
  `;
}

/* =========================================================================
   Secondary Views
   ========================================================================= */
function renderDealsView() {
  const q = ui.searchQuery.trim().toLowerCase();
  const filtered = state.deals.filter((d) => {
    if (ui.dealStageFilter !== 'All' && d.stage !== ui.dealStageFilter) return false;
    if (q) return `${d.brand} ${d.title} ${d.contactName} ${d.stage}`.toLowerCase().includes(q);
    return true;
  });

  const stageList = ['All', 'Negotiating', 'Agreement Pending', 'Confirmed', 'In Progress', 'Completed'];

  const body = ui.dealsView === 'pipeline'
    ? `
      <div class="kanban-grid">
        ${['Negotiating', 'Agreement Pending', 'Confirmed', 'In Progress', 'Completed'].map((stage) => {
          const items = filtered.filter((d) => d.stage === stage);
          return `
            <div class="kanban-col">
              <div class="kanban-col-head"><span>${escapeHtml(stage)}</span><span class="tabular" style="color:var(--text-muted)">${items.length}</span></div>
              ${items.length ? items.map((d) => `
                <div class="kanban-card" data-action="open-entity" data-entity-type="deal" data-entity-id="${d.id}">
                  <div class="kanban-brand">${escapeHtml(d.brand)}</div>
                  <div class="kanban-title">${escapeHtml(d.title)}</div>
                  <div class="kanban-foot">
                    <strong>${escapeHtml(formatMoney(d.proposedFee, d.currency))}</strong>
                    <span>${escapeHtml(formatShortDate(d.expectedCloseDate))}</span>
                  </div>
                </div>
              `).join('') : `<div style="font-size:0.78rem;color:var(--text-faint);padding:12px 4px">No deals</div>`}
            </div>
          `;
        }).join('')}
      </div>
    `
    : `
      <div class="card">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr><th>Brand &amp; Deal</th><th>Contact</th><th>Stage</th><th class="num">Fee</th><th>Campaign</th></tr>
            </thead>
            <tbody>
              ${filtered.map((d) => `
                <tr data-action="open-entity" data-entity-type="deal" data-entity-id="${d.id}">
                  <td>
                    <div class="row-entity">
                      <span class="brand-avatar" style="background:${brandColor(d.brand)}">${escapeHtml(brandInitials(d.brand))}</span>
                      <div><div class="row-name">${escapeHtml(d.brand)}</div><div class="row-sub">${escapeHtml(d.title)}</div></div>
                    </div>
                  </td>
                  <td><div style="font-weight:600;color:var(--text-primary)">${escapeHtml(d.contactName)}</div><div class="row-sub">${escapeHtml(d.contactEmail)}</div></td>
                  <td><span class="status-pill ${statusClass(d.stage)}">${escapeHtml(d.stage)}</span></td>
                  <td class="num amt-neu">${escapeHtml(formatMoney(d.proposedFee, d.currency))}</td>
                  <td>${d.campaignId ? `<span class="status-pill completed">Active</span>` : d.stage === 'Confirmed' ? `<button class="btn-primary btn-sm" data-action="convert-deal" data-id="${d.id}" ${!canPerform('convert-deal') ? 'disabled' : ''}>Convert</button>` : `<span style="color:var(--text-faint);font-size:0.78rem">—</span>`}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

  return `
    <div class="filter-bar">
      <div class="pill-tabs">
        ${stageList.map((st) => `<button class="pill-tab ${ui.dealStageFilter === st ? 'active' : ''}" data-action="set-deal-stage-filter" data-stage="${st}">${escapeHtml(st)}</button>`).join('')}
      </div>
      <div class="pill-tabs">
        <button class="pill-tab ${ui.dealsView === 'table' ? 'active' : ''}" data-action="set-deals-view" data-view="table">Table</button>
        <button class="pill-tab ${ui.dealsView === 'pipeline' ? 'active' : ''}" data-action="set-deals-view" data-view="pipeline">Pipeline</button>
      </div>
    </div>
    ${body}
  `;
}

function renderCampaignsView() {
  const q = ui.searchQuery.trim().toLowerCase();
  const deliverables = state.deliverables.filter((del) => {
    const cmp = state.campaigns.find((c) => c.id === del.campaignId);
    if (q) return `${del.title} ${del.platform} ${del.assignee} ${del.status} ${cmp?.brand || ''}`.toLowerCase().includes(q);
    return true;
  });

  return `
    <div class="campaign-grid">
      ${state.campaigns.map((c) => {
        const cDels = state.deliverables.filter((d) => d.campaignId === c.id);
        const done = cDels.filter((d) => ['Approved', 'Published', 'Completed'].includes(d.status)).length;
        return `
          <article class="card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;">
              <span style="font-size:0.76rem;font-weight:700;color:var(--blue-600)">${escapeHtml(c.brand)}</span>
              <span class="delta-pill info">${done}/${cDels.length} approved+</span>
            </div>
            <h2 class="card-title" style="margin-bottom:6px">${escapeHtml(c.title)}</h2>
            <p class="card-sub" style="margin-bottom:12px">${escapeHtml(c.summary)}</p>
            <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-muted);" class="tabular">
              <strong>${escapeHtml(formatMoney(c.budget, c.currency))}</strong>
              <span>Target: ${escapeHtml(formatShortDate(c.targetEndDate))}</span>
            </div>
          </article>
        `;
      }).join('')}
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">Deliverables Register</h2>
          <p class="card-sub">Workflow gate: Submitted ≠ Approved ≠ Published</p>
        </div>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Deliverable</th><th>Brand</th><th>Platform</th><th>Assignee</th><th>Due</th><th>Status</th></tr></thead>
          <tbody>
            ${deliverables.map((d) => {
              const cmp = state.campaigns.find((c) => c.id === d.campaignId);
              return `
                <tr data-action="open-entity" data-entity-type="deliverable" data-entity-id="${d.id}">
                  <td><div class="row-name">${escapeHtml(d.title)}</div><div class="row-sub">${escapeHtml(d.brief.slice(0, 56))}…</div></td>
                  <td>${escapeHtml(cmp?.brand || '—')}</td>
                  <td>${escapeHtml(d.platform)}</td>
                  <td>${escapeHtml(d.assignee)}</td>
                  <td class="tabular">${escapeHtml(formatShortDate(d.deadline))}</td>
                  <td><span class="status-pill ${statusClass(d.status)}">${escapeHtml(d.status)}</span></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderFinancesView(metrics) {
  const q = ui.searchQuery.trim().toLowerCase();
  const invFiltered = state.invoices.filter((i) => {
    if (ui.invoiceStatusFilter !== 'All' && i.status !== ui.invoiceStatusFilter) return false;
    if (q) return `${i.number} ${i.brand} ${i.title} ${i.status}`.toLowerCase().includes(q);
    return true;
  });
  const expFiltered = state.expenses.filter((e) => !q || `${e.description} ${e.vendor} ${e.category}`.toLowerCase().includes(q));

  return `
    <div class="mini-kpi-grid">
      <div class="mini-kpi-card"><div class="mini-kpi-lbl">Collected (USD eq.)</div><div class="mini-kpi-val" style="color:var(--emerald-600)">${escapeHtml(formatMoney(Math.round(metrics.collectedRevenueUSD), 'USD'))}</div></div>
      <div class="mini-kpi-card"><div class="mini-kpi-lbl">Overdue Balance</div><div class="mini-kpi-val" style="color:var(--rose-600)">${escapeHtml(formatMoney(Math.round(metrics.overdueUSD), 'USD'))}</div></div>
      <div class="mini-kpi-card"><div class="mini-kpi-lbl">Total Expenses</div><div class="mini-kpi-val">${escapeHtml(formatMoney(Math.round(metrics.expensesUSD), 'USD'))}</div></div>
      <div class="mini-kpi-card"><div class="mini-kpi-lbl">Net Cash Flow</div><div class="mini-kpi-val">${escapeHtml(formatMoney(Math.round(metrics.collectedRevenueUSD - metrics.expensesUSD), 'USD'))}</div></div>
    </div>

    <div class="filter-bar">
      <div class="pill-tabs">
        <button class="pill-tab ${ui.financesTab === 'invoices' ? 'active' : ''}" data-action="set-finances-tab" data-tab="invoices">Invoices (${state.invoices.length})</button>
        <button class="pill-tab ${ui.financesTab === 'expenses' ? 'active' : ''}" data-action="set-finances-tab" data-tab="expenses">Expenses (${state.expenses.length})</button>
      </div>
      ${ui.financesTab === 'invoices' ? `
        <div class="pill-tabs">
          ${['All', 'Overdue', 'Partially Paid', 'Sent', 'Draft', 'Paid'].map((st) => `<button class="pill-tab ${ui.invoiceStatusFilter === st ? 'active' : ''}" data-action="set-invoice-filter" data-status="${st}">${st}</button>`).join('')}
        </div>
      ` : ''}
    </div>

    <div class="card">
      <div class="table-scroll">
        ${ui.financesTab === 'invoices' ? `
          <table class="data-table">
            <thead><tr><th>Invoice</th><th>Brand</th><th class="num">Total</th><th class="num">Balance</th><th>Due</th><th>Status</th></tr></thead>
            <tbody>
              ${invFiltered.map((i) => {
                const bal = getInvoiceBalance(i);
                return `
                  <tr data-action="open-entity" data-entity-type="invoice" data-entity-id="${i.id}">
                    <td class="mono" style="font-weight:600;color:var(--text-primary)">${escapeHtml(i.number)}</td>
                    <td><div class="row-name">${escapeHtml(i.brand)}</div><div class="row-sub">${escapeHtml(i.title)}</div></td>
                    <td class="num amt-neu">${escapeHtml(formatMoney(i.amount, i.currency))}</td>
                    <td class="num ${bal > 0 && i.status === 'Overdue' ? 'amt-neg' : 'amt-neu'}">${escapeHtml(formatMoney(bal, i.currency))}</td>
                    <td class="tabular">${escapeHtml(formatShortDate(i.dueDate))}</td>
                    <td><span class="status-pill ${statusClass(i.status)}">${escapeHtml(i.status)}</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        ` : `
          <table class="data-table">
            <thead><tr><th>Description</th><th>Vendor</th><th>Category</th><th>Date</th><th class="num">Amount</th></tr></thead>
            <tbody>
              ${expFiltered.map((e) => `
                <tr>
                  <td><div class="row-name">${escapeHtml(e.description)}</div></td>
                  <td>${escapeHtml(e.vendor)}</td>
                  <td>${escapeHtml(e.category)}</td>
                  <td class="tabular">${escapeHtml(formatShortDate(e.date))}</td>
                  <td class="num amt-neg">-${escapeHtml(formatMoney(e.amount, e.currency))}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `}
      </div>
    </div>
  `;
}

function renderAgreementsView() {
  const q = ui.searchQuery.trim().toLowerCase();
  const list = state.agreements.filter((a) => !q || `${a.brand} ${a.title} ${a.status} ${a.verificationStatus}`.toLowerCase().includes(q));
  return `
    <div class="disclaimer-banner" role="note">
      ${ICONS.alert}
      <div><strong>Not legal advice:</strong> Agreement extraction runs in this MVP are simulated locally for workflow illustration. Always verify compensation, exclusivity, and licensing terms directly against the executed PDF or with qualified legal counsel.</div>
    </div>
    <div class="card">
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Agreement</th><th>Version &amp; Hash</th><th>Extraction Runs</th><th>Status</th><th>Verification</th></tr></thead>
          <tbody>
            ${list.map((a) => `
              <tr data-action="open-entity" data-entity-type="agreement" data-entity-id="${a.id}">
                <td><div class="row-name">${escapeHtml(a.brand)}</div><div class="row-sub">${escapeHtml(a.title)}</div></td>
                <td class="mono" style="font-size:0.76rem">${escapeHtml(a.attachment?.versionLabel || 'v1')} · ${escapeHtml(a.attachment?.shortHash || '—')}</td>
                <td class="tabular">${a.extractionHistory.length} run${a.extractionHistory.length === 1 ? '' : 's'}</td>
                <td><span class="status-pill ${statusClass(a.status)}">${escapeHtml(a.status)}</span></td>
                <td><span class="status-pill ${statusClass(a.verificationStatus)}">${escapeHtml(a.verificationStatus)}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderUsageRightsView() {
  const q = ui.searchQuery.trim().toLowerCase();
  const list = state.usageRights.filter((u) => !q || `${u.licensee} ${u.assetTitle} ${u.usageType} ${u.renewalStatus}`.toLowerCase().includes(q));
  return `
    <div class="card">
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Asset &amp; Licensee</th><th>Usage Type</th><th>Platforms</th><th>Expiry</th><th>Status</th></tr></thead>
          <tbody>
            ${list.map((u) => {
              const d = daysUntil(u.expiryDate);
              const badgeLabel = u.renewalStatus === 'Renewed' ? `Renewed · ${d}d` : d < 0 ? `Expired ${Math.abs(d)}d ago` : d <= 30 ? `Expiring in ${d}d` : `${d}d left`;
              return `
                <tr data-action="open-entity" data-entity-type="usage-right" data-entity-id="${u.id}">
                  <td><div class="row-name">${escapeHtml(u.licensee)}</div><div class="row-sub">${escapeHtml(u.assetTitle)}</div></td>
                  <td>${escapeHtml(u.usageType)}</td>
                  <td>${escapeHtml(u.platforms)}</td>
                  <td class="tabular">${escapeHtml(formatDate(u.expiryDate))}</td>
                  <td><span class="status-pill ${statusClass(u.renewalStatus === 'Renewed' ? 'Renewed' : d < 0 ? 'Expired' : d <= 30 ? 'Expiring' : 'Active')}">${escapeHtml(badgeLabel)}</span></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderActivityView() {
  const q = ui.searchQuery.trim().toLowerCase();
  const cats = ['All', 'Deals', 'Campaigns', 'Agreements', 'Finances', 'Usage Rights'];
  const list = state.activityLog.filter((act) => {
    if (ui.activityFilter !== 'All' && act.category !== ui.activityFilter) return false;
    if (q) return `${act.summary} ${act.actor} ${act.category}`.toLowerCase().includes(q);
    return true;
  });

  return `
    <div class="filter-bar">
      <div class="pill-tabs">
        ${cats.map((c) => `<button class="pill-tab ${ui.activityFilter === c ? 'active' : ''}" data-action="set-activity-filter" data-cat="${c}">${c}</button>`).join('')}
      </div>
    </div>
    <div class="card">
      <div class="timeline-list">
        ${list.length ? list.map((act) => `
          <div class="timeline-item" data-action="open-entity" data-entity-type="${escapeHtml(act.entityType)}" data-entity-id="${escapeHtml(act.entityId)}">
            <div>
              <div style="font-size:0.86rem;font-weight:600;color:var(--text-primary)">${escapeHtml(act.summary)}</div>
              <div style="font-size:0.75rem;color:var(--text-muted);margin-top:3px">${escapeHtml(act.actor)} · ${escapeHtml(act.role)} · ${escapeHtml(act.category)}</div>
            </div>
            <span class="tabular" style="font-size:0.75rem;color:var(--text-faint);white-space:nowrap">${escapeHtml(formatRelativeTime(act.timestamp))}</span>
          </div>
        `).join('') : `<div class="empty-state"><h3>No activity matches</h3><p>Try another category or clear search.</p></div>`}
      </div>
    </div>
  `;
}

/* =========================================================================
   Slide-Over Drawers
   ========================================================================= */
function renderDrawer() {
  if (!ui.drawer) return '';
  const { type, id } = ui.drawer;
  let title = '';
  let sub = '';
  let body = '';
  let footer = `<button class="btn-secondary" data-action="close-overlay">Close</button>`;
  let wide = false;

  if (type === 'deal') {
    const d = state.deals.find((x) => x.id === id);
    if (!d) return '';
    title = d.brand;
    sub = d.title;
    body = `
      <div class="detail-section">
        <div class="detail-section-title"><span>Commercial Summary</span><span class="status-pill ${statusClass(d.stage)}">${escapeHtml(d.stage)}</span></div>
        <div class="kv-grid">
          <div><div class="kv-label">Proposed Fee</div><div class="kv-val tabular">${escapeHtml(formatMoney(d.proposedFee, d.currency))}</div></div>
          <div><div class="kv-label">Target Close</div><div class="kv-val">${escapeHtml(formatDate(d.expectedCloseDate))}</div></div>
          <div><div class="kv-label">Contact</div><div class="kv-val">${escapeHtml(d.contactName)} · ${escapeHtml(d.contactRole)}</div></div>
          <div><div class="kv-label">Email</div><div class="kv-val">${escapeHtml(d.contactEmail)}</div></div>
          <div style="grid-column:1/-1"><div class="kv-label">Platform Scope</div><div class="kv-val">${escapeHtml(d.platformScope)}</div></div>
        </div>
      </div>
      <div class="detail-section">
        <div class="detail-section-title">Update Pipeline Stage</div>
        <select class="form-select" data-action="change-deal-stage" data-id="${d.id}" ${!canPerform('edit-deal') ? 'disabled' : ''}>
          ${DEAL_STAGES.map((st) => `<option value="${st}" ${d.stage === st ? 'selected' : ''}>${st}</option>`).join('')}
        </select>
      </div>
      <div class="detail-section">
        <div class="detail-section-title">Notes</div>
        <p style="font-size:0.83rem;color:var(--text-secondary);line-height:1.5">${escapeHtml(d.notes || 'No notes yet.')}</p>
      </div>
    `;
    footer = `
      ${d.stage === 'Confirmed' && !d.campaignId ? `<button class="btn-primary" data-action="convert-deal" data-id="${d.id}" ${!canPerform('convert-deal') ? 'disabled' : ''}>Convert to Campaign</button>` : ''}
      <button class="btn-secondary" data-action="close-overlay">Close</button>
    `;
  } else if (type === 'invoice') {
    const inv = state.invoices.find((x) => x.id === id);
    if (!inv) return '';
    const paid = getInvoicePaidTotal(inv);
    const bal = getInvoiceBalance(inv);
    title = `${inv.number} · ${inv.brand}`;
    sub = inv.title;
    body = `
      <div class="detail-section">
        <div class="detail-section-title"><span>Balance Overview</span><span class="status-pill ${statusClass(inv.status)}">${escapeHtml(inv.status)}</span></div>
        <div class="kv-grid">
          <div><div class="kv-label">Invoice Total</div><div class="kv-val tabular">${escapeHtml(formatMoney(inv.amount, inv.currency))}</div></div>
          <div><div class="kv-label">Remaining Balance</div><div class="kv-val tabular" style="color:${bal > 0 && inv.status === 'Overdue' ? 'var(--rose-600)' : 'inherit'}">${escapeHtml(formatMoney(bal, inv.currency))}</div></div>
          <div><div class="kv-label">Paid to Date</div><div class="kv-val tabular">${escapeHtml(formatMoney(paid, inv.currency))}</div></div>
          <div><div class="kv-label">Due Date</div><div class="kv-val">${escapeHtml(formatDate(inv.dueDate))}</div></div>
        </div>
      </div>

      ${bal > 0 ? `
      <form class="detail-section" data-form="record-payment" data-id="${inv.id}">
        <div class="detail-section-title">Record Payment (Simulated Local Ledger)</div>
        <div class="form-grid">
          <div class="form-field">
            <label for="pay-amount">Amount (${escapeHtml(inv.currency)})</label>
            <input class="form-input tabular" id="pay-amount" name="amount" type="number" step="0.01" min="0.01" max="${bal}" value="${bal}" required ${!canPerform('record-payment') ? 'disabled' : ''} />
          </div>
          <div class="form-field">
            <label for="pay-method">Method</label>
            <select class="form-select" id="pay-method" name="method" ${!canPerform('record-payment') ? 'disabled' : ''}>
              <option>ACH Bank Transfer</option>
              <option>Wise Transfer</option>
              <option>International Wire</option>
              <option>Paystack Settlement</option>
            </select>
          </div>
          <div class="form-field">
            <label for="pay-ref">Reference</label>
            <input class="form-input" id="pay-ref" name="reference" placeholder="e.g. WIRE-2026-991" ${!canPerform('record-payment') ? 'disabled' : ''} />
          </div>
          <div class="form-field">
            <label for="pay-note">Note</label>
            <input class="form-input" id="pay-note" name="note" placeholder="Optional note" ${!canPerform('record-payment') ? 'disabled' : ''} />
          </div>
        </div>
        <div style="margin-top:12px;">
          <button type="submit" class="btn-primary" ${!canPerform('record-payment') ? 'disabled' : ''}>Record Payment</button>
        </div>
      </form>` : `<div class="detail-section" style="color:var(--emerald-600);font-weight:700;font-size:0.85rem">Paid in full. No balance remaining.</div>`}

      <div class="detail-section">
        <div class="detail-section-title">Payment History (${inv.payments.length})</div>
        ${inv.payments.length ? inv.payments.map((p) => `
          <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--border);font-size:0.8rem">
            <div><strong>${escapeHtml(p.method)}</strong><div style="color:var(--text-muted)">${escapeHtml(p.reference || 'No ref')} · ${escapeHtml(p.note || '')}</div></div>
            <div class="tabular" style="text-align:right"><strong>${escapeHtml(formatMoney(p.amount, inv.currency))}</strong><div style="color:var(--text-muted)">${escapeHtml(formatShortDate(p.date))}</div></div>
          </div>
        `).join('') : `<p style="font-size:0.8rem;color:var(--text-muted)">No payments recorded yet.</p>`}
      </div>
    `;
  } else if (type === 'deliverable') {
    const del = state.deliverables.find((x) => x.id === id);
    if (!del) return '';
    const cmp = state.campaigns.find((c) => c.id === del.campaignId);
    const currentIdx = DELIVERABLE_ORDER.indexOf(del.status);
    title = del.title;
    sub = `${cmp?.brand || 'Campaign'} · ${del.platform}`;
    body = `
      <div class="detail-section">
        <div class="detail-section-title"><span>Gated Workflow Status</span><span class="status-pill ${statusClass(del.status)}">${escapeHtml(del.status)}</span></div>
        <div class="gate-track">
          ${DELIVERABLE_ORDER.map((st, idx) => `<span class="gate-step ${st === del.status ? 'current' : idx < currentIdx ? 'done' : ''}">${escapeHtml(st)}</span>`).join('')}
        </div>
        <p style="font-size:0.75rem;color:var(--text-muted);margin-top:8px">Submitted ≠ Approved ≠ Published. Each gate must be cleared explicitly.</p>
      </div>
      <div class="detail-section">
        <div class="detail-section-title">Brief &amp; Submission</div>
        <p style="font-size:0.83rem;color:var(--text-secondary);margin-bottom:10px">${escapeHtml(del.brief)}</p>
        <div class="kv-grid">
          <div><div class="kv-label">Assignee</div><div class="kv-val">${escapeHtml(del.assignee)}</div></div>
          <div><div class="kv-label">Deadline</div><div class="kv-val">${escapeHtml(formatDate(del.deadline))}</div></div>
        </div>
        ${del.submissionLink ? `<div style="margin-top:10px;font-size:0.78rem"><strong>Review link:</strong> <span class="mono" style="color:var(--blue-600)">${escapeHtml(del.submissionLink)}</span></div>` : ''}
      </div>
      <form class="detail-section" data-form="update-deliverable" data-id="${del.id}">
        <div class="detail-section-title">Advance Gate / Leave Review Note</div>
        <div class="form-field">
          <label for="del-next-status">Next Status</label>
          <select class="form-select" id="del-next-status" name="status">
            ${DELIVERABLE_ORDER.map((st) => `<option value="${st}" ${st === del.status ? 'selected' : ''}>${st}</option>`).join('')}
          </select>
        </div>
        <div class="form-field" style="margin-top:10px">
          <label for="del-note">Review / Revision Note</label>
          <textarea class="form-textarea" id="del-note" name="note" placeholder="Describe edits, approval sign-off, or published URL..."></textarea>
        </div>
        <div style="margin-top:12px">
          <button type="submit" class="btn-primary">Update Status</button>
        </div>
      </form>
      <div class="detail-section">
        <div class="detail-section-title">Revision History (${del.revisionHistory.length})</div>
        ${del.revisionHistory.map((r) => `
          <div style="padding:7px 0;border-bottom:1px solid var(--border);font-size:0.8rem">
            <strong>${escapeHtml(r.type)}</strong> · ${escapeHtml(r.author)} (${escapeHtml(formatRelativeTime(r.createdAt))})
            <div style="color:var(--text-secondary);margin-top:2px">${escapeHtml(r.message)}</div>
          </div>
        `).join('')}
      </div>
    `;
  } else if (type === 'agreement') {
    wide = true;
    const agr = state.agreements.find((x) => x.id === id);
    if (!agr) return '';
    title = agr.title;
    sub = `${agr.brand} · ${agr.attachment?.versionLabel || 'v1'} · ${agr.attachment?.shortHash || ''}`;
    body = `
      <div class="disclaimer-banner" style="margin-bottom:0">
        ${ICONS.alert}
        <div><strong>Not legal advice.</strong> Simulated AI extraction outputs unverified drafts only; confirm each field manually.</div>
      </div>
      <div class="detail-section">
        <div class="detail-section-title"><span>Verified Terms</span><span class="status-pill ${statusClass(agr.verificationStatus)}">${escapeHtml(agr.verificationStatus)}</span></div>
        <div class="kv-grid">
          <div><div class="kv-label">Compensation</div><div class="kv-val tabular">${escapeHtml(formatMoney(Number(agr.terms.compensation) || 0, agr.terms.currency || 'USD'))}</div></div>
          <div><div class="kv-label">Currency</div><div class="kv-val">${escapeHtml(agr.terms.currency)}</div></div>
          <div><div class="kv-label">Payment Terms</div><div class="kv-val">${escapeHtml(agr.terms.paymentTerms)}</div></div>
          <div><div class="kv-label">Revision Limit</div><div class="kv-val">${escapeHtml(agr.terms.revisionLimits)}</div></div>
          <div><div class="kv-label">Exclusivity</div><div class="kv-val">${escapeHtml(agr.terms.exclusivity)}</div></div>
          <div><div class="kv-label">Licensing Duration</div><div class="kv-val">${escapeHtml(agr.terms.licensingDuration)}</div></div>
        </div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn-primary btn-sm" data-action="open-extraction-modal" data-id="${agr.id}" ${!canPerform('verify-agreement') ? 'disabled' : ''}>${ICONS.sparkle} Run Simulated AI Extraction</button>
          <label class="btn-secondary btn-sm" style="cursor:pointer">
            ${ICONS.upload} Upload New Version
            <input type="file" accept=".pdf,.doc,.docx,.txt" data-action="upload-agreement-file" data-id="${agr.id}" style="display:none" />
          </label>
        </div>
      </div>
      <div class="detail-section">
        <div class="detail-section-title">Version History (${agr.attachmentHistory.length})</div>
        ${agr.attachmentHistory.map((v) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);font-size:0.79rem">
            <div><strong>${escapeHtml(v.versionLabel)}</strong> · ${escapeHtml(v.name)} <span class="mono" style="color:var(--text-muted)">${escapeHtml(v.shortHash)}</span></div>
            <span class="status-pill ${v.status === 'Current' ? 'completed' : 'draft'}">${escapeHtml(v.status)}</span>
          </div>
        `).join('')}
      </div>
      <div class="detail-section">
        <div class="detail-section-title">Field-Level Verification Audit Log (${agr.fieldAuditLog.length})</div>
        ${agr.fieldAuditLog.length ? agr.fieldAuditLog.map((log) => `
          <div style="font-size:0.79rem;padding:6px 0;border-bottom:1px solid var(--border)">
            <strong>${escapeHtml(log.fieldLabel)}</strong> — <span class="status-pill ${statusClass(log.decision === 'Accepted' ? 'Verified' : log.decision === 'Rejected' ? 'Rejected' : 'Review')}">${escapeHtml(log.decision)}</span>
            <div style="color:var(--text-muted);margin-top:2px">${escapeHtml(log.reviewedValue)} · by ${escapeHtml(log.actor)} (${escapeHtml(formatRelativeTime(log.timestamp))})</div>
          </div>
        `).join('') : `<p style="font-size:0.8rem;color:var(--text-muted)">No field verification decisions logged yet.</p>`}
      </div>
    `;
  } else if (type === 'usage-right') {
    const ur = state.usageRights.find((x) => x.id === id);
    if (!ur) return '';
    const d = daysUntil(ur.expiryDate);
    title = ur.licensee;
    sub = ur.assetTitle;
    body = `
      <div class="detail-section">
        <div class="detail-section-title"><span>Licence Terms</span><span class="status-pill ${statusClass(ur.renewalStatus === 'Renewed' ? 'Renewed' : d < 0 ? 'Expired' : d <= 30 ? 'Expiring' : 'Active')}">${escapeHtml(ur.renewalStatus)}</span></div>
        <div class="kv-grid">
          <div><div class="kv-label">Usage Type</div><div class="kv-val">${escapeHtml(ur.usageType)}</div></div>
          <div><div class="kv-label">Platforms</div><div class="kv-val">${escapeHtml(ur.platforms)}</div></div>
          <div><div class="kv-label">Start Date</div><div class="kv-val">${escapeHtml(formatDate(ur.startDate))}</div></div>
          <div><div class="kv-label">Expiry Date</div><div class="kv-val">${escapeHtml(formatDate(ur.expiryDate))}</div></div>
          <div style="grid-column:1/-1"><div class="kv-label">Renewal Fee Note</div><div class="kv-val">${escapeHtml(ur.renewalFeeNote || '—')}</div></div>
        </div>
      </div>
      <div class="detail-section">
        <div class="detail-section-title">Notes</div>
        <p style="font-size:0.83rem;color:var(--text-secondary)">${escapeHtml(ur.notes || '—')}</p>
      </div>
    `;
    footer = `
      <button class="btn-secondary" data-action="mark-renewal-open" data-id="${ur.id}" ${!canPerform('edit-rights') ? 'disabled' : ''}>Mark Renewal Open</button>
      <button class="btn-primary" data-action="renew-licence" data-id="${ur.id}" ${!canPerform('edit-rights') ? 'disabled' : ''}>Renew +90 Days</button>
    `;
  }

  return `
    <div class="overlay-backdrop" data-action="backdrop-close">
      <aside class="drawer-panel ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <div class="sheet-handle" aria-hidden="true"></div>
        <div class="drawer-header">
          <div>
            <h2 class="drawer-title">${escapeHtml(title)}</h2>
            <p class="drawer-sub">${escapeHtml(sub)}</p>
          </div>
          <button class="icon-circle-btn sm" data-action="close-overlay" aria-label="Close drawer">${ICONS.close}</button>
        </div>
        <div class="drawer-body">${body}</div>
        <div class="drawer-footer">${footer}</div>
      </aside>
    </div>
  `;
}

/* =========================================================================
   Modals (New Deal, New Invoice, Reset Confirm, AI Extraction Verify, etc.)
   ========================================================================= */
function renderModal() {
  if (!ui.modal) return '';
  const { type, data } = ui.modal;

  if (type === 'more-sheet') {
    const moreLinks = [
      { id: 'campaigns', label: 'Campaigns & Deliverables', icon: ICONS.campaigns },
      { id: 'usage-rights', label: 'Usage Rights Register', icon: ICONS.rights },
      { id: 'activity', label: 'Activity Audit Log', icon: ICONS.activity },
    ];
    return `
      <div class="overlay-backdrop center" data-action="backdrop-close">
        <div class="modal-panel narrow" role="dialog" aria-modal="true" aria-label="More workspace options">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-header">
            <div><h2 class="drawer-title">More</h2><p class="drawer-sub">Additional sections &amp; quick controls</p></div>
            <button class="icon-circle-btn sm" data-action="close-overlay" aria-label="Close">${ICONS.close}</button>
          </div>
          <div class="drawer-body">
            <div class="more-sheet-grid">
              ${moreLinks.map((m) => `
                <button type="button" class="more-sheet-row ${ui.route === m.id ? 'active' : ''}" data-action="goto-route" data-route="${m.id}">
                  <span class="more-sheet-row-left">${m.icon}<span>${escapeHtml(m.label)}</span></span>
                  <span class="aq-card-chevron">${ICONS.chevronRight}</span>
                </button>
              `).join('')}
              <button type="button" class="more-sheet-row" data-action="toggle-theme">
                <span class="more-sheet-row-left">${ui.theme === 'dark' ? ICONS.sun : ICONS.moon}<span>Switch to ${ui.theme === 'dark' ? 'Light' : 'Dark'} Mode</span></span>
              </button>
              <button type="button" class="more-sheet-row" data-action="export-pdf">
                <span class="more-sheet-row-left">${ICONS.print}<span>Export PDF Report</span></span>
              </button>
              <button type="button" class="more-sheet-row danger" data-action="open-reset-modal">
                <span class="more-sheet-row-left">${ICONS.refresh}<span>Reset Demo Data</span></span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  if (type === 'reset-confirm') {
    return `
      <div class="overlay-backdrop center" data-action="backdrop-close">
        <div class="modal-panel narrow" role="dialog" aria-modal="true" aria-label="Reset demo data">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-header">
            <div><h2 class="drawer-title">Reset Demo Data?</h2><p class="drawer-sub">Restore initial CREATOROS sample records</p></div>
            <button class="icon-circle-btn sm" data-action="close-overlay" aria-label="Close">${ICONS.close}</button>
          </div>
          <div class="drawer-body">
            <p style="font-size:0.86rem;color:var(--text-secondary)">This will replace local changes stored in your browser with the default seed dataset ($27,324 pipeline, $5,486 collected, $8,012 overdue). This action cannot be undone.</p>
          </div>
          <div class="drawer-footer">
            <button class="btn-secondary" data-action="close-overlay">Cancel</button>
            <button class="btn-danger" data-action="confirm-reset-demo">Reset Demo Data</button>
          </div>
        </div>
      </div>
    `;
  }

  if (type === 'new-deal') {
    return `
      <div class="overlay-backdrop center" data-action="backdrop-close">
        <form class="modal-panel" data-form="create-deal" role="dialog" aria-modal="true" aria-label="New deal">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-header">
            <div><h2 class="drawer-title">Create New Deal</h2><p class="drawer-sub">Add a brand opportunity to your pipeline</p></div>
            <button type="button" class="icon-circle-btn sm" data-action="close-overlay" aria-label="Close">${ICONS.close}</button>
          </div>
          <div class="drawer-body">
            <div class="form-grid">
              <div class="form-field"><label for="nd-brand">Brand Name</label><input class="form-input" id="nd-brand" name="brand" required placeholder="e.g. Luma Acoustics" /></div>
              <div class="form-field"><label for="nd-stage">Stage</label><select class="form-select" id="nd-stage" name="stage">${DEAL_STAGES.map((st) => `<option>${st}</option>`).join('')}</select></div>
              <div class="form-field full"><label for="nd-title">Deal Title</label><input class="form-input" id="nd-title" name="title" required placeholder="e.g. Q2 Desk Mic Integration" /></div>
              <div class="form-field"><label for="nd-fee">Proposed Fee</label><input class="form-input tabular" id="nd-fee" name="proposedFee" type="number" min="1" step="0.01" required value="3500" /></div>
              <div class="form-field"><label for="nd-cur">Currency</label><select class="form-select" id="nd-cur" name="currency">${CURRENCIES.map((c) => `<option>${c}</option>`).join('')}</select></div>
              <div class="form-field"><label for="nd-contact">Contact Name</label><input class="form-input" id="nd-contact" name="contactName" required placeholder="Alex Rivera" /></div>
              <div class="form-field"><label for="nd-email">Contact Email</label><input class="form-input" id="nd-email" name="contactEmail" type="email" required placeholder="alex@brand.com" /></div>
              <div class="form-field full"><label for="nd-scope">Deliverable Scope</label><input class="form-input" id="nd-scope" name="platformScope" placeholder="1 YouTube mid-roll + 2 Reels" /></div>
            </div>
          </div>
          <div class="drawer-footer">
            <button type="button" class="btn-secondary" data-action="close-overlay">Cancel</button>
            <button type="submit" class="btn-primary">Save Deal</button>
          </div>
        </form>
      </div>
    `;
  }

  if (type === 'new-invoice') {
    return `
      <div class="overlay-backdrop center" data-action="backdrop-close">
        <form class="modal-panel" data-form="create-invoice" role="dialog" aria-modal="true" aria-label="New invoice">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-header">
            <div><h2 class="drawer-title">Create Invoice</h2><p class="drawer-sub">Add an invoice to the multi-currency ledger</p></div>
            <button type="button" class="icon-circle-btn sm" data-action="close-overlay" aria-label="Close">${ICONS.close}</button>
          </div>
          <div class="drawer-body">
            <div class="form-grid">
              <div class="form-field"><label for="ni-brand">Brand</label><input class="form-input" id="ni-brand" name="brand" required placeholder="Northbeam Audio" /></div>
              <div class="form-field"><label for="ni-due">Due Date</label><input class="form-input" id="ni-due" name="dueDate" type="date" required value="${addDaysISO(14)}" /></div>
              <div class="form-field full"><label for="ni-title">Description</label><input class="form-input" id="ni-title" name="title" required placeholder="Launch integration fee" /></div>
              <div class="form-field"><label for="ni-amt">Amount</label><input class="form-input tabular" id="ni-amt" name="amount" type="number" min="1" step="0.01" required value="2500" /></div>
              <div class="form-field"><label for="ni-cur">Currency</label><select class="form-select" id="ni-cur" name="currency">${CURRENCIES.map((c) => `<option>${c}</option>`).join('')}</select></div>
            </div>
          </div>
          <div class="drawer-footer">
            <button type="button" class="btn-secondary" data-action="close-overlay">Cancel</button>
            <button type="submit" class="btn-primary">Create Invoice</button>
          </div>
        </form>
      </div>
    `;
  }

  if (type === 'new-expense') {
    return `
      <div class="overlay-backdrop center" data-action="backdrop-close">
        <form class="modal-panel" data-form="create-expense" role="dialog" aria-modal="true" aria-label="Log expense">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-header">
            <div><h2 class="drawer-title">Log Expense</h2><p class="drawer-sub">Track production, contractor, or software costs</p></div>
            <button type="button" class="icon-circle-btn sm" data-action="close-overlay" aria-label="Close">${ICONS.close}</button>
          </div>
          <div class="drawer-body">
            <div class="form-grid">
              <div class="form-field full"><label for="ne-desc">Description</label><input class="form-input" id="ne-desc" name="description" required placeholder="Studio lighting rental" /></div>
              <div class="form-field"><label for="ne-vendor">Vendor</label><input class="form-input" id="ne-vendor" name="vendor" required placeholder="Westside Gear" /></div>
              <div class="form-field"><label for="ne-cat">Category</label><select class="form-select" id="ne-cat" name="category"><option>Production</option><option>Contractor</option><option>Software</option><option>Legal &amp; Admin</option></select></div>
              <div class="form-field"><label for="ne-amt">Amount</label><input class="form-input tabular" id="ne-amt" name="amount" type="number" min="1" step="0.01" required value="250" /></div>
              <div class="form-field"><label for="ne-cur">Currency</label><select class="form-select" id="ne-cur" name="currency">${CURRENCIES.map((c) => `<option>${c}</option>`).join('')}</select></div>
            </div>
          </div>
          <div class="drawer-footer">
            <button type="button" class="btn-secondary" data-action="close-overlay">Cancel</button>
            <button type="submit" class="btn-primary">Log Expense</button>
          </div>
        </form>
      </div>
    `;
  }

  if (type === 'new-deliverable') {
    return `
      <div class="overlay-backdrop center" data-action="backdrop-close">
        <form class="modal-panel" data-form="create-deliverable" role="dialog" aria-modal="true" aria-label="Add deliverable">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-header">
            <div><h2 class="drawer-title">Add Deliverable</h2><p class="drawer-sub">Attach a new asset to an active campaign</p></div>
            <button type="button" class="icon-circle-btn sm" data-action="close-overlay" aria-label="Close">${ICONS.close}</button>
          </div>
          <div class="drawer-body">
            <div class="form-grid">
              <div class="form-field full"><label for="ndel-cmp">Campaign</label><select class="form-select" id="ndel-cmp" name="campaignId">${state.campaigns.map((c) => `<option value="${c.id}">${escapeHtml(c.brand)} — ${escapeHtml(c.title)}</option>`).join('')}</select></div>
              <div class="form-field full"><label for="ndel-title">Title</label><input class="form-input" id="ndel-title" name="title" required placeholder="YouTube Cutdown #2" /></div>
              <div class="form-field"><label for="ndel-plat">Platform</label><select class="form-select" id="ndel-plat" name="platform">${PLATFORMS.map((p) => `<option>${p}</option>`).join('')}</select></div>
              <div class="form-field"><label for="ndel-due">Deadline</label><input class="form-input" id="ndel-due" name="deadline" type="date" required value="${addDaysISO(7)}" /></div>
              <div class="form-field full"><label for="ndel-brief">Brief</label><textarea class="form-textarea" id="ndel-brief" name="brief" placeholder="Key talking points and formatting requirements"></textarea></div>
            </div>
          </div>
          <div class="drawer-footer">
            <button type="button" class="btn-secondary" data-action="close-overlay">Cancel</button>
            <button type="submit" class="btn-primary">Add Deliverable</button>
          </div>
        </form>
      </div>
    `;
  }

  if (type === 'new-licence') {
    return `
      <div class="overlay-backdrop center" data-action="backdrop-close">
        <form class="modal-panel" data-form="create-licence" role="dialog" aria-modal="true" aria-label="Add usage licence">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-header">
            <div><h2 class="drawer-title">Add Usage Licence</h2><p class="drawer-sub">Track paid or organic licensing expirations</p></div>
            <button type="button" class="icon-circle-btn sm" data-action="close-overlay" aria-label="Close">${ICONS.close}</button>
          </div>
          <div class="drawer-body">
            <div class="form-grid">
              <div class="form-field"><label for="nl-lic">Licensee</label><input class="form-input" id="nl-lic" name="licensee" required placeholder="Brand Name" /></div>
              <div class="form-field"><label for="nl-type">Usage Type</label><select class="form-select" id="nl-type" name="usageType"><option>Organic</option><option>Paid Ad</option><option>Organic + Paid Ad</option></select></div>
              <div class="form-field full"><label for="nl-asset">Asset Title</label><input class="form-input" id="nl-asset" name="assetTitle" required placeholder="90s YouTube Integration" /></div>
              <div class="form-field"><label for="nl-plat">Platforms</label><input class="form-input" id="nl-plat" name="platforms" value="Meta Ads, TikTok" /></div>
              <div class="form-field"><label for="nl-exp">Expiry Date</label><input class="form-input" id="nl-exp" name="expiryDate" type="date" required value="${addDaysISO(90)}" /></div>
            </div>
          </div>
          <div class="drawer-footer">
            <button type="button" class="btn-secondary" data-action="close-overlay">Cancel</button>
            <button type="submit" class="btn-primary">Save Licence</button>
          </div>
        </form>
      </div>
    `;
  }

  if (type === 'extraction' && ui.extractionDraft) {
    const agr = state.agreements.find((a) => a.id === data.agreementId);
    if (!agr) return '';
    return `
      <div class="overlay-backdrop center" data-action="backdrop-close">
        <div class="modal-panel" role="dialog" aria-modal="true" aria-label="Verify simulated extraction">
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="drawer-header">
            <div><h2 class="drawer-title">Verify Extracted Clauses</h2><p class="drawer-sub">${escapeHtml(agr.brand)} · Simulated Run ${escapeHtml(ui.extractionDraft.runId)}</p></div>
            <button type="button" class="icon-circle-btn sm" data-action="close-overlay" aria-label="Close">${ICONS.close}</button>
          </div>
          <div class="drawer-body">
            <div class="disclaimer-banner" style="margin-bottom:0">${ICONS.alert}<div>Simulated extraction preview — review every field before promoting to the agreement record. Not legal advice.</div></div>
            ${ui.extractionDraft.fields.map((f, idx) => `
              <div class="extract-field-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <strong style="font-size:0.84rem">${escapeHtml(f.label)}</strong>
                  <span class="status-pill ${f.confidence === 'High' ? 'completed' : f.confidence === 'Medium' ? 'review' : 'overdue'}">${escapeHtml(f.confidence)} (${f.confidenceScore}%)</span>
                </div>
                <div class="extract-snippet">${escapeHtml(f.pageRef)}: ${escapeHtml(f.sourceSnippet)}</div>
                <input class="form-input" data-extract-input="${idx}" value="${escapeHtml(f.reviewedValue)}" />
                <div style="display:flex;gap:6px">
                  ${['Accepted', 'Edited', 'Rejected'].map((dec) => `
                    <button type="button" class="btn-sm ${f.decision === dec ? 'btn-primary' : 'btn-secondary'}" data-action="set-extract-decision" data-idx="${idx}" data-decision="${dec}">${dec === 'Accepted' ? 'Accept' : dec === 'Edited' ? 'Edit' : 'Reject'}</button>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>
          <div class="drawer-footer">
            <button type="button" class="btn-secondary" data-action="close-overlay">Cancel</button>
            <button type="button" class="btn-primary" data-action="commit-extraction" data-id="${agr.id}">Promote Confirmed Fields</button>
          </div>
        </div>
      </div>
    `;
  }

  return '';
}

/* =========================================================================
   Main Render Loop
   ========================================================================= */
let lastRenderedRoute = null;

function render() {
  const root = document.getElementById('app');
  if (!root) return;

  const activeEl = document.activeElement;
  const keepSearchFocus = activeEl && activeEl.id === 'global-search-input';
  const caretPos = keepSearchFocus ? activeEl.selectionStart : null;
  const animateView = lastRenderedRoute !== null && lastRenderedRoute !== ui.route;
  lastRenderedRoute = ui.route;

  const metrics = computeMetrics();
  let viewHtml = '';
  if (ui.route === 'overview') viewHtml = renderOverview(metrics);
  else if (ui.route === 'deals') viewHtml = renderDealsView();
  else if (ui.route === 'campaigns') viewHtml = renderCampaignsView();
  else if (ui.route === 'finances') viewHtml = renderFinancesView(metrics);
  else if (ui.route === 'agreements') viewHtml = renderAgreementsView();
  else if (ui.route === 'usage-rights') viewHtml = renderUsageRightsView();
  else if (ui.route === 'activity') viewHtml = renderActivityView();

  root.innerHTML = `
    <div class="app-shell">
      ${renderTopNav(metrics)}
      <main id="main-content"${animateView ? ' class="view-stage"' : ''}>
        ${renderPageHeader()}
        ${viewHtml}
      </main>
      <footer class="app-footer">
        <span>CREATOROS MVP · Local browser demo data (${escapeHtml(state.workspaceMode === 'team' ? 'Small Team' : 'Solo Creator')} · ${escapeHtml(state.activeRole)})</span>
        <span>FX rates indicative (USD 1 · EUR 1.09 · GBP 1.27 · NGN 0.00063) · Agreement review is not legal advice.</span>
      </footer>
      ${renderMobileBottomNav()}
    </div>
    ${renderDrawer()}
    ${renderModal()}
  `;

  renderPrintReport();

  if (keepSearchFocus) {
    const input = document.getElementById('global-search-input');
    if (input) {
      input.focus();
      if (caretPos !== null) input.setSelectionRange(caretPos, caretPos);
    }
  }
}

/* =========================================================================
   Workflow Mutations
   ========================================================================= */
function convertDealToCampaign(dealId) {
  const deal = state.deals.find((d) => d.id === dealId);
  if (!deal || deal.campaignId) return;
  const cmpId = makeId('cmp');
  state.campaigns.unshift({
    id: cmpId,
    dealId: deal.id,
    brand: deal.brand,
    title: deal.title,
    budget: deal.proposedFee,
    currency: deal.currency,
    startDate: getTodayISO(),
    targetEndDate: addDaysISO(21),
    manager: deal.owner,
    summary: deal.platformScope || 'Converted from confirmed deal.',
    createdAt: new Date().toISOString(),
  });
  deal.campaignId = cmpId;
  deal.stage = 'In Progress';
  deal.updatedAt = new Date().toISOString();

  state.deliverables.unshift({
    id: makeId('del'),
    campaignId: cmpId,
    title: `${deal.brand} — Kickoff Asset #1`,
    platform: 'YouTube Integration',
    deadline: addDaysISO(14),
    brief: deal.platformScope || 'Align on talking points and submit rough cut for review.',
    assignee: state.workspaceMode === 'team' ? 'Amara Bello' : 'Maya Okafor',
    submissionLink: '',
    status: 'In Progress',
    revisionHistory: [],
    updatedAt: new Date().toISOString(),
  });

  logActivity('Deals', `Converted "${deal.brand}" to an active campaign with kickoff deliverable.`, 'deal', deal.id);
  saveState();
  ui.drawer = null;
  ui.route = 'campaigns';
  render();
  showToast(`Converted ${deal.brand} to active campaign.`, 'success');
}

function startSimulatedExtraction(agreementId) {
  const agr = state.agreements.find((a) => a.id === agreementId);
  if (!agr) return;
  ui.extractionDraft = {
    runId: `EXT-${Math.floor(200 + Math.random() * 799)}`,
    fields: [
      { key: 'compensation', label: 'Compensation', extractedValue: agr.terms.compensation || '2800', reviewedValue: agr.terms.compensation || '2800', confidence: 'High', confidenceScore: 96, pageRef: 'p. 2, §3.1', sourceSnippet: `“Total creator fee of ${agr.terms.currency} ${agr.terms.compensation} upon completion.”`, decision: 'Accepted' },
      { key: 'currency', label: 'Currency', extractedValue: agr.terms.currency || 'USD', reviewedValue: agr.terms.currency || 'USD', confidence: 'High', confidenceScore: 99, pageRef: 'p. 2, §3.1', sourceSnippet: `“Payments settled in ${agr.terms.currency}.”`, decision: 'Accepted' },
      { key: 'paymentTerms', label: 'Payment Terms', extractedValue: 'Net 15 post-approval', reviewedValue: agr.terms.paymentTerms.startsWith('TBD') ? 'Net 15 post-approval' : agr.terms.paymentTerms, confidence: 'Medium', confidenceScore: 78, pageRef: 'p. 2, §3.2', sourceSnippet: '“Payable within fifteen (15) days following written approval.”', decision: 'Accepted' },
      { key: 'revisionLimits', label: 'Revision Limit', extractedValue: '2 rounds of edits', reviewedValue: agr.terms.revisionLimits.startsWith('TBD') ? '2 rounds of edits' : agr.terms.revisionLimits, confidence: 'Medium', confidenceScore: 82, pageRef: 'p. 3, §4.2', sourceSnippet: '“Up to two (2) reasonable rounds of edits included.”', decision: 'Accepted' },
      { key: 'exclusivity', label: 'Exclusivity', extractedValue: '30-day category exclusivity', reviewedValue: agr.terms.exclusivity.startsWith('TBD') ? '30-day category exclusivity' : agr.terms.exclusivity, confidence: 'Low', confidenceScore: 54, pageRef: 'p. 4, §6.1', sourceSnippet: '“Verify competing category definition before signing.”', decision: 'Rejected' },
      { key: 'licensingDuration', label: 'Licensing Duration', extractedValue: '90 days organic + paid', reviewedValue: agr.terms.licensingDuration.startsWith('TBD') ? '90 days organic + paid' : agr.terms.licensingDuration, confidence: 'Medium', confidenceScore: 74, pageRef: 'p. 5, §7.1', sourceSnippet: '“Fixed ninety (90) day usage window unless renewed in writing.”', decision: 'Accepted' },
    ],
  };
  ui.modal = { type: 'extraction', data: { agreementId } };
  render();
}

/* =========================================================================
   Event Delegation
   ========================================================================= */
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) {
    if (ui.openPopover && !e.target.closest('.popover') && !e.target.closest('.nav-actions')) {
      ui.openPopover = null;
      render();
    }
    return;
  }

  const action = target.dataset.action;

  if (action === 'backdrop-close') {
    if (e.target === target) {
      ui.drawer = null;
      ui.modal = null;
      render();
    }
    return;
  }
  if (action === 'close-overlay') {
    ui.drawer = null;
    ui.modal = null;
    render();
    return;
  }
  if (action === 'close-popover') {
    ui.openPopover = null;
    render();
    return;
  }
  if (action === 'toggle-popover') {
    const p = target.dataset.popover;
    ui.openPopover = ui.openPopover === p ? null : p;
    render();
    return;
  }
  if (action === 'toggle-theme') {
    toggleTheme();
    return;
  }
  if (action === 'focus-search') {
    const el = document.getElementById('global-search-input');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => el.focus(), 100);
    }
    return;
  }
  if (action === 'open-more-sheet') {
    ui.openPopover = null;
    ui.modal = { type: 'more-sheet' };
    render();
    return;
  }
  if (action === 'goto-route') {
    ui.route = target.dataset.route;
    ui.openPopover = null;
    ui.modal = null;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (action === 'set-role') {
    state.activeRole = target.dataset.role;
    saveState();
    ui.openPopover = null;
    render();
    showToast(`Switched view role to ${state.activeRole}.`);
    return;
  }
  if (action === 'set-workspace') {
    state.workspaceMode = target.dataset.mode;
    if (state.workspaceMode === 'solo') state.activeRole = 'Owner';
    saveState();
    ui.openPopover = null;
    render();
    showToast(`Switched to ${state.workspaceMode === 'team' ? 'Small Team' : 'Solo Creator'} mode.`);
    return;
  }
  if (action === 'open-entity') {
    e.stopPropagation();
    ui.openPopover = null;
    ui.drawer = { type: target.dataset.entityType, id: target.dataset.entityId };
    render();
    return;
  }
  if (action === 'open-overdue-first') {
    const first = state.invoices.find((i) => i.status === 'Overdue' && getInvoiceBalance(i) > 0);
    if (first) ui.drawer = { type: 'invoice', id: first.id };
    else ui.route = 'finances';
    render();
    return;
  }
  if (action === 'filter-deals-stage') {
    ui.route = 'deals';
    ui.dealStageFilter = target.dataset.stage;
    render();
    return;
  }
  if (action === 'set-deal-stage-filter') {
    ui.dealStageFilter = target.dataset.stage;
    render();
    return;
  }
  if (action === 'set-deals-view') {
    ui.dealsView = target.dataset.view;
    render();
    return;
  }
  if (action === 'set-finances-tab') {
    ui.financesTab = target.dataset.tab;
    render();
    return;
  }
  if (action === 'set-invoice-filter') {
    ui.invoiceStatusFilter = target.dataset.status;
    render();
    return;
  }
  if (action === 'set-activity-filter') {
    ui.activityFilter = target.dataset.cat;
    render();
    return;
  }
  if (action === 'export-csv') {
    exportOverviewCsv();
    return;
  }
  if (action === 'export-pdf') {
    renderPrintReport();
    window.print();
    return;
  }
  if (action === 'open-reset-modal') {
    ui.modal = { type: 'reset-confirm' };
    render();
    return;
  }
  if (action === 'confirm-reset-demo') {
    state = createSeedState();
    saveState();
    ui.modal = null;
    ui.drawer = null;
    ui.route = 'overview';
    ui.searchQuery = '';
    ui.queueFilter = 'all';
    render();
    showToast('Demo data restored to default seed state.', 'success');
    return;
  }
  if (action === 'open-new-deal') {
    ui.modal = { type: 'new-deal' };
    render();
    return;
  }
  if (action === 'open-new-invoice') {
    ui.modal = { type: 'new-invoice' };
    render();
    return;
  }
  if (action === 'open-new-expense') {
    ui.modal = { type: 'new-expense' };
    render();
    return;
  }
  if (action === 'open-new-deliverable') {
    ui.modal = { type: 'new-deliverable' };
    render();
    return;
  }
  if (action === 'open-new-licence') {
    ui.modal = { type: 'new-licence' };
    render();
    return;
  }
  if (action === 'convert-deal') {
    e.stopPropagation();
    convertDealToCampaign(target.dataset.id);
    return;
  }
  if (action === 'mark-renewal-open') {
    const ur = state.usageRights.find((u) => u.id === target.dataset.id);
    if (!ur) return;
    ur.renewalStatus = 'Renewal Open';
    ur.updatedAt = new Date().toISOString();
    logActivity('Usage Rights', `Marked "${ur.licensee}" licence as Renewal Open.`, 'usage-right', ur.id);
    saveState();
    render();
    showToast('Marked as Renewal Open.');
    return;
  }
  if (action === 'renew-licence') {
    const ur = state.usageRights.find((u) => u.id === target.dataset.id);
    if (!ur) return;
    const base = new Date(`${ur.expiryDate}T12:00:00`);
    const effective = base < new Date() ? new Date() : base;
    ur.expiryDate = addDaysISO(90, effective);
    ur.renewalStatus = 'Renewed';
    ur.updatedAt = new Date().toISOString();
    logActivity('Usage Rights', `Renewed "${ur.licensee}" licence by +90 days (new expiry ${ur.expiryDate}).`, 'usage-right', ur.id);
    saveState();
    render();
    showToast(`Renewed licence through ${formatDate(ur.expiryDate)}.`, 'success');
    return;
  }
  if (action === 'open-extraction-modal') {
    startSimulatedExtraction(target.dataset.id);
    return;
  }
  if (action === 'set-extract-decision' && ui.extractionDraft) {
    const idx = Number(target.dataset.idx);
    ui.extractionDraft.fields[idx].decision = target.dataset.decision;
    render();
    return;
  }
  if (action === 'commit-extraction' && ui.extractionDraft) {
    const agr = state.agreements.find((a) => a.id === target.dataset.id);
    if (!agr) return;
    const actor = getActiveActor();
    const now = new Date().toISOString();
    const newAudit = [];
    ui.extractionDraft.fields.forEach((f) => {
      if (f.decision === 'Accepted' || f.decision === 'Edited') {
        agr.terms[f.key] = f.reviewedValue;
      }
      newAudit.push({
        id: makeId('fa'),
        runId: ui.extractionDraft.runId,
        fieldKey: f.key,
        fieldLabel: f.label,
        decision: f.decision,
        previousValue: f.extractedValue,
        reviewedValue: f.reviewedValue,
        actor: actor.name,
        role: actor.role,
        timestamp: now,
      });
    });
    agr.extractionHistory.unshift({
      id: ui.extractionDraft.runId,
      timestamp: now,
      sourceFileName: agr.attachment?.name || 'document.pdf',
      fileVersionLabel: agr.attachment?.versionLabel || 'v1',
      fileHash: agr.attachment?.shortHash || '',
      status: 'Confirmed',
      reviewedBy: actor.name,
      reviewedAt: now,
      fields: ui.extractionDraft.fields,
      auditLog: newAudit,
    });
    agr.fieldAuditLog = [...newAudit, ...agr.fieldAuditLog];
    agr.verificationStatus = 'Verified';
    agr.verifiedBy = actor.name;
    agr.verifiedAt = now;
    agr.updatedAt = now;
    logActivity('Agreements', `Verified extraction run ${ui.extractionDraft.runId} for ${agr.brand}.`, 'agreement', agr.id);
    saveState();
    ui.extractionDraft = null;
    ui.modal = null;
    render();
    showToast('Confirmed fields promoted to agreement.', 'success');
  }
});

document.addEventListener('change', async (e) => {
  const target = e.target;
  const action = target.dataset?.action;

  if (action === 'set-date-range') {
    ui.dateRange = target.value;
    render();
  } else if (action === 'set-chart-range') {
    ui.chartRange = target.value;
    render();
  } else if (action === 'set-queue-filter') {
    ui.queueFilter = target.value;
    render();
  } else if (action === 'change-deal-stage') {
    const deal = state.deals.find((d) => d.id === target.dataset.id);
    if (!deal) return;
    deal.stage = target.value;
    deal.updatedAt = new Date().toISOString();
    logActivity('Deals', `Moved "${deal.brand}" to ${deal.stage}.`, 'deal', deal.id);
    saveState();
    render();
    showToast(`Deal moved to ${deal.stage}.`, 'success');
  } else if (action === 'upload-agreement-file') {
    const file = target.files?.[0];
    const agr = state.agreements.find((a) => a.id === target.dataset.id);
    if (!file || !agr) return;
    const hash = await computeFileSha256Short(file);
    const nextNum = (agr.attachmentHistory.length || 1) + 1;
    agr.attachmentHistory.forEach((v) => { v.status = 'Superseded'; });
    const meta = {
      name: file.name,
      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      uploadedAt: new Date().toISOString(),
      mimeType: file.type || 'application/pdf',
      versionLabel: `v${nextNum}`,
      shortHash: hash,
      status: 'Current',
    };
    agr.attachment = meta;
    agr.attachmentHistory.push(meta);
    agr.verificationStatus = 'Unverified Draft';
    agr.updatedAt = new Date().toISOString();
    logActivity('Agreements', `Uploaded ${file.name} (${meta.versionLabel}, ${hash}) to ${agr.brand}.`, 'agreement', agr.id);
    saveState();
    render();
    showToast(`Uploaded ${meta.versionLabel} (${hash}).`, 'success');
  }
});

document.addEventListener('input', (e) => {
  const target = e.target;
  if (target.id === 'global-search-input') {
    ui.searchQuery = target.value;
    render();
  } else if (target.dataset?.extractInput !== undefined && ui.extractionDraft) {
    const idx = Number(target.dataset.extractInput);
    ui.extractionDraft.fields[idx].reviewedValue = target.value;
    ui.extractionDraft.fields[idx].decision = 'Edited';
  }
});

document.addEventListener('submit', (e) => {
  const form = e.target;
  const kind = form.dataset?.form;
  if (!kind) return;
  e.preventDefault();

  if (kind === 'global-search') {
    render();
    return;
  }

  const fd = new FormData(form);
  const now = new Date().toISOString();

  if (kind === 'record-payment') {
    const inv = state.invoices.find((i) => i.id === form.dataset.id);
    if (!inv) return;
    const amt = Number(fd.get('amount') || 0);
    if (amt <= 0) return;
    const actor = getActiveActor();
    inv.payments.push({
      id: makeId('pay'),
      amount: amt,
      date: getTodayISO(),
      method: String(fd.get('method') || 'ACH Bank Transfer'),
      reference: String(fd.get('reference') || '').trim(),
      note: String(fd.get('note') || '').trim(),
      recordedBy: actor.name,
      recordedAt: now,
    });
    const bal = getInvoiceBalance(inv);
    inv.status = bal <= 0.005 ? 'Paid' : 'Partially Paid';
    inv.updatedAt = now;
    logActivity('Finances', `Recorded ${formatMoney(amt, inv.currency)} payment on ${inv.number} (${inv.brand}).`, 'invoice', inv.id);
    saveState();
    render();
    showToast(`Recorded ${formatMoney(amt, inv.currency)} payment.`, 'success');
  } else if (kind === 'update-deliverable') {
    const del = state.deliverables.find((d) => d.id === form.dataset.id);
    if (!del) return;
    const nextStatus = String(fd.get('status'));
    const note = String(fd.get('note') || '').trim();
    const actor = getActiveActor();
    del.status = nextStatus;
    del.updatedAt = now;
    del.revisionHistory.unshift({
      id: makeId('rev'),
      author: actor.name,
      role: actor.role,
      createdAt: now,
      type: nextStatus === 'Approved' ? 'Approval' : nextStatus === 'Published' ? 'Published' : nextStatus === 'Changes Requested' ? 'Change Request' : 'Note',
      message: note || `Updated status to ${nextStatus}.`,
    });
    logActivity('Campaigns', `Moved "${del.title}" to ${nextStatus}.`, 'deliverable', del.id);
    saveState();
    render();
    showToast(`Deliverable marked ${nextStatus}.`, 'success');
  } else if (kind === 'create-deal') {
    const id = makeId('deal');
    const brand = String(fd.get('brand')).trim();
    state.deals.unshift({
      id,
      brand,
      title: String(fd.get('title')).trim(),
      contactName: String(fd.get('contactName')).trim(),
      contactRole: 'Partnerships Contact',
      contactEmail: String(fd.get('contactEmail')).trim(),
      stage: String(fd.get('stage')),
      proposedFee: Number(fd.get('proposedFee') || 0),
      currency: String(fd.get('currency')),
      platformScope: String(fd.get('platformScope') || '').trim() || '1 YouTube integration',
      expectedCloseDate: addDaysISO(21),
      owner: getActiveActor().name,
      source: 'Manual Entry',
      notes: '',
      createdAt: now,
      updatedAt: now,
    });
    logActivity('Deals', `Created new deal "${brand}".`, 'deal', id);
    saveState();
    ui.modal = null;
    ui.route = 'deals';
    render();
    showToast(`Added deal for ${brand}.`, 'success');
  } else if (kind === 'create-invoice') {
    const id = makeId('inv');
    const num = `INV-2026-${107 + state.invoices.length}`;
    const brand = String(fd.get('brand')).trim();
    state.invoices.unshift({
      id,
      number: num,
      brand,
      title: String(fd.get('title')).trim(),
      amount: Number(fd.get('amount') || 0),
      currency: String(fd.get('currency')),
      status: 'Sent',
      issueDate: getTodayISO(),
      dueDate: String(fd.get('dueDate')),
      payments: [],
      notes: '',
      createdAt: now,
      updatedAt: now,
    });
    logActivity('Finances', `Created invoice ${num} for ${brand}.`, 'invoice', id);
    saveState();
    ui.modal = null;
    render();
    showToast(`Created ${num}.`, 'success');
  } else if (kind === 'create-expense') {
    const desc = String(fd.get('description')).trim();
    state.expenses.unshift({
      id: makeId('exp'),
      description: desc,
      vendor: String(fd.get('vendor')).trim(),
      category: String(fd.get('category')),
      amount: Number(fd.get('amount') || 0),
      currency: String(fd.get('currency')),
      date: getTodayISO(),
      createdAt: now,
    });
    logActivity('Finances', `Logged expense: ${desc}.`, 'invoice', state.invoices[0]?.id || 'inv-101');
    saveState();
    ui.modal = null;
    render();
    showToast('Expense logged.', 'success');
  } else if (kind === 'create-deliverable') {
    const id = makeId('del');
    const title = String(fd.get('title')).trim();
    state.deliverables.unshift({
      id,
      campaignId: String(fd.get('campaignId')),
      title,
      platform: String(fd.get('platform')),
      deadline: String(fd.get('deadline')),
      brief: String(fd.get('brief') || 'Standard brand brief.'),
      assignee: getActiveActor().name,
      submissionLink: '',
      status: 'Not Started',
      revisionHistory: [],
      updatedAt: now,
    });
    logActivity('Campaigns', `Added deliverable "${title}".`, 'deliverable', id);
    saveState();
    ui.modal = null;
    render();
    showToast(`Added "${title}".`, 'success');
  } else if (kind === 'create-licence') {
    const id = makeId('ur');
    const licensee = String(fd.get('licensee')).trim();
    state.usageRights.unshift({
      id,
      licensee,
      assetTitle: String(fd.get('assetTitle')).trim(),
      usageType: String(fd.get('usageType')),
      platforms: String(fd.get('platforms') || 'Meta Ads'),
      exclusivity: 'None',
      startDate: getTodayISO(),
      expiryDate: String(fd.get('expiryDate')),
      renewalStatus: 'Active',
      notes: '',
      updatedAt: now,
    });
    logActivity('Usage Rights', `Added usage licence for ${licensee}.`, 'usage-right', id);
    saveState();
    ui.modal = null;
    render();
    showToast(`Added licence for ${licensee}.`, 'success');
  }
});

/* Interactive Hover Tooltip for Monthly Cash Flow SVG Chart */
document.addEventListener('pointermove', (e) => {
  const hit = e.target.closest?.('.chart-hit-area');
  const tooltip = document.getElementById('cf-tooltip');
  const crosshair = document.getElementById('cf-crosshair');
  if (!tooltip || !crosshair) return;

  if (!hit) {
    tooltip.classList.remove('visible');
    crosshair.setAttribute('opacity', '0');
    return;
  }

  const label = hit.dataset.label;
  const inflow = Number(hit.dataset.inflow || 0);
  const expected = Number(hit.dataset.expected || 0);
  const px = Number(hit.dataset.px || 50);
  const py = Number(hit.dataset.py || 40);
  const svgX = Number(hit.getAttribute('x')) + Number(hit.getAttribute('width')) / 2;

  crosshair.setAttribute('x1', svgX.toFixed(1));
  crosshair.setAttribute('x2', svgX.toFixed(1));
  crosshair.setAttribute('opacity', '0.55');

  tooltip.style.left = `${Math.min(Math.max(px, 18), 84)}%`;
  tooltip.style.top = `${Math.max(py, 22)}%`;
  tooltip.innerHTML = `
    <div class="chart-tooltip-title">${escapeHtml(label)} 2026</div>
    <div class="chart-tooltip-row"><span style="color:#fb923c">Inflow</span><strong>${escapeHtml(formatMoney(inflow, 'USD'))}</strong></div>
    <div class="chart-tooltip-row"><span style="color:#cbd5e1">Expected</span><strong>${escapeHtml(formatMoney(expected, 'USD'))}</strong></div>
  `;
  tooltip.classList.add('visible');
});

document.addEventListener('pointerleave', () => {
  const tooltip = document.getElementById('cf-tooltip');
  if (tooltip) tooltip.classList.remove('visible');
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (ui.drawer || ui.modal || ui.openPopover) {
      ui.drawer = null;
      ui.modal = null;
      ui.openPopover = null;
      render();
    }
  }
});

/* Boot */
initTheme();
render();
