import React, { useEffect, useRef, useState } from 'react';
import { Menu, Moon, Plus, Printer, RefreshCw, Search, Sun, X } from 'lucide-react';
import { NavSection, UserRole } from '../../types';
import { useStore } from '../../context/StoreContext';
import { CreatorSaurusMark } from '../brand/CreatorSaurusMark';

export type SyncStage = 'verifying' | 'syncing' | 'ready';

interface TopBarProps {
  activeSection: NavSection;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMobileNav: () => void;
  onNewDeal: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExportPDF: () => void;
  syncStage: SyncStage;
  onRetrySync: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Overview',
  deals: 'Deals',
  campaigns: 'Campaigns',
  agreements: 'Agreements',
  finances: 'Finances',
  'usage-rights': 'Usage Rights',
  activity: 'Activity',
};

const ROLES: UserRole[] = ['Owner', 'Manager', 'Editor'];

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  searchQuery,
  onSearchChange,
  onOpenMobileNav,
  onNewDeal,
  theme,
  onToggleTheme,
  onExportPDF,
  syncStage,
  onRetrySync,
}) => {
  const { state, currentUserName, setActiveRole } = useStore();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);

  // Scoped keyboard shortcut `/` focuses search cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (e.key === '/' && !inField && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (window.innerWidth < 640) {
          setMobileSearchOpen(true);
          window.setTimeout(() => mobileSearchRef.current?.focus(), 20);
        } else {
          desktopSearchRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const syncLabel =
    syncStage === 'verifying'
      ? 'Verifying session'
      : syncStage === 'syncing'
      ? 'Syncing workspace'
      : 'Local Demo';

  return (
    <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#1E293B] px-3 sm:px-5 lg:px-8 flex items-center justify-between gap-2 sm:gap-3 shrink-0 min-w-0 transition-colors duration-150">
      {/* Mobile expanded search takeover (single-row <= 56px, zero horizontal clip) */}
      {mobileSearchOpen ? (
        <div className="sm:hidden flex items-center gap-2 w-full min-w-0 animate-panel-glide">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={mobileSearchRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={`Search ${SECTION_TITLES[activeSection].toLowerCase()}...`}
              className="w-full min-w-0 pl-8.5 pr-3 py-2 text-[13px] bg-[#F4F6F9] dark:bg-[#0B1120] border border-[#EA580C]/60 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 min-h-[40px]"
              aria-label="Search current view"
              autoFocus
            />
          </div>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              setMobileSearchOpen(false);
            }}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl min-w-[44px] min-h-[44px] inline-flex items-center justify-center shrink-0"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 max-w-xl">
            <button
              type="button"
              onClick={onOpenMobileNav}
              className="lg:hidden p-2 -ml-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl shrink-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <span className="lg:hidden shrink-0 inline-flex items-center" aria-hidden="true">
              <CreatorSaurusMark size={20} variant="brand" />
            </span>

            <span className="sm:hidden text-[14px] font-semibold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              {SECTION_TITLES[activeSection]}
            </span>

            <span className="hidden md:inline text-[13px] font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
              {SECTION_TITLES[activeSection]}
            </span>
            <span className="hidden md:inline text-slate-300 dark:text-slate-600 shrink-0" aria-hidden="true">
              /
            </span>

            {/* Desktop/tablet inline search */}
            <div className="relative hidden sm:block flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={desktopSearchRef}
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={`Search ${SECTION_TITLES[activeSection].toLowerCase()}, brands...`}
                className="w-full min-w-0 pl-8.5 pr-9 py-1.5 text-[13px] bg-[#F4F6F9] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B1120] focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/20 transition-colors duration-150"
                aria-label="Global search and filter"
              />
              {!searchQuery && (
                <kbd
                  aria-hidden="true"
                  className="hidden lg:inline-flex items-center justify-center font-mono text-[10px] text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
                >
                  /
                </kbd>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Mobile search trigger */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen(true)}
              className="sm:hidden inline-flex items-center justify-center p-2 text-slate-600 dark:text-slate-300 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 min-w-[44px] min-h-[44px] shrink-0"
              aria-label="Open search"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Staged Sync / Local Demo Chip (desktop) with non-blocking retry */}
            <button
              type="button"
              onClick={onRetrySync}
              disabled={syncStage !== 'ready'}
              title="Re-sync local demo state from browser storage"
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-[#F4F6F9] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl hover:border-slate-300 dark:hover:border-slate-600 disabled:opacity-75 whitespace-nowrap shrink-0 min-h-[34px]"
            >
              {syncStage === 'ready' ? (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-3 h-3 text-[#EA580C] animate-spin shrink-0" />
              )}
              <span>{syncLabel}</span>
            </button>

            {/* Workspace / Role indicator */}
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 min-w-0">
              <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap hidden xl:inline truncate max-w-[120px]">
                {currentUserName}
              </span>
              <label htmlFor="role-select" className="sr-only">
                Active role
              </label>
              <select
                id="role-select"
                value={state.activeRole}
                onChange={(e) => setActiveRole(e.target.value as UserRole)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/20 cursor-pointer whitespace-nowrap min-h-[36px]"
                title={`Workspace: ${state.workspaceMode === 'solo' ? 'Solo Creator' : 'Small Team'}`}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    Role: {r}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onExportPDF}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-colors whitespace-nowrap shrink-0 min-h-[36px] min-w-[36px]"
              aria-label="Export report as PDF"
              title="Export Report PDF"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
              <span className="hidden xl:inline">Export PDF</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="hidden sm:inline-flex items-center justify-center p-2 text-slate-600 dark:text-slate-300 bg-white dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-colors shrink-0 min-h-[36px] min-w-[36px]"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#F97316]" />
              ) : (
                <Moon className="w-4 h-4 text-slate-500" />
              )}
            </button>

            <button
              type="button"
              onClick={onNewDeal}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold bg-[#EA580C] text-white rounded-xl hover:bg-[#C2410C] transition-colors whitespace-nowrap shrink-0 min-h-[44px] sm:min-h-[36px]"
              aria-label="Create new deal"
            >
              <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden sm:inline">New Deal</span>
              <span className="sm:hidden">Deal</span>
            </button>
          </div>
        </>
      )}
    </header>
  );
};
