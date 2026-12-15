import assert from 'node:assert/strict';
import test from 'node:test';
import { env } from '../src/config/env';
import { ApiClientError, apiRequest } from '../src/lib/apiClient';
import { adminApi } from '../src/lib/api/adminApi';
import { portalApi } from '../src/lib/api/portalApi';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('portalApi and adminApi send exact DTO payloads matching backend controllers', async () => {
  const originalFetch = globalThis.fetch;
  const originalBase = env.apiBaseUrl;
  (env as { apiBaseUrl: string }).apiBaseUrl = 'https://api.example.test/api/v1';

  const recorded: { url: string; method?: string; body: unknown }[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    recorded.push({
      url: String(input),
      method: init?.method,
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    });
    return jsonResponse({ success: true, data: {} });
  }) as typeof fetch;

  try {
    await portalApi.addTicketMessage('tkt-1', 'Customer reply');
    await portalApi.activateLicense({
      licenseKey: 'AMRIX-1234',
      deviceHash: 'hash-abc',
      deviceLabel: 'Laptop',
    });
    await portalApi.createOrder({ items: [{ productId: 'prod-1', quantity: 1 }] });
    await adminApi.addProjectUpdate('proj-1', {
      title: 'Milestone 1',
      message: 'Completed',
    });
    await adminApi.replyTicket('tkt-1', 'Staff reply');

    assert.deepEqual(recorded[0]?.body, { body: 'Customer reply' });
    assert.deepEqual(recorded[1]?.body, {
      licenseKey: 'AMRIX-1234',
      deviceHash: 'hash-abc',
      deviceLabel: 'Laptop',
    });
    assert.deepEqual(recorded[2]?.body, {
      items: [{ productId: 'prod-1', quantity: 1 }],
    });
    assert.deepEqual(recorded[3]?.body, {
      title: 'Milestone 1',
      message: 'Completed',
    });
    assert.deepEqual(recorded[4]?.body, { body: 'Staff reply' });
  } finally {
    globalThis.fetch = originalFetch;
    (env as { apiBaseUrl: string }).apiBaseUrl = originalBase;
  }
});

test('apiRequest rejects with REQUEST_TIMEOUT when timeoutMs elapses', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        reject(new DOMException('Aborted', 'AbortError'));
      });
    })) as typeof fetch;

  try {
    await assert.rejects(
      () =>
        apiRequest('/health', {
          baseUrl: 'https://api.example.test/api/v1',
          timeoutMs: 15,
        }),
      (err: unknown) =>
        err instanceof ApiClientError &&
        err.status === 408 &&
        err.code === 'REQUEST_TIMEOUT'
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
