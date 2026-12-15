import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findArticleBySlug,
  formatArticleDate,
  formatCmsPrice,
  groupFaqsByCategory,
  splitArticleParagraphs,
} from '../src/lib/cmsHelpers';
import type { CmsArticle, CmsFaq } from '../src/lib/api/types';

test('formatCmsPrice converts cents to major currency units and formats intervals', () => {
  assert.equal(formatCmsPrice(2900, 'USD'), '$29.00');
  assert.equal(formatCmsPrice(999, 'usd', 'month'), '$9.99 / month');
  assert.equal(formatCmsPrice(0, 'USD', 'recurring'), '$0.00 / recurring');
  assert.equal(formatCmsPrice(1500, 'EUR', ' year '), '€15.00 / year');
});

test('formatArticleDate and splitArticleParagraphs handle nullable dates and plain-text body', () => {
  assert.equal(formatArticleDate(null), null);
  assert.equal(formatArticleDate('not-a-date'), null);
  assert.equal(formatArticleDate('2026-12-01T12:00:00.000Z'), 'Dec 1, 2026');

  assert.deepEqual(
    splitArticleParagraphs('First paragraph.\n\nSecond line 1\nSecond line 2\n\n\nThird.'),
    ['First paragraph.', 'Second line 1\nSecond line 2', 'Third.']
  );
  assert.deepEqual(splitArticleParagraphs(''), []);
});

test('findArticleBySlug resolves published articles and handles unknown or empty slugs', () => {
  const articles: CmsArticle[] = [
    {
      id: 'a1',
      slug: 'amrix-launch',
      category: 'Announcements',
      title: 'AMRIX Launch',
      excerpt: 'Summary',
      body: 'Body text',
      status: 'PUBLISHED',
      publishedAt: '2026-12-01T00:00:00.000Z',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ];

  assert.equal(findArticleBySlug(articles, 'amrix-launch')?.id, 'a1');
  assert.equal(findArticleBySlug(articles, 'missing-slug'), null);
  assert.equal(findArticleBySlug(articles, ''), null);
  assert.equal(findArticleBySlug([], 'amrix-launch'), null);
});

test('groupFaqsByCategory sorts by sortOrder and defaults empty categories to General', () => {
  const faqs: CmsFaq[] = [
    {
      id: 'f2',
      question: 'Second general?',
      answer: 'Yes.',
      category: '',
      sortOrder: 2,
      status: 'PUBLISHED',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'f3',
      question: 'Billing?',
      answer: 'Card or invoice.',
      category: 'Billing',
      sortOrder: 3,
      status: 'PUBLISHED',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'f1',
      question: 'First general?',
      answer: 'Yes.',
      category: '   ',
      sortOrder: 1,
      status: 'PUBLISHED',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ];

  const grouped = groupFaqsByCategory(faqs);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0]?.category, 'General');
  assert.deepEqual(
    grouped[0]?.items.map((i) => i.id),
    ['f1', 'f2']
  );
  assert.equal(grouped[1]?.category, 'Billing');
  assert.deepEqual(
    grouped[1]?.items.map((i) => i.id),
    ['f3']
  );
  assert.deepEqual(groupFaqsByCategory([]), []);
});
