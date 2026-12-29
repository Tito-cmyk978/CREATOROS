import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  FileText,
  FileUp,
  History,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import {
  Agreement,
  AgreementStatus,
  AgreementTerms,
  ExtractedField,
  ExtractionRun,
} from '../../types';
import { useStore } from '../../context/StoreContext';
import {
  computeFileSha256Short,
  computeShortHash,
  formatDate,
  formatMoney,
  formatTimeShort,
  getExpiryBadge,
} from '../../utils/format';
import {
  BadgeTone,
  Drawer,
  EmptyState,
  FieldLabel,
  getAgreementVerificationTone,
  getDeliverableStatusTone,
  inputClass,
  selectClass,
  StatusLabel,
} from '../ui/Primitives';
import { ExtractionVerificationModal } from '../agreements/ExtractionVerificationModal';

interface AgreementsViewProps {
  searchQuery: string;
  selectedAgreementId: string | null;
  onSelectAgreement: (id: string | null) => void;
  onNewAgreement: () => void;
  onOpenUsageRights: () => void;
  onOpenDeliverable: (deliverableId: string) => void;
  onOpenUsageRight: (rightId: string) => void;
}

function getAgreementStatusTone(status: AgreementStatus): BadgeTone {
  switch (status) {
    case 'Signed':
      return 'success';
    case 'Pending Review':
      return 'warning';
    case 'Expired':
      return 'danger';
    case 'Superseded':
      return 'neutral';
    default:
      return 'neutral';
  }
}

function getRunTone(status: ExtractionRun['status']): BadgeTone {
  if (status === 'Confirmed') return 'success';
  if (status === 'Unverified Draft') return 'warning';
  if (status === 'Rejected' || status === 'Failed') return 'danger';
  return 'neutral';
}

