import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ActivityCategory,
  ActivityEntry,
  Agreement,
  AgreementAttachment,
  AgreementStatus,
  AgreementTerms,
  AppState,
  Campaign,
  Currency,
  Deal,
  DealStage,
  Deliverable,
  DeliverableStatus,
  Expense,
  ExtractedField,
  ExtractionRun,
  FieldAuditEntry,
  Invoice,
  InvoiceStatus,
  PaymentRecord,
  RenewalStatus,
  RevisionEntry,
  UsageRight,
  UsageType,
  UserRole,
  WorkspaceMode,
} from '../types';
import { createSeedState, SOLO_USER, TEAM_MEMBERS } from '../data/seed';
import {
  addDaysISO,
  computeShortHash,
  formatMoney,
  getInvoiceBalance,
  getTodayISO,
  makeId,
} from '../utils/format';

const STORAGE_KEY = 'creatoros_mvp_state_v1';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'neutral' | 'success' | 'warning';
}

interface StoreContextValue {
  state: AppState;
  currentUserName: string;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  setWorkspaceMode: (mode: WorkspaceMode) => void;
  setActiveRole: (role: UserRole) => void;
  resetDemoData: () => void;

  // Deals
  createDeal: (input: Omit<Deal, 'id' | 'createdAt' | 'updatedAt' | 'campaignId'>) => Deal;
  updateDealStage: (dealId: string, stage: DealStage) => void;
  updateDeal: (dealId: string, patch: Partial<Deal>, logMsg?: string) => void;
  convertDealToCampaign: (dealId: string) => Campaign | null;

  // Agreements
  createAgreement: (input: {
    dealId: string;
    title: string;
    status: AgreementStatus;
    terms: AgreementTerms;
    notes: string;
  }) => Agreement | null;
  uploadAgreementAttachment: (agreementId: string, attachment: AgreementAttachment) => void;
  updateAgreementTerms: (
    agreementId: string,
    terms: AgreementTerms,
    status: AgreementStatus,
    notes: string
  ) => void;
  confirmExtractedTerms: (agreementId: string, terms: AgreementTerms) => void;
  appendExtractionRun: (
    agreementId: string,
    input: {
      sourceFileName: string;
      fileVersionLabel: string;
      fileHash: string;
      status: 'Unverified Draft' | 'Failed';
      failureReason?: string;
      fields: ExtractedField[];
    }
  ) => ExtractionRun | null;
  finalizeExtractionRun: (
    agreementId: string,
    runId: string,
    outcome: 'Confirmed' | 'Rejected',
    reviewedFields: ExtractedField[],
    summaryNote?: string
  ) => void;
  syncAgreementToUsageRights: (agreementId: string) => UsageRight | null;

  // Campaigns & Deliverables
  createDeliverable: (input: {
    campaignId: string;
    title: string;
    platform: string;
    deadline: string;
    brief: string;
    assignee: string;
  }) => Deliverable;
  updateDeliverableDetails: (deliverableId: string, patch: Partial<Pick<Deliverable, 'title' | 'platform' | 'deadline' | 'brief' | 'assignee' | 'submissionLink' | 'publishedUrl'>>) => void;
  transitionDeliverable: (
    deliverableId: string,
    nextStatus: DeliverableStatus,
    options?: { message?: string; link?: string }
  ) => { ok: boolean; error?: string };
  addDeliverableNote: (deliverableId: string, message: string) => void;

  // Finances
  createInvoice: (input: {
    dealId?: string;
    campaignId?: string;
    brand: string;
    title: string;
    amount: number;
    currency: Currency;
    status: InvoiceStatus;
    issueDate: string;
    dueDate: string;
    notes: string;
  }) => Invoice;
  updateInvoiceStatus: (invoiceId: string, status: InvoiceStatus) => void;
  recordPayment: (
    invoiceId: string,
    payment: Omit<PaymentRecord, 'id' | 'recordedBy' | 'recordedAt'>
  ) => void;
  logExpense: (input: Omit<Expense, 'id' | 'createdAt'>) => Expense;

