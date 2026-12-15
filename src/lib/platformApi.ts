import { adminApi } from './api/adminApi';
import { authApi } from './api/authApi';
import { portalApi } from './api/portalApi';
import type {
  AdminOverviewStats,
  AdminUserRecord,
  ApiSuccessEnvelope,
  AuditLogRecord,
  InquiryPayload,
  InquiryRecord,
  LicenseSummary,
  OrderSummary,
  ProfileUpdatePayload,
  ProjectSummary,
  SessionRecord,
  SupportTicketSummary,
} from './api/types';

export type {
  AdminOverviewStats,
  AdminUserRecord,
  AuditLogRecord,
  InquiryPayload,
  InquiryRecord,
  LicenseSummary,
  OrderSummary,
  ProjectSummary,
  SessionRecord,
  SupportTicketSummary,
};

async function wrapEnvelope<T>(
  promise: Promise<T>
): Promise<ApiSuccessEnvelope<T>> {
  return { success: true, data: await promise };
}

/**
 * Backward-compatibility facade preserving the legacy `{ data }` envelope
 * shape expected by existing portal, admin, and auth callers while delegating
 * to the domain-organized `authApi`, `portalApi`, and `adminApi` modules.
 */
export const platformApi = {
  verifyEmail: (token: string) => wrapEnvelope(authApi.verifyEmail(token)),

  forgotPassword: (email: string) =>
    wrapEnvelope(authApi.forgotPassword(email)),

  resetPassword: (token: string, newPassword: string) =>
    wrapEnvelope(authApi.resetPassword(token, newPassword)),

  listSessions: () => wrapEnvelope(authApi.listSessions()),

  revokeSession: (id: string) => wrapEnvelope(authApi.revokeSession(id)),

  updateProfile: (payload: ProfileUpdatePayload) =>
    wrapEnvelope(authApi.updateProfile(payload)),

  submitInquiry: (payload: InquiryPayload) =>
    wrapEnvelope(portalApi.submitInquiry(payload)),

  listMyInquiries: () => wrapEnvelope(portalApi.listMyInquiries()),

  acceptQuotation: (quotationId: string) =>
    wrapEnvelope(portalApi.acceptQuotation(quotationId)),

  listMyProjects: () => wrapEnvelope(portalApi.listMyProjects()),

  listMyTickets: () => wrapEnvelope(portalApi.listMyTickets()),

  createTicket: (payload: {
    subject: string;
    category: string;
    priority: string;
    message: string;
  }) => wrapEnvelope(portalApi.createTicket(payload)),

  listMyLicenses: () => wrapEnvelope(portalApi.listMyLicenses()),

  getSignedDownloadUrl: (releaseId: string) =>
    wrapEnvelope(portalApi.getSignedDownloadUrl(releaseId)),

  listMyOrders: () => wrapEnvelope(portalApi.listMyOrders()),

  getAdminOverview: () => wrapEnvelope(adminApi.getOverview()),

  listAllInquiries: () => wrapEnvelope(adminApi.listAllInquiries()),

  createQuotation: (
    inquiryId: string,
    amountCents: number,
    scopeNotes: string
  ) => wrapEnvelope(adminApi.createQuotation(inquiryId, amountCents, scopeNotes)),

  listAllProjects: () => wrapEnvelope(adminApi.listAllProjects()),

  updateProject: (id: string, data: { status?: string; progress?: number }) =>
    wrapEnvelope(adminApi.updateProject(id, data)),

  listAllTickets: () => wrapEnvelope(adminApi.listAllTickets()),

  updateTicketStatus: (id: string, status: string) =>
    wrapEnvelope(adminApi.updateTicketStatus(id, status)),

  listAllUsers: () => wrapEnvelope(adminApi.listAllUsers()),

  listAuditLogs: () => wrapEnvelope(adminApi.listAuditLogs()),
};
