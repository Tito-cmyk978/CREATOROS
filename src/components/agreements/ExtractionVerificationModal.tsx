import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, Edit3, XCircle } from 'lucide-react';
import {
  Agreement,
  ExtractedField,
  ExtractionRun,
  FieldConfidence,
  FieldDecision,
  UserRole,
} from '../../types';
import { formatDate, formatTimeShort } from '../../utils/format';
import { BadgeTone, Modal, StatusLabel } from '../ui/Primitives';

interface ExtractionVerificationModalProps {
  open: boolean;
  agreement: Agreement | null;
  run: ExtractionRun | null;
  actorName: string;
  actorRole: UserRole;
  readOnly?: boolean;
  onClose: () => void;
  onConfirmRun: (runId: string, fields: ExtractedField[]) => void;
  onRejectRun: (runId: string, fields: ExtractedField[]) => void;
}

interface DraftAuditRow {
  fieldKey: ExtractedField['key'];
  fieldLabel: string;
  decision: Exclude<FieldDecision, 'Pending'>;
  value: string;
  timestamp: string;
}

function getConfidenceTone(confidence: FieldConfidence): BadgeTone {
  if (confidence === 'High') return 'success';
  if (confidence === 'Medium') return 'warning';
  return 'danger';
}

function getDecisionTone(decision: FieldDecision): BadgeTone {
  if (decision === 'Accepted') return 'success';
  if (decision === 'Edited') return 'info';
  if (decision === 'Rejected') return 'danger';
  return 'neutral';
}

function getRunStatusTone(status: ExtractionRun['status']): BadgeTone {
  if (status === 'Confirmed') return 'success';
  if (status === 'Unverified Draft') return 'warning';
  if (status === 'Rejected' || status === 'Failed') return 'danger';
  return 'neutral';
}

