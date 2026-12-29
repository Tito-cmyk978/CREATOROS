import React, { useEffect, useState } from 'react';
import {
  AgreementStatus,
  Currency,
  DEAL_STAGES,
  DealStage,
  Expense,
  InvoiceStatus,
  UsageType,
} from '../../types';
import { SOLO_USER, TEAM_MEMBERS } from '../../data/seed';
import { useStore } from '../../context/StoreContext';
import { addDaysISO, CURRENCIES, getTodayISO } from '../../utils/format';
import { FieldLabel, inputClass, Modal, selectClass } from '../ui/Primitives';

/* New Deal Modal */
export const NewDealModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onCreated?: (dealId: string) => void;
}> = ({ open, onClose, onCreated }) => {
  const { state, createDeal } = useStore();
  const [brand, setBrand] = useState('');
  const [title, setTitle] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactRole, setContactRole] = useState('Creator Partnerships');
  const [contactEmail, setContactEmail] = useState('');
  const [stage, setStage] = useState<DealStage>('New Opportunity');
  const [proposedFee, setProposedFee] = useState('3500');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [platformScope, setPlatformScope] = useState('1 YouTube integration + 1 Short');
  const [expectedCloseDate, setExpectedCloseDate] = useState(addDaysISO(14));
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim() || !title.trim()) return;
    const created = createDeal({
      brand: brand.trim(),
      title: title.trim(),
      contactName: contactName.trim() || 'TBD Contact',
      contactRole: contactRole.trim() || 'Partnerships',
      contactEmail: contactEmail.trim() || 'partnerships@brand.example',
      stage,
      proposedFee: Number(proposedFee) || 0,
      currency,
      platformScope: platformScope.trim() || 'YouTube integration',
      expectedCloseDate,
      owner: state.workspaceMode === 'team' ? TEAM_MEMBERS[0].name : SOLO_USER.name,
      source: 'Direct Entry',
      notes: notes.trim(),
    });
    setBrand('');
    setTitle('');
    setContactName('');
    setContactEmail('');
    setNotes('');
    onClose();
    onCreated?.(created.id);
  };

  return (
    <Modal open={open} onClose={onClose} title="New Brand Deal" subtitle="Add a new opportunity to your CRM pipeline.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel htmlFor="deal-brand">Brand Name</FieldLabel>
            <input id="deal-brand" required type="text" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g., Peak Camera Co." className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="deal-stage">Initial Stage</FieldLabel>
            <select id="deal-stage" value={stage} onChange={(e) => setStage(e.target.value as DealStage)} className={selectClass}>
              {DEAL_STAGES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <FieldLabel htmlFor="deal-title">Deal Title</FieldLabel>
          <input id="deal-title" required type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Q2 Creator Travel Kit Integration" className={inputClass} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <FieldLabel htmlFor="deal-fee">Proposed Fee</FieldLabel>
            <input id="deal-fee" required type="number" min="0" step="1" value={proposedFee} onChange={(e) => setProposedFee(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="deal-curr">Currency</FieldLabel>
            <select id="deal-curr" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} className={selectClass}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="deal-close">Expected Close</FieldLabel>
            <input id="deal-close" type="date" value={expectedCloseDate} onChange={(e) => setExpectedCloseDate(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel htmlFor="deal-contact">Contact Name</FieldLabel>
            <input id="deal-contact" type="text" value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="e.g., Jordan Patel" className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="deal-email">Contact Email</FieldLabel>
            <input id="deal-email" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="jordan@brand.com" className={inputClass} />
          </div>
        </div>
        <div>
          <FieldLabel htmlFor="deal-role">Contact Role</FieldLabel>
          <input id="deal-role" type="text" value={contactRole} onChange={(e) => setContactRole(e.target.value)} className={inputClass} />
        </div>
        <div>
          <FieldLabel htmlFor="deal-scope">Platform Scope</FieldLabel>
          <input id="deal-scope" type="text" value={platformScope} onChange={(e) => setPlatformScope(e.target.value)} className={inputClass} />
        </div>
        <div>
          <FieldLabel htmlFor="deal-notes">Notes</FieldLabel>
          <textarea id="deal-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Usage requests, product shipping, or key timelines" className={inputClass} />
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#1E293B]">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800">Cancel</button>
          <button type="submit" className="px-4 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] active:scale-[0.98] transition-all duration-150">Create Deal</button>
        </div>
      </form>
    </Modal>
  );
};

/* New Agreement Modal */
export const NewAgreementModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onCreated?: (agreementId: string) => void;
}> = ({ open, onClose, onCreated }) => {
  const { state, createAgreement } = useStore();
  const [dealId, setDealId] = useState(state.deals[0]?.id || '');
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<AgreementStatus>('Draft');
  const [paymentTerms, setPaymentTerms] = useState('Net 15 upon invoice delivery');
  const [revisionLimits, setRevisionLimits] = useState('2 rounds of reasonable brand edits');
  const [exclusivity, setExclusivity] = useState('None');
  const [licensingDuration, setLicensingDuration] = useState('6 months organic');
  const [permittedUsage, setPermittedUsage] = useState('Organic reposting only');
  const [territory, setTerritory] = useState('Worldwide');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (open && !dealId && state.deals[0]) setDealId(state.deals[0].id);
  }, [open, dealId, state.deals]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealId || !title.trim()) return;
    const created = createAgreement({
      dealId,
      title: title.trim(),
      status,
      terms: {
        paymentTerms,
        revisionLimits,
        exclusivity,
        licensingDuration,
        permittedUsage,
        territory,
      },
      notes,
    });
    setTitle('');
    setNotes('');
    onClose();
    if (created) onCreated?.(created.id);
  };

  return (
    <Modal open={open} onClose={onClose} title="New Agreement" subtitle="Link a contract record to a deal and log key terms.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <FieldLabel htmlFor="na-deal">Linked Deal</FieldLabel>
          <select id="na-deal" required value={dealId} onChange={(e) => setDealId(e.target.value)} className={selectClass}>
            {state.deals.map((d) => (
              <option key={d.id} value={d.id}>{d.brand} — {d.title}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel htmlFor="na-title">Agreement Title</FieldLabel>
            <input id="na-title" required type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Q2 Sponsorship SOW" className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="na-status">Status</FieldLabel>
            <select id="na-status" value={status} onChange={(e) => setStatus(e.target.value as AgreementStatus)} className={selectClass}>
              <option value="Draft">Draft</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Signed">Signed</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel htmlFor="na-pay">Payment Terms</FieldLabel>
            <input id="na-pay" type="text" value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="na-rev">Revision Limits</FieldLabel>
            <input id="na-rev" type="text" value={revisionLimits} onChange={(e) => setRevisionLimits(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="na-exc">Exclusivity</FieldLabel>
            <input id="na-exc" type="text" value={exclusivity} onChange={(e) => setExclusivity(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="na-lic">Licensing Duration</FieldLabel>
            <input id="na-lic" type="text" value={licensingDuration} onChange={(e) => setLicensingDuration(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="na-use">Permitted Usage</FieldLabel>
            <input id="na-use" type="text" value={permittedUsage} onChange={(e) => setPermittedUsage(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="na-terr">Territory</FieldLabel>
            <input id="na-terr" type="text" value={territory} onChange={(e) => setTerritory(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div>
          <FieldLabel htmlFor="na-notes">Notes</FieldLabel>
          <textarea id="na-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#1E293B]">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800">Cancel</button>
          <button type="submit" className="px-4 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] active:scale-[0.98] transition-all duration-150">Create Agreement</button>
        </div>
      </form>
    </Modal>
  );
};

/* New Invoice Modal */
export const NewInvoiceModal: React.FC<{
  open: boolean;
  initialCampaignId?: string | null;
  onClose: () => void;
  onCreated?: (invoiceId: string) => void;
}> = ({ open, initialCampaignId, onClose, onCreated }) => {
  const { state, createInvoice } = useStore();
  const [campaignId, setCampaignId] = useState<string>('');
  const [brand, setBrand] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [status, setStatus] = useState<InvoiceStatus>('Draft');
  const [issueDate, setIssueDate] = useState(getTodayISO());
  const [dueDate, setDueDate] = useState(addDaysISO(15));
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialCampaignId) {
      const cmp = state.campaigns.find((c) => c.id === initialCampaignId);
      if (cmp) {
        setCampaignId(cmp.id);
        setBrand(cmp.brand);
        setTitle(`${cmp.title} — Campaign Fee`);
        setAmount(String(cmp.budget));
        setCurrency(cmp.currency);
      }
    } else {
      setCampaignId('');
      setBrand('');
      setTitle('');
      setAmount('');
      setCurrency('USD');
    }
    setStatus('Draft');
    setIssueDate(getTodayISO());
    setDueDate(addDaysISO(15));
    setNotes('');
  }, [open, initialCampaignId, state.campaigns]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim() || !title.trim() || !Number(amount)) return;
    const linkedCampaign = state.campaigns.find((c) => c.id === campaignId);
    const created = createInvoice({
      campaignId: linkedCampaign?.id,
      dealId: linkedCampaign?.dealId,
      brand: brand.trim(),
      title: title.trim(),
      amount: Number(amount),
      currency,
      status,
      issueDate,
      dueDate,
      notes: notes.trim(),
    });
    onClose();
    onCreated?.(created.id);
  };

  return (
    <Modal open={open} onClose={onClose} title="New Invoice (Record Only)" subtitle="Generates a numbered invoice record. CREATOROS does not process payments.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <FieldLabel htmlFor="ni-cmp">Link to Campaign (optional)</FieldLabel>
          <select
            id="ni-cmp"
            value={campaignId}
            onChange={(e) => {
              const id = e.target.value;
              setCampaignId(id);
              const cmp = state.campaigns.find((c) => c.id === id);
              if (cmp) {
                setBrand(cmp.brand);
                setTitle(`${cmp.title} — Fee`);
                setAmount(String(cmp.budget));
                setCurrency(cmp.currency);
              }
            }}
            className={selectClass}
          >
            <option value="">None / standalone invoice</option>
            {state.campaigns.map((c) => (
              <option key={c.id} value={c.id}>{c.brand} — {c.title}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel htmlFor="ni-brand">Brand</FieldLabel>
            <input id="ni-brand" required type="text" value={brand} onChange={(e) => setBrand(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="ni-status">Initial Status</FieldLabel>
            <select id="ni-status" value={status} onChange={(e) => setStatus(e.target.value as InvoiceStatus)} className={selectClass}>
              <option value="Draft">Draft</option>
              <option value="Sent">Sent</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>
        </div>
        <div>
          <FieldLabel htmlFor="ni-title">Line Description</FieldLabel>
          <input id="ni-title" required type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., 50% Signing Deposit" className={inputClass} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <FieldLabel htmlFor="ni-amount">Amount</FieldLabel>
            <input id="ni-amount" required type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="ni-curr">Currency</FieldLabel>
            <select id="ni-curr" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} className={selectClass}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="ni-due">Due Date</FieldLabel>
            <input id="ni-due" required type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div>
          <FieldLabel htmlFor="ni-notes">Notes</FieldLabel>
          <textarea id="ni-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Payment terms or AP instructions" className={inputClass} />
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#1E293B]">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800">Cancel</button>
          <button type="submit" className="px-4 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] active:scale-[0.98] transition-all duration-150">Create Invoice</button>
        </div>
      </form>
    </Modal>
  );
};

/* Log Expense Modal */
export const LogExpenseModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { state, logExpense } = useStore();
  const [description, setDescription] = useState('');
  const [vendor, setVendor] = useState('');
  const [category, setCategory] = useState<Expense['category']>('Production');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [date, setDate] = useState(getTodayISO());
  const [campaignId, setCampaignId] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !Number(amount)) return;
    logExpense({
      description: description.trim(),
      vendor: vendor.trim() || 'Direct Vendor',
      category,
      amount: Number(amount),
      currency,
      date,
      campaignId: campaignId || undefined,
    });
    setDescription('');
    setVendor('');
    setAmount('');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Log Expense" subtitle="Record a business expense for net cash tracking.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <FieldLabel htmlFor="ex-desc">Description</FieldLabel>
          <input id="ex-desc" required type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g., Audio mic boom arm" className={inputClass} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel htmlFor="ex-vendor">Vendor</FieldLabel>
            <input id="ex-vendor" type="text" value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="e.g., B&H Photo" className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="ex-cat">Category</FieldLabel>
            <select id="ex-cat" value={category} onChange={(e) => setCategory(e.target.value as Expense['category'])} className={selectClass}>
              {(['Production', 'Software', 'Contractor', 'Travel', 'Equipment', 'Legal & Admin'] as const).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <FieldLabel htmlFor="ex-amt">Amount</FieldLabel>
            <input id="ex-amt" required type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="ex-curr">Currency</FieldLabel>
            <select id="ex-curr" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} className={selectClass}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="ex-date">Date</FieldLabel>
            <input id="ex-date" required type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div>
          <FieldLabel htmlFor="ex-cmp">Linked Campaign (optional)</FieldLabel>
          <select id="ex-cmp" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} className={selectClass}>
            <option value="">General overhead</option>
            {state.campaigns.map((c) => <option key={c.id} value={c.id}>{c.brand} — {c.title}</option>)}
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#1E293B]">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800">Cancel</button>
          <button type="submit" className="px-4 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] active:scale-[0.98] transition-all duration-150">Save Expense</button>
        </div>
      </form>
    </Modal>
  );
};

/* New Usage Right Modal */
export const NewUsageRightModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { state, createUsageRight } = useStore();
  const [assetTitle, setAssetTitle] = useState('');
  const [licensee, setLicensee] = useState('');
  const [platforms, setPlatforms] = useState('YouTube, Instagram, Meta Ads');
  const [usageType, setUsageType] = useState<UsageType>('Organic + Paid Ad');
  const [exclusivity, setExclusivity] = useState('None');
  const [expiryDate, setExpiryDate] = useState(addDaysISO(90));
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetTitle.trim() || !licensee.trim()) return;
    createUsageRight({
      assetTitle: assetTitle.trim(),
      licensee: licensee.trim(),
      platforms: platforms.trim(),
      usageType,
      exclusivity: exclusivity.trim() || 'None',
      startDate: getTodayISO(),
      expiryDate,
      renewalStatus: 'Active',
      notes: notes.trim(),
      campaignId: state.campaigns.find((c) => c.brand.toLowerCase() === licensee.trim().toLowerCase())?.id,
    });
    setAssetTitle('');
    setLicensee('');
    setNotes('');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Add Usage Licence" subtitle="Register organic or paid ad licensing dates for a content asset.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <FieldLabel htmlFor="nu-asset">Content Asset</FieldLabel>
          <input id="nu-asset" required type="text" value={assetTitle} onChange={(e) => setAssetTitle(e.target.value)} placeholder="e.g., Q1 Brand Reel + 15s Cutdown" className={inputClass} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel htmlFor="nu-lic">Licensee (Brand)</FieldLabel>
            <input id="nu-lic" required type="text" value={licensee} onChange={(e) => setLicensee(e.target.value)} placeholder="e.g., Alder Desk Systems" className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="nu-type">Usage Type</FieldLabel>
            <select id="nu-type" value={usageType} onChange={(e) => setUsageType(e.target.value as UsageType)} className={selectClass}>
              <option value="Organic">Organic</option>
              <option value="Paid Ad">Paid Ad</option>
              <option value="Organic + Paid Ad">Organic + Paid Ad</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldLabel htmlFor="nu-plat">Platforms</FieldLabel>
            <input id="nu-plat" type="text" value={platforms} onChange={(e) => setPlatforms(e.target.value)} className={inputClass} />
          </div>
          <div>
            <FieldLabel htmlFor="nu-exp">Expiry Date</FieldLabel>
            <input id="nu-exp" required type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div>
          <FieldLabel htmlFor="nu-exc">Exclusivity</FieldLabel>
          <input id="nu-exc" type="text" value={exclusivity} onChange={(e) => setExclusivity(e.target.value)} className={inputClass} />
        </div>
        <div>
          <FieldLabel htmlFor="nu-notes">Notes</FieldLabel>
          <textarea id="nu-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#1E293B]">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-medium bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800">Cancel</button>
          <button type="submit" className="px-4 py-2 text-xs font-medium bg-[#EA580C] text-white rounded-md hover:bg-[#C2410C] active:scale-[0.98] transition-all duration-150">Add Licence</button>
        </div>
      </form>
    </Modal>
  );
};