  // Usage Rights
  createUsageRight: (input: Omit<UsageRight, 'id' | 'updatedAt'>) => UsageRight;
  updateUsageRight: (
    id: string,
    patch: Partial<{
      usageType: UsageType;
      exclusivity: string;
      platforms: string;
      expiryDate: string;
      renewalStatus: RenewalStatus;
      renewalFeeNote: string;
      notes: string;
    }>,
    logSummary?: string
  ) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function normalizeAgreement(agr: Agreement): Agreement {
  const attachment = agr.attachment
    ? {
        ...agr.attachment,
        versionLabel: agr.attachment.versionLabel || 'v1',
        shortHash: agr.attachment.shortHash || computeShortHash(`${agr.id}:${agr.attachment.name}`),
        status: agr.attachment.status || ('Current' as const),
      }
    : undefined;
  const attachmentHistory =
    Array.isArray(agr.attachmentHistory) && agr.attachmentHistory.length > 0
      ? agr.attachmentHistory
      : attachment
      ? [attachment]
      : [];
  return {
    ...agr,
    attachment,
    attachmentHistory,
    extractionHistory: Array.isArray(agr.extractionHistory) ? agr.extractionHistory : [],
    fieldAuditLog: Array.isArray(agr.fieldAuditLog) ? agr.fieldAuditLog : [],
  };
}

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.deals) && Array.isArray(parsed.invoices)) {
        return {
          ...parsed,
          agreements: Array.isArray(parsed.agreements)
            ? parsed.agreements.map(normalizeAgreement)
            : [],
        };
      }
    }
  } catch {
    // Fallback to clean seed state if localStorage is corrupt or unavailable
  }
  return createSeedState();
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in prototype mode
    }
  }, [state]);

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'neutral') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const getActorName = useCallback((mode: WorkspaceMode, role: UserRole) => {
    if (mode === 'solo') return SOLO_USER.name;
    const found = TEAM_MEMBERS.find((m) => m.role === role);
    return found ? found.name : TEAM_MEMBERS[0].name;
  }, []);

  const currentUserName = getActorName(state.workspaceMode, state.activeRole);

  const appendActivity = (
    prev: AppState,
    category: ActivityCategory,
    summary: string,
    entityType?: ActivityEntry['entityType'],
    entityId?: string
  ): ActivityEntry[] => {
    const entry: ActivityEntry = {
      id: makeId('act'),
      timestamp: new Date().toISOString(),
      actor: getActorName(prev.workspaceMode, prev.activeRole),
      role: prev.activeRole,
      category,
      summary,
      entityType,
      entityId,
    };
    return [entry, ...prev.activityLog];
  };

  const setWorkspaceMode = useCallback(
    (mode: WorkspaceMode) => {
      setState((prev) => {
        if (prev.workspaceMode === mode) return prev;
        const label = mode === 'solo' ? 'Solo Creator' : 'Small Team';
        return {
          ...prev,
          workspaceMode: mode,
          activityLog: appendActivity(prev, 'Workspace', `Switched workspace mode to ${label}.`),
        };
      });
      pushToast(`Workspace switched to ${mode === 'solo' ? 'Solo Creator' : 'Small Team'}`);
    },
    [pushToast]
  );

  const setActiveRole = useCallback(
    (role: UserRole) => {
      setState((prev) => {
        if (prev.activeRole === role) return prev;
        return {
          ...prev,
          activeRole: role,
          activityLog: appendActivity(prev, 'Workspace', `Active role changed to ${role}.`),
        };
      });
      pushToast(`Viewing as ${role}`);
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createSeedState();
    fresh.activityLog = [
      {
        id: makeId('act'),
        timestamp: new Date().toISOString(),
        actor: SOLO_USER.name,
        role: 'Owner',
        category: 'Workspace',
        summary: 'Reset workspace to default CREATOROS demo data.',
      },
      ...fresh.activityLog,
    ];
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    pushToast('Demo data restored', 'success');
  }, [pushToast]);

  const createDeal = useCallback(
    (input: Omit<Deal, 'id' | 'createdAt' | 'updatedAt' | 'campaignId'>): Deal => {
      const now = new Date().toISOString();
      const deal: Deal = {
        ...input,
        id: makeId('deal'),
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        deals: [deal, ...prev.deals],
        activityLog: appendActivity(
          prev,
          'Deals',
          `Created deal "${deal.brand} — ${deal.title}" (${formatMoney(deal.proposedFee, deal.currency)}).`,
          'deal',
          deal.id
        ),
      }));
      pushToast(`Added deal: ${deal.brand}`, 'success');
      return deal;
    },
    [pushToast]
  );

  const updateDealStage = useCallback(
    (dealId: string, stage: DealStage) => {
      setState((prev) => {
        const deal = prev.deals.find((d) => d.id === dealId);
        if (!deal || deal.stage === stage) return prev;
        const now = new Date().toISOString();
        return {
          ...prev,
          deals: prev.deals.map((d) => (d.id === dealId ? { ...d, stage, updatedAt: now } : d)),
          activityLog: appendActivity(
            prev,
            'Deals',
            `Moved "${deal.brand}" from ${deal.stage} to ${stage}.`,
            'deal',
            dealId
          ),
        };
      });
      pushToast(`Deal moved to ${stage}`);
    },
    [pushToast]
  );

  const updateDeal = useCallback(
    (dealId: string, patch: Partial<Deal>, logMsg?: string) => {
      setState((prev) => {
        const deal = prev.deals.find((d) => d.id === dealId);
        if (!deal) return prev;
        const now = new Date().toISOString();
        return {
          ...prev,
          deals: prev.deals.map((d) => (d.id === dealId ? { ...d, ...patch, updatedAt: now } : d)),
          activityLog: logMsg
            ? appendActivity(prev, 'Deals', logMsg, 'deal', dealId)
            : prev.activityLog,
        };
      });
    },
    []
  );

  const convertDealToCampaign = useCallback(
    (dealId: string): Campaign | null => {
      const deal = state.deals.find((d) => d.id === dealId);
      if (!deal) return null;
      if (deal.campaignId) {
        return state.campaigns.find((c) => c.id === deal.campaignId) || null;
      }
      const now = new Date().toISOString();
      const campaignId = makeId('cmp');
      const campaign: Campaign = {
        id: campaignId,
        dealId: deal.id,
        brand: deal.brand,
        title: deal.title,
        budget: deal.proposedFee,
        currency: deal.currency,
        startDate: getTodayISO(),
        targetEndDate: addDaysISO(21),
        manager: deal.owner,
        summary: `Spawned from confirmed deal. Scope: ${deal.platformScope}.`,
        createdAt: now,
      };
      const initialDeliverable: Deliverable = {
        id: makeId('del'),
        campaignId,
        title: `${deal.brand} — Primary Deliverable`,
        platform: deal.platformScope.toLowerCase().includes('tiktok')
          ? 'TikTok UGC'
          : deal.platformScope.toLowerCase().includes('reel')
          ? 'Instagram Reel'
          : 'YouTube Integration',
        deadline: addDaysISO(14),
        brief: `Deliverable kickoff from deal scope: ${deal.platformScope}. ${deal.notes}`,
        assignee: state.workspaceMode === 'team' ? 'Amara Bello' : deal.owner,
        submissionLink: '',
        status: 'Not Started',
        revisionHistory: [],
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        campaigns: [campaign, ...prev.campaigns],
        deliverables: [initialDeliverable, ...prev.deliverables],
        deals: prev.deals.map((d) =>
          d.id === dealId
            ? { ...d, campaignId, stage: 'In Progress', updatedAt: now }
            : d
        ),
        activityLog: appendActivity(
          prev,
          'Campaigns',
          `Converted confirmed deal "${deal.brand}" into campaign with initial deliverable.`,
          'campaign',
          campaignId
        ),
      }));
      pushToast(`Campaign created for ${campaign.brand}`, 'success');
      return campaign;
    },
    [pushToast, state.campaigns, state.deals, state.workspaceMode]
  );

  const createAgreement = useCallback(
    (input: {
      dealId: string;
      title: string;
      status: AgreementStatus;
      terms: AgreementTerms;
      notes: string;
    }): Agreement | null => {
      const deal = state.deals.find((d) => d.id === input.dealId);
      if (!deal) return null;
      const agreement: Agreement = {
        id: makeId('agr'),
        dealId: deal.id,
        title: input.title,
        brand: deal.brand,
        status: input.status,
        verificationStatus: 'Manual Entry',
        terms: input.terms,
        notes: input.notes,
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        agreements: [agreement, ...prev.agreements],
        activityLog: appendActivity(
          prev,
          'Agreements',
          `Created agreement "${agreement.title}" linked to ${deal.brand}.`,
          'agreement',
          agreement.id
        ),
      }));
      pushToast('Agreement created', 'success');
      return agreement;
    },
    [pushToast, state.deals]
  );

  const uploadAgreementAttachment = useCallback(
    (agreementId: string, attachment: AgreementAttachment) => {
      setState((prev) => {
        const agr = prev.agreements.find((a) => a.id === agreementId);
        if (!agr) return prev;
        const priorHistory = (
          agr.attachmentHistory && agr.attachmentHistory.length > 0
            ? agr.attachmentHistory
            : agr.attachment
            ? [agr.attachment]
            : []
        ).map((item) => ({ ...item, status: 'Superseded' as const }));

        const nextVersion = `v${priorHistory.length + 1}`;
        const versioned: AgreementAttachment = {
          ...attachment,
          versionLabel: attachment.versionLabel || nextVersion,
          shortHash:
            attachment.shortHash || computeShortHash(`${attachment.name}:${attachment.uploadedAt}`),
          status: 'Current',
        };

        return {
          ...prev,
          agreements: prev.agreements.map((a) =>
            a.id === agreementId
              ? {
                  ...a,
                  attachment: versioned,
                  attachmentHistory: [...priorHistory, versioned],
                  updatedAt: new Date().toISOString(),
                }
              : a
          ),
          activityLog: appendActivity(
            prev,
            'Agreements',
            `Uploaded "${versioned.name}" (${versioned.versionLabel}, ${versioned.shortHash}) to ${agr.brand} agreement${priorHistory.length > 0 ? ' — prior version marked Superseded' : ''}.`,
            'agreement',
            agreementId
          ),
        };
      });
      pushToast(`Attached ${attachment.name}`, 'success');
    },
    [pushToast]
  );

  const updateAgreementTerms = useCallback(
    (agreementId: string, terms: AgreementTerms, status: AgreementStatus, notes: string) => {
      setState((prev) => {
        const agr = prev.agreements.find((a) => a.id === agreementId);
        if (!agr) return prev;
        return {
          ...prev,
          agreements: prev.agreements.map((a) =>
            a.id === agreementId
              ? {
                  ...a,
                  terms,
                  status,
                  notes,
                  verificationStatus:
                    a.verificationStatus === 'Verified' ? 'Verified' : 'Manual Entry',
                  updatedAt: new Date().toISOString(),
                }
              : a
          ),
          activityLog: appendActivity(
            prev,
            'Agreements',
            `Updated manual terms and status (${status}) on "${agr.title}".`,
            'agreement',
            agreementId
          ),
        };
      });
      pushToast('Agreement terms saved', 'success');
    },
    [pushToast]
  );

  const confirmExtractedTerms = useCallback(
    (agreementId: string, terms: AgreementTerms) => {
      setState((prev) => {
        const agr = prev.agreements.find((a) => a.id === agreementId);
        if (!agr) return prev;
        const actor = getActorName(prev.workspaceMode, prev.activeRole);
        const now = new Date().toISOString();
        return {
          ...prev,
          agreements: prev.agreements.map((a) =>
            a.id === agreementId
              ? {
                  ...a,
                  terms,
                  extractedDraft: undefined,
                  verificationStatus: 'Verified',
                  verifiedBy: actor,
                  verifiedAt: now,
                  updatedAt: now,
                }
              : a
          ),
          activityLog: appendActivity(
            prev,
            'Agreements',
            `Verified and applied simulated AI-extracted terms to "${agr.title}".`,
            'agreement',
            agreementId
          ),
        };
      });
      pushToast('Extracted terms verified and applied', 'success');
    },
    [getActorName, pushToast]
  );

  const appendExtractionRun = useCallback(
    (
      agreementId: string,
      input: {
        sourceFileName: string;
        fileVersionLabel: string;
        fileHash: string;
        status: 'Unverified Draft' | 'Failed';
        failureReason?: string;
        fields: ExtractedField[];
      }
    ): ExtractionRun | null => {
      const agr = state.agreements.find((a) => a.id === agreementId);
      if (!agr) return null;
      const existingNums = state.agreements
        .flatMap((a) => a.extractionHistory || [])
        .map((r) => Number(r.id.split('-').pop()))
        .filter((n) => !Number.isNaN(n));
      const nextNum = existingNums.length ? Math.max(...existingNums) + 1 : 104;
      const run: ExtractionRun = {
        id: `EXT-${nextNum}`,
        timestamp: new Date().toISOString(),
        sourceFileName: input.sourceFileName,
        fileVersionLabel: input.fileVersionLabel,
        fileHash: input.fileHash,
        status: input.status,
        failureReason: input.failureReason,
        fields: input.fields,
        auditLog: [],
      };
      setState((prev) => ({
        ...prev,
        agreements: prev.agreements.map((a) =>
          a.id === agreementId
            ? {
                ...a,
                extractionHistory: [run, ...(a.extractionHistory || [])],
                verificationStatus:
                  input.status === 'Failed' ? a.verificationStatus : 'Unverified Draft',
                updatedAt: run.timestamp,
              }
            : a
        ),
        activityLog: appendActivity(
          prev,
          'Agreements',
          input.status === 'Failed'
            ? `Extraction run ${run.id} failed on "${input.sourceFileName}" (${input.fileVersionLabel}) — manual entry fallback active.`
            : `Started extraction run ${run.id} (${input.fileVersionLabel}) for "${agr.title}" as Unverified Draft.`,
          'agreement',
          agreementId
        ),
      }));
      if (input.status === 'Failed') {
        pushToast(`Extraction ${run.id} failed — enter terms manually`, 'warning');
      }
      return run;
    },
    [pushToast, state.agreements]
  );

  const finalizeExtractionRun = useCallback(
    (
      agreementId: string,
      runId: string,
      outcome: 'Confirmed' | 'Rejected',
      reviewedFields: ExtractedField[],
      summaryNote?: string
    ) => {
      const agr = state.agreements.find((a) => a.id === agreementId);
      if (!agr) return;
      const actor = getActorName(state.workspaceMode, state.activeRole);
      const now = new Date().toISOString();

      const auditEntries: FieldAuditEntry[] = reviewedFields
        .filter((f) => f.decision !== 'Pending')
        .map((f) => ({
          id: makeId('fa'),
          runId,
          fieldKey: f.key,
          fieldLabel: f.label,
          decision: f.decision as Exclude<typeof f.decision, 'Pending'>,
          previousValue:
            f.decision === 'Edited'
              ? f.extractedValue
              : String(agr.terms[f.key] ?? ''),
          reviewedValue: f.decision === 'Rejected' ? String(agr.terms[f.key] ?? '—') : f.reviewedValue,
          actor,
          role: state.activeRole,
          timestamp: now,
        }));

      const acceptedCount = reviewedFields.filter((f) => f.decision === 'Accepted').length;
      const editedCount = reviewedFields.filter((f) => f.decision === 'Edited').length;
      const rejectedCount = reviewedFields.filter((f) => f.decision === 'Rejected').length;

      // Only promote Accepted or Edited fields into authoritative agreement record when Confirmed.
      const nextTerms: AgreementTerms = { ...agr.terms };
      if (outcome === 'Confirmed') {
        reviewedFields.forEach((f) => {
          if (f.decision === 'Accepted' || f.decision === 'Edited') {
            nextTerms[f.key] = f.reviewedValue;
          }
        });
      }

      const promotedCount = acceptedCount + editedCount;
      const finalStatus =
        outcome === 'Rejected' || promotedCount === 0 ? 'Rejected' : 'Confirmed';

      setState((prev) => ({
        ...prev,
        agreements: prev.agreements.map((a) => {
          if (a.id !== agreementId) return a;
          const updatedHistory = (a.extractionHistory || []).map((run) =>
            run.id === runId
              ? {
                  ...run,
                  status: finalStatus as ExtractionRun['status'],
                  fields: reviewedFields,
                  auditLog: [...(run.auditLog || []), ...auditEntries],
                  reviewedBy: actor,
                  reviewedAt: now,
                  summaryNote:
                    summaryNote ||
                    (finalStatus === 'Confirmed'
                      ? `Promoted ${promotedCount} field${promotedCount === 1 ? '' : 's'} (${acceptedCount} accepted, ${editedCount} edited, ${rejectedCount} rejected).`
                      : `Run rejected — no extracted values promoted to agreement terms.`),
                }
              : run
          );
          return {
            ...a,
            terms: finalStatus === 'Confirmed' ? nextTerms : a.terms,
            verificationStatus:
              finalStatus === 'Confirmed'
                ? 'Verified'
                : a.verificationStatus === 'Verified'
                ? 'Verified'
                : 'Manual Entry',
            verifiedBy: finalStatus === 'Confirmed' ? actor : a.verifiedBy,
            verifiedAt: finalStatus === 'Confirmed' ? now : a.verifiedAt,
            extractionHistory: updatedHistory,
            fieldAuditLog: [...auditEntries, ...(a.fieldAuditLog || [])],
            updatedAt: now,
          };
        }),
        activityLog: appendActivity(
          prev,
          'Agreements',
          finalStatus === 'Confirmed'
            ? `Confirmed extraction ${runId} on "${agr.title}" (${acceptedCount} accepted, ${editedCount} edited, ${rejectedCount} rejected).`
            : `Rejected extraction ${runId} on "${agr.title}" — authoritative terms unchanged.`,
          'agreement',
          agreementId
        ),
      }));

      pushToast(
        finalStatus === 'Confirmed'
          ? `Promoted ${promotedCount} verified field${promotedCount === 1 ? '' : 's'}`
          : `Extraction ${runId} rejected — terms unchanged`,
        finalStatus === 'Confirmed' ? 'success' : 'warning'
      );
    },
    [getActorName, pushToast, state.agreements, state.activeRole, state.workspaceMode]
  );

  const syncAgreementToUsageRights = useCallback(
    (agreementId: string): UsageRight | null => {
      const agr = state.agreements.find((a) => a.id === agreementId);
      if (!agr) return null;
      const existing = state.usageRights.find((u) => u.agreementId === agreementId);
      if (existing) {
        pushToast('Already tracked in Usage Rights Register');
        return existing;
      }
      const linkedCampaign = state.campaigns.find((c) => c.dealId === agr.dealId);
      const usageLower = agr.terms.permittedUsage.toLowerCase();
      const usageType: UsageType =
        usageLower.includes('paid') && usageLower.includes('organic')
          ? 'Organic + Paid Ad'
          : usageLower.includes('paid') || usageLower.includes('whitelisting')
          ? 'Paid Ad'
          : 'Organic';
      const durationMatch = agr.terms.licensingDuration.match(/(\d+)\s*(month|day|year)/i);
      let offsetDays = 180;
      if (durationMatch) {
        const val = Number(durationMatch[1]);
        const unit = durationMatch[2].toLowerCase();
        if (unit.startsWith('day')) offsetDays = val;
        if (unit.startsWith('month')) offsetDays = val * 30;
        if (unit.startsWith('year')) offsetDays = val * 365;
      }
      const entry: UsageRight = {
        id: makeId('ur'),
        assetTitle: `${agr.brand} — ${agr.title.split('—').pop()?.trim() || 'Campaign Assets'}`,
        licensee: agr.brand,
        campaignId: linkedCampaign?.id,
        agreementId: agr.id,
        platforms: agr.terms.permittedUsage.includes('TikTok') ? 'TikTok, Meta Ads' : 'YouTube, Instagram',
        usageType,
        exclusivity: agr.terms.exclusivity || 'None',
        startDate: getTodayISO(),
        expiryDate: addDaysISO(offsetDays),
        renewalStatus: 'Active',
        notes: `Synced from agreement "${agr.title}" (${agr.terms.licensingDuration}).`,
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        usageRights: [entry, ...prev.usageRights],
        activityLog: appendActivity(
          prev,
          'Usage Rights',
          `Added "${entry.assetTitle}" to Usage Rights Register from agreement.`,
          'usage-right',
          entry.id
        ),
      }));
      pushToast('Synced licence to Usage Rights Register', 'success');
      return entry;
    },
    [pushToast, state.agreements, state.campaigns, state.usageRights]
  );

  const createDeliverable = useCallback(
    (input: {
      campaignId: string;
      title: string;
      platform: string;
      deadline: string;
      brief: string;
      assignee: string;
    }): Deliverable => {
      const del: Deliverable = {
        id: makeId('del'),
        ...input,
        submissionLink: '',
        status: 'Not Started',
        revisionHistory: [],
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => {
        const cmp = prev.campaigns.find((c) => c.id === input.campaignId);
        return {
          ...prev,
          deliverables: [del, ...prev.deliverables],
          activityLog: appendActivity(
            prev,
            'Campaigns',
            `Added deliverable "${del.title}" to ${cmp?.brand || 'campaign'}.`,
            'deliverable',
            del.id
          ),
        };
      });
      pushToast('Deliverable added', 'success');
      return del;
    },
    [pushToast]
  );

  const updateDeliverableDetails = useCallback(
    (
      deliverableId: string,
      patch: Partial<
        Pick<
          Deliverable,
          'title' | 'platform' | 'deadline' | 'brief' | 'assignee' | 'submissionLink' | 'publishedUrl'
        >
      >
    ) => {
      setState((prev) => {
        const del = prev.deliverables.find((d) => d.id === deliverableId);
        if (!del) return prev;
        return {
          ...prev,
          deliverables: prev.deliverables.map((d) =>
            d.id === deliverableId ? { ...d, ...patch, updatedAt: new Date().toISOString() } : d
          ),
          activityLog:
            patch.assignee && patch.assignee !== del.assignee
              ? appendActivity(
                  prev,
                  'Campaigns',
                  `Reassigned "${del.title}" to ${patch.assignee}.`,
                  'deliverable',
                  deliverableId
                )
              : prev.activityLog,
        };
      });
    },
    []
  );

  const transitionDeliverable = useCallback(
    (
      deliverableId: string,
      nextStatus: DeliverableStatus,
      options?: { message?: string; link?: string }
    ): { ok: boolean; error?: string } => {
      const del = state.deliverables.find((d) => d.id === deliverableId);
      if (!del) {
        return { ok: false, error: 'Deliverable not found.' };
      }
      const cmp = state.campaigns.find((c) => c.id === del.campaignId);
      const actor = getActorName(state.workspaceMode, state.activeRole);
      const now = new Date().toISOString();

      // Enforce strict workflow separation: Submitted != Approved != Published
      if (nextStatus === 'Submitted' && !(options?.link || del.submissionLink).trim()) {
        const error = 'A submission link is required before submitting.';
        pushToast(error, 'warning');
        return { ok: false, error };
      }
      if (nextStatus === 'Approved' && !['Under Review', 'Submitted'].includes(del.status)) {
        const error = 'Deliverable must be Submitted and Under Review before approval.';
        pushToast(error, 'warning');
        return { ok: false, error };
      }
      if (nextStatus === 'Approved' && state.activeRole === 'Editor') {
        const error = 'Only an Owner or Manager can approve deliverables.';
        pushToast(error, 'warning');
        return { ok: false, error };
      }
      if (nextStatus === 'Published' && del.status !== 'Approved') {
        const error = 'Deliverable must be Approved before it can be marked Published.';
        pushToast(error, 'warning');
        return { ok: false, error };
      }
      if (nextStatus === 'Completed' && del.status !== 'Published') {
        const error = 'Deliverable must be Published before marking Completed.';
        pushToast(error, 'warning');
        return { ok: false, error };
      }

      const newRevision: RevisionEntry | null = (() => {
        if (nextStatus === 'Submitted') {
          return {
            id: makeId('rev'),
            author: actor,
            role: state.activeRole,
            createdAt: now,
            type: 'Submission',
            message: options?.message?.trim() || 'Submitted deliverable for review.',
            link: (options?.link || del.submissionLink).trim(),
          };
        }
        if (nextStatus === 'Changes Requested') {
          return {
            id: makeId('rev'),
            author: actor,
            role: state.activeRole,
            createdAt: now,
            type: 'Change Request',
            message: options?.message?.trim() || 'Requested revisions before approval.',
          };
        }
        if (nextStatus === 'Approved') {
          return {
            id: makeId('rev'),
            author: actor,
            role: state.activeRole,
            createdAt: now,
            type: 'Approval',
            message: options?.message?.trim() || 'Approved for publishing (not yet live).',
          };
        }
        if (nextStatus === 'Published') {
          return {
            id: makeId('rev'),
            author: actor,
            role: state.activeRole,
            createdAt: now,
            type: 'Published',
            message: options?.message?.trim() || 'Marked deliverable as live/published.',
            link: options?.link?.trim() || del.publishedUrl,
          };
        }
        return null;
      })();

      const updated: Deliverable = {
        ...del,
        status: nextStatus,
        submissionLink:
          nextStatus === 'Submitted' && options?.link ? options.link.trim() : del.submissionLink,
        publishedUrl:
          nextStatus === 'Published' && options?.link ? options.link.trim() : del.publishedUrl,
        revisionHistory: newRevision ? [...del.revisionHistory, newRevision] : del.revisionHistory,
        updatedAt: now,
      };

      setState((prev) => ({
        ...prev,
        deliverables: prev.deliverables.map((d) => (d.id === deliverableId ? updated : d)),
        activityLog: appendActivity(
          prev,
          'Campaigns',
          `${nextStatus}: "${del.title}" (${cmp?.brand || 'campaign'}).`,
          'deliverable',
          deliverableId
        ),
      }));

      pushToast(
        `Deliverable marked ${nextStatus}`,
        nextStatus === 'Approved' || nextStatus === 'Published' ? 'success' : 'neutral'
      );
      return { ok: true };
    },
    [getActorName, pushToast, state.activeRole, state.campaigns, state.deliverables, state.workspaceMode]
  );

  const addDeliverableNote = useCallback(
    (deliverableId: string, message: string) => {
      if (!message.trim()) return;
      setState((prev) => {
        const del = prev.deliverables.find((d) => d.id === deliverableId);
        if (!del) return prev;
        const entry: RevisionEntry = {
          id: makeId('rev'),
          author: getActorName(prev.workspaceMode, prev.activeRole),
          role: prev.activeRole,
          createdAt: new Date().toISOString(),
          type: 'Note',
          message: message.trim(),
        };
        return {
          ...prev,
          deliverables: prev.deliverables.map((d) =>
            d.id === deliverableId
              ? { ...d, revisionHistory: [...d.revisionHistory, entry], updatedAt: entry.createdAt }
              : d
          ),
          activityLog: appendActivity(
            prev,
            'Campaigns',
            `Added review note on "${del.title}".`,
            'deliverable',
            deliverableId
          ),
        };
      });
    },
    [getActorName]
  );

  const createInvoice = useCallback(
    (input: {
      dealId?: string;
      campaignId?: string;
      brand: string;
      title: string;
      amount: number;
      currency: Currency;
      status: InvoiceStatus;
      issueDate: string;
      dueDate: string;
      notes: string;
    }): Invoice => {
      const now = new Date().toISOString();
      const existingNums = state.invoices
        .map((i) => Number(i.number.split('-').pop()))
        .filter((n) => !Number.isNaN(n));
      const maxNum = existingNums.length ? Math.max(...existingNums) : 100;
      const number = `INV-2026-${maxNum + 1}`;
      const createdInvoice: Invoice = {
        id: makeId('inv'),
        number,
        ...input,
        payments: [],
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        invoices: [createdInvoice, ...prev.invoices],
        activityLog: appendActivity(
          prev,
          'Finances',
          `Created invoice ${number} for ${input.brand} (${formatMoney(input.amount, input.currency)}).`,
          'invoice',
          createdInvoice.id
        ),
      }));
      pushToast(`Invoice ${number} created`, 'success');
      return createdInvoice;
    },
    [pushToast, state.invoices]
  );

  const updateInvoiceStatus = useCallback(
    (invoiceId: string, status: InvoiceStatus) => {
      setState((prev) => {
        const inv = prev.invoices.find((i) => i.id === invoiceId);
        if (!inv || inv.status === status) return prev;
        return {
          ...prev,
          invoices: prev.invoices.map((i) =>
            i.id === invoiceId ? { ...i, status, updatedAt: new Date().toISOString() } : i
          ),
          activityLog: appendActivity(
            prev,
            'Finances',
            `Updated ${inv.number} (${inv.brand}) status to ${status}.`,
            'invoice',
            invoiceId
          ),
        };
      });
      pushToast(`Invoice status updated to ${status}`);
    },
    [pushToast]
  );

  const recordPayment = useCallback(
    (
      invoiceId: string,
      payment: Omit<PaymentRecord, 'id' | 'recordedBy' | 'recordedAt'>
    ) => {
      setState((prev) => {
        const inv = prev.invoices.find((i) => i.id === invoiceId);
        if (!inv) return prev;
        const balanceBefore = getInvoiceBalance(inv);
        const appliedAmount = Math.min(Math.max(0, payment.amount), Math.max(balanceBefore, payment.amount));
        if (appliedAmount <= 0) return prev;

        const now = new Date().toISOString();
        const record: PaymentRecord = {
          ...payment,
          amount: appliedAmount,
          id: makeId('pay'),
          recordedBy: getActorName(prev.workspaceMode, prev.activeRole),
          recordedAt: now,
        };
        const nextPayments = [...inv.payments, record];
        const totalPaid = nextPayments.reduce((s, p) => s + p.amount, 0);
        const nextStatus: InvoiceStatus = totalPaid >= inv.amount - 0.01 ? 'Paid' : 'Partially Paid';

        return {
          ...prev,
          invoices: prev.invoices.map((i) =>
            i.id === invoiceId
              ? { ...i, payments: nextPayments, status: nextStatus, updatedAt: now }
              : i
          ),
          activityLog: appendActivity(
            prev,
            'Finances',
            `Recorded ${formatMoney(appliedAmount, inv.currency)} payment on ${inv.number} (${inv.brand}) — marked ${nextStatus}.`,
            'invoice',
            invoiceId
          ),
        };
      });
      pushToast('Payment recorded & totals updated', 'success');
    },
    [getActorName, pushToast]
  );

  const logExpense = useCallback(
    (input: Omit<Expense, 'id' | 'createdAt'>): Expense => {
      const expense: Expense = {
        ...input,
        id: makeId('exp'),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        expenses: [expense, ...prev.expenses],
        activityLog: appendActivity(
          prev,
          'Finances',
          `Logged expense "${expense.description}" (${formatMoney(expense.amount, expense.currency)}).`,
          'expense',
          expense.id
        ),
      }));
      pushToast('Expense logged', 'success');
      return expense;
    },
    [pushToast]
  );

  const createUsageRight = useCallback(
    (input: Omit<UsageRight, 'id' | 'updatedAt'>): UsageRight => {
      const right: UsageRight = {
        ...input,
        id: makeId('ur'),
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        usageRights: [right, ...prev.usageRights],
        activityLog: appendActivity(
          prev,
          'Usage Rights',
          `Registered usage licence for "${right.assetTitle}" (${right.licensee}).`,
          'usage-right',
          right.id
        ),
      }));
      pushToast('Usage licence added', 'success');
      return right;
    },
    [pushToast]
  );

  const updateUsageRight = useCallback(
    (
      id: string,
      patch: Partial<{
        usageType: UsageType;
        exclusivity: string;
        platforms: string;
        expiryDate: string;
        renewalStatus: RenewalStatus;
        renewalFeeNote: string;
        notes: string;
      }>,
      logSummary?: string
    ) => {
      setState((prev) => {
        const right = prev.usageRights.find((u) => u.id === id);
        if (!right) return prev;
        return {
          ...prev,
          usageRights: prev.usageRights.map((u) =>
            u.id === id ? { ...u, ...patch, updatedAt: new Date().toISOString() } : u
          ),
          activityLog: appendActivity(
            prev,
            'Usage Rights',
            logSummary || `Updated usage licence for "${right.assetTitle}" (${right.licensee}).`,
            'usage-right',
            id
          ),
        };
      });
      pushToast('Usage licence updated', 'success');
    },
    [pushToast]
  );

  return (
    <StoreContext.Provider
      value={{
        state,
        currentUserName,
        toasts,
        dismissToast,
        setWorkspaceMode,
        setActiveRole,
        resetDemoData,
        createDeal,
        updateDealStage,
        updateDeal,
        convertDealToCampaign,
        createAgreement,
        uploadAgreementAttachment,
        updateAgreementTerms,
        confirmExtractedTerms,
        appendExtractionRun,
        finalizeExtractionRun,
        syncAgreementToUsageRights,
        createDeliverable,
        updateDeliverableDetails,
        transitionDeliverable,
        addDeliverableNote,
        createInvoice,
        updateInvoiceStatus,
        recordPayment,
        logExpense,
        createUsageRight,
        updateUsageRight,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
