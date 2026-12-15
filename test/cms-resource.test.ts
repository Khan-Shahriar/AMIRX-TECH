import assert from 'node:assert/strict';
import test from 'node:test';
import { env } from '../src/config/env';
import { loadCmsResource } from '../src/hooks/useCmsResource';
import { ApiClientError } from '../src/lib/apiClient';
import { cmsApi } from '../src/lib/api/cmsApi';
import type { CmsArticle, CmsProduct } from '../src/lib/api/types';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('cmsApi aligns with backend Prisma contracts including nullable publishedAt and body', async () => {
  const originalFetch = globalThis.fetch;
  const originalBase = env.apiBaseUrl;
  (env as { apiBaseUrl: string }).apiBaseUrl = 'https://api.example.test/api/v1';

  const sampleProduct: CmsProduct = {
    id: 'prod-1',
    divisionId: 'div-1',
    slug: 'amrix-focus',
    name: 'AMRIX Focus',
    subtitle: 'Personal productivity suite',
    description: 'Desktop workspace organizer.',
    priceCents: 2900,
    currency: 'USD',
    isRecurring: false,
    status: 'PUBLISHED',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    plans: [
      {
        id: 'plan-1',
        productId: 'prod-1',
        name: 'Annual',
        interval: 'year',
        priceCents: 2900,
        currency: 'USD',
        maxDevices: 3,
      },
    ],
  };

  const sampleArticle: CmsArticle = {
    id: 'art-1',
    slug: 'launch-note',
    category: 'Announcements',
    title: 'Platform Launch',
    excerpt: 'Introducing our platform.',
    body: 'Full article body text.',
    status: 'PUBLISHED',
    publishedAt: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith('/cms/products')) {
      return jsonResponse({ success: true, data: [sampleProduct] });
    }
    if (url.endsWith('/cms/articles')) {
      return jsonResponse({ success: true, data: [sampleArticle] });
    }
    return jsonResponse({ success: true, data: [] });
  }) as typeof fetch;

  try {
    const products = await cmsApi.listProducts();
    assert.equal(products[0]?.subtitle, 'Personal productivity suite');
    assert.equal(products[0]?.plans?.[0]?.maxDevices, 3);

    const articles = await cmsApi.listArticles();
    assert.equal(articles[0]?.body, 'Full article body text.');
    assert.equal(articles[0]?.publishedAt, null);
  } finally {
    globalThis.fetch = originalFetch;
    (env as { apiBaseUrl: string }).apiBaseUrl = originalBase;
  }
});

test('loadCmsResource returns fallback with zero requests when API is not configured', async () => {
  let called = false;
  let received: string[] | null = null;
  const controller = new AbortController();

  await loadCmsResource({
    apiConfigured: false,
    loader: async () => {
      called = true;
      return ['live'];
    },
    fallback: ['fallback-item'],
    signal: controller.signal,
    isCurrent: () => true,
    onSuccess: (val) => {
      received = val;
    },
    onError: () => {
      assert.fail('onError should not run when API is unconfigured');
    },
  });

  assert.equal(called, false);
  assert.deepEqual(received, ['fallback-item']);
});

test('loadCmsResource handles successful load and valid empty array response', async () => {
  const controller = new AbortController();
  let state: string[] = ['fallback'];

  await loadCmsResource({
    apiConfigured: true,
    loader: async () => [],
    fallback: ['fallback'],
    signal: controller.signal,
    isCurrent: () => true,
    onSuccess: (val) => {
      state = val;
    },
    onError: () => {
      assert.fail('Empty array is a valid success response');
    },
  });

  assert.deepEqual(state, []);
});

test('loadCmsResource falls back safely on failure without leaking internal 5xx details', async () => {
  const controller = new AbortController();
  let state: string[] = [];
  let errorMsg = '';

  await loadCmsResource({
    apiConfigured: true,
    loader: async () => {
      throw new ApiClientError(500, 'Prisma internal error', 'INTERNAL_ERROR');
    },
    fallback: ['safe-fallback'],
    signal: controller.signal,
    isCurrent: () => true,
    onSuccess: () => {
      assert.fail('onSuccess should not run on failure');
    },
    onError: (fb, msg) => {
      state = fb;
      errorMsg = msg;
    },
  });

  assert.deepEqual(state, ['safe-fallback']);
  assert.equal(errorMsg, 'Content is temporarily unavailable.');
});

test('loadCmsResource ignores aborted and stale responses', async () => {
  const abortCtrl = new AbortController();
  let abortedSuccess = false;
  let abortedError = false;

  await loadCmsResource({
    apiConfigured: true,
    loader: async (signal) => {
      abortCtrl.abort();
      assert.equal(signal.aborted, true);
      return ['late-data'];
    },
    fallback: ['fallback'],
    signal: abortCtrl.signal,
    isCurrent: () => true,
    onSuccess: () => {
      abortedSuccess = true;
    },
    onError: () => {
      abortedError = true;
    },
  });

  assert.equal(abortedSuccess, false);
  assert.equal(abortedError, false);

  let activeId = 1;
  let currentData = ['initial'];
  const ctrl1 = new AbortController();
  const ctrl2 = new AbortController();

  const slowReq = loadCmsResource({
    apiConfigured: true,
    loader: async () => {
      await new Promise((r) => setTimeout(r, 25));
      return ['stale'];
    },
    fallback: ['fallback'],
    signal: ctrl1.signal,
    isCurrent: () => activeId === 1,
    onSuccess: (v) => {
      currentData = v;
    },
    onError: () => {},
  });

  activeId = 2;
  const fastReq = loadCmsResource({
    apiConfigured: true,
    loader: async () => ['fresh'],
    fallback: ['fallback'],
    signal: ctrl2.signal,
    isCurrent: () => activeId === 2,
    onSuccess: (v) => {
      currentData = v;
    },
    onError: () => {},
  });

  await Promise.all([slowReq, fastReq]);
  assert.deepEqual(currentData, ['fresh']);
});
