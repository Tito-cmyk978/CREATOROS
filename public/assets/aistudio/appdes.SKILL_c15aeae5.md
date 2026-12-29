---
name: creatoros-transformation
description: Reusable, repeatable design-systems, layout-overhaul, and operational web-motion skill for forcing structural UI transformations on CREATOROS and similar creator-ops apps across iterative passes without regressing state, RBAC, or verification workflows.
---

# `creatoros-transformation` — Reusable Structural Overhaul Skill

## 1. Frontmatter, Reusability Contract & Anti-Drift Mandate

### Repeat-Application Protocol (Pass 1, Pass 2, Pass 3…N)
This skill is engineered to be invoked repeatedly across sprints, branches, and new views:
1. **Detect prior state:** Read existing tokens, layout primitives, drawer/sheet wrappers, and verification logs before editing. Record a `PASS_ID` and `ARCHETYPE_PAIR` in the build report.
2. **Skip completed gates, fix regressions first:** Never re-apply cards whose Pass/Fail checks already pass unless a later edit caused regression drift.
3. **Raise the bar on repeat passes:**
   - **Pass 1 (Structural Diff):** Shell, 375px bottom sheets, Overview hierarchy, 2-line Action Queue rows, semantic guardrails.
   - **Pass 2 (Motion & Micro-States):** FLIP tab glides, `0.97` press states, splash settle, staged sync skeletons, `prefers-reduced-motion`.
   - **Pass 3+ (Audit & Hardening):** Agreement verification ergonomics, keyboard focus rings, PDF print breaks, and archetype swap if any view still feels generic.
4. **Commit hygiene:** Keep state/logic diffs isolated from layout/motion diffs whenever possible; never silently delete persistence keys or RBAC checks.

### Anti-Drift Law (3-Second Structural Diff)
Cosmetic re-theming (swapping hex codes or toggling dark mode) is **forbidden as a standalone completion**. Every transformation pass must visibly change at least three structural facts within 3 seconds:
- **Mobile queue compression:** Multi-pill desktop rows collapse into 2-line scannable cells (`< 640px`) with **at most 1 primary CTA** per row.
- **Container adaptation:** Right-side slide-over drawers (`max-w-xl`) become **bottom sheets** below `640px` with sticky footers.
- **Hero prioritization:** One urgent blocker/action card leads Overview above secondary KPI strips.
- **Progressive disclosure:** Raw IDs (`INV-2026-101`), SHA-256 short hashes, FX breakdowns, and audit logs sit 1 tap deeper unless explicitly inspected.

---

## 2. Exclusive Design-System Archetypes (Affecting App Design)

Choose **1 Primary Archetype** + **1 Secondary Lens**. If a view still feels generic on a repeat run, swap the secondary lens (or rotate the primary archetype on a staging branch).

| Archetype | Layout & Density | Surfaces & Borders | Typography & Accent Role |
|---|---|---|---|
| **1. Swiss Ledger / Editorial Ops** | Strict baseline grid, high whitespace, crisp tabular rules | Flat canvas, `1px` hairline dividers, zero drop shadows | Tight display sans + `tabular-nums` hero figures; accent only on active rule/CTA |
| **2. Tactile Consumer Sheet** | Generous radii, thumb-zone bottom sheets, 1-action rows | Elevated cards, subtle ambient lift, soft active tints | Friendly geometric/grotesque sans; calm pill/chip hierarchy |
| **3. High-Contrast Telemetry** | Collapsible rail, dense signal strips, compact telemetry cells | Deep slate/charcoal surfaces, crisp semantic borders | `JetBrains Mono` / mono IDs + high-contrast status indicators |
| **4. Paper & Ink Contract Desk** | Wide reading measure, marginalia/audit rails, sticky headers | Warm archival/neutral sheets, stamp-like verification tags | Editorial/serif or crisp sans paired with monospace clause/hash stamps |
| **5. Bento Command Deck** | Asymmetric spans: full-width blocker card + compact side rails | Mixed surface weights (`60/30/10`), clear visual anchors | Scannable KPI hierarchy with restrained secondary subtitles |
| **6. Brutalist Monospace Index** | Unadorned index rows, explicit counts, zero decorative chrome | Stark ink borders, square/near-square blocks, high contrast | Monospace-led metadata and ruthless action alignment |

