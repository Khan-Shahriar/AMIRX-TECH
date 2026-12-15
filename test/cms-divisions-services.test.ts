import assert from 'node:assert/strict';
import test from 'node:test';
import { DIVISIONS, SERVICES_SHOWCASE } from '../src/data/homepage';
import { loadCmsResource } from '../src/hooks/useCmsResource';
import { ApiClientError } from '../src/lib/apiClient';
import type { CmsDivision, CmsService } from '../src/lib/api/types';
import {
  clearCmsCache,
  loadSharedCms,
  mapCmsDivisionsToPresentation,
  mapCmsServicesToPresentation,
  sortBySortOrder,
  STATIC_CMS_DIVISIONS,
  STATIC_CMS_SERVICES,
} from '../src/lib/cmsHelpers';

test('homepage static DIVISIONS and SERVICES_SHOWCASE remain valid fallbacks', () => {
  assert.equal(DIVISIONS.length, 5);
  assert.equal(SERVICES_SHOWCASE.length, 6);
  assert.equal(STATIC_CMS_DIVISIONS.length, 5);
  assert.equal(STATIC_CMS_SERVICES.length, 6);
});

test('mapCmsDivisionsToPresentation sorts by sortOrder and preserves empty arrays', () => {
  const apiDivisions: CmsDivision[] = [
    {
      id: 'd2',
      slug: 'automation',
      name: 'Automation Live',
      tagline: 'Automated flows',
      description: 'Live automation description',
      sortOrder: 2,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'd1',
      slug: 'web-mobile',
      name: 'Web & Mobile Live',
      tagline: 'Web and mobile',
      description: 'Live web description',
      sortOrder: 1,
      createdAt: '',
      updatedAt: '',
    },
  ];

  const mapped = mapCmsDivisionsToPresentation(apiDivisions);
  assert.equal(mapped.length, 2);
  assert.equal(mapped[0]?.id, 'web-mobile');
  assert.equal(mapped[0]?.name, 'Web & Mobile Live');
  assert.equal(mapped[1]?.id, 'automation');
  assert.deepEqual(mapCmsDivisionsToPresentation([]), []);
});

test('mapCmsServicesToPresentation sorts by sortOrder, handles missing division, and preserves empty arrays', () => {
  const apiServices: CmsService[] = [
    {
      id: 's2',
      divisionId: 'd2',
      slug: 'custom-slug',
      title: 'Second Service',
      summary: 'Summary 2',
      status: 'PUBLISHED',
      sortOrder: 2,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 's1',
      divisionId: 'd1',
      slug: 'custom-digital-platforms',
      title: 'First Service',
      summary: 'Summary 1',
      status: 'PUBLISHED',
      sortOrder: 1,
      createdAt: '',
      updatedAt: '',
      division: {
        id: 'd1',
        slug: 'web-mobile',
        name: 'Web & Mobile',
        tagline: '',
        description: '',
        sortOrder: 0,
        createdAt: '',
        updatedAt: '',
      },
    },
  ];

  const mapped = mapCmsServicesToPresentation(apiServices);
  assert.equal(mapped.length, 2);
  assert.equal(mapped[0]?.title, 'First Service');
  assert.equal(mapped[0]?.layoutRole, 'featured');
  assert.equal(mapped[0]?.divisionLabel, 'Web & Mobile');
  assert.equal(mapped[1]?.title, 'Second Service');
  assert.equal(mapped[1]?.divisionLabel, 'AMRIX Tech');
  assert.deepEqual(mapCmsServicesToPresentation([]), []);
  assert.deepEqual(sortBySortOrder([]), []);
});

test('loadCmsResource uses static fallback when unconfigured or failed, and keeps empty []', async () => {
  const ctrl = new AbortController();
  let result = STATIC_CMS_DIVISIONS;
  let errMsg = '';

  // Unconfigured -> static fallback, zero requests
  let fetched = false;
  await loadCmsResource({
    apiConfigured: false,
    loader: async () => {
      fetched = true;
      return [];
    },
    fallback: STATIC_CMS_DIVISIONS,
    signal: ctrl.signal,
    isCurrent: () => true,
    onSuccess: (v) => {
      result = v;
    },
    onError: () => {},
  });
  assert.equal(fetched, false);
  assert.equal(result.length, 5);

  // Request failure -> static fallback + safe error
  await loadCmsResource({
    apiConfigured: true,
    loader: async () => {
      throw new ApiClientError(500, 'DB down', 'INTERNAL_ERROR');
    },
    fallback: STATIC_CMS_SERVICES,
    signal: ctrl.signal,
    isCurrent: () => true,
    onSuccess: () => {},
    onError: (fb, msg) => {
      assert.equal(fb.length, 6);
      errMsg = msg;
    },
  });
  assert.equal(errMsg, 'Content is temporarily unavailable.');

  // Valid empty array stays empty
  let emptyResult: CmsService[] = STATIC_CMS_SERVICES;
  await loadCmsResource({
    apiConfigured: true,
    loader: async () => [],
    fallback: STATIC_CMS_SERVICES,
    signal: ctrl.signal,
    isCurrent: () => true,
    onSuccess: (v) => {
      emptyResult = v;
    },
    onError: () => {},
  });
  assert.deepEqual(emptyResult, []);
});

test('loadSharedCms deduplicates concurrent calls and caches by key', async () => {
  clearCmsCache();
  let calls = 0;

  const [a, b] = await Promise.all([
    loadSharedCms('divisions', async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 15));
      return ['div-a'];
    }),
    loadSharedCms('divisions', async () => {
      calls += 1;
      return ['div-b'];
    }),
  ]);

  assert.equal(calls, 1);
  assert.deepEqual(a, ['div-a']);
  assert.deepEqual(b, ['div-a']);

  const c = await loadSharedCms('divisions', async () => {
    calls += 1;
    return ['div-c'];
  });
  assert.equal(calls, 1);
  assert.deepEqual(c, ['div-a']);
  clearCmsCache();
});
