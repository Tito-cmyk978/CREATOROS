import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { RenewalStatus, UsageRight, UsageType } from '../../types';
import { useStore } from '../../context/StoreContext';
import { addDaysISO, daysUntil, formatDate, getExpiryBadge } from '../../utils/format';
import {
  Drawer,
  EmptyState,
  FieldLabel,
  inputClass,
  selectClass,
  StatusLabel,
} from '../ui/Primitives';

interface UsageRightsViewProps {
  searchQuery: string;
  selectedRightId: string | null;
  onSelectRight: (id: string | null) => void;
  onNewRight: () => void;
}

export const UsageRightsView: React.FC<UsageRightsViewProps> = ({
  searchQuery,
  selectedRightId,
  onSelectRight,
  onNewRight,
}) => {
  const { state, updateUsageRight } = useStore();
  const [filter, setFilter] = useState<'all' | 'expiring' | 'expired' | 'paid' | 'exclusive'>('all');

  const [editDraft, setEditDraft] = useState<{
    usageType: UsageType;
    platforms: string;
    exclusivity: string;
    expiryDate: string;
    renewalStatus: RenewalStatus;
    renewalFeeNote: string;
    notes: string;
  } | null>(null);

  const selectedRight: UsageRight | undefined = state.usageRights.find(
    (u) => u.id === selectedRightId
  );

  const effectiveDraft =
    editDraft ??
    (selectedRight
      ? {
          usageType: selectedRight.usageType,
          platforms: selectedRight.platforms,
          exclusivity: selectedRight.exclusivity,
          expiryDate: selectedRight.expiryDate,
          renewalStatus: selectedRight.renewalStatus,
          renewalFeeNote: selectedRight.renewalFeeNote || '',
          notes: selectedRight.notes,
        }
      : null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.usageRights
      .filter((u) => {
        const d = daysUntil(u.expiryDate);
        if (filter === 'expiring' && !(u.renewalStatus !== 'Renewed' && d >= 0 && d <= 30)) {
          return false;
        }
        if (filter === 'expired' && !(d < 0 || u.renewalStatus === 'Expired')) {
          return false;
        }
        if (filter === 'paid' && u.usageType === 'Organic') return false;
        if (
          filter === 'exclusive' &&
          (!u.exclusivity || u.exclusivity.toLowerCase() === 'none')
        ) {
          return false;
        }
        if (!q) return true;
        return `${u.id} ${u.assetTitle} ${u.licensee} ${u.platforms} ${u.exclusivity} ${u.usageType}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => daysUntil(a.expiryDate) - daysUntil(b.expiryDate));
  }, [state.usageRights, searchQuery, filter]);

  const canEdit = state.activeRole !== 'Editor';

  const handleSaveRight = () => {
    if (!selectedRight || !effectiveDraft) return;
    updateUsageRight(selectedRight.id, effectiveDraft);
    setEditDraft(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
            Usage Rights Register
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
            Track organic vs. paid ad permissions, exclusivity windows, and upcoming licence renewals.
          </p>
        </div>
        <button
          type="button"
          disabled={!canEdit}
          onClick={onNewRight}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] disabled:opacity-50 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 self-start sm:self-auto min-h-[40px] sm:min-h-[36px]"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Licence
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ['all', 'All Licences'],
            ['expiring', 'Expiring ≤30d'],
            ['expired', 'Expired'],
            ['paid', 'Paid Ad Usage'],
            ['exclusive', 'Exclusive'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[36px] sm:min-h-[32px] ${
              filter === key
                ? 'bg-[#FFF7ED] dark:bg-orange-950/40 text-[#C2410C] dark:text-[#FB923C] border-[#FED7AA] dark:border-orange-800/70'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 border-[#E2E8F0] dark:border-[#1E293B] hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No licences match this filter"
          description="Add a content licence manually or sync verified terms from an agreement."
          actionLabel="Add Licence"
          onAction={onNewRight}
        />
      ) : (
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto max-h-[68vh]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-[#0B1120]/95 backdrop-blur-xs border-b border-[#E2E8F0] dark:border-[#1E293B]">
                <tr>
                  <th className="hidden lg:table-cell py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Licence ID</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Content Asset</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Licensee</th>
                  <th className="hidden sm:table-cell py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Usage Type</th>
                  <th className="hidden md:table-cell py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Platforms</th>
                  <th className="hidden lg:table-cell py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Exclusivity</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Expiry / Alert</th>
                  <th className="hidden sm:table-cell py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Renewal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {filtered.map((right) => {
                  const badge = getExpiryBadge(right);
                  return (
                    <tr
                      key={right.id}
                      onClick={() => {
                        setEditDraft(null);
                        onSelectRight(right.id);
                      }}
                      className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 cursor-pointer transition-colors duration-150"
                    >
                      <td className="hidden lg:table-cell py-3 px-4 font-mono text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap">
                        {right.id.replace('ur-', 'UR-').toUpperCase()}
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100 max-w-xs truncate">
                          {right.assetTitle}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {right.licensee}
                      </td>
                      <td className="hidden sm:table-cell py-3 px-4">
                        <StatusLabel tone={right.usageType === 'Organic' ? 'neutral' : 'info'}>
                          {right.usageType}
                        </StatusLabel>
                      </td>
                      <td className="hidden md:table-cell py-3 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-[160px] truncate">
                        {right.platforms}
                      </td>
                      <td className="hidden lg:table-cell py-3 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-[160px] truncate">
                        {right.exclusivity}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="space-y-1">
                          <StatusLabel tone={badge.tone}>{badge.label}</StatusLabel>
                          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {formatDate(right.expiryDate)}
                          </p>
                        </div>
                      </td>
                      <td className="hidden sm:table-cell py-3 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {right.renewalStatus}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail & Renewal Drawer with Sticky Footer */}
      <Drawer
        open={!!selectedRight}
        onClose={() => {
          setEditDraft(null);
          onSelectRight(null);
        }}
        title={selectedRight ? selectedRight.licensee : ''}
        subtitle={selectedRight ? selectedRight.assetTitle : ''}
        widthClass="max-w-xl"
        headerExtra={
          selectedRight && (
            <StatusLabel tone={getExpiryBadge(selectedRight).tone}>
              {getExpiryBadge(selectedRight).label}
            </StatusLabel>
          )
        }
        footer={
          selectedRight && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditDraft(null);
                  onSelectRight(null);
                }}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!canEdit}
                onClick={handleSaveRight}
                className="px-4 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] disabled:opacity-50 active:scale-[0.98] transition-all duration-150"
              >
                Save Licence Changes
              </button>
            </>
          )
        }
      >
        {selectedRight && effectiveDraft && (
          <div className="space-y-6">
            {/* Quick Renewal Action */}
            {canEdit && (
              <div className="p-4 bg-[#F4F6F9] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg space-y-2.5">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">Quick Extension Actions</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const nextExpiry = addDaysISO(
                        90,
                        daysUntil(selectedRight.expiryDate) > 0
                          ? new Date(`${selectedRight.expiryDate}T12:00:00`)
                          : new Date()
                      );
                      updateUsageRight(
                        selectedRight.id,
                        { expiryDate: nextExpiry, renewalStatus: 'Renewed' },
                        `Renewed "${selectedRight.assetTitle}" (${selectedRight.licensee}) +90 days to ${formatDate(nextExpiry)}.`
                      );
                      setEditDraft(null);
                    }}
                    className="px-3 py-1.5 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] active:scale-[0.98] transition-all duration-150"
                  >
                    Renew +90 days
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateUsageRight(
                        selectedRight.id,
                        { renewalStatus: 'Renewal Open' },
                        `Opened renewal discussion for "${selectedRight.assetTitle}" (${selectedRight.licensee}).`
                      );
                      setEditDraft(null);
                    }}
                    className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-md hover:border-slate-300 dark:hover:border-slate-600"
                  >
                    Mark Renewal Open
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-5">
              <div>
                <FieldLabel htmlFor="ur-usage-type">Usage Type</FieldLabel>
                <select
                  id="ur-usage-type"
                  disabled={!canEdit}
                  value={effectiveDraft.usageType}
                  onChange={(e) =>
                    setEditDraft({
                      ...effectiveDraft,
                      usageType: e.target.value as UsageType,
                    })
                  }
                  className={selectClass}
                >
                  <option value="Organic">Organic</option>
                  <option value="Paid Ad">Paid Ad</option>
                  <option value="Organic + Paid Ad">Organic + Paid Ad</option>
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="ur-renewal">Renewal Status</FieldLabel>
                <select
                  id="ur-renewal"
                  disabled={!canEdit}
                  value={effectiveDraft.renewalStatus}
                  onChange={(e) =>
                    setEditDraft({
                      ...effectiveDraft,
                      renewalStatus: e.target.value as RenewalStatus,
                    })
                  }
                  className={selectClass}
                >
                  <option value="Active">Active</option>
                  <option value="Renewal Open">Renewal Open</option>
                  <option value="Renewed">Renewed</option>
                  <option value="Expired">Expired</option>
                  <option value="Declined">Declined</option>
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="ur-expiry">Expiry Date</FieldLabel>
                <input
                  id="ur-expiry"
                  type="date"
                  disabled={!canEdit}
                  value={effectiveDraft.expiryDate}
                  onChange={(e) =>
                    setEditDraft({ ...effectiveDraft, expiryDate: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel htmlFor="ur-platforms">Platforms</FieldLabel>
                <input
                  id="ur-platforms"
                  type="text"
                  disabled={!canEdit}
                  value={effectiveDraft.platforms}
                  onChange={(e) =>
                    setEditDraft({ ...effectiveDraft, platforms: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="ur-exclusivity">Exclusivity</FieldLabel>
                <input
                  id="ur-exclusivity"
                  type="text"
                  disabled={!canEdit}
                  value={effectiveDraft.exclusivity}
                  onChange={(e) =>
                    setEditDraft({ ...effectiveDraft, exclusivity: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="ur-fee-note">Renewal Fee Note</FieldLabel>
                <input
                  id="ur-fee-note"
                  type="text"
                  disabled={!canEdit}
                  value={effectiveDraft.renewalFeeNote}
                  onChange={(e) =>
                    setEditDraft({ ...effectiveDraft, renewalFeeNote: e.target.value })
                  }
                  placeholder="e.g., Quote $1,500 for 6-month extension"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="ur-notes">Notes</FieldLabel>
                <textarea
                  id="ur-notes"
                  rows={3}
                  disabled={!canEdit}
                  value={effectiveDraft.notes}
                  onChange={(e) =>
                    setEditDraft({ ...effectiveDraft, notes: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};