### Fusion & Swap Rules
- **No visual mud:** Never combine more than 2 archetypes on one screen. Keep borders (`#E2E8F0` light / slate-hairline dark) and semantic alerts consistent even when swapping archetypes.
- **Swap trigger:** If users/reviewers describe a screen as "a trading terminal" or "generic AI cards," swap from *Telemetry* to *Tactile Consumer Sheet + Swiss Ledger*.

---

## 3. Web-Applicable Motion Design System

Operational UI motion only—**no** ad-reel 3D object chains, bouncing money counters, or continuous off-screen loops.

- **Allowed GPU properties:** `transform`, `opacity`, `clip-path` (sparingly). **Banned:** animating `width`/`height` on large tables, layout-thrashing box-shadow keyframe loops, or hiding content at `opacity: 0` in base CSS without a visible fallback.
- **Timing & easing budgets:**
  - Press / tap feedback: `90–130ms`, `scale(0.97)` on buttons/chips.
  - Shared tab / filter indicator (FLIP): `160–220ms`, `cubic-bezier(0.22, 1, 0.36, 1)`.
  - Drawers & bottom sheets: `180–240ms`, `cubic-bezier(0.22, 1, 0.36, 1)`.
  - Skeleton shimmer: calm `1.2–1.6s` neutral sweep; pause off-screen.
- **Cold-start splash & sync choreography:**
  - Splash settle `<= 700ms` on **initial/logged-out entry only**; skip on warm reloads.
  - Staged sync states (`Verifying session` → `Syncing workspace` → `Ready`) with skeleton cards and a **non-blocking retry** control.
- **Reduced motion:** Global `@media (prefers-reduced-motion: reduce)` disables travel/shimmer and preserves instant state clarity.

---

## 4. Reusable App Design Cards (`ADC-001` to `ADC-100`)

Every card is a reusable **build + audit unit**. Schema: **ID & Name** · **Intent** · **Anatomy (Desktop / 375px)** · **Motion & Tokens** · **Do / Don't** · **Verify**.

