import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  Receipt,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { DEAL_STAGES, DealStage, NavSection } from '../../types';
import { useStore } from '../../context/StoreContext';
import {
  daysUntil,
  formatDate,
  formatMoney,
  formatRelativeTime,
  getExpiryBadge,
  getInvoiceBalance,
  toUSD,
} from '../../utils/format';
import {
  BadgeTone,
  FlipTabBar,
  SkeletonBlock,
  StatusLabel,
} from '../ui/Primitives';

interface OverviewViewProps {
  searchQuery: string;
  syncing?: boolean;
  onRetrySync?: () => void;
  onNavigate: (section: NavSection) => void;
  onOpenDealsAtStage: (stage: DealStage | 'All') => void;
  onOpenDeal: (dealId: string) => void;
  onOpenDeliverable: (deliverableId: string) => void;
  onOpenInvoice: (invoiceId: string) => void;
  onOpenUsageRight: (rightId: string) => void;
}

type QueueTab = 'all' | 'invoices' | 'deliverables' | 'licences';

const STAGE_BAR_COLORS: Record<DealStage, string> = {
  'New Opportunity': 'bg-slate-300 dark:bg-slate-600',
  Contacted: 'bg-slate-400 dark:bg-slate-500',
  Negotiating: 'bg-amber-400 dark:bg-amber-500',
  'Agreement Pending': 'bg-amber-600 dark:bg-amber-600',
  Confirmed: 'bg-emerald-500 dark:bg-emerald-500',
  'In Progress': 'bg-sky-600 dark:bg-sky-500',
  Completed: 'bg-slate-800 dark:bg-slate-300',
  Closed: 'bg-slate-200 dark:bg-slate-700',
};

const STAGE_DOT_COLORS: Record<DealStage, string> = {
  'New Opportunity': 'bg-slate-300 dark:bg-slate-600',
  Contacted: 'bg-slate-400 dark:bg-slate-500',
  Negotiating: 'bg-amber-400 dark:bg-amber-500',
  'Agreement Pending': 'bg-amber-600 dark:bg-amber-600',
  Confirmed: 'bg-emerald-500 dark:bg-emerald-500',
  'In Progress': 'bg-sky-600 dark:bg-sky-500',
  Completed: 'bg-slate-800 dark:bg-slate-300',
  Closed: 'bg-slate-200 dark:bg-slate-700',
};