function buildExtractedFieldsForAgreement(agr: Agreement, dealFee?: number, dealCurrency?: string): ExtractedField[] {
  const brandLower = agr.brand.toLowerCase();
  if (brandLower.includes('solis')) {
    return [
      {
        key: 'compensation',
        label: 'Compensation',
        extractedValue: '2800',
        reviewedValue: '2800',
        confidence: 'High',
        confidenceScore: 97,
        pageRef: 'p. 2, §2.1',
        sourceSnippet: '“Brand shall compensate Creator EUR 2,800 flat fee for one YouTube integration and one Reel.”',
        decision: 'Pending',
      },
      {
        key: 'currency',
        label: 'Currency',
        extractedValue: 'EUR',
        reviewedValue: 'EUR',
        confidence: 'High',
        confidenceScore: 99,
        pageRef: 'p. 2, §2.1',
        sourceSnippet: '“All payments under this Agreement shall be remitted in Euros (EUR).”',
        decision: 'Pending',
      },
      {
        key: 'paymentTerms',
        label: 'Payment Terms',
        extractedValue: 'Net 30 upon invoice submission after video publish',
        reviewedValue: 'Net 30 upon invoice submission after video publish',
        confidence: 'High',
        confidenceScore: 91,
        pageRef: 'p. 2, §2.3',
        sourceSnippet: '“Undisputed invoices are payable Net thirty (30) days following publication and receipt.”',
        decision: 'Pending',
      },
      {
        key: 'revisionLimits',
        label: 'Revision Limit',
        extractedValue: '3 rounds of edits (review clause 4.2 for reshoot risk)',
        reviewedValue: '3 rounds of edits (review clause 4.2 for reshoot risk)',
        confidence: 'Low',
        confidenceScore: 54,
        pageRef: 'p. 3, §4.2',
        sourceSnippet: '“Up to three (3) revision rounds; additional reshoots may be requested for factual mismatch.”',
        decision: 'Pending',
      },
      {
        key: 'exclusivity',
        label: 'Exclusivity',
        extractedValue: '60-day category exclusivity (home espresso & coffee gear)',
        reviewedValue: '60-day category exclusivity (home espresso & coffee gear)',
        confidence: 'Medium',
        confidenceScore: 76,
        pageRef: 'p. 4, §6.1',
        sourceSnippet: '“Creator agrees not to promote competing espresso machines or grinders for 60 days.”',
        decision: 'Pending',
      },
      {
        key: 'licensingDuration',
        label: 'Licensing Duration',
        extractedValue: '12 months organic + paid social (check auto-renewal)',
        reviewedValue: '12 months organic + paid social (check auto-renewal)',
        confidence: 'Medium',
        confidenceScore: 68,
        pageRef: 'p. 5, §8.1',
        sourceSnippet: '“License runs twelve (12) months and renews automatically unless cancelled 15 days prior.”',
        decision: 'Pending',
      },
    ];
  }

  const feeVal = agr.terms.compensation || String(dealFee ?? 0);
  const currVal = agr.terms.currency || dealCurrency || 'USD';
  return [
    {
      key: 'compensation',
      label: 'Compensation',
      extractedValue: feeVal,
      reviewedValue: feeVal,
      confidence: 'High',
      confidenceScore: 96,
      pageRef: 'p. 2, §3.1',
      sourceSnippet: `“Total production and sponsorship consideration: ${currVal} ${feeVal}.”`,
      decision: 'Pending',
    },
    {
      key: 'currency',
      label: 'Currency',
      extractedValue: currVal,
      reviewedValue: currVal,
      confidence: 'High',
      confidenceScore: 98,
      pageRef: 'p. 2, §3.1',
      sourceSnippet: `“Settlement currency designated as ${currVal} per Exhibit A.”`,
      decision: 'Pending',
    },
    {
      key: 'paymentTerms',
      label: 'Payment Terms',
      extractedValue:
        agr.terms.paymentTerms && !agr.terms.paymentTerms.startsWith('TBD')
          ? agr.terms.paymentTerms
          : 'Net 15 upon invoice delivery after rough cut approval',
      reviewedValue:
        agr.terms.paymentTerms && !agr.terms.paymentTerms.startsWith('TBD')
          ? agr.terms.paymentTerms
          : 'Net 15 upon invoice delivery after rough cut approval',
      confidence: 'Medium',
      confidenceScore: 82,
      pageRef: 'p. 2, §3.2',
      sourceSnippet: '“Invoices issued upon delivery are settled within fifteen (15) calendar days.”',
      decision: 'Pending',
    },
    {
      key: 'revisionLimits',
      label: 'Revision Limit',
      extractedValue:
        agr.terms.revisionLimits && !agr.terms.revisionLimits.startsWith('TBD')
          ? agr.terms.revisionLimits
          : '2 rounds of factual and brand-guideline edits',
      reviewedValue:
        agr.terms.revisionLimits && !agr.terms.revisionLimits.startsWith('TBD')
          ? agr.terms.revisionLimits
          : '2 rounds of factual and brand-guideline edits',
      confidence: 'High',
      confidenceScore: 90,
      pageRef: 'p. 3, §4.1',
      sourceSnippet: '“Includes up to two (2) consolidated rounds of revision notes.”',
      decision: 'Pending',
    },
    {
      key: 'exclusivity',
      label: 'Exclusivity',
      extractedValue:
        agr.terms.exclusivity && !agr.terms.exclusivity.startsWith('TBD')
          ? agr.terms.exclusivity
          : '30-day direct competitor exclusivity from publish date',
      reviewedValue:
        agr.terms.exclusivity && !agr.terms.exclusivity.startsWith('TBD')
          ? agr.terms.exclusivity
          : '30-day direct competitor exclusivity from publish date',
      confidence: 'Medium',
      confidenceScore: 74,
      pageRef: 'p. 4, §6.2',
      sourceSnippet: '“Restricted from competing sponsored placements for thirty (30) days post-live.”',
      decision: 'Pending',
    },
    {
      key: 'licensingDuration',
      label: 'Licensing Duration',
      extractedValue:
        agr.terms.licensingDuration && !agr.terms.licensingDuration.startsWith('TBD')
          ? agr.terms.licensingDuration
          : '6 months fixed term (no perpetual rights)',
      reviewedValue:
        agr.terms.licensingDuration && !agr.terms.licensingDuration.startsWith('TBD')
          ? agr.terms.licensingDuration
          : '6 months fixed term (no perpetual rights)',
      confidence: 'High',
      confidenceScore: 93,
      pageRef: 'p. 5, §7.1',
      sourceSnippet: '“Paid & organic usage window expires six (6) months from publish unless extended.”',
      decision: 'Pending',
    },
  ];
}