### Domain A: Shell, Navigation & Thumb Zones (`ADC-001..010`)
- **ADC-001 — Persistent Brand Mark Lockup**: Anchor identity without clutter. *Desktop:* Left rail header with `#EA580C` flat geometric Creator-saurus SVG + `CREATOROS` wordmark. *375px:* Compact top-bar mark + active route title. *Motion/Tokens:* `120ms` focus ring; `#EA580C` / `#FFF7ED`. *Do/Don't:* Keep single-path silhouette / No teeth, gradients, or clipped wordmarks. *Verify:* Crisp at 16px and 375px with zero clipping.
- **ADC-002 — Non-Clipping Mobile Top Bar**: Prevent header collisions when sidebar collapses. *Desktop:* Search + Role + Theme + `+ New Deal`. *375px:* Menu button, route label, primary `+` / `New Deal` action; overflow secondary controls to sheet. *Motion/Tokens:* `180ms` ease-out. *Do/Don't:* Single-row height `<= 56px` / No wrapping controls off-screen. *Verify:* 0px horizontal overflow at 375px.
- **ADC-003 — Thumb-Zone Bottom Nav (Mobile)**: Prioritize high-frequency views on phones. *Desktop:* Full sidebar (Overview, Deals, Campaigns, Agreements, Finances, Usage Rights, Activity). *375px:* 4–5 core destinations in bottom bar + `More` sheet for secondary routes. *Motion/Tokens:* `160ms` FLIP active pill. *Do/Don't:* `>= 44px` tap targets / No tiny 28px icon links. *Verify:* All bottom items reachable by one-hand thumb arc.
- **ADC-004 — Workspace & Role Switcher Pill**: Clarify authority without modal fatigue. *Desktop:* Inline selector (`Owner`, `Manager`, `Editor` + Solo/Team). *375px:* Compact trigger opening a radio sheet with permission summary. *Motion/Tokens:* `150ms` state swap. *Do/Don't:* Show active RBAC guard impact / No silent role mutations. *Verify:* Role change updates gated actions immediately.
- **ADC-005 — Scoped Command Search**: Fast brand/invoice filtering. *Desktop:* Inline search input with shortcut hint. *375px:* Expandable search bar or sheet trigger. *Motion/Tokens:* `150ms` opacity/focus. *Do/Don't:* Highlight match counts / No blocking full-screen takeover. *Verify:* Keyboard `/` or tap focuses cleanly.
- **ADC-006 — Collapsible Desktop Rail**: Reclaim canvas width for dense ledgers. *Desktop:* Toggleable expanded/icon rail persisted in state. *375px:* Off-canvas drawer. *Motion/Tokens:* `200ms` `transform` rail glide. *Do/Don't:* Preserve tooltips on collapsed icons / No layout-thrashing reflows on tables. *Verify:* Main grid expands cleanly without jitter.
- **ADC-007 — Contextual Breadcrumb Trail**: Ground multi-hop workflows. *Desktop:* `View / Entity / ID` breadcrumb. *375px:* Back button + current entity title. *Motion/Tokens:* `120ms` fade. *Do/Don't:* Make parent segments clickable / No dead breadcrumb text. *Verify:* Back navigation returns to exact prior filter.
- **ADC-008 — Demo / Local Persistence Badge**: Prevent confusion with live bank/legal systems. *Desktop:* Subtle pill near workspace status. *375px:* Compact `Local Demo` chip in sheet/header. *Motion/Tokens:* Neutral slate/amber tint. *Do/Don't:* State client-side `localStorage` honestly / No fake "Live Synced" claims. *Verify:* Visible on first load and in exports.
- **ADC-009 — Destructive Reset Isolation**: Protect demo state from accidental wipes. *Desktop:* `Reset Demo Data` tucked in sidebar footer. *375px:* Inside `More` / Settings sheet with confirmation step. *Motion/Tokens:* `rose` semantic guard. *Do/Don't:* Require explicit confirm action / No one-click accidental wipe. *Verify:* Reset restores seeded deals, invoices, and log.
- **ADC-010 — Landmark & Skip-Link Hygiene**: Guarantee keyboard and AT navigation. *Desktop/375px:* `Skip to main content`, `<nav>`, `<main>`, `<aside>` landmarks. *Motion/Tokens:* Visible on `:focus-visible`. *Do/Don't:* Single `h1` per view / No skipped heading levels. *Verify:* Tabbing reaches main content first.

