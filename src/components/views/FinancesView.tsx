import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { INVOICE_STATUSES, Invoice, InvoiceStatus } from '../../types';
import { useStore } from '../../context/StoreContext';
import {
  formatDate,
  formatMoney,
  getInvoiceBalance,
  getInvoicePaidTotal,
  getTodayISO,
  toUSD,
} from '../../utils/format';
import {
  Drawer,
  EmptyState,
  FieldLabel,
  getInvoiceStatusTone,
  inputClass,
  selectClass,
  StatusLabel,
} from '../ui/Primitives';

interface FinancesViewProps {
  searchQuery: string;
  selectedInvoiceId: string | null;
  onSelectInvoice: (id: string | null) => void;
  onNewInvoice: () => void;
  onLogExpense: () => void;
}

export const FinancesView: React.FC<FinancesViewProps> = ({
  searchQuery,
  selectedInvoiceId,
  onSelectInvoice,
  onNewInvoice,
  onLogExpense,
}) => {
  const { state, updateInvoiceStatus, recordPayment } = useStore();
  const [subTab, setSubTab] = useState<'invoices' | 'expenses'>('invoices');
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | 'All'>('All');

  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(getTodayISO());
  const [payMethod, setPayMethod] = useState('Wire / ACH Transfer');
  const [payRef, setPayRef] = useState('');
  const [payNote, setPayNote] = useState('');

  const selectedInvoice: Invoice | undefined = state.invoices.find(
    (i) => i.id === selectedInvoiceId
  );

  const openInvoice = (inv: Invoice) => {
    const balance = getInvoiceBalance(inv);
    setPayAmount(balance > 0 ? String(balance) : '');
    setPayDate(getTodayISO());
    setPayRef('');
    setPayNote('');
    onSelectInvoice(inv.id);
  };

  const totals = useMemo(() => {
    let invoicedUSD = 0;
    let collectedUSD = 0;
    let overdueUSD = 0;
    let outstandingUSD = 0;

    state.invoices.forEach((inv) => {
      if (inv.status === 'Cancelled') return;
      invoicedUSD += toUSD(inv.amount, inv.currency);
      const paid = getInvoicePaidTotal(inv);
      const balance = getInvoiceBalance(inv);
      collectedUSD += toUSD(paid, inv.currency);
      if (inv.status !== 'Draft' && inv.status !== 'Paid') {
        outstandingUSD += toUSD(balance, inv.currency);
      }
      if (inv.status === 'Overdue') {
        overdueUSD += toUSD(balance, inv.currency);
      }
    });

    const expensesUSD = state.expenses.reduce(
      (sum, e) => sum + toUSD(e.amount, e.currency),
      0
    );

    return {
      invoicedUSD,
      collectedUSD,
      outstandingUSD,
      overdueUSD,
      expensesUSD,
      netUSD: collectedUSD - expensesUSD,
    };
  }, [state.invoices, state.expenses]);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.invoices.filter((i) => {
      if (statusFilter !== 'All' && i.status !== statusFilter) return false;
      if (!q) return true;
      return `${i.number} ${i.brand} ${i.title} ${i.currency} ${i.status}`
        .toLowerCase()
        .includes(q);
    });
  }, [state.invoices, searchQuery, statusFilter]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.expenses.filter((e) => {
      if (!q) return true;
      return `${e.id} ${e.description} ${e.vendor} ${e.category} ${e.currency}`
        .toLowerCase()
        .includes(q);
    });
  }, [state.expenses, searchQuery]);

  const canEdit = state.activeRole !== 'Editor';

  const submitPayment = () => {
    if (!selectedInvoice) return;
    const numeric = Number(payAmount);
    if (!numeric || numeric <= 0) return;
    recordPayment(selectedInvoice.id, {
      amount: numeric,
      date: payDate,
      method: payMethod,
      reference: payRef.trim() || `REC-${Date.now().toString().slice(-5)}`,
      note: payNote.trim() || undefined,
    });
    const nextBalance = Math.max(0, getInvoiceBalance(selectedInvoice) - numeric);
    setPayAmount(nextBalance > 0 ? String(nextBalance) : '');
    setPayRef('');
    setPayNote('');
  };

  const canRecordMore =
    !!selectedInvoice &&
    selectedInvoice.status !== 'Paid' &&
    selectedInvoice.status !== 'Cancelled';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
            Finances (Record & Track Only)
          </h1>
          <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
            Track multi-currency invoices, partial/full payments, and expenses. No live payment processing is performed.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!canEdit}
            onClick={onLogExpense}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] hover:border-slate-300 dark:hover:border-slate-600 text-slate-800 dark:text-slate-200 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap min-h-[40px] sm:min-h-[36px]"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Expense
          </button>
          <button
            type="button"
            disabled={!canEdit}
            onClick={onNewInvoice}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] disabled:opacity-50 active:scale-[0.98] transition-all duration-150 whitespace-nowrap min-h-[40px] sm:min-h-[36px]"
          >
            <Plus className="w-3.5 h-3.5" />
            New Invoice
          </button>
        </div>
      </div>

      {/* Totals Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg px-4 py-3.5 shadow-2xs">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Collected</p>
          <p className="mt-1.5 font-mono text-lg font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {formatMoney(Math.round(totals.collectedUSD), 'USD')}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg px-4 py-3.5 shadow-2xs">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Outstanding</p>
          <p className="mt-1.5 font-mono text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatMoney(Math.round(totals.outstandingUSD), 'USD')}
          </p>
        </div>
        <div
          className={`bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg px-4 py-3.5 shadow-2xs ${
            totals.overdueUSD > 0 ? 'border-l-[3px] border-l-rose-600 dark:border-l-rose-500' : ''
          }`}
        >
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Overdue</p>
          <p
            className={`mt-1.5 font-mono text-lg font-semibold tabular-nums ${
              totals.overdueUSD > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {formatMoney(Math.round(totals.overdueUSD), 'USD')}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg px-4 py-3.5 shadow-2xs">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Expenses</p>
          <p className="mt-1.5 font-mono text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatMoney(Math.round(totals.expensesUSD), 'USD')}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg px-4 py-3.5 shadow-2xs col-span-2 lg:col-span-1">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Net Cash (Collected − Exp)</p>
          <p className="mt-1.5 font-mono text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatMoney(Math.round(totals.netUSD), 'USD')}
          </p>
        </div>
      </section>
      <details className="-mt-3 text-[11px] text-slate-500 dark:text-slate-400">
        <summary className="cursor-pointer select-none hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1 font-medium py-0.5">
          FX conversion assumptions (USD equivalent)
        </summary>
        <p className="mt-1.5 pl-3 border-l border-slate-200 dark:border-slate-700 leading-relaxed">
          Summary cards use static indicative prototype rates: EUR 1.09 · GBP 1.27 · NGN 0.00063. Individual invoices preserve their original contracted currency. No live payment processing is performed.
        </p>
      </details>

      {/* Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-md self-start shadow-2xs">
          <button
            type="button"
            onClick={() => setSubTab('invoices')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors duration-150 min-h-[34px] ${
              subTab === 'invoices'
                ? 'bg-[#EA580C] text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Invoices <span className="font-mono opacity-80 ml-1 tabular-nums">{state.invoices.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('expenses')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors duration-150 min-h-[34px] ${
              subTab === 'expenses'
                ? 'bg-[#EA580C] text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Expenses <span className="font-mono opacity-80 ml-1 tabular-nums">{state.expenses.length}</span>
          </button>
        </div>

        {subTab === 'invoices' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['All', ...INVOICE_STATUSES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[34px] sm:min-h-[30px] ${
                  statusFilter === st
                    ? 'bg-[#FFF7ED] dark:bg-orange-950/40 text-[#C2410C] dark:text-[#FB923C] border-[#FED7AA] dark:border-orange-800/70'
                    : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 border-[#E2E8F0] dark:border-[#1E293B] hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        )}
      </div>

      {subTab === 'invoices' ? (
        filteredInvoices.length === 0 ? (
          <EmptyState
            title="No invoices match your filter"
            description="Create a numbered invoice linked to a deal or campaign to track receivables."
            actionLabel="New Invoice"
            onAction={onNewInvoice}
          />
        ) : (
          <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl overflow-hidden shadow-2xs">
            {/* Mobile (< 640px): Clean 2-line scannable invoice rows (raw ID & FX breakdown 1 tap inside sheet) */}
            <ul className="sm:hidden divide-y divide-slate-100 dark:divide-[#1E293B]">
              {filteredInvoices.map((inv) => {
                const balance = getInvoiceBalance(inv);
                return (
                  <li key={inv.id}>
                    <button
                      type="button"
                      onClick={() => openInvoice(inv)}
                      className="w-full text-left px-4 py-3.5 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors space-y-1.5 min-h-[64px]"
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <StatusLabel tone={getInvoiceStatusTone(inv.status)}>
                            {inv.status}
                          </StatusLabel>
                          <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {inv.brand}
                          </span>
                        </div>
                        <span
                          className={`font-mono text-[13px] font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                            inv.status === 'Overdue'
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {formatMoney(balance, inv.currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="truncate">{inv.title}</span>
                        <span className="font-mono text-[11px] tabular-nums whitespace-nowrap shrink-0">
                          Due {formatDate(inv.dueDate)}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* Desktop (>= 640px): Swiss Ledger table */}
            <div className="hidden sm:block overflow-x-auto max-h-[64vh]">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-[#0B1120]/95 backdrop-blur-xs border-b border-[#E2E8F0] dark:border-[#1E293B]">
                  <tr>
                    <th className="hidden md:table-cell py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Invoice #</th>
                    <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Brand / Description</th>
                    <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Status</th>
                    <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Due Date</th>
                    <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-right whitespace-nowrap">Amount</th>
                    <th className="hidden lg:table-cell py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-right whitespace-nowrap">Paid</th>
                    <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-right whitespace-nowrap">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                  {filteredInvoices.map((inv) => {
                    const paid = getInvoicePaidTotal(inv);
                    const balance = getInvoiceBalance(inv);
                    return (
                      <tr
                        key={inv.id}
                        onClick={() => openInvoice(inv)}
                        className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 cursor-pointer transition-colors duration-150"
                      >
                        <td className="hidden md:table-cell py-3 px-4 font-mono text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {inv.number}
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100">{inv.brand}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">{inv.title}</p>
                        </td>
                        <td className="py-3 px-4">
                          <StatusLabel tone={getInvoiceStatusTone(inv.status)}>
                            {inv.status}
                          </StatusLabel>
                        </td>
                        <td
                          className={`py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap ${
                            inv.status === 'Overdue' ? 'text-rose-700 dark:text-rose-400 font-medium' : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {formatDate(inv.dueDate)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                          {formatMoney(inv.amount, inv.currency)}
                        </td>
                        <td className="hidden lg:table-cell py-3 px-4 text-right font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                          {formatMoney(paid, inv.currency)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                          {formatMoney(balance, inv.currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : filteredExpenses.length === 0 ? (
        <EmptyState
          title="No expenses logged"
          description="Log contractor, software, production, or travel expenses to track net creator income."
          actionLabel="Log Expense"
          onAction={onLogExpense}
        />
      ) : (
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden shadow-2xs">
          <div className="overflow-x-auto max-h-[64vh]">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-[#0B1120]/95 backdrop-blur-xs border-b border-[#E2E8F0] dark:border-[#1E293B]">
                <tr>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Ref</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Description</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Category</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Vendor</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Date</th>
                  <th className="py-2.5 px-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-right whitespace-nowrap">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E293B]">
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors duration-150">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {exp.id.replace('exp-', 'EX-').toUpperCase()}
                    </td>
                    <td className="py-3 px-4 text-[13px] font-medium text-slate-900 dark:text-slate-100">
                      {exp.description}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">{exp.category}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">{exp.vendor}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDate(exp.date)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-medium text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                      {formatMoney(exp.amount, exp.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invoice Detail & Record Payment Drawer with Sticky Footer */}
      <Drawer
        open={!!selectedInvoice}
        onClose={() => onSelectInvoice(null)}
        title={selectedInvoice ? `${selectedInvoice.number} — ${selectedInvoice.brand}` : ''}
        subtitle={selectedInvoice ? selectedInvoice.title : ''}
        widthClass="max-w-xl"
        headerExtra={
          selectedInvoice && (
            <div className="flex items-center gap-2">
              <StatusLabel tone={getInvoiceStatusTone(selectedInvoice.status)}>
                {selectedInvoice.status}
              </StatusLabel>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {selectedInvoice.currency}
              </span>
            </div>
          )
        }
        footer={
          selectedInvoice && (
            <>
              <button
                type="button"
                onClick={() => onSelectInvoice(null)}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Close
              </button>
              {canRecordMore && (
                <button
                  type="button"
                  disabled={!canEdit || !Number(payAmount) || Number(payAmount) <= 0}
                  onClick={submitPayment}
                  className="px-4 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] disabled:opacity-45 active:scale-[0.98] transition-all duration-150"
                >
                  Save Payment Record
                </button>
              )}
            </>
          )
        }
      >
        {selectedInvoice && (
          <div className="space-y-6">
            {/* Balance summary */}
            <div className="grid grid-cols-3 border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg divide-x divide-[#E2E8F0] dark:divide-[#1E293B] bg-[#F4F6F9] dark:bg-[#0B1120]">
              <div className="p-3.5">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Total</p>
                <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {formatMoney(selectedInvoice.amount, selectedInvoice.currency)}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Paid</p>
                <p className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
                  {formatMoney(getInvoicePaidTotal(selectedInvoice), selectedInvoice.currency)}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Remaining</p>
                <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {formatMoney(getInvoiceBalance(selectedInvoice), selectedInvoice.currency)}
                </p>
              </div>
            </div>

            {/* Status control */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <FieldLabel htmlFor="inv-status-select">Invoice Status</FieldLabel>
                <select
                  id="inv-status-select"
                  value={selectedInvoice.status}
                  disabled={!canEdit}
                  onChange={(e) =>
                    updateInvoiceStatus(selectedInvoice.id, e.target.value as InvoiceStatus)
                  }
                  className={selectClass}
                >
                  {INVOICE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Issue / Due Date</p>
                <p className="font-mono text-xs text-slate-600 dark:text-slate-400 py-2 tabular-nums">
                  {formatDate(selectedInvoice.issueDate)} → {formatDate(selectedInvoice.dueDate)}
                </p>
              </div>
            </div>

            {/* Record Payment Form */}
            {canRecordMore && (
              <div className="p-4 border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg space-y-3 bg-white dark:bg-[#0B1120]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Record Payment (Manual Entry)
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Logs a partial or full payment and recalculates Overview totals immediately.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setPayAmount(String(getInvoiceBalance(selectedInvoice)))}
                    className="text-[11px] font-medium text-[#C2410C] dark:text-[#FB923C] hover:underline underline-offset-2 whitespace-nowrap disabled:opacity-50"
                  >
                    Fill balance
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="pay-amount">
                      Amount ({selectedInvoice.currency})
                    </FieldLabel>
                    <input
                      id="pay-amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      disabled={!canEdit}
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      placeholder={String(getInvoiceBalance(selectedInvoice))}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="pay-date">Date Received</FieldLabel>
                    <input
                      id="pay-date"
                      type="date"
                      disabled={!canEdit}
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="pay-method">Method</FieldLabel>
                    <select
                      id="pay-method"
                      disabled={!canEdit}
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value)}
                      className={selectClass}
                    >
                      <option>Wire / ACH Transfer</option>
                      <option>Wise Transfer</option>
                      <option>Paystack Settlement</option>
                      <option>Stripe / Direct Invoice</option>
                      <option>Other Bank Transfer</option>
                    </select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="pay-ref">Reference</FieldLabel>
                    <input
                      id="pay-ref"
                      type="text"
                      disabled={!canEdit}
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      placeholder="e.g., WIRE-2026-901"
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <FieldLabel htmlFor="pay-note">Note (optional)</FieldLabel>
                  <input
                    id="pay-note"
                    type="text"
                    disabled={!canEdit}
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder="e.g., 50% deposit or final balance"
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            {/* Payment History */}
            <div className="space-y-3 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-5">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Recorded Payments</h3>
              {selectedInvoice.payments.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No payments recorded yet for this invoice.</p>
              ) : (
                <ul className="space-y-2">
                  {selectedInvoice.payments.map((p) => (
                    <li
                      key={p.id}
                      className="p-3 border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0B1120] rounded-md flex items-start justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {p.method} · <span className="font-mono text-slate-600 dark:text-slate-400">{p.reference}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {formatDate(p.date)} · Logged by {p.recordedBy}
                          {p.note ? ` · ${p.note}` : ''}
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                        +{formatMoney(p.amount, selectedInvoice.currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {selectedInvoice.notes && (
              <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] pt-4">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">Notes</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{selectedInvoice.notes}</p>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
};
