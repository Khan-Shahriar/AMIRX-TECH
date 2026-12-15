import { apiData } from '../apiClient';
import type {
  AdminOverviewStats,
  AdminUserRecord,
  AuditLogRecord,
  InquiryRecord,
  OrderSummary,
  ProjectSummary,
  RequestControlOptions,
  SupportTicketSummary,
} from './types';

export const adminApi = {
  getOverview: (options?: RequestControlOptions) =>
    apiData<AdminOverviewStats>('/admin/overview', {
      signal: options?.signal,
    }),

  listAllInquiries: (options?: RequestControlOptions) =>
    apiData<InquiryRecord[]>('/inquiries', {
      signal: options?.signal,
    }),

  createQuotation: (
    inquiryId: string,
    amountCents: number,
    scopeNotes: string,
    options?: RequestControlOptions
  ) =>
    apiData<Record<string, unknown>>(`/inquiries/${inquiryId}/quotations`, {
      method: 'POST',
      body: JSON.stringify({ amountCents, scopeNotes }),
      signal: options?.signal,
    }),

  listAllProjects: (options?: RequestControlOptions) =>
    apiData<ProjectSummary[]>('/projects', {
      signal: options?.signal,
    }),

  updateProject: (
    id: string,
    data: { status?: string; progress?: number },
    options?: RequestControlOptions
  ) =>
    apiData<Record<string, unknown>>(`/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
      signal: options?.signal,
    }),

  addProjectUpdate: (
    id: string,
    payload: { title: string; message: string },
    options?: RequestControlOptions
  ) =>
    apiData<Record<string, unknown>>(`/projects/${id}/updates`, {
      method: 'POST',
      body: JSON.stringify(payload),
      signal: options?.signal,
    }),

  replyTicket: (
    id: string,
    body: string,
    options?: RequestControlOptions
  ) =>
    apiData<Record<string, unknown>>(`/support/tickets/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
      signal: options?.signal,
    }),

  createRelease: (
    payload: {
      productId: string;
      version: string;
      platform: string;
      releaseNotes: string;
      storageKey: string;
    },
    options?: RequestControlOptions
  ) =>
    apiData<Record<string, unknown>>('/licenses/releases', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal: options?.signal,
    }),

  listAllTickets: (options?: RequestControlOptions) =>
    apiData<SupportTicketSummary[]>('/support/tickets', {
      signal: options?.signal,
    }),

  updateTicketStatus: (
    id: string,
    status: string,
    options?: RequestControlOptions
  ) =>
    apiData<Record<string, unknown>>(`/support/tickets/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
      signal: options?.signal,
    }),

  listAllUsers: (options?: RequestControlOptions) =>
    apiData<AdminUserRecord[]>('/admin/users', {
      signal: options?.signal,
    }),

  updateUserStatus: (
    id: string,
    status: string,
    options?: RequestControlOptions
  ) =>
    apiData<{ id: string; status: string }>(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
      signal: options?.signal,
    }),

  updateUserRoles: (
    id: string,
    roleSlugs: string[],
    options?: RequestControlOptions
  ) =>
    apiData<{ userId: string; roles: string[] }>(`/admin/users/${id}/roles`, {
      method: 'PATCH',
      body: JSON.stringify({ roleSlugs }),
      signal: options?.signal,
    }),

  listAuditLogs: (options?: RequestControlOptions) =>
    apiData<AuditLogRecord[]>('/admin/audit-logs', {
      signal: options?.signal,
    }),

  updateSetting: (
    key: string,
    value: unknown,
    options?: RequestControlOptions
  ) =>
    apiData<Record<string, unknown>>(`/admin/settings/${key}`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
      signal: options?.signal,
    }),

  listAllOrders: (options?: RequestControlOptions) =>
    apiData<OrderSummary[]>('/commerce/orders', {
      signal: options?.signal,
    }),
};