### Domain B: Typography, `tabular-nums` & Monospace Hierarchy (`ADC-011..020`)
- **ADC-011 — Tabular Currency Lock**: Align multi-currency ledgers vertically. *Desktop/375px:* `font-variant-numeric: tabular-nums` on USD, EUR, GBP, NGN. *Motion/Tokens:* Calm crossfade on FX toggle. *Do/Don't:* Right-align amounts in lists / No proportional-digit jitter. *Verify:* Columns align across `₦2,400,000` and `$6,500`.
- **ADC-012 — Monospace Invoice & Hash Codes**: Separate identifiers from prose. *Desktop/375px:* Mono font for `INV-2026-101` and SHA-256 short hashes. *Motion/Tokens:* Copy-to-chip feedback (`120ms`). *Do/Don't:* Truncate hashes with start+end preview / No raw 64-char dumps in rows. *Verify:* Codes remain legible without horizontal scroll.
- **ADC-013 — Fluid Display & Body Scale**: Prevent oversized mobile headers. *Desktop/375px:* `clamp()` headings, `1.5–1.7` body line-height. *Motion/Tokens:* Neutral ink hierarchy. *Do/Don't:* Keep measure readable / No wall-of-text paragraphs. *Verify:* No clipped ascenders/descenders at 375px.
- **ADC-014 — Overline Eyebrow Discipline**: Frame sections cleanly. *Desktop/375px:* Short uppercase category labels with controlled tracking. *Motion/Tokens:* Muted slate token. *Do/Don't:* Max 2–3 words / No paragraphs styled as eyebrows. *Verify:* Contrast passes AA on light and dark.
- **ADC-015 — Countdown & Aging Micro-Labels**: Communicate urgency at a glance. *Desktop/375px:* `16d past due`, `6d left` paired with dates. *Motion/Tokens:* `rose` overdue, `amber` due soon. *Do/Don't:* Relative + exact date pair / No ambiguous "Soon" alone. *Verify:* Updates consistently with seed/system date.
- **ADC-016 — FX Equivalent Sub-Readout**: Keep primary currency dominant. *Desktop/375px:* Local currency primary; USD eq. secondary/muted. *Motion/Tokens:* `tabular-nums`. *Do/Don't:* Label conversion as estimate / No unlabelled FX swaps. *Verify:* Totals match underlying invoice math.
- **ADC-017 — Action Verb Standardization**: Replace jargon with human verbs. *Desktop/375px:* `Record payment`, `Open review`, `Manage renewal`. *Motion/Tokens:* `#EA580C` primary or crisp outline. *Do/Don't:* Verb + object clarity / No vague `Action` or `Go` buttons. *Verify:* Every CTA predicts its sheet/drawer.
- **ADC-018 — Status Chip Budget**: Stop badge noise. *Desktop/375px:* Max 1 status pill + 1 context tag per row. *Motion/Tokens:* Semantic tokens only. *Do/Don't:* Reserve solid fills for highest urgency / No rainbow tag soup. *Verify:* Scanning severity takes `< 1s`.
- **ADC-019 — Legal Disclaimer Readability**: Keep AI extraction caveats honest. *Desktop/375px:* High-contrast banner inside verification modal/drawer. *Motion/Tokens:* `amber` surface tint. *Do/Don't:* Explicit "not legal advice" copy / No buried footnotes. *Verify:* Readable without scrolling past extracted fields.
- **ADC-020 — Truncation With Intent**: Preserve meaning on narrow cards. *Desktop/375px:* Ellipsis on titles only with `title`/tooltip/detail view. *Motion/Tokens:* Smooth hover/focus reveal. *Do/Don't:* Never truncate currency or dates / No mid-word ID breaks. *Verify:* Full brand name visible in detail sheet.