interface QueueItem {
  id: string;
  kind: Exclude<QueueTab, 'all'>;
  severityLabel: string;
  severityTone: BadgeTone;
  sortRank: number;
  sortDays: number;
  title: string;
  codeRef: string;
  mobileSummary: string;
  desktopObligation: string;
  metricValue: string;
  metricSub: string;
  metricUrgent?: boolean;
  actionLabel: string;
  onAction: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  searchQuery,
  syncing = false,
  onRetrySync,
  onNavigate,
  onOpenDealsAtStage,
  onOpenDeal,
  onOpenDeliverable,
  onOpenInvoice,
  onOpenUsageRight,
}) => {
  const { state } = useStore();
  const [queueTab, setQueueTab] = useState<QueueTab>('all');
  const q = searchQuery.trim().toLowerCase();

  const metrics = useMemo(() => {
    const activeDeals = state.deals.filter(
      (d) => d.stage !== 'Completed' && d.stage !== 'Closed'
    );
    const pendingApprovals = state.deliverables.filter(
      (d) => d.status === 'Submitted' || d.status === 'Under Review'
    );
    const expectedRevenueUSD = state.deals
      .filter((d) =>
        ['Confirmed', 'In Progress', 'Agreement Pending', 'Negotiating'].includes(d.stage)
      )
      .reduce((sum, d) => sum + toUSD(d.proposedFee, d.currency), 0);

    const overdueInvoices = state.invoices
      .filter((i) => i.status === 'Overdue')
      .sort((a, b) => daysUntil(a.dueDate) - daysUntil(b.dueDate));
    const overdueUSD = overdueInvoices.reduce(
      (sum, i) => sum + toUSD(getInvoiceBalance(i), i.currency),
      0
    );

    const collectedUSD = state.invoices.reduce(
      (sum, i) =>
        sum + i.payments.reduce((ps, p) => ps + toUSD(p.amount, i.currency), 0),
      0
    );

    const confirmedReadyCount = state.deals.filter(
      (d) => d.stage === 'Confirmed' && !d.campaignId
    ).length;

    return {
      activeDealsCount: activeDeals.length,
      pendingApprovalsCount: pendingApprovals.length,
      expectedRevenueUSD,
      overdueInvoices,
      overdueCount: overdueInvoices.length,
      overdueUSD,
      collectedUSD,
      confirmedReadyCount,
    };
  }, [state.deals, state.deliverables, state.invoices]);

  const queueCounts = useMemo(() => {
    const invoiceItems = state.invoices
      .filter(
        (i) => i.status === 'Overdue' || (i.status === 'Sent' && daysUntil(i.dueDate) <= 7)
      )
      .filter((i) => !q || `${i.brand} ${i.number} ${i.title}`.toLowerCase().includes(q));

    const deliverableItems = state.deliverables
      .filter((d) => !['Published', 'Completed'].includes(d.status))
      .filter((d) => {
        const days = daysUntil(d.deadline);
        return (
          days <= 7 ||
          d.status === 'Submitted' ||
          d.status === 'Under Review' ||
          d.status === 'Changes Requested'
        );
      })
      .filter((d) => {
        if (!q) return true;
        const cmp = state.campaigns.find((c) => c.id === d.campaignId);
        return `${d.title} ${d.platform} ${cmp?.brand || ''}`.toLowerCase().includes(q);
      });

    const licenceItems = state.usageRights
      .filter((u) => {
        const d = daysUntil(u.expiryDate);
        return u.renewalStatus !== 'Renewed' && d <= 30;
      })
      .filter((u) => !q || `${u.assetTitle} ${u.licensee}`.toLowerCase().includes(q));

    return { invoiceItems, deliverableItems, licenceItems };
  }, [state.invoices, state.deliverables, state.campaigns, state.usageRights, q]);

  const allQueueItems: QueueItem[] = useMemo(() => {
    const items: QueueItem[] = [];

    queueCounts.invoiceItems.forEach((inv) => {
      const days = daysUntil(inv.dueDate);
      const balance = getInvoiceBalance(inv);
      const isOverdue = inv.status === 'Overdue';
      items.push({
        id: `q-inv-${inv.id}`,
        kind: 'invoices',
        severityLabel: isOverdue ? 'Overdue' : 'Due Soon',
        severityTone: isOverdue ? 'danger' : 'warning',
        sortRank: isOverdue ? 0 : 2,
        sortDays: days,
        title: inv.brand,
        codeRef: inv.number,
        mobileSummary: isOverdue
          ? `${Math.abs(days)}d past due · ${formatDate(inv.dueDate)}`
          : `Due ${formatDate(inv.dueDate)}`,
        desktopObligation: `${inv.title} · Due ${formatDate(inv.dueDate)}`,
        metricValue: formatMoney(balance, inv.currency),
        metricSub: isOverdue ? `${Math.abs(days)}d past due` : `${days}d left`,
        metricUrgent: isOverdue,
        actionLabel: 'Record payment',
        onAction: () => onOpenInvoice(inv.id),
      });
    });

    queueCounts.deliverableItems.forEach((del) => {
      const cmp = state.campaigns.find((c) => c.id === del.campaignId);
      const days = daysUntil(del.deadline);
      const isChanges = del.status === 'Changes Requested';
      const isReview = del.status === 'Submitted' || del.status === 'Under Review';
      items.push({
        id: `q-del-${del.id}`,
        kind: 'deliverables',
        severityLabel: isChanges ? 'Changes' : isReview ? 'Review' : 'Due Soon',
        severityTone: isChanges ? 'danger' : isReview ? 'info' : 'warning',
        sortRank: isChanges ? 1 : isReview ? 2 : 3,
        sortDays: days,
        title: del.title,
        codeRef: cmp?.brand || 'Campaign',
        mobileSummary: `${cmp?.brand || 'Campaign'} · ${del.status}`,
        desktopObligation: `${del.platform} · ${del.status} · ${del.assignee}`,
        metricValue: days < 0 ? `${Math.abs(days)}d late` : days === 0 ? 'Today' : `${days}d`,
        metricSub: formatDate(del.deadline),
        metricUrgent: days < 0 || isChanges,
        actionLabel: 'Open review',
        onAction: () => onOpenDeliverable(del.id),
      });
    });

    queueCounts.licenceItems.forEach((right) => {
      const badge = getExpiryBadge(right);
      const isExpired = badge.days < 0 || right.renewalStatus === 'Expired';
      items.push({
        id: `q-ur-${right.id}`,
        kind: 'licences',
        severityLabel: isExpired ? 'Expired' : 'Expiring',
        severityTone: isExpired ? 'danger' : 'warning',
        sortRank: isExpired ? 0 : 3,
        sortDays: badge.days,
        title: right.licensee,
        codeRef: right.usageType,
        mobileSummary: `${right.usageType} · ${formatDate(right.expiryDate)}`,
        desktopObligation: `${right.assetTitle} · ${right.platforms}`,
        metricValue: isExpired ? `${Math.abs(badge.days)}d ago` : `${badge.days}d`,
        metricSub: formatDate(right.expiryDate),
        metricUrgent: isExpired,
        actionLabel: 'Manage renewal',
        onAction: () => onOpenUsageRight(right.id),
      });
    });

    return items.sort((a, b) => a.sortRank - b.sortRank || a.sortDays - b.sortDays);
  }, [queueCounts, state.campaigns, onOpenInvoice, onOpenDeliverable, onOpenUsageRight]);

  const visibleQueueItems =
    queueTab === 'all'
      ? allQueueItems
      : allQueueItems.filter((item) => item.kind === queueTab);

  const stageCounts = useMemo(() => {
    const map = new Map<DealStage, number>();
    DEAL_STAGES.forEach((s) => map.set(s, 0));
    state.deals.forEach((d) => map.set(d.stage, (map.get(d.stage) || 0) + 1));
    return DEAL_STAGES.map((stage) => ({ stage, count: map.get(stage) || 0 }));
  }, [state.deals]);

  const totalDeals = Math.max(1, state.deals.length);

  const pendingAgreementsCount = useMemo(
    () =>
      state.agreements.filter(
        (a) => a.status === 'Pending Review' || a.verificationStatus === 'Unverified Draft'
      ).length,
    [state.agreements]
  );

  const readyToConvert = state.deals.find((d) => d.stage === 'Confirmed' && !d.campaignId);
  const oldestOverdue = metrics.overdueInvoices[0] || null;

  const getKindIcon = (kind: QueueItem['kind']) => {
    if (kind === 'invoices') return Receipt;
    if (kind === 'deliverables') return FolderKanban;
    return ShieldAlert;
  };

  const tabs: { id: QueueTab; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: allQueueItems.length },
    { id: 'invoices', label: 'Invoices', count: queueCounts.invoiceItems.length },
    { id: 'deliverables', label: 'Deliverables', count: queueCounts.deliverableItems.length },
    { id: 'licences', label: 'Licences', count: queueCounts.licenceItems.length },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Compact Workspace Summary Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500 dark:text-slate-400">
            Today&apos;s Priorities
          </p>
          <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.025em] text-slate-900 dark:text-slate-100 mt-0.5">
            Overview
          </h1>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {allQueueItems.length} open item{allQueueItems.length === 1 ? '' : 's'}
          <span className="mx-2 text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
          {formatMoney(Math.round(metrics.collectedUSD), 'USD')} collected (USD eq.)
        </p>
      </div>

      {/* Single Urgent Blocker / Conversion Hero Card (ADC-031) */}
      {syncing ? (
        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] p-5 space-y-3">
          <SkeletonBlock className="h-4 w-36" />
          <SkeletonBlock className="h-7 w-56" />
          <SkeletonBlock className="h-10 w-40" />
        </div>
      ) : oldestOverdue ? (
        <section
          aria-label="Urgent priority blocker"
          className="rounded-2xl bg-white dark:bg-[#111827] border border-rose-200 dark:border-rose-900/70 border-l-[4px] border-l-rose-600 dark:border-l-rose-500 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-rose-700 dark:text-rose-400">
                Priority Blocker · {metrics.overdueCount} Overdue
              </span>
            </div>
            <h2 className="text-[18px] sm:text-[20px] font-semibold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
              {formatMoney(Math.round(metrics.overdueUSD), 'USD')} past due
              <span className="text-slate-400 dark:text-slate-500 font-normal text-sm ml-2">
                ({oldestOverdue.brand} · {Math.abs(daysUntil(oldestOverdue.dueDate))}d late)
              </span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Follow up with AP and log receipts once settled. No live payments are processed here.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenInvoice(oldestOverdue.id)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#EA580C] text-white rounded-xl hover:bg-[#C2410C] min-h-[44px] sm:min-h-[40px] whitespace-nowrap transition-colors"
            >
              Record payment
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            {readyToConvert && (
              <button
                type="button"
                onClick={() => onOpenDeal(readyToConvert.id)}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#C2410C] dark:hover:text-[#FB923C] inline-flex items-center justify-center gap-1 py-2 px-2 min-h-[40px] whitespace-nowrap underline underline-offset-4 decoration-slate-300 dark:decoration-slate-600"
              >
                Convert {readyToConvert.brand}
              </button>
            )}
          </div>
        </section>
      ) : readyToConvert ? (
        <section
          aria-label="Next action"
          className="rounded-2xl bg-white dark:bg-[#111827] border border-emerald-200 dark:border-emerald-900/70 border-l-[4px] border-l-emerald-600 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-emerald-700 dark:text-emerald-400">
              Confirmed Deal Ready
            </p>
            <h2 className="text-[18px] sm:text-[20px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Convert {readyToConvert.brand} to a campaign
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Spawn deliverables, deadlines, and invoice tracking in one step.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenDeal(readyToConvert.id)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#EA580C] text-white rounded-xl hover:bg-[#C2410C] min-h-[44px] sm:min-h-[40px] whitespace-nowrap shrink-0"
          >
            Convert {readyToConvert.brand}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      ) : allQueueItems.length === 0 ? (
        <section
          aria-label="Queue clear"
          className="rounded-2xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] p-5 sm:p-6 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                All caught up
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No overdue invoices, pending approvals, or expiring licences right now.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* Compact 4-Metric KPI Strip (ADC-032, ADC-033) */}
      <section aria-label="Key metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('deals')}
          className="text-left bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-300 dark:hover:border-slate-600 rounded-2xl px-4 sm:px-5 py-4 transition-colors duration-150 shadow-2xs"
        >
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Active Deals</p>
          <p className="mt-1.5 font-mono text-[22px] sm:text-[26px] leading-none font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
            {metrics.activeDealsCount}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 truncate tabular-nums">
            {metrics.confirmedReadyCount > 0
              ? `${metrics.confirmedReadyCount} ready to convert`
              : `${state.deals.length} total tracked`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('campaigns')}
          className="text-left bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-300 dark:hover:border-slate-600 rounded-2xl px-4 sm:px-5 py-4 transition-colors duration-150 shadow-2xs"
        >
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Pending Approvals</p>
          <p className="mt-1.5 font-mono text-[22px] sm:text-[26px] leading-none font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
            {metrics.pendingApprovalsCount}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 truncate">
            Awaiting review
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('deals')}
          className="text-left bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-300 dark:hover:border-slate-600 rounded-2xl px-4 sm:px-5 py-4 transition-colors duration-150 shadow-2xs"
        >
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Expected Revenue</p>
          <p className="mt-1.5 font-mono text-[20px] sm:text-[26px] leading-none font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
            {formatMoney(Math.round(metrics.expectedRevenueUSD), 'USD')}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 truncate">
            USD eq. estimate
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('finances')}
          className={`text-left bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-300 dark:hover:border-slate-600 rounded-2xl px-4 sm:px-5 py-4 transition-colors duration-150 shadow-2xs ${
            metrics.overdueCount > 0 ? 'border-l-[3px] border-l-rose-600 dark:border-l-rose-500' : ''
          }`}
        >
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Overdue Invoices</p>
          <p
            className={`mt-1.5 font-mono text-[20px] sm:text-[26px] leading-none font-semibold tabular-nums tracking-tight ${
              metrics.overdueCount > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {formatMoney(Math.round(metrics.overdueUSD), 'USD')}
          </p>
          <p
            className={`text-[11px] mt-2 truncate tabular-nums ${
              metrics.overdueCount > 0 ? 'text-rose-600 dark:text-rose-400 font-medium' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {metrics.overdueCount > 0 ? `${metrics.overdueCount} past due` : 'All current'}
          </p>
        </button>
      </section>

      {/* Primary Action Queue (ADC-041..050, FLIP tabs, 2-line mobile cells with 1 CTA) */}
      <section className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl shadow-2xs overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100">
              Action Queue
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Tap any row to open its full sheet and next step
            </p>
          </div>
          <FlipTabBar
            items={tabs}
            activeId={queueTab}
            onChange={setQueueTab}
            ariaLabel="Filter action queue"
            className="self-start sm:self-auto"
          />
        </div>

        {syncing ? (
          <div className="p-5 space-y-3">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <SkeletonBlock className="h-4 w-48" />
                  <SkeletonBlock className="h-3 w-64 max-w-full" />
                </div>
                <SkeletonBlock className="h-9 w-28 shrink-0" />
              </div>
            ))}
          </div>
        ) : visibleQueueItems.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Nothing pending here
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              No open {queueTab === 'all' ? 'items' : queueTab} match your current filter.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-[#1E293B]">
            {visibleQueueItems.map((item) => {
              const Icon = getKindIcon(item.kind);
              return (
                <li
                  key={item.id}
                  className="px-4 sm:px-5 py-3.5 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors duration-150"
                >
                  {/* Mobile (< 640px): Strict 2-line scannable cell + 1 primary CTA (>=44px tap) */}
                  <div className="sm:hidden space-y-2.5">
                    {/* Line 1: Severity + Title + Right-aligned metric */}
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <StatusLabel tone={item.severityTone}>{item.severityLabel}</StatusLabel>
                        <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {item.title}
                        </span>
                      </div>
                      <span
                        className={`font-mono text-[13px] font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                          item.metricUrgent
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {item.metricValue}
                      </span>
                    </div>

                    {/* Line 2: Obligation/aging + Single primary CTA */}
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate min-w-0">
                        {item.mobileSummary}
                      </p>
                      <button
                        type="button"
                        onClick={item.onAction}
                        className="px-3.5 py-2 text-xs font-semibold bg-[#FFF7ED] dark:bg-orange-950/40 text-[#C2410C] dark:text-[#FB923C] border border-[#FED7AA] dark:border-orange-800/70 rounded-xl whitespace-nowrap shrink-0 min-h-[44px] inline-flex items-center"
                      >
                        {item.actionLabel}
                      </button>
                    </div>
                  </div>

                  {/* Desktop (>= 640px): Structured Swiss Ledger row + 1 primary CTA */}
                  <div className="hidden sm:flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-[#F4F6F9] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <StatusLabel tone={item.severityTone}>
                            {item.severityLabel}
                          </StatusLabel>
                          <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {item.title}
                          </span>
                          <span className="hidden lg:inline font-mono text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                            {item.codeRef}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                          {item.desktopObligation}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p
                          className={`font-mono text-[13px] font-semibold tabular-nums whitespace-nowrap ${
                            item.metricUrgent
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {item.metricValue}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums whitespace-nowrap">
                          {item.metricSub}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={item.onAction}
                        className="px-3.5 py-2 text-xs font-medium bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 hover:border-[#EA580C] hover:bg-[#EA580C] hover:text-white dark:hover:border-[#EA580C] dark:hover:bg-[#EA580C] text-slate-800 dark:text-slate-200 rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[36px]"
                      >
                        {item.actionLabel}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Pipeline Breakdown (below Action Queue) */}
      <section className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-[14px] font-semibold text-slate-900 dark:text-slate-100">
              Deal Pipeline Breakdown
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {state.deals.length} deals tracked · {pendingAgreementsCount} agreement
              {pendingAgreementsCount === 1 ? '' : 's'} awaiting review
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenDealsAtStage('All')}
            className="text-xs font-medium text-[#C2410C] dark:text-[#FB923C] hover:underline inline-flex items-center gap-1 whitespace-nowrap self-start sm:self-auto min-h-[32px]"
          >
            Open Deals
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Segmented progress bar */}
        <div
          className="w-full h-3 bg-slate-100 dark:bg-[#0B1120] rounded-lg overflow-hidden flex gap-[2px] p-[2px] border border-[#E2E8F0] dark:border-[#1E293B]"
          aria-label="Deal distribution by stage"
        >
          {stageCounts
            .filter((s) => s.count > 0)
            .map(({ stage, count }) => (
              <button
                key={stage}
                type="button"
                title={`${stage}: ${count} deal${count === 1 ? '' : 's'} — click to filter`}
                onClick={() => onOpenDealsAtStage(stage)}
                style={{ width: `${(count / totalDeals) * 100}%` }}
                className={`h-full rounded-[3px] transition-opacity duration-150 hover:opacity-80 cursor-pointer ${STAGE_BAR_COLORS[stage]}`}
                aria-label={`Filter deals by ${stage} (${count})`}
              />
            ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
          {stageCounts.map(({ stage, count }) => (
            <button
              key={stage}
              type="button"
              onClick={() => onOpenDealsAtStage(stage)}
              className={`text-left px-3 py-2.5 rounded-xl border transition-colors duration-150 flex items-center justify-between gap-2 min-h-[42px] ${
                count > 0
                  ? 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-400 dark:hover:border-slate-600'
                  : 'bg-slate-50/50 dark:bg-[#0B1120]/40 border-slate-100 dark:border-slate-800/60 text-slate-400 dark:text-slate-600'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${STAGE_DOT_COLORS[stage]}`}
                  aria-hidden="true"
                />
                <span
                  className={`text-[11px] truncate ${
                    count > 0
                      ? 'text-slate-700 dark:text-slate-300 font-medium'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {stage}
                </span>
              </span>
              <span
                className={`font-mono text-xs tabular-nums shrink-0 ${
                  count > 0
                    ? 'font-semibold text-slate-900 dark:text-slate-100'
                    : 'text-slate-400 dark:text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Activity Log — Demoted below primary queue & pipeline with muted weight (ADC-039) */}
      <section
        aria-label="Recent activity log"
        className="bg-slate-50/80 dark:bg-[#0E1526]/70 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-3 border-b border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-500 dark:text-slate-400">
              Recent Activity
            </h2>
            {onRetrySync && (
              <button
                type="button"
                onClick={onRetrySync}
                disabled={syncing}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-50"
                title="Refresh local snapshot"
              >
                <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin text-[#EA580C]' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('activity')}
            className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-[#C2410C] dark:hover:text-[#FB923C] hover:underline"
          >
            View all
          </button>
        </div>
        <ul className="divide-y divide-slate-200/60 dark:divide-slate-800/60">
          {state.activityLog.slice(0, 6).map((entry) => (
            <li
              key={entry.id}
              className="px-4 sm:px-5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
            >
              <p className="text-slate-700 dark:text-slate-300 leading-snug truncate">
                {entry.summary}
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                {entry.actor} ({entry.role}) · {formatRelativeTime(entry.timestamp)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
