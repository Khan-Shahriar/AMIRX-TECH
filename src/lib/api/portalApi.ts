import { apiData } from '../apiClient';
import type {
  CreateTicketPayload,
  InquiryPayload,
  InquiryRecord,
  LicenseSummary,
  NotificationRecord,
  OrderSummary,
  ProjectSummary,
  RequestControlOptions,
  SignedDownloadUrl,
  SubscriptionSummary,
  SupportTicketSummary,
} from './types';

export const portalApi = {
  submitInquiry: (payload: InquiryPayload, options?: RequestControlOptions) =>
    apiData<{ id: string }>('/inquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal: options?.signal,
    }),

  listMyInquiries: (options?: RequestControlOptions) =>
    apiData<InquiryRecord[]>('/inquiries/mine', {
      signal: options?.signal,
    }),

  acceptQuotation: (quotationId: string, options?: RequestControlOptions) =>
    apiData<Record<string, unknown>>(
      `/inquiries/quotations/${quotationId}/accept`,
      {
        method: 'POST',
        signal: options?.signal,
      }
    ),

  listMyProjects: (options?: RequestControlOptions) =>
    apiData<ProjectSummary[]>('/projects/mine', {
      signal: options?.signal,
    }),

  getProject: (id: string, options?: RequestControlOptions) =>
    apiData<ProjectSummary>(`/projects/${id}`, {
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

  listMyTickets: (options?: RequestControlOptions) =>
    apiData<SupportTicketSummary[]>('/support/tickets/mine', {
      signal: options?.signal,
    }),

  createTicket: (
    payload: CreateTicketPayload,
    options?: RequestControlOptions
  ) =>
    apiData<SupportTicketSummary>('/support/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal: options?.signal,
    }),

  addTicketMessage: (
    id: string,
    body: string,
    options?: RequestControlOptions
  ) =>
    apiData<Record<string, unknown>>(`/support/tickets/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
      signal: options?.signal,
    }),

  listMyLicenses: (options?: RequestControlOptions) =>
    apiData<LicenseSummary[]>('/licenses/mine', {
      signal: options?.signal,
    }),

  activateLicense: (
    payload: { licenseKey: string; deviceHash: string; deviceLabel: string },
    options?: RequestControlOptions
  ) =>
    apiData<Record<string, unknown>>('/licenses/activate', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal: options?.signal,
    }),

  getSignedDownloadUrl: (releaseId: string, options?: RequestControlOptions) =>
    apiData<SignedDownloadUrl>(`/licenses/downloads/${releaseId}/url`, {
      signal: options?.signal,
    }),

  listMyOrders: (options?: RequestControlOptions) =>
    apiData<OrderSummary[]>('/commerce/orders/mine', {
      signal: options?.signal,
    }),

  listMySubscriptions: (options?: RequestControlOptions) =>
    apiData<SubscriptionSummary[]>('/commerce/subscriptions/mine', {
      signal: options?.signal,
    }),

  createOrder: (
    payload: { items: { productId: string; quantity: number }[] },
    options?: RequestControlOptions
  ) =>
    apiData<OrderSummary>('/commerce/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal: options?.signal,
    }),

  listNotifications: (options?: RequestControlOptions) =>
    apiData<NotificationRecord[]>('/notifications', {
      signal: options?.signal,
    }),

  markNotificationRead: (id: string, options?: RequestControlOptions) =>
    apiData<{ count: number }>(`/notifications/${id}/read`, {
      method: 'PATCH',
      signal: options?.signal,
    }),
};
