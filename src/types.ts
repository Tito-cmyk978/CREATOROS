export type NavSection =
  | 'overview'
  | 'deals'
  | 'campaigns'
  | 'agreements'
  | 'finances'
  | 'usage-rights'
  | 'activity';

export type WorkspaceMode = 'solo' | 'team';
export type UserRole = 'Owner' | 'Manager' | 'Editor';
export type Currency = 'USD' | 'EUR' | 'GBP' | 'NGN';

export const DEAL_STAGES = [
  'New Opportunity',
  'Contacted',
  'Negotiating',
  'Agreement Pending',
  'Confirmed',
  'In Progress',
  'Completed',
  'Closed',
] as const;

export type DealStage = (typeof DEAL_STAGES)[number];

export const DELIVERABLE_STATUSES = [
  'Not Started',
  'In Progress',
  'Submitted',
  'Under Review',
  'Changes Requested',
  'Approved',
  'Published',
  'Completed',
] as const;

export type DeliverableStatus = (typeof DELIVERABLE_STATUSES)[number];

export const INVOICE_STATUSES = [
  'Draft',
  'Sent',
  'Partially Paid',
  'Paid',
  'Overdue',
  'Cancelled',
] as const;

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export type AgreementStatus = 'Draft' | 'Pending Review' | 'Signed' | 'Superseded' | 'Expired';
export type VerificationStatus = 'Manual Entry' | 'Unverified Draft' | 'Verified';
export type ExtractionRunStatus = 'Unverified Draft' | 'Confirmed' | 'Rejected' | 'Failed';
export type FieldConfidence = 'High' | 'Medium' | 'Low';
export type FieldDecision = 'Pending' | 'Accepted' | 'Edited' | 'Rejected';
export type ExtractionFieldKey =
  | 'compensation'
  | 'currency'
  | 'paymentTerms'
  | 'revisionLimits'
  | 'exclusivity'
  | 'licensingDuration';
export type UsageType = 'Organic' | 'Paid Ad' | 'Organic + Paid Ad';
export type RenewalStatus = 'Active' | 'Renewal Open' | 'Renewed' | 'Expired' | 'Declined';

export type ActivityCategory =
  | 'Deals'
  | 'Agreements'
  | 'Campaigns'
  | 'Finances'
  | 'Usage Rights'
  | 'Workspace';

export interface Deal {
  id: string;
  brand: string;
  title: string;
  contactName: string;
  contactRole: string;
  contactEmail: string;
  stage: DealStage;
  proposedFee: number;
  currency: Currency;
  platformScope: string;
  expectedCloseDate: string; // YYYY-MM-DD
  owner: string;
  source: string;
  notes: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  campaignId?: string;
}

export interface AgreementAttachment {
  name: string;
  sizeLabel: string;
  uploadedAt: string;
  mimeType: string;
  versionLabel?: string;
  shortHash?: string;
  status?: 'Current' | 'Superseded';
}

export interface AgreementTerms {
  compensation?: string;
  currency?: string;
  paymentTerms: string;
  revisionLimits: string;
  exclusivity: string;
  licensingDuration: string;
  permittedUsage: string;
  territory: string;
}

export interface ExtractedField {
  key: ExtractionFieldKey;
  label: string;
  extractedValue: string;
  reviewedValue: string;
  confidence: FieldConfidence;
  confidenceScore: number; // 0-100
  pageRef: string;
  sourceSnippet: string;
  decision: FieldDecision;
}

export interface FieldAuditEntry {
  id: string;
  runId: string;
  fieldKey: ExtractionFieldKey;
  fieldLabel: string;
  decision: Exclude<FieldDecision, 'Pending'>;
  previousValue?: string;
  reviewedValue: string;
  actor: string;
  role: UserRole;
  timestamp: string;
}

export interface ExtractionRun {
  id: string;
  timestamp: string;
  sourceFileName: string;
  fileVersionLabel: string;
  fileHash: string;
  status: ExtractionRunStatus;
  failureReason?: string;
  fields: ExtractedField[];
  auditLog: FieldAuditEntry[];
  reviewedBy?: string;
  reviewedAt?: string;
  summaryNote?: string;
}

export interface Agreement {
  id: string;
  dealId: string;
  title: string;
  brand: string;
  status: AgreementStatus;
  verificationStatus: VerificationStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  attachment?: AgreementAttachment;
  attachmentHistory?: AgreementAttachment[];
  terms: AgreementTerms;
  extractedDraft?: AgreementTerms;
  extractionHistory?: ExtractionRun[];
  fieldAuditLog?: FieldAuditEntry[];
  notes: string;
  updatedAt: string;
}

export interface RevisionEntry {
  id: string;
  author: string;
  role: UserRole;
  createdAt: string;
  type: 'Submission' | 'Change Request' | 'Approval' | 'Note' | 'Published';
  message: string;
  link?: string;
}

export interface Deliverable {
  id: string;
  campaignId: string;
  title: string;
  platform: string;
  deadline: string; // YYYY-MM-DD
  brief: string;
  assignee: string;
  submissionLink: string;
  publishedUrl?: string;
  status: DeliverableStatus;
  revisionHistory: RevisionEntry[];
  updatedAt: string;
}

export interface Campaign {
  id: string;
  dealId: string;
  brand: string;
  title: string;
  budget: number;
  currency: Currency;
  startDate: string;
  targetEndDate: string;
  manager: string;
  summary: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  amount: number;
  date: string; // YYYY-MM-DD
  method: string;
  reference: string;
  note?: string;
  recordedBy: string;
  recordedAt: string;
}

export interface Invoice {
  id: string;
  number: string;
  dealId?: string;
  campaignId?: string;
  brand: string;
  title: string;
  amount: number;
  currency: Currency;
  status: InvoiceStatus;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  payments: PaymentRecord[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  description: string;
  category: 'Production' | 'Software' | 'Contractor' | 'Travel' | 'Equipment' | 'Legal & Admin';
  vendor: string;
  amount: number;
  currency: Currency;
  date: string; // YYYY-MM-DD
  campaignId?: string;
  notes?: string;
  createdAt: string;
}

export interface UsageRight {
  id: string;
  assetTitle: string;
  licensee: string;
  campaignId?: string;
  agreementId?: string;
  platforms: string;
  usageType: UsageType;
  exclusivity: string;
  startDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  renewalStatus: RenewalStatus;
  renewalFeeNote?: string;
  notes: string;
  updatedAt: string;
}

export interface ActivityEntry {
  id: string;
  timestamp: string; // ISO
  actor: string;
  role: UserRole;
  category: ActivityCategory;
  summary: string;
  entityType?: 'deal' | 'agreement' | 'campaign' | 'deliverable' | 'invoice' | 'expense' | 'usage-right';
  entityId?: string;
}

export interface AppState {
  workspaceMode: WorkspaceMode;
  activeRole: UserRole;
  deals: Deal[];
  agreements: Agreement[];
  campaigns: Campaign[];
  deliverables: Deliverable[];
  invoices: Invoice[];
  expenses: Expense[];
  usageRights: UsageRight[];
  activityLog: ActivityEntry[];
}
