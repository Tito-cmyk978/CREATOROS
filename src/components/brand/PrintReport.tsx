import React from 'react';
import { useStore } from '../../context/StoreContext';
import {
  formatDate,
  formatMoney,
  getInvoiceBalance,
  getInvoicePaidTotal,
  toUSD,
} from '../../utils/format';
import { CreatorSaurusMark } from './CreatorSaurusMark';

// Clean monochrome print-only report view triggered by Export Report PDF (window.print).
export const PrintReport: React.FC = () => {
  const { state, currentUserName } = useStore();

  const activeDeals = state.deals.filter(
    (d) => d.stage !== 'Completed' && d.stage !== 'Closed'
  ).length;
  const expectedRevenueUSD = state.deals
    .filter((d) =>
      ['Confirmed', 'In Progress', 'Agreement Pending', 'Negotiating'].includes(d.stage)
    )
    .reduce((sum, d) => sum + toUSD(d.proposedFee, d.currency), 0);
  const collectedUSD = state.invoices.reduce(
    (sum, i) => sum + toUSD(getInvoicePaidTotal(i), i.currency),
    0
  );
  const overdueUSD = state.invoices
    .filter((i) => i.status === 'Overdue')
    .reduce((sum, i) => sum + toUSD(getInvoiceBalance(i), i.currency), 0);

  return (
    <div className="print-only-report font-sans text-slate-900">
      <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4 mb-6">
        <div className="flex items-center gap-3">
          <CreatorSaurusMark size={28} variant="mono" decorative />
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight">CREATOROS Report</h1>
            <p className="text-xs text-slate-600">
              {state.workspaceMode === 'solo' ? 'Solo Creator' : 'Small Team'} · Prepared by{' '}
              {currentUserName} ({state.activeRole})
            </p>
          </div>
        </div>
        <div className="text-right text-xs font-mono tabular-nums text-slate-600">
          <p>Generated {formatDate(new Date().toISOString())}</p>
          <p>Local Demo · Browser Storage Snapshot</p>
        </div>
      </div>

      {/* KPI Snapshot */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="border border-slate-300 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-600">Active Deals</p>
          <p className="font-mono text-lg font-bold tabular-nums mt-1">{activeDeals}</p>
        </div>
        <div className="border border-slate-300 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-600">Expected (USD eq.)</p>
          <p className="font-mono text-lg font-bold tabular-nums mt-1">
            {formatMoney(Math.round(expectedRevenueUSD), 'USD')}
          </p>
        </div>
        <div className="border border-slate-300 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-600">Collected (USD eq.)</p>
          <p className="font-mono text-lg font-bold tabular-nums mt-1">
            {formatMoney(Math.round(collectedUSD), 'USD')}
          </p>
        </div>
        <div className="border border-slate-300 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-600">Overdue (USD eq.)</p>
          <p className="font-mono text-lg font-bold tabular-nums mt-1">
            {formatMoney(Math.round(overdueUSD), 'USD')}
          </p>
        </div>
      </div>

      {/* Deals Summary */}
      <section className="print-section mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wider border-b border-slate-300 pb-1 mb-2">
          Deals Pipeline ({state.deals.length})
        </h2>
        <table className="w-full text-left text-[11px] border-collapse">
          <thead>
            <tr className="border-b border-slate-300">
              <th className="py-1.5 pr-2">Brand</th>
              <th className="py-1.5 pr-2">Title</th>
              <th className="py-1.5 pr-2">Stage</th>
              <th className="py-1.5 text-right">Fee</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {state.deals.map((d) => (
              <tr key={d.id}>
                <td className="py-1.5 pr-2 font-medium">{d.brand}</td>
                <td className="py-1.5 pr-2 text-slate-700">{d.title}</td>
                <td className="py-1.5 pr-2">{d.stage}</td>
                <td className="py-1.5 text-right font-mono tabular-nums">
                  {formatMoney(d.proposedFee, d.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Invoices Summary */}
      <section className="print-section mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wider border-b border-slate-300 pb-1 mb-2">
          Invoices Ledger ({state.invoices.length})
        </h2>
        <table className="w-full text-left text-[11px] border-collapse">
          <thead>
            <tr className="border-b border-slate-300">
              <th className="py-1.5 pr-2">Invoice #</th>
              <th className="py-1.5 pr-2">Brand</th>
              <th className="py-1.5 pr-2">Status</th>
              <th className="py-1.5 pr-2">Due</th>
              <th className="py-1.5 text-right">Amount</th>
              <th className="py-1.5 text-right">Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {state.invoices.map((i) => (
              <tr key={i.id}>
                <td className="py-1.5 pr-2 font-mono">{i.number}</td>
                <td className="py-1.5 pr-2 font-medium">{i.brand}</td>
                <td className="py-1.5 pr-2">{i.status}</td>
                <td className="py-1.5 pr-2 font-mono tabular-nums">{formatDate(i.dueDate)}</td>
                <td className="py-1.5 text-right font-mono tabular-nums">
                  {formatMoney(i.amount, i.currency)}
                </td>
                <td className="py-1.5 text-right font-mono tabular-nums">
                  {formatMoney(getInvoiceBalance(i), i.currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Usage Rights Summary */}
      <section className="print-section mb-6">
        <h2 className="text-xs font-bold uppercase tracking-wider border-b border-slate-300 pb-1 mb-2">
          Usage Rights Register ({state.usageRights.length})
        </h2>
        <table className="w-full text-left text-[11px] border-collapse">
          <thead>
            <tr className="border-b border-slate-300">
              <th className="py-1.5 pr-2">Licensee</th>
              <th className="py-1.5 pr-2">Usage</th>
              <th className="py-1.5 pr-2">Expiry</th>
              <th className="py-1.5">Renewal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {state.usageRights.map((u) => (
              <tr key={u.id}>
                <td className="py-1.5 pr-2 font-medium">{u.licensee}</td>
                <td className="py-1.5 pr-2">{u.usageType}</td>
                <td className="py-1.5 pr-2 font-mono tabular-nums">{formatDate(u.expiryDate)}</td>
                <td className="py-1.5">{u.renewalStatus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <footer className="border-t border-slate-300 pt-3 text-[10px] text-slate-600 leading-relaxed">
        Prototype report exported locally from browser state. Figures converted to USD use static indicative rates (EUR 1.09 · GBP 1.27 · NGN 0.00063). CREATOROS does not process live payments or provide legal advice.
      </footer>
    </div>
  );
};
