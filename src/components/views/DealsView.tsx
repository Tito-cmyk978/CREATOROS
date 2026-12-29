import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Columns3, Table2 } from 'lucide-react';
import { DEAL_STAGES, Deal, DealStage } from '../../types';
import { useStore } from '../../context/StoreContext';
import { formatDate, formatMoney, formatRelativeTime } from '../../utils/format';
import {
  Drawer,
  EmptyState,
  FieldLabel,
  getDealStageTone,
  selectClass,
  StatusLabel,
} from '../ui/Primitives';

interface DealsViewProps {
  searchQuery: string;
  initialStageFilter: DealStage | 'All';
  selectedDealId: string | null;
  onSelectDeal: (dealId: string | null) => void;
  onNewDeal: () => void;
  onOpenCampaign: (campaignId: string) => void;
  onOpenAgreement: (agreementId: string) => void;
  onOpenInvoice: (invoiceId: string) => void;
}

export const DealsView: React.FC<DealsViewProps> = ({
  searchQuery,
  initialStageFilter,
  selectedDealId,
  onSelectDeal,
  onNewDeal,
  onOpenCampaign,
  onOpenAgreement,
  onOpenInvoice,
}) => {
  const { state, updateDealStage, convertDealToCampaign } = useStore();
  const [viewMode, setViewMode] = useState<'pipeline' | 'table'>('pipeline');
  const [stageFilter, setStageFilter] = useState<DealStage | 'All'>(initialStageFilter);

  useEffect(() => {
    setStageFilter(initialStageFilter);
  }, [initialStageFilter]);

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.deals.filter((d) => {
      if (stageFilter !== 'All' && d.stage !== stageFilter) return false;
      if (!q) return true;
      return `${d.brand} ${d.title} ${d.contactName} ${d.platformScope} ${d.stage} ${d.id}`
        .toLowerCase()
        .includes(q);
    });
  }, [state.deals, searchQuery, stageFilter]);

  const selectedDeal: Deal | undefined = state.deals.find((d) => d.id === selectedDealId);
  const dealAgreements = selectedDeal
    ? state.agreements.filter((a) => a.dealId === selectedDeal.id)
    : [];
  const dealInvoices = selectedDeal
    ? state.invoices.filter((i) => i.dealId === selectedDeal.id)
    : [];
  const dealActivity = selectedDeal
    ? state.activityLog.filter(
        (a) => a.entityType === 'deal' && a.entityId === selectedDeal.id
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
            Deals Pipeline
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
            Track brand partnerships from initial inquiry to confirmed campaign execution.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-md shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode('pipeline')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors duration-150 whitespace-nowrap min-h-[34px] ${
                viewMode === 'pipeline'
                  ? 'bg-[#EA580C] text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              Pipeline
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors duration-150 whitespace-nowrap min-h-[34px] ${
                viewMode === 'table'
                  ? 'bg-[#EA580C] text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Table
            </button>
          </div>
        </div>
      </div>

      {/* Stage Filter Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setStageFilter('All')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[36px] sm:min-h-[32px] ${
            stageFilter === 'All'
              ? 'bg-[#FFF7ED] dark:bg-orange-950/40 text-[#C2410C] dark:text-[#FB923C] border-[#FED7AA] dark:border-orange-800/70'
              : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 border-[#E2E8F0] dark:border-[#1E293B] hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          All <span className="font-mono opacity-75 ml-1 tabular-nums">{state.deals.length}</span>
        </button>
        {DEAL_STAGES.map((stage) => {
          const count = state.deals.filter((d) => d.stage === stage).length;
          return (
            <button
              key={stage}
              type="button"
              onClick={() => setStageFilter(stage)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[36px] sm:min-h-[32px] ${
                stageFilter === stage
                  ? 'bg-[#FFF7ED] dark:bg-orange-950/40 text-[#C2410C] dark:text-[#FB923C] border-[#FED7AA] dark:border-orange-800/70'
                  : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 border-[#E2E8F0] dark:border-[#1E293B] hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {stage} <span className="font-mono opacity-75 ml-1 tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>

      {filteredDeals.length === 0 ? (
        <EmptyState
          title="No deals match your filter"
          description="Adjust your search query or stage filter, or create a new brand opportunity."
          actionLabel="New Deal"
          onAction={onNewDeal}
        />
      ) : viewMode === 'pipeline' ? (
        <div className="overflow-x-auto pb-4 -mx-1 px-1">
          <div className="flex gap-3.5 min-w-max items-start">
            {(stageFilter === 'All' ? DEAL_STAGES : [stageFilter]).map((stage) => {
              const stageDeals = filteredDeals.filter((d) => d.stage === stage);
              return (
                <div
                  key={stage}
                  className="w-[264px] shrink-0 bg-slate-200/45 dark:bg-[#0F172A]/80 border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-2.5"
                >
                  <div className="flex items-center justify-between mb-2.5 px-1.5">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{stage}</span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] px-1.5 rounded">
                      {stageDeals.length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {stageDeals.length === 0 ? (
                      <div className="border border-dashed border-slate-300/80 dark:border-slate-700/80 rounded-md py-6 px-3 text-center text-[11px] text-slate-400 dark:text-slate-500">
                        No deals
                      </div>
                    ) : (
                      stageDeals.map((deal) => (
                        <button
                          key={deal.id}
                          type="button"
                          onClick={() => onSelectDeal(deal.id)}
                          className="w-full text-left bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-400 dark:hover:border-slate-600 rounded-md p-3.5 shadow-2xs transition-all duration-150 active:scale-[0.99] block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/50"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {deal.brand}
                            </span>
                            <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums shrink-0">
                              {formatMoney(deal.proposedFee, deal.currency, true)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 leading-snug">
                            {deal.title}
                          </p>
                          <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-slate-100 dark:border-[#1E293B] text-[11px] text-slate-400 dark:text-slate-500">
                            <span className="truncate">{deal.contactName}</span>
                            <span className="font-mono tabular-nums shrink-0">
                              {formatDate(deal.expectedCloseDate)}
                            </span>
                          </div>
                          {deal.stage === 'Confirmed' && !deal.campaignId && (
                            <div className="mt-2 px-2 py-1 rounded bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/70 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                              Ready to convert to campaign
                            </div>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto max-h-[68vh]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-[#0B1120]/95 backdrop-blur-xs border-b border-[#E2E8F0] dark:border-[#1E293B]">
                <tr>
                  <th className="hidden lg:table-cell py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Deal ID</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Brand / Deal</th>
                  <th className="hidden sm:table-cell py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Contact</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Stage</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-right whitespace-nowrap">Fee</th>
                  <th className="hidden md:table-cell py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Close Date</th>
                  <th className="hidden lg:table-cell py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Owner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {filteredDeals.map((deal) => (
                  <tr
                    key={deal.id}
                    onClick={() => onSelectDeal(deal.id)}
                    className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 cursor-pointer transition-colors duration-150"
                  >
                    <td className="hidden lg:table-cell py-3 px-4 font-mono text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap">
                      {deal.id.replace('deal-', 'DL-').toUpperCase()}
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100">{deal.brand}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">{deal.title}</p>
                    </td>
                    <td className="hidden sm:table-cell py-3 px-4">
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{deal.contactName}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{deal.contactEmail}</p>
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel tone={getDealStageTone(deal.stage)}>{deal.stage}</StatusLabel>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[13px] font-medium text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                      {formatMoney(deal.proposedFee, deal.currency)}
                    </td>
                    <td className="hidden md:table-cell py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDate(deal.expectedCloseDate)}
                    </td>
                    <td className="hidden lg:table-cell py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">{deal.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Deal Detail Drawer with Sticky Footer */}
      <Drawer
        open={!!selectedDeal}
        onClose={() => onSelectDeal(null)}
        title={selectedDeal ? selectedDeal.brand : ''}
        subtitle={selectedDeal ? selectedDeal.title : ''}
        widthClass="max-w-xl"
        headerExtra={
          selectedDeal && (
            <div className="flex items-center gap-2">
              <StatusLabel tone={getDealStageTone(selectedDeal.stage)}>
                {selectedDeal.stage}
              </StatusLabel>
              <span className="font-mono text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                {formatMoney(selectedDeal.proposedFee, selectedDeal.currency)} {selectedDeal.currency}
              </span>
            </div>
          )
        }
        footer={
          selectedDeal && (
            <>
              <button
                type="button"
                onClick={() => onSelectDeal(null)}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Close
              </button>
              {selectedDeal.campaignId ? (
                <button
                  type="button"
                  onClick={() => {
                    onSelectDeal(null);
                    onOpenCampaign(selectedDeal.campaignId!);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] active:scale-[0.98] transition-all duration-150"
                >
                  Open Linked Campaign
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : selectedDeal.stage === 'Confirmed' ? (
                <button
                  type="button"
                  disabled={state.activeRole === 'Editor'}
                  onClick={() => {
                    const created = convertDealToCampaign(selectedDeal.id);
                    if (created) {
                      onSelectDeal(null);
                      onOpenCampaign(created.id);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] disabled:opacity-50 active:scale-[0.98] transition-all duration-150"
                >
                  Convert to Campaign
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Set stage to Confirmed to convert
                </span>
              )}
            </>
          )
        }
      >
        {selectedDeal && (
          <div className="space-y-6">
            {/* Stage progression */}
            <div className="p-4 bg-[#F4F6F9] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg">
              <FieldLabel htmlFor="deal-stage-select">Deal Stage</FieldLabel>
              <select
                id="deal-stage-select"
                value={selectedDeal.stage}
                onChange={(e) => updateDealStage(selectedDeal.id, e.target.value as DealStage)}
                className={selectClass}
                disabled={state.activeRole === 'Editor'}
              >
                {DEAL_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {state.activeRole === 'Editor' && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                  Switch role to Owner or Manager to update deal stage.
                </p>
              )}
            </div>

            {/* Brand & Contact Details */}
            <div className="space-y-3 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-5">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Contact & Scope</h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-xs">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Contact</dt>
                  <dd className="text-slate-900 dark:text-slate-100 font-medium mt-0.5">{selectedDeal.contactName}</dd>
                  <dd className="text-slate-500 dark:text-slate-400">{selectedDeal.contactRole}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Email</dt>
                  <dd className="text-slate-900 dark:text-slate-100 mt-0.5 break-all">{selectedDeal.contactEmail}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Proposed Fee</dt>
                  <dd className="font-mono text-slate-900 dark:text-slate-100 font-semibold mt-0.5 tabular-nums">
                    {formatMoney(selectedDeal.proposedFee, selectedDeal.currency)} {selectedDeal.currency}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Expected Close</dt>
                  <dd className="font-mono text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                    {formatDate(selectedDeal.expectedCloseDate)}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500 dark:text-slate-400">Platform Scope</dt>
                  <dd className="text-slate-900 dark:text-slate-100 mt-0.5">{selectedDeal.platformScope}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500 dark:text-slate-400">Notes</dt>
                  <dd className="text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">{selectedDeal.notes || '—'}</dd>
                </div>
              </dl>
            </div>

            {/* Linked Records */}
            <div className="space-y-3 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-5">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Linked Records</h3>
              <div className="space-y-2">
                {dealAgreements.map((agr) => (
                  <button
                    key={agr.id}
                    type="button"
                    onClick={() => {
                      onSelectDeal(null);
                      onOpenAgreement(agr.id);
                    }}
                    className="w-full text-left px-3.5 py-2.5 border border-[#E2E8F0] dark:border-[#1E293B] rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between gap-2 transition-colors duration-150"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">{agr.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Agreement · {agr.status} · {agr.verificationStatus}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                ))}
                {dealInvoices.map((inv) => (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => {
                      onSelectDeal(null);
                      onOpenInvoice(inv.id);
                    }}
                    className="w-full text-left px-3.5 py-2.5 border border-[#E2E8F0] dark:border-[#1E293B] rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between gap-2 transition-colors duration-150"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                        {inv.number} · {formatMoney(inv.amount, inv.currency)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Invoice · {inv.status}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                ))}
                {dealAgreements.length === 0 && dealInvoices.length === 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">No agreements or invoices linked yet.</p>
                )}
              </div>
            </div>

            {/* Activity History */}
            <div className="space-y-3 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-5">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Deal Activity</h3>
              {dealActivity.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Status changes and updates for this deal will appear here.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {dealActivity.map((act) => (
                    <li key={act.id} className="text-xs border-b border-slate-100 dark:border-[#1E293B] pb-2.5 last:border-0">
                      <p className="text-slate-800 dark:text-slate-200">{act.summary}</p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 tabular-nums">
                        {act.actor} · {formatRelativeTime(act.timestamp)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};