### Domain C: Surfaces, 60/30/10 Tokens & Semantic Guardrails (`ADC-021..030`)
- **ADC-021 — 60/30/10 Light Canvas Contract**: Calm operational backdrop. *Desktop/375px:* `#F4F6F9` canvas, `#FFFFFF` cards, `#EA580C` accent. *Motion/Tokens:* `150ms` theme transition. *Do/Don't:* Accent stays `<= 10%` area / No neon orange flood. *Verify:* Contrast `>= 4.5:1` body text.
- **ADC-022 — Dark Mode Surface Calibration**: Avoid harsh pure-black glare. *Desktop/375px:* Deep slate/charcoal surfaces with elevated card steps. *Motion/Tokens:* Persisted `creatoros_theme_v1`. *Do/Don't:* Distinct card separation / No flat muddy dark gray. *Verify:* Borders and focus rings remain visible.
- **ADC-023 — Rose Overdue/Expired Lock**: Reserve red strictly for real risk. *Desktop/375px:* Overdue invoices, expired licences, destructive actions. *Motion/Tokens:* Left accent rail or crisp pill. *Do/Don't:* Never use orange for overdue / No decorative red icons. *Verify:* Overdue total stands out immediately.
- **ADC-024 — Amber Unverified Gate Lock**: Signal human-in-the-loop review. *Desktop/375px:* Unverified AI drafts, pending approvals, caution notices. *Motion/Tokens:* Soft amber tint + border. *Do/Don't:* Distinguish from `#EA580C` CTA / No green "AI Verified" badges. *Verify:* Draft fields visually gated until confirmed.
- **ADC-025 — Hairline Border Economy**: Replace heavy boxes with structure. *Desktop/375px:* `1px` slate dividers (`#E2E8F0` light). *Motion/Tokens:* Subtle hover tint. *Do/Don't:* Prefer spacing + borders / No stacked drop shadows. *Verify:* Nested cards stay distinct without darkness.
- **ADC-026 — Active Tint Discipline**: Soften selected states. *Desktop/375px:* `#FFF7ED` (light) or low-alpha orange tint (dark). *Motion/Tokens:* `150ms` ease-out. *Do/Don't:* High-contrast text inside tint / No illegible orange-on-orange. *Verify:* Active nav and filters pass AA contrast.
- **ADC-027 — Chart & Pipeline Restraint**: Keep bars readable. *Desktop/375px:* Segmented pipeline bar with clickable stage slices. *Motion/Tokens:* `200ms` width/opacity shift. *Do/Don't:* Semantic stage colors / No 3D bevels or gradients. *Verify:* Clicking a stage filters Deals accurately.
- **ADC-028 — Print/PDF Monochrome Parity**: Clean exports for sharing. *Desktop/375px:* `@media print` monochrome report layout. *Motion/Tokens:* Zero animations in print. *Do/Don't:* Hide nav chrome and buttons / No clipped tables. *Verify:* Print preview shows totals and dates cleanly.
- **ADC-029 — Image & Avatar Frame Guard**: Protect brand/creator assets. *Desktop/375px:* Consistent aspect ratios with fallback initials. *Motion/Tokens:* `opacity` fade-in. *Do/Don't:* Never stretch or invert logos / No broken image icons. *Verify:* Fallback renders on missing media.
- **ADC-030 — Token Drift Audit Gate**: Catch rogue styles on repeat runs. *Desktop/375px:* Centralize CSS variables/theme tokens. *Motion/Tokens:* Single source of truth. *Do/Don't:* Reject ad-hoc hardcoded hexes / No duplicate token files. *Verify:* Theme toggle updates all views together.

### Domain D: Overview Priority & Hero Cards (`ADC-031..040`)
- **ADC-031 — Single Urgent Blocker Hero**: Answer "what now?" in 1 glance. *Desktop:* Top callout bar/card for highest-impact blocker + quick convert. *375px:* Full-width priority card above KPI strip. *Motion/Tokens:* Calm `180ms` entrance. *Do/Don't:* 1 primary action / No 4 competing banners. *Verify:* Action updates queue and KPIs on completion.
- **ADC-032 — Compact 4-Metric KPI Strip**: Balance signal and density. *Desktop:* 4-column strip; *375px:* 2x2 grid or horizontal swipeable strip with `0` overflow. *Motion/Tokens:* `tabular-nums`. *Do/Don't:* 1 subtitle line max / No bloated paragraphs inside KPIs. *Verify:* All 4 metrics visible above fold on desktop.
- **ADC-033 — Urgent KPI Accent Rule**: Highlight risk selectively. *Desktop/375px:* Left `rose` border only on Overdue Invoices when `> 0`. *Motion/Tokens:* Static semantic border. *Do/Don't:* Neutralize when zero / No permanent alarm on healthy metrics. *Verify:* Paying off overdue invoices clears alert styling.
- **ADC-034 — Pipeline-to-Action Bridge**: Connect CRM stages to cashflow. *Desktop/375px:* Clickable stage segments with counts. *Motion/Tokens:* `150ms` hover highlight. *Do/Don't:* Show pending agreement count / No orphan stage bars. *Verify:* Stage click opens filtered Deals view.
- **ADC-035 — Activity Stream Scannability**: Keep audit log legible. *Desktop/375px:* Actor, role, domain, timestamp, concise verb. *Motion/Tokens:* Subtle new-entry highlight. *Do/Don't:* Link to related record when possible / No raw JSON dumps. *Verify:* Every mutation appends a fresh entry.
- **ADC-036 — Scoped Overview Filter**: Narrow dashboard noise. *Desktop/375px:* Search bar filters queue and highlights matches. *Motion/Tokens:* Instant debounced update. *Do/Don't:* Show clear/reset affordance / No silent empty screen. *Verify:* Clearing search restores full counts.
- **ADC-037 — Workspace Summary Header**: Frame period and currency basis. *Desktop/375px:* Open item count + collected USD eq. *Motion/Tokens:* Calm typography. *Do/Don't:* State USD-eq basis explicitly / No mixed-currency sums. *Verify:* Recalculates after partial invoice payment.
- **ADC-038 — Above-the-Fold Budget**: Protect primary queue visibility. *Desktop:* Queue starts visible without excessive scroll. *375px:* Hero + KPI + filter bar lead cleanly. *Motion/Tokens:* No layout shift on mount. *Verify:* User sees actionable rows immediately.
- **ADC-039 — Secondary Card Demotion**: Prevent visual competition. *Desktop/375px:* Activity Log sits below primary queue/pipeline. *Motion/Tokens:* Muted surface weight. *Do/Don't:* Keep `View all` accessible / No equal-weight walls. *Verify:* Visual hierarchy reads top-to-bottom.
- **ADC-040 — Zero-State Celebration/Calm**: Handle clear queues gracefully. *Desktop/375px:* Calm "All caught up" card + quick `+ New Deal`. *Motion/Tokens:* Subtle check icon. *Do/Don't:* No confetti bursts / No dead-end blank canvas. *Verify:* Triggered when open items reach 0.

