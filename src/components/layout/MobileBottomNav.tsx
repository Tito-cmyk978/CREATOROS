import React, { useState } from 'react';
import {
  Activity,
  Briefcase,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Moon,
  MoreHorizontal,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sun,
  Wallet,
} from 'lucide-react';
import { NavSection, UserRole } from '../../types';
import { useStore } from '../../context/StoreContext';
import { Drawer } from '../ui/Primitives';
import { daysUntil } from '../../utils/format';

interface MobileBottomNavProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExportPDF: () => void;
}

const PRIMARY_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Home', icon: LayoutDashboard },
  { id: 'deals', label: 'Deals', icon: Briefcase },
  { id: 'finances', label: 'Finances', icon: Wallet },
  { id: 'campaigns', label: 'Work', icon: FolderKanban },
];

const SECONDARY_ITEMS: {
  id: NavSection;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'agreements', label: 'Agreements', description: 'Contracts & AI draft checks', icon: FileText },
  { id: 'usage-rights', label: 'Usage Rights', description: 'Licences & renewal alerts', icon: ShieldCheck },
  { id: 'activity', label: 'Activity', description: 'Chronological audit trail', icon: Activity },
];

const ROLE_SUMMARIES: Record<UserRole, string> = {
  Owner: 'Full access across deals, contracts, payments, and resets.',
  Manager: 'Edit deals, agreements, invoices, and approve deliverables.',
  Editor: 'Review & submit deliverables; read-only finance/legal controls.',
};

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeSection,
  onSelect,
  theme,
  onToggleTheme,
  onExportPDF,
}) => {
  const { state, setActiveRole, setWorkspaceMode, resetDemoData } = useStore();
  const [moreOpen, setMoreOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const overdueCount = state.invoices.filter((i) => i.status === 'Overdue').length;
  const expiringCount = state.usageRights.filter(
    (u) => u.renewalStatus !== 'Renewed' && daysUntil(u.expiryDate) <= 30
  ).length;
  const isSecondaryActive = SECONDARY_ITEMS.some((item) => item.id === activeSection);

  return (
    <>
      <nav
        aria-label="Mobile quick navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-t border-[#E2E8F0] dark:border-[#1E293B] pb-safe"
      >
        <div className="grid grid-cols-5 gap-0.5 px-1.5 pt-1.5">
          {PRIMARY_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeSection === id;
            const badge = id === 'finances' ? overdueCount : 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl text-[10px] font-medium transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/60 ${
                  active
                    ? 'text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-orange-950/35'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span className="relative">
                  <Icon className="w-5 h-5" />
                  {badge > 0 && (
                    <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white font-mono text-[9px] font-semibold flex items-center justify-center tabular-nums">
                      {badge}
                    </span>
                  )}
                </span>
                <span>{label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl text-[10px] font-medium transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/60 ${
              isSecondaryActive
                ? 'text-[#C2410C] dark:text-[#FB923C] bg-[#FFF7ED] dark:bg-orange-950/35'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="relative">
              <MoreHorizontal className="w-5 h-5" />
              {expiringCount > 0 && (
                <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
              )}
            </span>
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Bottom Sheet */}
      <Drawer
        open={moreOpen}
        onClose={() => {
          setConfirmReset(false);
          setMoreOpen(false);
        }}
        title="More & Workspace"
        subtitle="Secondary routes, role permissions, and local demo controls"
      >
        <div className="space-y-5">
          {/* Secondary Routes */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1">
              Workspace Views
            </p>
            <div className="space-y-1.5">
              {SECONDARY_ITEMS.map(({ id, label, description, icon: Icon }) => {
                const active = activeSection === id;
                const count = id === 'usage-rights' ? expiringCount : 0;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onSelect(id);
                      setMoreOpen(false);
                    }}
                    className={`w-full text-left flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border transition-all duration-150 min-h-[52px] ${
                      active
                        ? 'bg-[#FFF7ED] dark:bg-orange-950/35 border-[#FED7AA] dark:border-orange-800/70'
                        : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-[#1E293B]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-[#EA580C]' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      />
                      <span className="min-w-0">
                        <span className="block text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                          {label}
                        </span>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {description}
                        </span>
                      </span>
                    </span>
                    {count > 0 && (
                      <span className="font-mono text-[11px] tabular-nums px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Role Switcher with RBAC Summary */}
          <div className="space-y-2 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1">
              Active Role (RBAC)
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {(['Owner', 'Manager', 'Editor'] as UserRole[]).map((role) => {
                const selected = state.activeRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setActiveRole(role)}
                    className={`py-2.5 text-xs font-medium rounded-xl border min-h-[44px] transition-all duration-150 ${
                      selected
                        ? 'bg-[#EA580C] text-white border-[#EA580C]'
                        : 'bg-white dark:bg-[#0B1120] text-slate-700 dark:text-slate-300 border-[#E2E8F0] dark:border-[#1E293B]'
                    }`}
                  >
                    {role}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 px-1 leading-relaxed">
              {ROLE_SUMMARIES[state.activeRole]}
            </p>
          </div>

          {/* Workspace Mode */}
          <div className="space-y-2 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1">
              Workspace Mode
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setWorkspaceMode('solo')}
                className={`py-2.5 text-xs font-medium rounded-xl border min-h-[44px] ${
                  state.workspaceMode === 'solo'
                    ? 'bg-[#FFF7ED] dark:bg-orange-950/40 text-[#C2410C] dark:text-[#FB923C] border-[#FED7AA] dark:border-orange-800/70'
                    : 'bg-white dark:bg-[#0B1120] text-slate-700 dark:text-slate-300 border-[#E2E8F0] dark:border-[#1E293B]'
                }`}
              >
                Solo Creator
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceMode('team')}
                className={`py-2.5 text-xs font-medium rounded-xl border min-h-[44px] ${
                  state.workspaceMode === 'team'
                    ? 'bg-[#FFF7ED] dark:bg-orange-950/40 text-[#C2410C] dark:text-[#FB923C] border-[#FED7AA] dark:border-orange-800/70'
                    : 'bg-white dark:bg-[#0B1120] text-slate-700 dark:text-slate-300 border-[#E2E8F0] dark:border-[#1E293B]'
                }`}
              >
                Small Team
              </button>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-2 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-4">
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-medium rounded-xl bg-white dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] text-slate-800 dark:text-slate-200 min-h-[44px]"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-[#F97316]" />
                  Light Mode
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-500" />
                  Dark Mode
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onExportPDF();
              }}
              className="flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-medium rounded-xl bg-white dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] text-slate-800 dark:text-slate-200 min-h-[44px]"
            >
              <Printer className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              Export PDF
            </button>
          </div>

          {/* Isolated Destructive Reset + Honest Local Demo Chip */}
          <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] pt-4 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
                Local Demo · Saved in browser storage
              </span>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-xl min-h-[44px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo Data
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 space-y-2.5">
                <p className="text-xs text-rose-900 dark:text-rose-200">
                  Restore seeded deals, invoices, agreements, and activity log?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetDemoData();
                      setConfirmReset(false);
                      setMoreOpen(false);
                    }}
                    className="py-2 text-xs font-medium bg-rose-700 text-white rounded-xl min-h-[44px]"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="py-2 text-xs font-medium bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl min-h-[44px]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </Drawer>
    </>
  );
};
