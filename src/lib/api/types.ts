import type {
  ApiErrorEnvelope,
  ApiRequestOptions,
  ApiSuccessEnvelope,
} from '../apiClient';

export type { ApiErrorEnvelope, ApiRequestOptions, ApiSuccessEnvelope };

export interface RequestControlOptions {
  signal?: AbortSignal;
}

// ---------------------------------------------------------------------------
// Auth & Identity Types
// ---------------------------------------------------------------------------

export interface AuthUserSummary {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
  permissions: string[];
}

export interface OAuthProviders {
  email: boolean;
  google: boolean;
  apple: boolean;
}

export interface SessionRecord {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
}

export interface ProfileUpdatePayload {
  fullName?: string;
  phone?: string;
  company?: string;
  country?: string;
}

// ---------------------------------------------------------------------------
// CMS Types
// ---------------------------------------------------------------------------

export type PublishStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface CmsDivision {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CmsService {
  id: string;
  divisionId: string;
  slug: string;
  title: string;
  summary: string;
  status: PublishStatus;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  division?: CmsDivision;
}

export interface CmsProductPlan {
  id: string;
  productId: string;
  name: string;
  interval: string;
  priceCents: number;
  currency: string;
  maxDevices: number;
  createdAt?: string;
}

export interface CmsProduct {
  id: string;
  divisionId: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  priceCents: number;
  currency: string;
  isRecurring: boolean;
  status: PublishStatus;
  createdAt: string;
  updatedAt: string;
  division?: CmsDivision;
  plans?: CmsProductPlan[];
}

export interface CmsArticle {
  id: string;
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  body: string;
  status: PublishStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CmsFaq {
  id: string;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  status: PublishStatus;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Customer Portal & Commerce Types
// ---------------------------------------------------------------------------

export interface InquiryPayload {
  name: string;
  email: string;
  divisionSlug?: string;
  serviceTitle?: string;
  summary: string;
}

export interface QuotationSummary {
  id: string;
  amountCents: number;
  currency: string;
  scopeNotes: string;
  status: string;
}

export interface InquiryRecord {
  id: string;
  name: string;
  email: string;
  divisionSlug: string | null;
  serviceTitle: string | null;
  summary: string;
  status: string;
  createdAt: string;
  quotations: QuotationSummary[];
}

export interface ProjectMilestoneSummary {
  id: string;
  title: string;
  status: string;
  dueDate?: string | null;
}

export interface ProjectUpdateSummary {
  id: string;
  title: string;
  message: string;
  createdAt: string;
}

export interface ProjectDocumentSummary {
  id: string;
  title: string;
  fileKey?: string;
  createdAt: string;
}

export interface ProjectSummary {
  id: string;
  title: string;
  summary: string;
  status: string;
  progress: number;
  updatedAt: string;
  milestones?: ProjectMilestoneSummary[];
  updates?: ProjectUpdateSummary[];
  documents?: ProjectDocumentSummary[];
}

export interface SupportTicketMessage {
  id: string;
  ticketId: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface SupportTicketSummary {
  id: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  messages?: SupportTicketMessage[];
}

export interface CreateTicketPayload {
  subject: string;
  category: string;
  priority: string;
  message: string;
}

export interface LicenseReleaseSummary {
  id: string;
  version: string;
  platform: string;
  releaseNotes?: string;
  createdAt?: string;
}

export interface LicenseActivationSummary {
  id: string;
  deviceHash: string;
  deviceLabel: string;
  createdAt: string;
}

export interface LicenseSummary {
  id: string;
  licenseKey: string;
  status: string;
  maxActivations: number;
  expiresAt?: string | null;
  activations?: LicenseActivationSummary[];
  product: {
    id?: string;
    name: string;
    releases?: LicenseReleaseSummary[];
  };
}

export interface SignedDownloadUrl {
  releaseId: string;
  version: string;
  platform?: string;
  expiresAt?: number;
  signedToken: string;
}

export interface OrderItemSummary {
  id: string;
  productId: string;
  quantity: number;
  priceCents: number;
  product?: { id: string; name: string };
}

export interface OrderSummary {
  id: string;
  totalCents: number;
  currency: string;
  status: string;
  createdAt: string;
  items?: OrderItemSummary[];
  invoice?: { id?: string; invoiceNumber: string; issuedAt?: string } | null;
}

export interface SubscriptionSummary {
  id: string;
  status: string;
  currentPeriodEnd?: string | null;
  plan?: {
    id: string;
    name: string;
    interval: string;
    priceCents: number;
    currency: string;
    product?: { id: string; name: string };
  };
}

export interface NotificationRecord {
  id: string;
  userId?: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Admin Types
// ---------------------------------------------------------------------------

export interface AdminOverviewStats {
  users: number;
  inquiries: number;
  projects: number;
  orders: number;
  tickets: number;
}

export interface AdminUserRecord {
  id: string;
  email: string;
  emailVerified: boolean;
  status: string;
  createdAt: string;
  profile: { fullName: string; company: string | null } | null;
  roles: { role: { slug: string; name: string } }[];
}

export interface AuditLogRecord {
  id: string;
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  createdAt: string;
}