export const ExtractionVerificationModal: React.FC<ExtractionVerificationModalProps> = ({
  open,
  agreement,
  run,
  actorName,
  actorRole,
  readOnly = false,
  onClose,
  onConfirmRun,
  onRejectRun,
}) => {
  const [fields, setFields] = useState<ExtractedField[]>([]);
  const [editingKey, setEditingKey] = useState<ExtractedField['key'] | null>(null);
  const [editValue, setEditValue] = useState('');
  const [verifyChecked, setVerifyChecked] = useState(false);
  const [sessionAudit, setSessionAudit] = useState<DraftAuditRow[]>([]);

  useEffect(() => {
    if (open && run) {
      setFields(run.fields.map((f) => ({ ...f })));
      setEditingKey(null);
      setEditValue('');
      setVerifyChecked(false);
      setSessionAudit([]);
    }
  }, [open, run]);

  if (!agreement || !run) return null;

  const isLocked = readOnly || run.status !== 'Unverified Draft';

  const recordFieldDecision = (
    key: ExtractedField['key'],
    decision: Exclude<FieldDecision, 'Pending'>,
    value?: string
  ) => {
    const now = new Date().toISOString();
    let label = '';
    let finalVal = '';
    setFields((prev) =>
      prev.map((f) => {
        if (f.key !== key) return f;
        label = f.label;
        finalVal = value !== undefined ? value : f.extractedValue;
        return {
          ...f,
          reviewedValue: decision === 'Rejected' ? f.reviewedValue : finalVal,
          decision,
        };
      })
    );
    setSessionAudit((prev) => [
      {
        fieldKey: key,
        fieldLabel: label || key,
        decision,
        value: decision === 'Rejected' ? 'Kept authoritative record' : finalVal,
        timestamp: now,
      },
      ...prev.filter((r) => r.fieldKey !== key),
    ]);
  };

  const handleAcceptHighConfidence = () => {
    const now = new Date().toISOString();
    const added: DraftAuditRow[] = [];
    setFields((prev) =>
      prev.map((f) => {
        if (f.confidence === 'High' && f.decision === 'Pending') {
          added.push({
            fieldKey: f.key,
            fieldLabel: f.label,
            decision: 'Accepted',
            value: f.extractedValue,
            timestamp: now,
          });
          return { ...f, reviewedValue: f.extractedValue, decision: 'Accepted' };
        }
        return f;
      })
    );
    if (added.length > 0) {
      setSessionAudit((prev) => [
        ...added,
        ...prev.filter((r) => !added.some((a) => a.fieldKey === r.fieldKey)),
      ]);
    }
  };

  const acceptedCount = fields.filter((f) => f.decision === 'Accepted').length;
  const editedCount = fields.filter((f) => f.decision === 'Edited').length;
  const rejectedCount = fields.filter((f) => f.decision === 'Rejected').length;
  const pendingCount = fields.filter((f) => f.decision === 'Pending').length;
  const promotableCount = acceptedCount + editedCount;

  const canConfirm =
    !isLocked && verifyChecked && pendingCount === 0 && promotableCount > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        isLocked
          ? `Extraction Run ${run.id} (${run.status})`
          : `Verify Extraction Run ${run.id}`
      }
      subtitle={`${run.sourceFileName} · ${run.fileVersionLabel} · ${run.fileHash}`}
      maxWidthClass="max-w-3xl"
      footer={
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {acceptedCount} accepted · {editedCount} edited · {rejectedCount} rejected
            {!isLocked && pendingCount > 0 ? ` · ${pendingCount} pending` : ''}
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors"
            >
              {isLocked ? 'Close' : 'Cancel'}
            </button>
            {!isLocked && (
              <>
                <button
                  type="button"
                  onClick={() => onRejectRun(run.id, fields)}
                  className="px-3.5 py-2 text-xs font-medium bg-white dark:bg-rose-950/30 border border-rose-300 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors"
                >
                  Reject Run
                </button>
                <button
                  type="button"
                  disabled={!canConfirm}
                  onClick={() => onConfirmRun(run.id, fields)}
                  className="px-4 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] disabled:opacity-40 active:scale-[0.98] transition-all whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-[#EA580C]/40"
                >
                  Confirm & Promote ({promotableCount})
                </button>
              </>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Prominent Amber Legal Warning Banner */}
        <div className="p-4 bg-amber-50 dark:bg-amber-950/45 border border-amber-300 dark:border-amber-800/80 rounded-lg flex items-start gap-3 text-xs text-amber-950 dark:text-amber-100">
          <div className="w-7 h-7 rounded-md bg-amber-100 dark:bg-amber-900/60 border border-amber-300 dark:border-amber-700/80 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300" />
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-amber-950 dark:text-amber-100">
              Unverified Draft — AI output is not legal advice
            </p>
            <p className="leading-relaxed text-amber-900 dark:text-amber-200/90">
              Simulated client-side extraction for prototype review. Only fields explicitly marked{' '}
              <strong>Accepted</strong> or <strong>Edited</strong> are promoted into the authoritative agreement record. Rejected fields remain unchanged.
            </p>
          </div>
        </div>

        {/* Run Metadata Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#F4F6F9] dark:bg-slate-900/80 border border-[#E2E8F0] dark:border-slate-800 rounded-lg text-[11px]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{run.id}</span>
            <StatusLabel tone={getRunStatusTone(run.status)}>{run.status}</StatusLabel>
            <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {formatDate(run.timestamp)} {formatTimeShort(run.timestamp)}
            </span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
            <span className="font-mono text-slate-600 dark:text-slate-300">
              {run.fileVersionLabel} ({run.fileHash})
            </span>
          </div>
          {!isLocked && (
            <button
              type="button"
              onClick={handleAcceptHighConfidence}
              className="text-[11px] font-medium text-[#C2410C] dark:text-[#FB923C] hover:text-[#9A3412] dark:hover:text-orange-300 underline underline-offset-2 whitespace-nowrap"
            >
              Accept high-confidence fields
            </button>
          )}
        </div>

        {/* Failed run fallback notice */}
        {run.status === 'Failed' && (
          <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 rounded-lg text-xs text-rose-900 dark:text-rose-200 space-y-1">
            <p className="font-semibold">PDF extraction failed — unreadable document</p>
            <p className="leading-relaxed text-rose-800 dark:text-rose-200/90">
              {run.failureReason || 'Unable to parse text layers from this document. Enter key commercial terms manually inside the agreement drawer.'}
            </p>
          </div>
        )}

        {/* Per-Field Verification Table / Cards */}
        {fields.length > 0 && (
          <div className="space-y-3">
            {fields.map((field) => {
              const isEditing = editingKey === field.key;
              const currentAuthoritative = String(agreement.terms[field.key] ?? '—');

              return (
                <div
                  key={field.key}
                  className={`border rounded-lg p-4 transition-colors ${
                    field.decision === 'Accepted'
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70'
                      : field.decision === 'Edited'
                      ? 'bg-sky-50/40 dark:bg-sky-950/25 border-sky-200 dark:border-sky-800/70'
                      : field.decision === 'Rejected'
                      ? 'bg-rose-50/30 dark:bg-rose-950/25 border-rose-200 dark:border-rose-800/70'
                      : 'bg-white dark:bg-[#111827] border-[#E2E8F0] dark:border-slate-800'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">{field.label}</span>
                        <StatusLabel tone={getConfidenceTone(field.confidence)}>
                          {field.confidence} · {field.confidenceScore}%
                        </StatusLabel>
                        <StatusLabel tone={getDecisionTone(field.decision)}>
                          {field.decision}
                        </StatusLabel>
                        <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded">
                          {field.pageRef}
                        </span>
                      </div>

                      {!isEditing ? (
                        <div className="space-y-1">
                          <p
                            className={`text-[13px] font-medium ${
                              field.key === 'compensation' || field.key === 'currency'
                                ? 'font-mono tabular-nums'
                                : ''
                            } ${
                              field.decision === 'Rejected'
                                ? 'text-slate-400 dark:text-slate-500 line-through'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {field.decision === 'Edited' ? field.reviewedValue : field.extractedValue}
                          </p>
                          {field.decision === 'Edited' && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Original extracted: <span className="line-through">{field.extractedValue}</span>
                            </p>
                          )}
                          {field.decision === 'Rejected' && (
                            <p className="text-[11px] text-rose-700 dark:text-rose-300">
                              Rejected — authoritative record kept: <strong>{currentAuthoritative || 'Empty'}</strong>
                            </p>
                          )}
                          {field.decision === 'Pending' &&
                            currentAuthoritative &&
                            currentAuthoritative !== '—' &&
                            currentAuthoritative !== field.extractedValue && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                Current record: <span className="font-mono text-slate-700 dark:text-slate-200">{currentAuthoritative}</span>
                              </p>
                            )}
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="flex-1 px-3 py-1.5 text-[13px] bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-400 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
                            autoFocus
                          />
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                recordFieldDecision(
                                  field.key,
                                  'Edited',
                                  editValue.trim() || field.extractedValue
                                );
                                setEditingKey(null);
                              }}
                              className="px-3 py-1.5 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] transition-colors"
                            >
                              Save Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingKey(null)}
                              className="px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Source Snippet */}
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1 border-t border-slate-200/70 dark:border-slate-800">
                        <span className="font-medium text-slate-600 dark:text-slate-300">Source snippet:</span>{' '}
                        <span className="italic">{field.sourceSnippet}</span>
                      </p>
                    </div>

                    {/* Per-Field Actions */}
                    {!isLocked && !isEditing && (
                      <div className="flex sm:flex-col items-stretch gap-1.5 shrink-0 sm:w-[96px]">
                        <button
                          type="button"
                          onClick={() => recordFieldDecision(field.key, 'Accepted', field.extractedValue)}
                          className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors ${
                            field.decision === 'Accepted'
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-300'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingKey(field.key);
                            setEditValue(
                              field.decision === 'Edited'
                                ? field.reviewedValue
                                : field.extractedValue
                            );
                          }}
                          className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors ${
                            field.decision === 'Edited'
                              ? 'bg-sky-700 text-white border-sky-700'
                              : 'bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-sky-400 dark:hover:border-sky-600 hover:text-sky-800 dark:hover:text-sky-300'
                          }`}
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => recordFieldDecision(field.key, 'Rejected')}
                          className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors ${
                            field.decision === 'Rejected'
                              ? 'bg-rose-700 text-white border-rose-700'
                              : 'bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-rose-400 dark:hover:border-rose-600 hover:text-rose-800 dark:hover:text-rose-300'
                          }`}
                        >
                          <XCircle className="w-3 h-3" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Session / Historical Field-Level Audit Log */}
        {(sessionAudit.length > 0 || (run.auditLog && run.auditLog.length > 0)) && (
          <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden bg-slate-50/60 dark:bg-slate-900/50">
            <div className="px-4 py-2.5 border-b border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Field-Level Verification Audit Log
              </h3>
              <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                {(sessionAudit.length || run.auditLog.length)} decision
                {(sessionAudit.length || run.auditLog.length) === 1 ? '' : 's'}
              </span>
            </div>
            <ul className="divide-y divide-slate-200/70 dark:divide-slate-800 max-h-40 overflow-y-auto">
              {sessionAudit.map((entry) => (
                <li
                  key={`${entry.fieldKey}-${entry.timestamp}`}
                  className="px-4 py-2 text-[11px] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-slate-900 dark:text-slate-100">{entry.fieldLabel}</span>{' '}
                    <span className="text-slate-500 dark:text-slate-400">→ {entry.decision}</span>{' '}
                    <span className="text-slate-600 dark:text-slate-300 truncate">({entry.value})</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                    {actorName} ({actorRole}) · {formatTimeShort(entry.timestamp)}
                  </span>
                </li>
              ))}
              {sessionAudit.length === 0 &&
                run.auditLog.map((entry) => (
                  <li
                    key={entry.id}
                    className="px-4 py-2 text-[11px] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-slate-900 dark:text-slate-100">{entry.fieldLabel}</span>{' '}
                      <span className="text-slate-500 dark:text-slate-400">→ {entry.decision}</span>{' '}
                      <span className="text-slate-600 dark:text-slate-300 truncate">({entry.reviewedValue})</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                      {entry.actor} ({entry.role}) · {formatDate(entry.timestamp)}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {/* Confirmation Gate */}
        {!isLocked && (
          <div className="space-y-2">
            {pendingCount > 0 && (
              <p className="text-[11px] text-amber-800 dark:text-amber-300">
                Review all remaining {pendingCount} pending field{pendingCount === 1 ? '' : 's'} (Accept, Edit, or Reject) before confirming.
              </p>
            )}
            {pendingCount === 0 && promotableCount === 0 && (
              <p className="text-[11px] text-rose-700 dark:text-rose-300">
                Every field is rejected. Use <strong>Reject Run</strong> to record this without modifying agreement terms.
              </p>
            )}
            <label className="flex items-start gap-2.5 p-3.5 border border-[#E2E8F0] dark:border-slate-800 rounded-lg bg-[#F4F6F9] dark:bg-slate-900/70 cursor-pointer">
              <input
                type="checkbox"
                checked={verifyChecked}
                onChange={(e) => setVerifyChecked(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 dark:border-slate-600 accent-[#EA580C] text-[#EA580C] focus:ring-[#EA580C]"
              />
              <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                I have compared every accepted or edited value against the original signed PDF and explicitly confirm promoting only those fields into the authoritative record. This simulated extraction is not legal advice.
              </span>
            </label>
          </div>
        )}
      </div>
    </Modal>
  );
};
