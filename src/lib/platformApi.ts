import { apiRequest } from './apiClient';

export interface InquiryPayload {
  name: string;
  email: string;
  divisionSlug?: string;
  serviceTitle?: string;
  summary: string;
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
  quotations: {
    id: string;
    amountCents: number;
    currency: string;
    scopeNotes: string;
    status: string;
  }[];
}

export interface ProjectSummary {
  id: string;
  title: string;
  summary: string;
  status: string;
  progress: number;
  updatedAt: string;
}

export interface SupportTicketSummary {
  id: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
}

export interface LicenseSummary {
  id: string;
  licenseKey: string;
  status: string;
  maxActivations: number;
  product: {
    name: string;
    releases?: { id: string; version: string; platform: string }[];
  };
}

export interface OrderSummary {
  id: string;
  totalCents: number;
  currency: string;
  status: string;
  createdAt: string;
  invoice?: { invoiceNumber: string } | null;
}

export interface SessionRecord {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
}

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

export const platformApi = {
  verifyEmail: (token: string) =>
    apiRequest<{ data: { verified: boolean } }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),

  forgotPassword: (email: string) =>
    apiRequest<{ data: { accepted: boolean; message: string } }>(
      '/auth/forgot-password',
      { method: 'POST', body: JSON.stringify({ email }) }
    ),

  resetPassword: (token: string, newPassword: string) =>
    apiRequest<{ data: { reset: boolean } }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    }),

  listSessions: () =>
    apiRequest<{ data: SessionRecord[] }>('/auth/sessions', {
      credentials: 'include',
    }),

  revokeSession: (id: string) =>
    apiRequest<{ data: { revoked: boolean } }>(`/auth/sessions/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    }),

  updateProfile: (payload: {
    fullName?: string;
    phone?: string;
    company?: string;
    country?: string;
  }) =>
    apiRequest('/auth/profile', {
      method: 'PATCH',
      credentials: 'include',
      body: JSON.stringify(payload),
    }),

  submitInquiry: (payload: InquiryPayload) =>
    apiRequest<{ data: { id: string } }>('/inquiries', {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify(payload),
    }),

  listMyInquiries: () =>
    apiRequest<{ data: InquiryRecord[] }>('/inquiries/mine', {
      credentials: 'include',
    }),

  acceptQuotation: (quotationId: string) =>
    apiRequest(`/inquiries/quotations/${quotationId}/accept`, {
      method: 'POST',
      credentials: 'include',
    }),

  listMyProjects: () =>
    apiRequest<{ data: ProjectSummary[] }>('/projects/mine', {
      credentials: 'include',
    }),

  listMyTickets: () =>
    apiRequest<{ data: SupportTicketSummary[] }>('/support/tickets/mine', {
      credentials: 'include',
    }),

  createTicket: (payload: {
    subject: string;
    category: string;
    priority: string;
    message: string;
  }) =>
    apiRequest<{ data: SupportTicketSummary }>('/support/tickets', {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify(payload),
    }),

  listMyLicenses: () =>
    apiRequest<{ data: LicenseSummary[] }>('/licenses/mine', {
      credentials: 'include',
    }),

  getSignedDownloadUrl: (releaseId: string) =>
    apiRequest<{
      data: { releaseId: string; version: string; signedToken: string };
    }>(`/licenses/downloads/${releaseId}/url`, {
      credentials: 'include',
    }),

  listMyOrders: () =>
    apiRequest<{ data: OrderSummary[] }>('/commerce/orders/mine', {
      credentials: 'include',
    }),

  getAdminOverview: () =>
    apiRequest<{ data: AdminOverviewStats }>('/admin/overview', {
      credentials: 'include',
    }),

  listAllInquiries: () =>
    apiRequest<{ data: InquiryRecord[] }>('/inquiries', {
      credentials: 'include',
    }),

  createQuotation: (
    inquiryId: string,
    amountCents: number,
    scopeNotes: string
  ) =>
    apiRequest(`/inquiries/${inquiryId}/quotations`, {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify({ amountCents, scopeNotes }),
    }),

  listAllProjects: () =>
    apiRequest<{ data: ProjectSummary[] }>('/projects', {
      credentials: 'include',
    }),

  updateProject: (id: string, data: { status?: string; progress?: number }) =>
    apiRequest(`/projects/${id}`, {
      method: 'PATCH',
      credentials: 'include',
      body: JSON.stringify(data),
    }),

  listAllTickets: () =>
    apiRequest<{ data: SupportTicketSummary[] }>('/support/tickets', {
      credentials: 'include',
    }),

  updateTicketStatus: (id: string, status: string) =>
    apiRequest(`/support/tickets/${id}/status`, {
      method: 'PATCH',
      credentials: 'include',
      body: JSON.stringify({ status }),
    }),

  listAllUsers: () =>
    apiRequest<{ data: AdminUserRecord[] }>('/admin/users', {
      credentials: 'include',
    }),

  listAuditLogs: () =>
    apiRequest<{ data: AuditLogRecord[] }>('/admin/audit-logs', {
      credentials: 'include',
    }),
};
