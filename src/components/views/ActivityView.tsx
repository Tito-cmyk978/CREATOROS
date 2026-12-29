import React, { useMemo, useState } from 'react';
import { ActivityCategory, ActivityEntry } from '../../types';
import { useStore } from '../../context/StoreContext';
import { formatDate, formatRelativeTime } from '../../utils/format';
import { EmptyState, StatusLabel } from '../ui/Primitives';

interface ActivityViewProps {
  searchQuery: string;
  onJumpToEntity: (entry: ActivityEntry) => void;
}

const CATEGORIES: ('All' | ActivityCategory)[] = [
  'All',
  'Deals',
  'Agreements',
  'Campaigns',
  'Finances',
  'Usage Rights',
  'Workspace',
];

export const ActivityView: React.FC<ActivityViewProps> = ({ searchQuery, onJumpToEntity }) => {
  const { state } = useStore();
  const [category, setCategory] = useState<'All' | ActivityCategory>('All');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.activityLog.filter((entry) => {
      if (category !== 'All' && entry.category !== category) return false;
      if (!q) return true;
      return `${entry.summary} ${entry.actor} ${entry.role} ${entry.category}`
        .toLowerCase()
        .includes(q);
    });
  }, [state.activityLog, searchQuery, category]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
          Activity Log
        </h1>
        <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
          Chronological audit trail of every status change, upload, approval, payment, and licence update.
        </p>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[36px] sm:min-h-[32px] ${
              category === cat
                ? 'bg-[#FFF7ED] dark:bg-orange-950/40 text-[#C2410C] dark:text-[#FB923C] border-[#FED7AA] dark:border-orange-800/70'
                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 border-[#E2E8F0] dark:border-[#1E293B] hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No activity matches your filter"
          description="Try clearing your search term or selecting a different category."
        />
      ) : (
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden shadow-2xs">
          <ul className="divide-y divide-slate-100 dark:divide-[#1E293B]">
            {filtered.map((entry) => {
              const clickable = !!entry.entityType && !!entry.entityId;
              return (
                <li
                  key={entry.id}
                  className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors duration-150 ${
                    clickable ? 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 cursor-pointer' : ''
                  }`}
                  onClick={() => clickable && onJumpToEntity(entry)}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusLabel tone="neutral">{entry.category}</StatusLabel>
                      <span className="text-[13px] text-slate-900 dark:text-slate-100">{entry.summary}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-600 dark:text-slate-300">{entry.actor}</span> ({entry.role})
                    </p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {formatRelativeTime(entry.timestamp)}
                    </p>
                    <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                      {formatDate(entry.timestamp)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};
