import React, { useState } from 'react';
import {
  Activity,
  Briefcase,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { NavSection } from '../../types';
import { useStore } from '../../context/StoreContext';
import { daysUntil } from '../../utils/format';
import { CreatorSaurusLockup, CreatorSaurusMark } from '../brand/CreatorSaurusMark';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExportPDF: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'deals', label: 'Deals', icon: Briefcase },
  { id: 'campaigns', label: 'Campaigns', icon: FolderKanban },
  { id: 'agreements', label: 'Agreements', icon: FileText },
  { id: 'finances', label: 'Finances', icon: Wallet },
  { id: 'usage-rights', label: 'Usage Rights', icon: ShieldCheck },
  { id: 'activity', label: 'Activity', icon: Activity },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelect,
  mobileOpen,
  onCloseMobile,
  theme,
  onToggleTheme,
  onExportPDF,
  collapsed,
  onToggleCollapsed,
}) => {
  const { state, setWorkspaceMode, resetDemoData } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);

  const overdueCount = state.invoices.filter((i) => i.status === 'Overdue').length;
  const expiringRightsCount = state.usageRights.filter((u) => {
    const d = daysUntil(u.expiryDate);
    return u.renewalStatus !== 'Renewed' && d <= 30;
  }).length;
  const pendingApprovalCount = state.deliverables.filter(
    (d) => d.status === 'Submitted' || d.status === 'Under Review'
  ).length;

  const getCount = (id: NavSection): number => {
    if (id === 'finances') return overdueCount;
    if (id === 'usage-rights') return expiringRightsCount;
    if (id === 'campaigns') return pendingApprovalCount;
    return 0;
  };

  const renderSidebarContent = (isMobileDrawer: boolean) => {
    const isRail = !isMobileDrawer && collapsed;
    return (
      <div
        className={`flex flex-col h-full bg-white dark:bg-[#111827] border-r border-[#E2E8F0] dark:border-[#1E293B] shrink-0 transition-[width,background-color] duration-200 ease-out ${
          isRail ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        {/* Header / Brand Mark Lockup */}
        <div
          className={`h-14 flex items-center border-b border-[#E2E8F0] dark:border-[#1E293B] shrink-0 ${
            isRail ? 'px-2 justify-center' : 'px-4 justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onSelect('overview');
              onCloseMobile();
            }}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/50 rounded-xl py-1 px-1 transition-opacity hover:opacity-90"
            aria-label="Go to CREATOROS Overview"
            title={isRail ? 'CREATOROS' : undefined}
          >
            {isRail ? (
              <CreatorSaurusMark size={24} variant="brand" />
            ) : (
              <CreatorSaurusLockup size="md" variant="brand" />
            )}
          </button>

          {!isMobileDrawer && !isRail && (
            <button
              type="button"
              onClick={onToggleCollapsed}
              className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors min-w-[32px] min-h-[32px] inline-flex items-center justify-center"
              aria-label="Collapse sidebar rail"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-2 -mr-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl min-w-[44px] min-h-[44px] inline-flex items-center justify-center"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {isRail && (
          <div className="px-2 pt-3 pb-1 flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapsed}
              className="p-2 text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors min-w-[40px] min-h-[36px] inline-flex items-center justify-center"
              aria-label="Expand sidebar rail"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Workspace Mode Switcher */}
        {!isRail && (
          <div className="px-4 pt-4 pb-3.5 border-b border-slate-100 dark:border-[#1E293B]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Workspace</p>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                Local Demo
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4F6F9] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl">
              <button
                type="button"
                onClick={() => setWorkspaceMode('solo')}
                className={`px-2 py-1.5 text-[11px] font-medium rounded-lg transition-all duration-150 whitespace-nowrap min-h-[34px] ${
                  state.workspaceMode === 'solo'
                    ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-slate-100 shadow-xs border border-slate-200/70 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Solo Creator
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceMode('team')}
                className={`px-2 py-1.5 text-[11px] font-medium rounded-lg transition-all duration-150 whitespace-nowrap min-h-[34px] ${
                  state.workspaceMode === 'team'
                    ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-slate-100 shadow-xs border border-slate-200/70 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Small Team
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 truncate">
              {state.workspaceMode === 'solo' ? 'Maya Okafor' : 'Okafor Media Studio · 3 members'}
            </p>
          </div>
        )}

        {/* Navigation */}
        <nav
          className={`flex-1 py-3 space-y-1 overflow-y-auto ${isRail ? 'px-2' : 'px-3'}`}
          aria-label="Main navigation"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeSection === id;
            const count = getCount(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelect(id);
                  onCloseMobile();
                }}
                aria-current={active ? 'page' : undefined}
                aria-label={isRail ? label : undefined}
                title={isRail ? (count > 0 ? `${label} (${count})` : label) : undefined}
                className={`relative w-full flex items-center rounded-xl text-[13px] font-medium transition-all duration-150 whitespace-nowrap min-h-[44px] lg:min-h-[38px] ${
                  isRail ? 'justify-center px-2' : 'justify-between gap-2 px-3 py-2'
                } ${
                  active
                    ? 'bg-[#FFF7ED] dark:bg-orange-950/35 text-[#C2410C] dark:text-[#FB923C] border border-[#FED7AA]/80 dark:border-orange-900/60'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 border border-transparent'
                }`}
              >
                {active && !isRail && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#EA580C] dark:bg-[#F97316]"
                  />
                )}
                <span className={`flex items-center min-w-0 ${isRail ? 'relative' : 'gap-2.5'}`}>
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
                      active ? 'text-[#EA580C] dark:text-[#F97316]' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  {!isRail && <span className="truncate">{label}</span>}
                  {isRail && count > 0 && (
                    <span
                      className={`absolute -top-1.5 -right-2 w-2 h-2 rounded-full ${
                        id === 'finances'
                          ? 'bg-rose-600'
                          : id === 'usage-rights'
                          ? 'bg-amber-500'
                          : 'bg-[#EA580C]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </span>
                {!isRail && count > 0 && (
                  <span
                    className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded-md ${
                      id === 'finances'
                        ? 'text-rose-700 bg-rose-50 border border-rose-200/80 dark:text-rose-300 dark:bg-rose-950/60 dark:border-rose-800/70'
                        : id === 'usage-rights'
                        ? 'text-amber-800 bg-amber-50 border border-amber-200/80 dark:text-amber-300 dark:bg-amber-950/60 dark:border-amber-800/70'
                        : active
                        ? 'text-[#C2410C] bg-white/80 border border-[#FED7AA] dark:text-orange-200 dark:bg-orange-950/60 dark:border-orange-800/60'
                        : 'text-slate-600 bg-slate-100 border border-slate-200/70 dark:text-slate-300 dark:bg-slate-800 dark:border-slate-700'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer: Utilities & Isolated Reset Demo Data */}
        <div
          className={`border-t border-[#E2E8F0] dark:border-[#1E293B] shrink-0 bg-slate-50/50 dark:bg-[#0B1120]/60 space-y-2 ${
            isRail ? 'p-2' : 'p-4'
          }`}
        >
          {isRail ? (
            <div className="flex flex-col gap-1.5 items-center">
              <button
                type="button"
                onClick={onToggleTheme}
                className="p-2 text-slate-600 dark:text-slate-300 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl min-w-[40px] min-h-[36px] inline-flex items-center justify-center"
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
              >
                {theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5 text-[#F97316]" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-slate-500" />
                )}
              </button>
              <button
                type="button"
                onClick={onExportPDF}
                className="p-2 text-slate-600 dark:text-slate-300 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl min-w-[40px] min-h-[36px] inline-flex items-center justify-center"
                aria-label="Export report as PDF"
                title="Export PDF"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleCollapsed();
                  setConfirmReset(true);
                }}
                className="p-2 text-slate-500 hover:text-rose-700 dark:hover:text-rose-400 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl min-w-[40px] min-h-[36px] inline-flex items-center justify-center"
                aria-label="Open reset demo data options"
                title="Reset Demo Data"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl transition-colors whitespace-nowrap min-h-[40px] lg:min-h-[34px]"
                  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-[#F97316]" />
                      <span>Light</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-slate-500" />
                      <span>Dark</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobile();
                    onExportPDF();
                  }}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl transition-colors whitespace-nowrap min-h-[40px] lg:min-h-[34px]"
                  aria-label="Export report as PDF"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>PDF</span>
                </button>
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300 bg-white dark:bg-[#111827] hover:bg-rose-50/50 dark:hover:bg-rose-950/20 border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl transition-colors whitespace-nowrap min-h-[40px] lg:min-h-[34px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo Data
                </button>
              ) : (
                <div className="space-y-2 p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60">
                  <p className="text-[11px] text-rose-900 dark:text-rose-200 leading-snug">
                    Restore seed deals, invoices, agreements, and licences?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetDemoData();
                        setConfirmReset(false);
                      }}
                      className="flex-1 px-2.5 py-1.5 text-xs font-medium bg-rose-700 text-white rounded-lg hover:bg-rose-800 transition-colors min-h-[36px]"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors min-h-[36px]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              <p className="text-[11px] text-slate-400 dark:text-slate-500 pt-0.5 text-center">
                Client-side localStorage only
              </p>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="hidden lg:block sticky top-0 h-screen shrink-0">
        {renderSidebarContent(false)}
      </div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40 dark:bg-slate-950/70 backdrop-blur-[1px] animate-backdrop-in"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-2xl animate-drawer-left-in">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
};