### Domain E: Action Queue & Compact List Rows (`ADC-041..050`)
- **ADC-041 — Live Filter Tabs + Counts**: Instant triage. *Desktop/375px:* `All`, `Invoices`, `Deliverables`, `Licences` with live counts. *Motion/Tokens:* `180ms` FLIP indicator. *Do/Don't:* Keep counts synced with state / No stale badge numbers. *Verify:* Tab counts match filtered rows.
- **ADC-042 — 2-Line Mobile Queue Row**: Eliminate trading-terminal cram. *Desktop:* Multi-column structured row. *375px:* Line 1 (Severity + Brand/Title), Line 2 (Obligation + Metric), single CTA below or right. *Motion/Tokens:* `120ms` tap feedback. *Do/Don't:* 1 primary CTA per row / No 4 inline buttons on 375px. *Verify:* Zero text overlap at 375px.
- **ADC-043 — Severity-First Leading Slot**: Sort attention naturally. *Desktop/375px:* Icon + severity pill (`Overdue`, `Expired`, `Review`, `Due Soon`). *Motion/Tokens:* Semantic color tokens. *Do/Don't:* Consistent icon mapping / No random icon swaps. *Verify:* Overdue and expired items surface first.
- **ADC-044 — Right-Aligned Ledger Metric**: Anchor financial comparison. *Desktop:* Right-aligned amount + aging. *375px:* Clean right/bottom metric pair with `tabular-nums`. *Motion/Tokens:* Monospace/tabular alignment. *Do/Don't:* Never wrap currency symbol away from number / No orphan `₦`. *Verify:* Amounts stay intact on narrow screens.
- **ADC-045 — Single Primary Action Rule**: Reduce decision paralysis. *Desktop/375px:* 1 primary action per row; secondary edits inside drawer. *Motion/Tokens:* `#EA580C` or crisp bordered button. *Do/Don't:* Respect RBAC (disable/explain if unauthorized) / No silent no-op clicks. *Verify:* Tapping opens exact workflow sheet.
- **ADC-046 — Row Hover & Focus Parity**: Unified pointer/keyboard affordance. *Desktop/375px:* Subtle row tint on hover/focus-visible. *Motion/Tokens:* `120ms` ease-out. *Do/Don't:* Keyboard-selectable rows / No div-only click targets. *Verify:* Enter/Space opens item detail.
- **ADC-0