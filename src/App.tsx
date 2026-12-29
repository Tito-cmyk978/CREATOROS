import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { ActivityEntry, DealStage, NavSection } from './types';
import { StoreProvider, useStore } from './context/StoreContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar, SyncStage } from './components/layout/TopBar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { PrintReport } from './components/brand/PrintReport';
import { CreatorSaurusMark } from './components/brand/CreatorSaurusMark';
import { SkeletonBlock } from './components/ui/Primitives';
import { OverviewView } from './components/views/OverviewView';
import { DealsView } from './components/views/DealsView';
import { AgreementsView } from './components/views/AgreementsView';
import { CampaignsView } from './components/views/CampaignsView';
import { FinancesView } from './components/views/FinancesView';
import { UsageRightsView } from './components/views/UsageRightsView';
import { ActivityView } from './components/views/ActivityView';
import {
  LogExpenseModal,
  NewAgreementModal,
  NewDealModal,
  NewInvoiceModal,
  NewUsageRightModal,
} from './components/modals/CreateModals';

const THEME_STORAGE_KEY = 'creatoros_theme_v1';
const RAIL_STORAGE_KEY = 'creatoros_rail_collapsed_v1';
const WARM_SESSION_KEY = 'creatoros_warm_session_v1';

const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 lg:bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-auto"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 shadow-lg ${
            t.tone === 'success'
              ? 'bg-emerald-950 text-emerald-50 border-emerald-900'
              : t.tone === 'warning'
              ? 'bg-amber-950 text-amber-50 border-amber-900'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          <span>{t.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="text-white/70 hover:text-white shrink-0 min-w-[28px] min-h-[28px] inline-flex items-center justify-center rounded-lg"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

const CreatorOSShell: React.FC = () => {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [railCollapsed, setRailCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(RAIL_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'light';
  });

  // Cold-start splash settle <= 700ms on first entry only; skip on warm reloads
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(WARM_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });

  const [syncStage, setSyncStage] = useState<SyncStage>(() => {
    try {
      return window.sessionStorage.getItem(WARM_SESSION_KEY) === '1' ? 'ready' : 'verifying';
    } catch {
      return 'ready';
    }
  });

  const runSyncSequence = useCallback((isInitial = false) => {
    setSyncStage('verifying');
    const t1 = window.setTimeout(() => setSyncStage('syncing'), isInitial ? 220 : 180);
    const t2 = window.setTimeout(() => {
      setSyncStage('ready');
      setShowSplash(false);
      try {
        window.sessionStorage.setItem(WARM_SESSION_KEY, '1');
      } catch {
        // Ignore storage errors
      }
    }, isInitial ? 520 : 420);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    if (!showSplash) return;
    return runSyncSequence(true);
  }, [showSplash, runSyncSequence]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RAIL_STORAGE_KEY, railCollapsed ? '1' : '0');
    } catch {
      // Ignore storage access errors
    }
  }, [railCollapsed]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const handleExportPDF = () => window.print();

  // Cross-view selection drawers / mobile bottom sheets
  const [selectedDealId, setSelectedDealId] = useState<string | null>(null);
  const [dealStageFilter, setDealStageFilter] = useState<DealStage | 'All'>('All');
  const [selectedAgreementId, setSelectedAgreementId] = useState<string | null>(null);
  const [selectedDeliverableId, setSelectedDeliverableId] = useState<string | null>(null);
  const [focusedCampaignId, setFocusedCampaignId] = useState<string | null>(null);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);

  // Create modals
  const [newDealOpen, setNewDealOpen] = useState(false);
  const [newAgreementOpen, setNewAgreementOpen] = useState(false);
  const [newInvoiceOpen, setNewInvoiceOpen] = useState(false);
  const [invoiceCampaignId, setInvoiceCampaignId] = useState<string | null>(null);
  const [logExpenseOpen, setLogExpenseOpen] = useState(false);
  const [newRightOpen, setNewRightOpen] = useState(false);

  const navigateTo = (section: NavSection) => {
    setActiveSection(section);
    setSearchQuery('');
    if (section === 'deals') setDealStageFilter('All');
  };

  const openDealsAtStage = (stage: DealStage | 'All') => {
    setDealStageFilter(stage);
    setActiveSection('deals');
    setSearchQuery('');
    setSelectedDealId(null);
  };

  const openDeal = (dealId: string) => {
    setActiveSection('deals');
    setSelectedDealId(dealId);
  };

  const openCampaign = (campaignId: string) => {
    setActiveSection('campaigns');
    setFocusedCampaignId(campaignId);
    setSelectedDeliverableId(null);
  };

  const openDeliverable = (deliverableId: string) => {
    setActiveSection('campaigns');
    setFocusedCampaignId(null);
    setSelectedDeliverableId(deliverableId);
  };

  const openAgreement = (agreementId: string) => {
    setActiveSection('agreements');
    setSelectedAgreementId(agreementId);
  };

  const openInvoice = (invoiceId: string) => {
    setActiveSection('finances');
    setSelectedInvoiceId(invoiceId);
  };

  const openUsageRight = (rightId: string) => {
    setActiveSection('usage-rights');
    setSelectedRightId(rightId);
  };

  const handleJumpFromActivity = (entry: ActivityEntry) => {
    if (!entry.entityId) return;
    if (entry.entityType === 'deal') openDeal(entry.entityId);
    else if (entry.entityType === 'agreement') openAgreement(entry.entityId);
    else if (entry.entityType === 'campaign') openCampaign(entry.entityId);
    else if (entry.entityType === 'deliverable') openDeliverable(entry.entityId);
    else if (entry.entityType === 'invoice') openInvoice(entry.entityId);
    else if (entry.entityType === 'usage-right') openUsageRight(entry.entityId);
  };

  return (
    <>
      <a href="#main-content" className="skip-link no-print">
        Skip to main content
      </a>

      {/* Cold-start splash settle (<= 700ms on first entry only; skipped on warm reloads) */}
      {showSplash && (
        <div
          className="no-print fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#F4F6F9] dark:bg-[#0B1120] px-6 animate-backdrop-in"
          role="status"
          aria-live="polite"
        >
          <div className="flex flex-col items-center gap-4 animate-splash-settle max-w-xs w-full text-center">
            <CreatorSaurusMark size={40} variant="brand" />
            <div>
              <p className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                CREATOROS
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {syncStage === 'verifying' ? 'Verifying session…' : 'Syncing workspace…'}
              </p>
            </div>
            <div className="w-full space-y-2 pt-2">
              <SkeletonBlock className="h-3 w-full" />
              <SkeletonBlock className="h-3 w-4/5 mx-auto" />
            </div>
          </div>
        </div>
      )}

      <div className="no-print min-h-screen bg-[#F4F6F9] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex transition-colors duration-150">
        <Sidebar
          activeSection={activeSection}
          onSelect={navigateTo}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          theme={theme}
          onToggleTheme={toggleTheme}
          onExportPDF={handleExportPDF}
          collapsed={railCollapsed}
          onToggleCollapsed={() => setRailCollapsed((c) => !c)}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <TopBar
            activeSection={activeSection}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenMobileNav={() => setMobileNavOpen(true)}
            onNewDeal={() => setNewDealOpen(true)}
            theme={theme}
            onToggleTheme={toggleTheme}
            onExportPDF={handleExportPDF}
            syncStage={syncStage}
            onRetrySync={() => runSyncSequence(false)}
          />

          <main
            id="main-content"
            tabIndex={-1}
            key={activeSection}
            className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto min-w-0 animate-panel-glide focus:outline-none"
          >
            {/* Non-blocking staged sync bar when re-syncing */}
            {syncStage !== 'ready' && !showSplash && (
              <div
                className="mb-4 px-4 py-2.5 rounded-2xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-3 text-xs"
                role="status"
                aria-live="polite"
              >
                <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium">
                  <RefreshCw className="w-3.5 h-3.5 text-[#EA580C] animate-spin" />
                  {syncStage === 'verifying' ? 'Verifying session…' : 'Syncing workspace…'}
                </span>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">Local storage</span>
              </div>
            )}

            {activeSection === 'overview' && (
              <OverviewView
                searchQuery={searchQuery}
                syncing={syncStage !== 'ready' && !showSplash}
                onRetrySync={() => runSyncSequence(false)}
                onNavigate={navigateTo}
                onOpenDealsAtStage={openDealsAtStage}
                onOpenDeal={openDeal}
                onOpenDeliverable={openDeliverable}
                onOpenInvoice={openInvoice}
                onOpenUsageRight={openUsageRight}
              />
            )}

            {activeSection === 'deals' && (
              <DealsView
                searchQuery={searchQuery}
                initialStageFilter={dealStageFilter}
                selectedDealId={selectedDealId}
                onSelectDeal={setSelectedDealId}
                onNewDeal={() => setNewDealOpen(true)}
                onOpenCampaign={openCampaign}
                onOpenAgreement={openAgreement}
                onOpenInvoice={openInvoice}
              />
            )}

            {activeSection === 'campaigns' && (
              <CampaignsView
                searchQuery={searchQuery}
                selectedDeliverableId={selectedDeliverableId}
                focusedCampaignId={focusedCampaignId}
                onSelectDeliverable={setSelectedDeliverableId}
                onClearFocusedCampaign={() => setFocusedCampaignId(null)}
                onCreateInvoiceForCampaign={(cmpId) => {
                  setInvoiceCampaignId(cmpId);
                  setNewInvoiceOpen(true);
                }}
              />
            )}

            {activeSection === 'agreements' && (
              <AgreementsView
                searchQuery={searchQuery}
                selectedAgreementId={selectedAgreementId}
                onSelectAgreement={setSelectedAgreementId}
                onNewAgreement={() => setNewAgreementOpen(true)}
                onOpenUsageRights={() => navigateTo('usage-rights')}
                onOpenDeliverable={openDeliverable}
                onOpenUsageRight={openUsageRight}
              />
            )}

            {activeSection === 'finances' && (
              <FinancesView
                searchQuery={searchQuery}
                selectedInvoiceId={selectedInvoiceId}
                onSelectInvoice={setSelectedInvoiceId}
                onNewInvoice={() => {
                  setInvoiceCampaignId(null);
                  setNewInvoiceOpen(true);
                }}
                onLogExpense={() => setLogExpenseOpen(true)}
              />
            )}

            {activeSection === 'usage-rights' && (
              <UsageRightsView
                searchQuery={searchQuery}
                selectedRightId={selectedRightId}
                onSelectRight={setSelectedRightId}
                onNewRight={() => setNewRightOpen(true)}
              />
            )}

            {activeSection === 'activity' && (
              <ActivityView
                searchQuery={searchQuery}
                onJumpToEntity={handleJumpFromActivity}
              />
            )}
          </main>
        </div>

        {/* Thumb-zone Mobile Bottom Navigation + More Sheet */}
        <MobileBottomNav
          activeSection={activeSection}
          onSelect={navigateTo}
          theme={theme}
          onToggleTheme={toggleTheme}
          onExportPDF={handleExportPDF}
        />

        {/* Global Create Modals */}
        <NewDealModal
          open={newDealOpen}
          onClose={() => setNewDealOpen(false)}
          onCreated={(dealId) => {
            setActiveSection('deals');
            setSelectedDealId(dealId);
          }}
        />
        <NewAgreementModal
          open={newAgreementOpen}
          onClose={() => setNewAgreementOpen(false)}
          onCreated={(agrId) => {
            setActiveSection('agreements');
            setSelectedAgreementId(agrId);
          }}
        />
        <NewInvoiceModal
          open={newInvoiceOpen}
          initialCampaignId={invoiceCampaignId}
          onClose={() => {
            setNewInvoiceOpen(false);
            setInvoiceCampaignId(null);
          }}
          onCreated={(invId) => {
            setActiveSection('finances');
            setSelectedInvoiceId(invId);
          }}
        />
        <LogExpenseModal
          open={logExpenseOpen}
          onClose={() => setLogExpenseOpen(false)}
        />
        <NewUsageRightModal
          open={newRightOpen}
          onClose={() => setNewRightOpen(false)}
        />

        <ToastStack />
      </div>
      <PrintReport />
    </>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <CreatorOSShell />
    </StoreProvider>
  );
}
