import React, { useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, Plus } from 'lucide-react';
import { DELIVERABLE_STATUSES, Deliverable, DeliverableStatus } from '../../types';
import { PLATFORMS, SOLO_USER, TEAM_MEMBERS } from '../../data/seed';
import { useStore } from '../../context/StoreContext';
import { addDaysISO, daysUntil, formatDate, formatMoney, formatRelativeTime } from '../../utils/format';
import {
  Drawer,
  EmptyState,
  FieldLabel,
  getDeliverableStatusTone,
  inputClass,
  Modal,
  selectClass,
  StatusLabel,
} from '../ui/Primitives';

interface CampaignsViewProps {
  searchQuery: string;
  selectedDeliverableId: string | null;
  focusedCampaignId: string | null;
  onSelectDeliverable: (id: string | null) => void;
  onClearFocusedCampaign: () => void;
  onCreateInvoiceForCampaign: (campaignId: string) => void;
}

export const CampaignsView: React.FC<CampaignsViewProps> = ({
  searchQuery,
  selectedDeliverableId,
  focusedCampaignId,
  onSelectDeliverable,
  onClearFocusedCampaign,
  onCreateInvoiceForCampaign,
}) => {
  const {
    state,
    createDeliverable,
    updateDeliverableDetails,
    transitionDeliverable,
    addDeliverableNote,
  } = useStore();

  const [statusFilter, setStatusFilter] = useState<DeliverableStatus | 'All'>('All');
  const [addModalCampaignId, setAddModalCampaignId] = useState<string | null>(null);
  const [newDelForm, setNewDelForm] = useState({
    title: '',
    platform: PLATFORMS[0],
    deadline: addDaysISO(10),
    brief: '',
    assignee: state.workspaceMode === 'team' ? 'Amara Bello' : SOLO_USER.name,
  });

  const [submissionInput, setSubmissionInput] = useState('');
  const [actionNote, setActionNote] = useState('');
  const [publishedUrlInput, setPublishedUrlInput] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  const selectedDeliverable: Deliverable | undefined = state.deliverables.find(
    (d) => d.id === selectedDeliverableId
  );

  const openDeliverable = (del: Deliverable) => {
    setSubmissionInput(del.submissionLink || '');
    setPublishedUrlInput(del.publishedUrl || '');
    setActionNote('');
    setReviewComment('');
    onSelectDeliverable(del.id);
  };

  const assignees = state.workspaceMode === 'team' ? TEAM_MEMBERS : [SOLO_USER];

  const campaigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.campaigns.filter((c) => {
      if (focusedCampaignId && c.id !== focusedCampaignId) return false;
      if (!q) return true;
      const cmpDeliverables = state.deliverables.filter((d) => d.campaignId === c.id);
      return (
        `${c.id} ${c.brand} ${c.title}`.toLowerCase().includes(q) ||
        cmpDeliverables.some((d) =>
          `${d.id} ${d.title} ${d.platform} ${d.assignee}`.toLowerCase().includes(q)
        )
      );
    });
  }, [state.campaigns, state.deliverables, searchQuery, focusedCampaignId]);

  const handleAddDeliverable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addModalCampaignId || !newDelForm.title.trim()) return;
    createDeliverable({
      campaignId: addModalCampaignId,
      title: newDelForm.title.trim(),
      platform: newDelForm.platform,
      deadline: newDelForm.deadline,
      brief: newDelForm.brief.trim() || 'Follow agreed brand talking points and disclosure guidelines.',
      assignee: newDelForm.assignee,
    });
    setAddModalCampaignId(null);
    setNewDelForm({
      title: '',
      platform: PLATFORMS[0],
      deadline: addDaysISO(10),
      brief: '',
      assignee: state.workspaceMode === 'team' ? 'Amara Bello' : SOLO_USER.name,
    });
  };

  const isEditor = state.activeRole === 'Editor';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
            Campaigns & Deliverables
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
            Enforced delivery workflow: Submitted, Approved, and Published are separate stage gates.
          </p>
        </div>
        {focusedCampaignId && (
          <button
            type="button"
            onClick={onClearFocusedCampaign}
            className="text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] px-3 py-1.5 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap self-start"
          >
            Show all campaigns
          </button>
        )}
      </div>

      {/* Deliverable Status Filter Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setStatusFilter('All')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[36px] sm:min-h-[32px] ${
            statusFilter === 'All'
              ? 'bg-[#FFF7ED] dark:bg-orange-950/40 text-[#C2410C] dark:text-[#FB923C] border-[#FED7AA] dark:border-orange-800/70'
              : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 border-[#E2E8F0] dark:border-[#1E293B] hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          All Statuses
        </button>
        {DELIVERABLE_STATUSES.map((st) => {
          const count = state.deliverables.filter((d) => d.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[36px] sm:min-h-[32px] ${
                statusFilter === st
                  ? 'bg-[#FFF7ED] dark:bg-orange-950/40 text-[#C2410C] dark:text-[#FB923C] border-[#FED7AA] dark:border-orange-800/70'
                  : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 border-[#E2E8F0] dark:border-[#1E293B] hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {st} <span className="font-mono opacity-75 ml-1 tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>

      {campaigns.length === 0 ? (
        <EmptyState
          title="No campaigns match this filter"
          description="Convert a Confirmed deal in the Deals CRM to spawn a new campaign and deliverables."
        />
      ) : (
        <div className="space-y-5">
          {campaigns.map((cmp) => {
            const allDels = state.deliverables.filter((d) => d.campaignId === cmp.id);
            const visibleDels = allDels.filter(
              (d) => statusFilter === 'All' || d.status === statusFilter
            );
            const publishedCount = allDels.filter(
              (d) => d.status === 'Published' || d.status === 'Completed'
            ).length;
            const approvedCount = allDels.filter((d) => d.status === 'Approved').length;

            return (
              <section
                key={cmp.id}
                className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden shadow-2xs"
              >
                <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 bg-[#F4F6F9] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] px-1.5 py-0.5 rounded">
                        {cmp.id.replace('cmp-', 'CP-').toUpperCase()}
                      </span>
                      <h2 className="text-[14px] font-semibold text-slate-900 dark:text-slate-100">{cmp.brand}</h2>
                      <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                      <span className="text-[13px] text-slate-700 dark:text-slate-300 truncate">{cmp.title}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
                      Budget{' '}
                      <span className="font-mono text-slate-800 dark:text-slate-200 font-medium">
                        {formatMoney(cmp.budget, cmp.currency)}
                      </span>{' '}
                      · Manager: {cmp.manager} · Target end {formatDate(cmp.targetEndDate)} ·{' '}
                      {publishedCount}/{allDels.length} published
                      {approvedCount > 0 && ` (${approvedCount} approved, awaiting publish)`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onCreateInvoiceForCampaign(cmp.id)}
                      disabled={isEditor}
                      className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-200 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap min-h-[38px] sm:min-h-[34px]"
                    >
                      Create Invoice
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddModalCampaignId(cmp.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] active:scale-[0.98] transition-all duration-150 whitespace-nowrap min-h-[38px] sm:min-h-[34px]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Deliverable
                    </button>
                  </div>
                </div>

                {visibleDels.length === 0 ? (
                  <div className="px-5 py-6 text-xs text-slate-500 dark:text-slate-400">
                    No deliverables in this campaign match the selected status filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto max-h-[52vh]">
                    <table className="w-full text-left border-collapse">
                      <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-[#0B1120]/95 backdrop-blur-xs border-b border-[#E2E8F0] dark:border-[#1E293B]">
                        <tr>
                          <th className="py-2.5 px-5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">ID</th>
                          <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Deliverable</th>
                          <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Platform</th>
                          <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Assignee</th>
                          <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Deadline</th>
                          <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Status</th>
                          <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-right">Rev.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                        {visibleDels.map((del) => {
                          const dLeft = daysUntil(del.deadline);
                          const isClosed = del.status === 'Published' || del.status === 'Completed';
                          return (
                            <tr
                              key={del.id}
                              onClick={() => openDeliverable(del)}
                              className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 cursor-pointer transition-colors duration-150"
                            >
                              <td className="py-3 px-5 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                {del.id.replace('del-', 'DLV-').toUpperCase()}
                              </td>
                              <td className="py-3 px-4">
                                <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100">{del.title}</p>
                                {del.submissionLink && (
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate max-w-xs mt-0.5">
                                    {del.submissionLink}
                                  </p>
                                )}
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                {del.platform}
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                {del.assignee}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span
                                  className={`font-mono text-xs tabular-nums ${
                                    !isClosed && dLeft <= 2
                                      ? 'text-rose-700 dark:text-rose-400 font-semibold'
                                      : 'text-slate-600 dark:text-slate-400'
                                  }`}
                                >
                                  {formatDate(del.deadline)}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <StatusLabel tone={getDeliverableStatusTone(del.status)}>
                                  {del.status}
                                </StatusLabel>
                              </td>
                              <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                {del.revisionHistory.length}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Deliverable Detail Drawer with Sticky Footer */}
      <Drawer
        open={!!selectedDeliverable}
        onClose={() => onSelectDeliverable(null)}
        title={selectedDeliverable ? selectedDeliverable.title : ''}
        subtitle={
          selectedDeliverable
            ? `${selectedDeliverable.platform} · Due ${formatDate(selectedDeliverable.deadline)}`
            : ''
        }
        widthClass="max-w-xl"
        headerExtra={
          selectedDeliverable && (
            <StatusLabel tone={getDeliverableStatusTone(selectedDeliverable.status)}>
              {selectedDeliverable.status}
            </StatusLabel>
          )
        }
        footer={
          selectedDeliverable && (
            <>
              <button
                type="button"
                onClick={() => onSelectDeliverable(null)}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Close
              </button>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Submitted ≠ Approved ≠ Published
              </span>
            </>
          )
        }
      >
        {selectedDeliverable && (
          <div className="space-y-6">
            {/* Explicit Stage Gate Panel */}
            <div className="p-4 bg-[#F4F6F9] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg space-y-3">
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                <span>Workflow Stage Gate</span>
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  {selectedDeliverable.id.replace('del-', 'DLV-').toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-[10px]">
                {['Draft / WIP', 'Submitted / Review', 'Approved', 'Published'].map((step, i) => {
                  const stageIdx =
                    selectedDeliverable.status === 'Not Started' ||
                    selectedDeliverable.status === 'In Progress' ||
                    selectedDeliverable.status === 'Changes Requested'
                      ? 0
                      : selectedDeliverable.status === 'Submitted' ||
                        selectedDeliverable.status === 'Under Review'
                      ? 1
                      : selectedDeliverable.status === 'Approved'
                      ? 2
                      : 3;
                  const active = i <= stageIdx;
                  return (
                    <div key={step} className="space-y-1">
                      <div
                        className={`h-1.5 rounded-sm ${
                          active ? 'bg-[#EA580C] dark:bg-[#F97316]' : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      />
                      <span
                        className={`block truncate ${
                          active ? 'text-slate-900 dark:text-slate-100 font-medium' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {step}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2.5 pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                {(selectedDeliverable.status === 'Not Started' ||
                  selectedDeliverable.status === 'In Progress' ||
                  selectedDeliverable.status === 'Changes Requested') && (
                  <>
                    <div>
                      <FieldLabel htmlFor="del-sub-link">Submission Link (required to submit)</FieldLabel>
                      <input
                        id="del-sub-link"
                        type="url"
                        value={submissionInput || selectedDeliverable.submissionLink}
                        onChange={(e) => setSubmissionInput(e.target.value)}
                        placeholder="https://frame.io/... or Drive link"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="del-action-note">Submission Note</FieldLabel>
                      <input
                        id="del-action-note"
                        type="text"
                        value={actionNote}
                        onChange={(e) => setActionNote(e.target.value)}
                        placeholder="Brief summary of cut or addressed changes"
                        className={inputClass}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedDeliverable.status === 'Not Started' && (
                        <button
                          type="button"
                          onClick={() => transitionDeliverable(selectedDeliverable.id, 'In Progress')}
                          className="px-3.5 py-2 text-xs font-medium bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-md hover:border-slate-300 dark:hover:border-slate-600"
                        >
                          Start Work (In Progress)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const res = transitionDeliverable(selectedDeliverable.id, 'Submitted', {
                            link: submissionInput || selectedDeliverable.submissionLink,
                            message: actionNote,
                          });
                          if (res.ok) setActionNote('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] active:scale-[0.98] transition-all duration-150"
                      >
                        Submit for Review
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}

                {selectedDeliverable.status === 'Submitted' && (
                  <div className="space-y-2.5">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      This asset is <strong>Submitted</strong> — it is not yet approved or published.
                    </p>
                    <button
                      type="button"
                      onClick={() => transitionDeliverable(selectedDeliverable.id, 'Under Review')}
                      className="px-3.5 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] active:scale-[0.98] transition-all duration-150"
                    >
                      Move to Under Review
                    </button>
                  </div>
                )}

                {selectedDeliverable.status === 'Under Review' && (
                  <div className="space-y-2.5">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Asset is <strong>Under Review</strong>. Approve to unlock publishing, or request revisions with feedback.
                    </p>
                    <div>
                      <FieldLabel htmlFor="del-review-note">Review Feedback / Approval Note</FieldLabel>
                      <input
                        id="del-review-note"
                        type="text"
                        value={actionNote}
                        onChange={(e) => setActionNote(e.target.value)}
                        placeholder="Describe requested changes or approval confirmation"
                        className={inputClass}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isEditor}
                        onClick={() => {
                          const res = transitionDeliverable(selectedDeliverable.id, 'Approved', {
                            message: actionNote,
                          });
                          if (res.ok) setActionNote('');
                        }}
                        className="px-3.5 py-2 text-xs font-medium bg-emerald-700 text-white rounded-md hover:bg-emerald-800 disabled:opacity-50 active:scale-[0.98] transition-all duration-150"
                      >
                        Approve Asset
                      </button>
                      <button
                        type="button"
                        disabled={isEditor}
                        onClick={() => {
                          const res = transitionDeliverable(
                            selectedDeliverable.id,
                            'Changes Requested',
                            { message: actionNote || 'Revisions requested during brand review.' }
                          );
                          if (res.ok) setActionNote('');
                        }}
                        className="px-3.5 py-2 text-xs font-medium bg-white dark:bg-[#111827] border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50"
                      >
                        Request Changes
                      </button>
                    </div>
                    {isEditor && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Editors cannot approve deliverables. Switch role to Owner or Manager.
                      </p>
                    )}
                  </div>
                )}

                {selectedDeliverable.status === 'Approved' && (
                  <div className="space-y-2.5">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      This asset is <strong>Approved</strong> — still awaiting live publication.
                    </p>
                    <div>
                      <FieldLabel htmlFor="del-pub-url">Live Published URL (optional)</FieldLabel>
                      <input
                        id="del-pub-url"
                        type="url"
                        value={publishedUrlInput || selectedDeliverable.publishedUrl || ''}
                        onChange={(e) => setPublishedUrlInput(e.target.value)}
                        placeholder="https://youtube.com/watch?v=..."
                        className={inputClass}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        transitionDeliverable(selectedDeliverable.id, 'Published', {
                          link: publishedUrlInput,
                          message: actionNote || 'Asset published live.',
                        })
                      }
                      className="px-3.5 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] active:scale-[0.98] transition-all duration-150"
                    >
                      Mark as Published
                    </button>
                  </div>
                )}

                {selectedDeliverable.status === 'Published' && (
                  <div className="space-y-2.5">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Asset is live. Mark Completed once final wrap-up and reporting are finished.
                    </p>
                    <button
                      type="button"
                      onClick={() => transitionDeliverable(selectedDeliverable.id, 'Completed')}
                      className="px-3.5 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] active:scale-[0.98] transition-all duration-150"
                    >
                      Mark Completed
                    </button>
                  </div>
                )}

                {selectedDeliverable.status === 'Completed' && (
                  <p className="text-xs text-emerald-800 dark:text-emerald-400 font-medium">
                    Deliverable completed and archived.
                  </p>
                )}
              </div>
            </div>

            {/* Brief & Assignment */}
            <div className="space-y-3 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-5">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Brief & Assignment</h3>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{selectedDeliverable.brief}</p>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <FieldLabel htmlFor="del-assignee">Assignee</FieldLabel>
                  <select
                    id="del-assignee"
                    value={selectedDeliverable.assignee}
                    onChange={(e) =>
                      updateDeliverableDetails(selectedDeliverable.id, {
                        assignee: e.target.value,
                      })
                    }
                    className={selectClass}
                  >
                    {assignees.map((m) => (
                      <option key={m.name} value={m.name}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <FieldLabel htmlFor="del-deadline">Deadline</FieldLabel>
                  <input
                    id="del-deadline"
                    type="date"
                    value={selectedDeliverable.deadline}
                    onChange={(e) =>
                      updateDeliverableDetails(selectedDeliverable.id, {
                        deadline: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              {(selectedDeliverable.submissionLink || selectedDeliverable.publishedUrl) && (
                <div className="space-y-1.5 pt-2">
                  {selectedDeliverable.submissionLink && (
                    <a
                      href={selectedDeliverable.submissionLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-sky-700 dark:text-sky-400 hover:underline break-all"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      Review link: {selectedDeliverable.submissionLink}
                    </a>
                  )}
                  {selectedDeliverable.publishedUrl && (
                    <a
                      href={selectedDeliverable.publishedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-700 dark:text-emerald-400 hover:underline break-all block"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      Live URL: {selectedDeliverable.publishedUrl}
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Revision History */}
            <div className="space-y-3 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-5">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Revision History</h3>
              {selectedDeliverable.revisionHistory.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No submissions or revision notes yet.</p>
              ) : (
                <ul className="space-y-2.5">
                  {selectedDeliverable.revisionHistory.map((rev) => (
                    <li
                      key={rev.id}
                      className="p-3 border border-[#E2E8F0] dark:border-[#1E293B] rounded-md bg-white dark:bg-[#0B1120] space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                          {rev.type} · {rev.author} ({rev.role})
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {formatRelativeTime(rev.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{rev.message}</p>
                      {rev.link && (
                        <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 break-all">{rev.link}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <form
                className="flex gap-2 pt-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!reviewComment.trim()) return;
                  addDeliverableNote(selectedDeliverable.id, reviewComment);
                  setReviewComment('');
                }}
              >
                <input
                  type="text"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Add an internal note to revision history..."
                  className={inputClass}
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 text-xs font-medium bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-md hover:border-slate-300 dark:hover:border-slate-600 whitespace-nowrap"
                >
                  Add Note
                </button>
              </form>
            </div>
          </div>
        )}
      </Drawer>

      {/* Add Deliverable Modal */}
      <Modal
        open={!!addModalCampaignId}
        onClose={() => setAddModalCampaignId(null)}
        title="Add Deliverable"
        subtitle="Creates a deliverable starting in Not Started status."
      >
        <form onSubmit={handleAddDeliverable} className="space-y-4">
          <div>
            <FieldLabel htmlFor="nd-title">Title</FieldLabel>
            <input
              id="nd-title"
              required
              type="text"
              value={newDelForm.title}
              onChange={(e) => setNewDelForm({ ...newDelForm, title: e.target.value })}
              placeholder="e.g., YouTube Short Cutdown #2"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="nd-platform">Platform</FieldLabel>
              <select
                id="nd-platform"
                value={newDelForm.platform}
                onChange={(e) => setNewDelForm({ ...newDelForm, platform: e.target.value })}
                className={selectClass}
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="nd-deadline">Deadline</FieldLabel>
              <input
                id="nd-deadline"
                required
                type="date"
                value={newDelForm.deadline}
                onChange={(e) => setNewDelForm({ ...newDelForm, deadline: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="nd-assignee">Assignee</FieldLabel>
            <select
              id="nd-assignee"
              value={newDelForm.assignee}
              onChange={(e) => setNewDelForm({ ...newDelForm, assignee: e.target.value })}
              className={selectClass}
            >
              {assignees.map((m) => (
                <option key={m.name} value={m.name}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="nd-brief">Brief</FieldLabel>
            <textarea
              id="nd-brief"
              rows={3}
              value={newDelForm.brief}
              onChange={(e) => setNewDelForm({ ...newDelForm, brief: e.target.value })}
              placeholder="Key talking points, framing, and required disclosures"
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
            <button
              type="button"
              onClick={() => setAddModalCampaignId(null)}
              className="px-4 py-2 text-xs font-medium bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] active:scale-[0.98] transition-all duration-150"
            >
              Create Deliverable
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
