import { apiData } from '../apiClient';
import type {
  CmsArticle,
  CmsDivision,
  CmsFaq,
  CmsProduct,
  CmsService,
  PublishStatus,
  RequestControlOptions,
} from './types';

export const cmsApi = {
  listDivisions: (options?: RequestControlOptions) =>
    apiData<CmsDivision[]>('/cms/divisions', {
      signal: options?.signal,
    }),

  listServices: (options?: RequestControlOptions) =>
    apiData<CmsService[]>('/cms/services', {
      signal: options?.signal,
    }),

  listProducts: (options?: RequestControlOptions) =>
    apiData<CmsProduct[]>('/cms/products', {
      signal: options?.signal,
    }),

  listArticles: (options?: RequestControlOptions) =>
    apiData<CmsArticle[]>('/cms/articles', {
      signal: options?.signal,
    }),

  listFaqs: (options?: RequestControlOptions) =>
    apiData<CmsFaq[]>('/cms/faqs', {
      signal: options?.signal,
    }),

  createArticle: (
    payload: {
      slug: string;
      category: string;
      title: string;
      excerpt: string;
      body: string;
      status?: PublishStatus;
    },
    options?: RequestControlOptions
  ) =>
    apiData<CmsArticle>('/cms/articles', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal: options?.signal,
    }),

  publishArticle: (id: string, options?: RequestControlOptions) =>
    apiData<CmsArticle>(`/cms/articles/${id}/publish`, {
      method: 'PATCH',
      signal: options?.signal,
    }),

  createProduct: (
    payload: {
      divisionId: string;
      slug: string;
      name: string;
      subtitle: string;
      description: string;
      priceCents: number;
    },
    options?: RequestControlOptions
  ) =>
    apiData<CmsProduct>('/cms/products', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal: options?.signal,
    }),
};