export const AgreementsView: React.FC<AgreementsViewProps> = ({
  searchQuery,
  selectedAgreementId,
  onSelectAgreement,
  onNewAgreement,
  onOpenUsageRights,
  onOpenDeliverable,
  onOpenUsageRight,
}) => {
  const {
    state,
    currentUserName,
    uploadAgreementAttachment,
    updateAgreementTerms,
    appendExtractionRun,
    finalizeExtractionRun,
    syncAgreementToUsageRights,
  } = useStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const manualTermsRef = useRef<HTMLDivElement>(null);

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [draftTerms, setDraftTerms] = useState<AgreementTerms | null>(null);
  const [draftStatus, setDraftStatus] = useState<AgreementStatus>('Draft');
  const [draftNotes, setDraftNotes] = useState<string>('');
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [inspectReadOnly, setInspectReadOnly] = useState(false);

  const selectedAgreement = state.agreements.find((a) => a.id === selectedAgreementId) || null;
  const activeRun =
    selectedAgreement?.extractionHistory?.find((r) => r.id === activeRunId) || null;

  const openAgreement = (agr: Agreement) => {
    setDraftTerms({ ...agr.terms });
    setDraftStatus(agr.status);
    setDraftNotes(agr.notes);
    onSelectAgreement(agr.id);
  };

  const effectiveTerms = draftTerms ?? selectedAgreement?.terms ?? null;
  const effectiveStatus = draftTerms ? draftStatus : selectedAgreement?.status ?? 'Draft';
  const effectiveNotes = draftTerms ? draftNotes : selectedAgreement?.notes ?? '';

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.agreements.filter((a) => {
      if (statusFilter === 'Unverified' && a.verificationStatus === 'Verified') return false;
      if (statusFilter !== 'All' && statusFilter !== 'Unverified' && a.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return `${a.id} ${a.title} ${a.brand} ${a.terms.exclusivity} ${a.terms.paymentTerms} ${a.attachment?.shortHash || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [state.agreements, searchQuery, statusFilter]);

  // Linked Deliverables & Usage Licences for the selected agreement
  const linkedDeliverables = useMemo(() => {
    if (!selectedAgreement) return [];
    const campaignIds = state.campaigns
      .filter((c) => c.dealId === selectedAgreement.dealId)
      .map((c) => c.id);
    return state.deliverables.filter((d) => campaignIds.includes(d.campaignId));
  }, [selectedAgreement, state.campaigns, state.deliverables]);

  const linkedLicences = useMemo(() => {
    if (!selectedAgreement) return [];
    const campaignIds = state.campaigns
      .filter((c) => c.dealId === selectedAgreement.dealId)
      .map((c) => c.id);
    return state.usageRights.filter(
      (u) =>
        u.agreementId === selectedAgreement.id ||
        (u.campaignId && campaignIds.includes(u.campaignId))
    );
  }, [selectedAgreement, state.campaigns, state.usageRights]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedAgreement) return;
    const kb = Math.max(1, Math.round(file.size / 1024));
    const shortHash = await computeFileSha256Short(file);
    uploadAgreementAttachment(selectedAgreement.id, {
      name: file.name,
      sizeLabel: kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
      uploadedAt: new Date().toISOString(),
      mimeType: file.type || 'application/pdf',
      shortHash,
    });
    e.target.value = '';
  };

  const handleStartExtraction = () => {
    if (!selectedAgreement) return;
    const deal = state.deals.find((d) => d.id === selectedAgreement.dealId);
    const fields = buildExtractedFieldsForAgreement(
      selectedAgreement,
      deal?.proposedFee,
      deal?.currency
    );
    const run = appendExtractionRun(selectedAgreement.id, {
      sourceFileName: selectedAgreement.attachment?.name || `${selectedAgreement.brand}_Draft.pdf`,
      fileVersionLabel: selectedAgreement.attachment?.versionLabel || 'v1',
      fileHash:
        selectedAgreement.attachment?.shortHash ||
        computeShortHash(`${selectedAgreement.id}:${selectedAgreement.title}`),
      status: 'Unverified Draft',
      fields,
    });
    if (run) {
      setInspectReadOnly(false);
      setActiveRunId(run.id);
    }
  };

  const handleSimulateFailedScan = () => {
    if (!selectedAgreement) return;
    appendExtractionRun(selectedAgreement.id, {
      sourceFileName: selectedAgreement.attachment?.name || `${selectedAgreement.brand}_Scan.pdf`,
      fileVersionLabel: selectedAgreement.attachment?.versionLabel || 'v1',
      fileHash:
        selectedAgreement.attachment?.shortHash ||
        computeShortHash(`${selectedAgreement.id}:scan`),
      status: 'Failed',
      failureReason:
        'Unreadable PDF: text layer missing or corrupted scan (low OCR contrast). Use manual entry below or upload a searchable PDF copy.',
      fields: [],
    });
  };

  const canEdit = state.activeRole !== 'Editor';

  const handleSaveTerms = () => {
    if (!selectedAgreement || !effectiveTerms) return;
    updateAgreementTerms(
      selectedAgreement.id,
      effectiveTerms,
      effectiveStatus,
      effectiveNotes
    );
    setDraftTerms(null);
  };

  const latestFailedRun =
    selectedAgreement?.extractionHistory?.[0]?.status === 'Failed'
      ? selectedAgreement.extractionHistory[0]
      : null;

  const fileHistory = selectedAgreement?.attachmentHistory || (selectedAgreement?.attachment ? [selectedAgreement.attachment] : []);
  const extractionHistory = selectedAgreement?.extractionHistory || [];
  const fieldAuditLog = selectedAgreement?.fieldAuditLog || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
            Agreements
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
            Track versioned contract PDFs, SHA-256 hashes, append-only AI extraction runs, and verified terms.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewAgreement}
          disabled={!canEdit}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] disabled:opacity-50 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 self-start sm:self-auto focus:outline-none focus:ring-2 focus:ring-[#EA580C]/40"
        >
          <Plus className="w-3.5 h-3.5" />
          New Agreement
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {['All', 'Pending Review', 'Signed', 'Draft', 'Expired', 'Superseded', 'Unverified'].map(
          (tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab
                  ? 'bg-[#FFF7ED] dark:bg-orange-950/40 text-[#C2410C] dark:text-[#FB923C] border-[#FED7AA] dark:border-orange-800/70'
                  : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border-[#E2E8F0] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              {tab === 'Unverified' ? 'Needs Verification' : tab}
            </button>
          )
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No agreements found"
          description="Create an agreement linked to an active brand deal to track contracts and licensing terms."
          actionLabel="New Agreement"
          onAction={onNewAgreement}
        />
      ) : (
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
          {/* Mobile (< 640px): Clean 2-line scannable agreement rows */}
          <ul className="sm:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
            {filtered.map((agr) => (
              <li key={agr.id}>
                <button
                  type="button"
                  onClick={() => openAgreement(agr)}
                  className="w-full text-left px-4 py-3.5 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50 transition-colors space-y-1.5 min-h-[64px]"
                >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {agr.brand}
                    </span>
                    <StatusLabel tone={getAgreementStatusTone(agr.status)}>
                      {agr.status}
                    </StatusLabel>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">{agr.title}</span>
                    <StatusLabel tone={getAgreementVerificationTone(agr.verificationStatus)}>
                      {agr.verificationStatus === 'Unverified Draft' ? 'Needs review' : agr.verificationStatus}
                    </StatusLabel>
                  </div>
                </button>
              </li>
            ))}
          </ul>

          {/* Desktop (>= 640px): Swiss Ledger table */}
          <div className="hidden sm:block overflow-x-auto max-h-[68vh]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-[#E2E8F0] dark:border-slate-800">
                <tr>
                  <th className="hidden lg:table-cell py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Ref</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Agreement / Brand</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Status</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Terms Check</th>
                  <th className="hidden md:table-cell py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Version / Hash</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-right whitespace-nowrap">Runs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filtered.map((agr) => (
                  <tr
                    key={agr.id}
                    onClick={() => openAgreement(agr)}
                    className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td className="hidden lg:table-cell py-3 px-4 font-mono text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap">
                      {agr.id.replace('agr-', 'AG-').toUpperCase()}
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100">{agr.brand}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">{agr.title}</p>
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel tone={getAgreementStatusTone(agr.status)}>
                        {agr.status}
                      </StatusLabel>
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel tone={getAgreementVerificationTone(agr.verificationStatus)}>
                        {agr.verificationStatus}
                      </StatusLabel>
                    </td>
                    <td className="hidden md:table-cell py-3 px-4 whitespace-nowrap">
                      {agr.attachment ? (
                        <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {agr.attachment.versionLabel || 'v1'}
                          </span>
                          <span className="text-slate-300 dark:text-slate-600">·</span>
                          <span>{agr.attachment.shortHash || 'sha256:pending'}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 dark:text-slate-500">No file</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {(agr.extractionHistory || []).length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Agreement Detail Drawer (max-w-xl with Sticky Footer) */}
      <Drawer
        open={!!selectedAgreement}
        onClose={() => {
          setDraftTerms(null);
          onSelectAgreement(null);
        }}
        title={selectedAgreement ? selectedAgreement.title : ''}
        subtitle={
          selectedAgreement
            ? `${selectedAgreement.id.replace('agr-', 'AG-').toUpperCase()} · Deal: ${selectedAgreement.brand}`
            : ''
        }
        widthClass="max-w-xl"
        headerExtra={
          selectedAgreement && (
            <div className="flex items-center gap-2 flex-wrap">
              <StatusLabel tone={getAgreementStatusTone(selectedAgreement.status)}>
                {selectedAgreement.status}
              </StatusLabel>
              <StatusLabel tone={getAgreementVerificationTone(selectedAgreement.verificationStatus)}>
                {selectedAgreement.verificationStatus}
              </StatusLabel>
              {selectedAgreement.attachment?.versionLabel && (
                <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded">
                  {selectedAgreement.attachment.versionLabel} · {selectedAgreement.attachment.shortHash}
                </span>
              )}
            </div>
          )
        }
        footer={
          selectedAgreement && (
            <>
              <button
                type="button"
                onClick={() => {
                  setDraftTerms(null);
                  onSelectAgreement(null);
                }}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!canEdit}
                onClick={handleSaveTerms}
                className="px-4 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] disabled:opacity-50 active:scale-[0.98] transition-all focus:outline-none focus:ring-2 focus:ring-[#EA580C]/40"
              >
                Save Terms
              </button>
            </>
          )
        }
      >
        {selectedAgreement && effectiveTerms && (
          <div className="space-y-6">
            {/* Legal Disclaimer */}
            <div className="p-3.5 bg-amber-50/80 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-800/80 rounded-lg flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-100">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                CREATOROS organizes contract records and extraction drafts only. AI output is not legal advice — always verify final clauses against your signed agreement.
              </p>
            </div>

            {/* File Versioning & SHA-256 Hashes */}
            <div className="p-4 bg-[#F4F6F9] dark:bg-slate-900/75 border border-[#E2E8F0] dark:border-slate-800 rounded-lg space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Document Versions & SHA-256 Hash
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Uploading a new copy marks prior versions as Superseded.
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-md hover:border-slate-300 dark:hover:border-slate-600 disabled:opacity-50 whitespace-nowrap transition-colors"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  {selectedAgreement.attachment ? 'Upload New Version' : 'Upload PDF'}
                </button>
              </div>

              {fileHistory.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No document uploaded yet.</p>
              ) : (
                <details className="group">
                  <summary className="cursor-pointer select-none flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-slate-700/80 text-xs">
                    <span className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {selectedAgreement.attachment?.name || fileHistory[fileHistory.length - 1]?.name}
                      </span>
                    </span>
                    <span className="text-[11px] font-medium text-[#C2410C] dark:text-[#FB923C] whitespace-nowrap shrink-0">
                      {fileHistory.length} version{fileHistory.length === 1 ? '' : 's'} · SHA-256
                    </span>
                  </summary>
                  <ul className="space-y-1.5 mt-2">
                    {[...fileHistory].reverse().map((file, idx) => (
                      <li
                        key={`${file.versionLabel}-${file.shortHash}-${idx}`}
                        className={`px-3 py-2 border rounded-xl flex items-center justify-between gap-2 text-xs ${
                          file.status === 'Superseded'
                            ? 'bg-slate-50 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800/80 text-slate-500 dark:text-slate-500'
                            : 'bg-white dark:bg-[#111827] border-[#E2E8F0] dark:border-slate-700/80 text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-semibold text-[11px] shrink-0">
                            {file.versionLabel || 'v1'}
                          </span>
                          <span
                            className={`font-mono text-[11px] truncate ${
                              file.status === 'Superseded' ? 'line-through' : ''
                            }`}
                          >
                            {file.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                            {file.shortHash}
                          </span>
                          <StatusLabel tone={file.status === 'Superseded' ? 'neutral' : 'success'}>
                            {file.status || 'Current'}
                          </StatusLabel>
                        </div>
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              <div className="pt-1 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={handleStartExtraction}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] disabled:opacity-50 active:scale-[0.98] transition-all focus:outline-none focus:ring-2 focus:ring-[#EA580C]/40"
                >
                  Run AI Extraction (Draft)
                </button>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={handleSimulateFailedScan}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-md hover:border-slate-300 dark:hover:border-slate-600 disabled:opacity-50 transition-colors"
                >
                  Simulate Unreadable PDF
                </button>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => {
                    const synced = syncAgreementToUsageRights(selectedAgreement.id);
                    if (synced) onOpenUsageRights();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-md hover:border-slate-300 dark:hover:border-slate-600 disabled:opacity-50 transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  Sync Licence
                </button>
              </div>
            </div>

            {/* Fallback Manual-Entry Banner when latest run failed */}
            {latestFailedRun && (
              <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-900 dark:text-rose-200">
                <div className="space-y-0.5">
                  <p className="font-semibold">
                    Fallback: {latestFailedRun.id} failed to parse PDF
                  </p>
                  <p className="text-rose-800 dark:text-rose-200/90 leading-relaxed">
                    {latestFailedRun.failureReason}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    manualTermsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 rounded-md hover:bg-rose-100 dark:hover:bg-rose-900/50 whitespace-nowrap shrink-0 self-start sm:self-auto transition-colors"
                >
                  Enter Manually
                </button>
              </div>
            )}

            {/* Versioned Extraction History (Append-Only) */}
            <div className="space-y-3 border-t border-[#E2E8F0] dark:border-slate-800 pt-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  Extraction History (Append-Only)
                </h3>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {extractionHistory.length} run{extractionHistory.length === 1 ? '' : 's'}
                </span>
              </div>

              {extractionHistory.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No extraction runs logged yet. Run a simulated AI extraction or enter terms manually below.
                </p>
              ) : (
                <ul className="space-y-2">
                  {extractionHistory.map((run) => (
                    <li
                      key={run.id}
                      className="p-3 border border-[#E2E8F0] dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900/60 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {run.id}
                          </span>
                          <StatusLabel tone={getRunTone(run.status)}>{run.status}</StatusLabel>
                          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                            {run.fileVersionLabel} · {run.fileHash}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {formatDate(run.timestamp)} {formatTimeShort(run.timestamp)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        {run.failureReason || run.summaryNote || `Draft extracted from ${run.sourceFileName} — awaiting field-level review.`}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-slate-400 dark:text-slate-500">
                          {run.reviewedBy
                            ? `Reviewed by ${run.reviewedBy} · ${formatDate(run.reviewedAt || run.timestamp)}`
                            : run.status === 'Failed'
                            ? 'Manual entry fallback active'
                            : 'Requires explicit human verification'}
                        </span>
                        {run.status !== 'Failed' && (
                          <button
                            type="button"
                            onClick={() => {
                              setInspectReadOnly(run.status !== 'Unverified Draft' || !canEdit);
                              setActiveRunId(run.id);
                            }}
                            className="text-[11px] font-medium text-[#C2410C] dark:text-[#FB923C] hover:underline whitespace-nowrap"
                          >
                            {run.status === 'Unverified Draft' && canEdit
                              ? 'Review & Verify'
                              : 'Inspect Run'}
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Authoritative Key Terms (Manual Entry) */}
            <div ref={manualTermsRef} className="space-y-4 border-t border-[#E2E8F0] dark:border-slate-800 pt-5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Authoritative Agreement Terms
                </h3>
                {selectedAgreement.verifiedBy && selectedAgreement.verifiedAt && (
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                    Verified by {selectedAgreement.verifiedBy} · {formatDate(selectedAgreement.verifiedAt)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <FieldLabel htmlFor="agr-comp">Compensation</FieldLabel>
                  <input
                    id="agr-comp"
                    type="text"
                    disabled={!canEdit}
                    value={effectiveTerms.compensation || ''}
                    placeholder="e.g., 6500"
                    onChange={(e) => {
                      setDraftTerms({ ...effectiveTerms, compensation: e.target.value });
                      if (!draftTerms) {
                        setDraftStatus(selectedAgreement.status);
                        setDraftNotes(selectedAgreement.notes);
                      }
                    }}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="agr-curr">Currency</FieldLabel>
                  <select
                    id="agr-curr"
                    disabled={!canEdit}
                    value={effectiveTerms.currency || 'USD'}
                    onChange={(e) => {
                      setDraftTerms({ ...effectiveTerms, currency: e.target.value });
                      if (!draftTerms) {
                        setDraftStatus(selectedAgreement.status);
                        setDraftNotes(selectedAgreement.notes);
                      }
                    }}
                    className={selectClass}
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="NGN">NGN</option>
                  </select>
                </div>
                <div>
                  <FieldLabel htmlFor="agr-status">Contract Status</FieldLabel>
                  <select
                    id="agr-status"
                    value={effectiveStatus}
                    disabled={!canEdit}
                    onChange={(e) => {
                      if (!draftTerms) setDraftTerms({ ...selectedAgreement.terms });
                      setDraftStatus(e.target.value as AgreementStatus);
                      if (!draftNotes) setDraftNotes(selectedAgreement.notes);
                    }}
                    className={selectClass}
                  >
                    <option value="Draft">Draft</option>
                    <option value="Pending Review">Pending Review</option>
                    <option value="Signed">Signed</option>
                    <option value="Superseded">Superseded</option>
                    <option value="Expired">Expired</option>
                  </select>
                </div>
                <div>
                  <FieldLabel htmlFor="agr-territory">Territory</FieldLabel>
                  <input
                    id="agr-territory"
                    type="text"
                    disabled={!canEdit}
                    value={effectiveTerms.territory}
                    onChange={(e) => {
                      setDraftTerms({ ...effectiveTerms, territory: e.target.value });
                      if (!draftTerms) {
                        setDraftStatus(selectedAgreement.status);
                        setDraftNotes(selectedAgreement.notes);
                      }
                    }}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="agr-payment">Payment Terms</FieldLabel>
                  <input
                    id="agr-payment"
                    type="text"
                    disabled={!canEdit}
                    value={effectiveTerms.paymentTerms}
                    onChange={(e) => {
                      setDraftTerms({ ...effectiveTerms, paymentTerms: e.target.value });
                      if (!draftTerms) {
                        setDraftStatus(selectedAgreement.status);
                        setDraftNotes(selectedAgreement.notes);
                      }
                    }}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="agr-revisions">Revision Limits</FieldLabel>
                  <input
                    id="agr-revisions"
                    type="text"
                    disabled={!canEdit}
                    value={effectiveTerms.revisionLimits}
                    onChange={(e) => {
                      setDraftTerms({ ...effectiveTerms, revisionLimits: e.target.value });
                      if (!draftTerms) {
                        setDraftStatus(selectedAgreement.status);
                        setDraftNotes(selectedAgreement.notes);
                      }
                    }}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="agr-excl">Exclusivity</FieldLabel>
                  <input
                    id="agr-excl"
                    type="text"
                    disabled={!canEdit}
                    value={effectiveTerms.exclusivity}
                    onChange={(e) => {
                      setDraftTerms({ ...effectiveTerms, exclusivity: e.target.value });
                      if (!draftTerms) {
                        setDraftStatus(selectedAgreement.status);
                        setDraftNotes(selectedAgreement.notes);
                      }
                    }}
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="agr-duration">Licensing Duration</FieldLabel>
                  <input
                    id="agr-duration"
                    type="text"
                    disabled={!canEdit}
                    value={effectiveTerms.licensingDuration}
                    onChange={(e) => {
                      setDraftTerms({ ...effectiveTerms, licensingDuration: e.target.value });
                      if (!draftTerms) {
                        setDraftStatus(selectedAgreement.status);
                        setDraftNotes(selectedAgreement.notes);
                      }
                    }}
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="agr-usage">Permitted Usage</FieldLabel>
                  <input
                    id="agr-usage"
                    type="text"
                    disabled={!canEdit}
                    value={effectiveTerms.permittedUsage}
                    onChange={(e) => {
                      setDraftTerms({ ...effectiveTerms, permittedUsage: e.target.value });
                      if (!draftTerms) {
                        setDraftStatus(selectedAgreement.status);
                        setDraftNotes(selectedAgreement.notes);
                      }
                    }}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="agr-notes">Internal Notes</FieldLabel>
                  <textarea
                    id="agr-notes"
                    rows={2}
                    disabled={!canEdit}
                    value={effectiveNotes}
                    onChange={(e) => {
                      if (!draftTerms) {
                        setDraftTerms({ ...selectedAgreement.terms });
                        setDraftStatus(selectedAgreement.status);
                      }
                      setDraftNotes(e.target.value);
                    }}
                    className={inputClass}
                  />
                </div>
              </div>
              {effectiveTerms.compensation && Number(effectiveTerms.compensation) > 0 && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  Formatted value:{' '}
                  {formatMoney(
                    Number(effectiveTerms.compensation),
                    (effectiveTerms.currency as 'USD' | 'EUR' | 'GBP' | 'NGN') || 'USD'
                  )}
                </p>
              )}
              {!canEdit && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Switch role to Owner or Manager to edit agreement terms.
                </p>
              )}
            </div>

            {/* Field-Level Verification Audit Log (Progressive Disclosure) */}
            <details className="border-t border-[#E2E8F0] dark:border-slate-800 pt-5 group">
              <summary className="cursor-pointer select-none flex items-center justify-between gap-2 py-1">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Field-Level Verification Audit Log
                </h3>
                <span className="font-mono text-[11px] text-[#C2410C] dark:text-[#FB923C] tabular-nums">
                  {fieldAuditLog.length} entr{fieldAuditLog.length === 1 ? 'y' : 'ies'}
                </span>
              </summary>
              <div className="mt-3">
                {fieldAuditLog.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No field-level review decisions logged yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden">
                    {fieldAuditLog.slice(0, 10).map((entry) => (
                      <li key={entry.id} className="px-3.5 py-2.5 bg-white dark:bg-slate-900/60 text-xs space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 mr-1.5">
                              {entry.runId}
                            </span>
                            {entry.fieldLabel}
                          </span>
                          <StatusLabel
                            tone={
                              entry.decision === 'Accepted'
                                ? 'success'
                                : entry.decision === 'Edited'
                                ? 'info'
                                : 'danger'
                            }
                          >
                            {entry.decision}
                          </StatusLabel>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                          {entry.decision === 'Edited' && entry.previousValue
                            ? `"${entry.previousValue}" → "${entry.reviewedValue}"`
                            : entry.reviewedValue}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {entry.actor} ({entry.role}) · {formatDate(entry.timestamp)} {formatTimeShort(entry.timestamp)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </details>

            {/* Linked Deliverables */}
            <div className="space-y-3 border-t border-[#E2E8F0] dark:border-slate-800 pt-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Linked Deliverables</h3>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {linkedDeliverables.length}
                </span>
              </div>
              {linkedDeliverables.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No deliverables linked yet (convert the confirmed deal to a campaign).
                </p>
              ) : (
                <div className="space-y-2">
                  {linkedDeliverables.map((del) => (
                    <button
                      key={del.id}
                      type="button"
                      onClick={() => {
                        onSelectAgreement(null);
                        onOpenDeliverable(del.id);
                      }}
                      className="w-full text-left px-3.5 py-2.5 border border-[#E2E8F0] dark:border-slate-800 rounded-md bg-white dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                          {del.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {del.platform} · Due {formatDate(del.deadline)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusLabel tone={getDeliverableStatusTone(del.status)}>
                          {del.status}
                        </StatusLabel>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Linked Usage Licences */}
            <div className="space-y-3 border-t border-[#E2E8F0] dark:border-slate-800 pt-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Linked Usage Licences</h3>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {linkedLicences.length}
                </span>
              </div>
              {linkedLicences.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No usage licences linked yet. Use Sync Licence above to register terms.
                </p>
              ) : (
                <div className="space-y-2">
                  {linkedLicences.map((lic) => {
                    const badge = getExpiryBadge(lic);
                    return (
                      <button
                        key={lic.id}
                        type="button"
                        onClick={() => {
                          onSelectAgreement(null);
                          onOpenUsageRight(lic.id);
                        }}
                        className="w-full text-left px-3.5 py-2.5 border border-[#E2E8F0] dark:border-slate-800 rounded-md bg-white dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                            {lic.assetTitle}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {lic.usageType} · {lic.renewalStatus} · Expires {formatDate(lic.expiryDate)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <StatusLabel tone={badge.tone}>{badge.label}</StatusLabel>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Per-Field AI Extraction Verification Modal */}
      <ExtractionVerificationModal
        open={!!activeRun && !!selectedAgreement}
        agreement={selectedAgreement}
        run={activeRun}
        actorName={currentUserName}
        actorRole={state.activeRole}
        readOnly={inspectReadOnly}
        onClose={() => setActiveRunId(null)}
        onConfirmRun={(runId, reviewedFields) => {
          if (!selectedAgreement) return;
          finalizeExtractionRun(selectedAgreement.id, runId, 'Confirmed', reviewedFields);
          setDraftTerms(null);
          setActiveRunId(null);
        }}
        onRejectRun={(runId, reviewedFields) => {
          if (!selectedAgreement) return;
          finalizeExtractionRun(selectedAgreement.id, runId, 'Rejected', reviewedFields);
          setActiveRunId(null);
        }}
      />
    </div>
  );
};
