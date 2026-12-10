import { apiRequest } from './apiClient';

export interface InquiryPayload {
  name: string;
  email: string;
  divisionSlug?: string;
  serviceTitle?: string;
  summary: string;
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
  product: { name: string };
}

export interface AdminOverviewStats {
  users: number;
  inquiries: number;
  projects: number;
  orders: number;
  tickets: number;
}

export const platformApi = {
  submitInquiry: (payload: InquiryPayload) =>
    apiRequest<{ data: { id: string } }>('/inquiries', {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify(payload),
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

  getAdminOverview: () =>
    apiRequest<{ data: AdminOverviewStats }>('/admin/overview', {
      credentials: 'include',
    }),
};
