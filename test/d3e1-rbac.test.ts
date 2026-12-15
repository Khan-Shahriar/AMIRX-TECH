import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getAuthorizedAdminTabs,
  hasAdminTabAccess,
} from '../src/lib/adminRbac';

test('getAuthorizedAdminTabs maps each role to exact backend-permitted tabs', () => {
  assert.deepEqual(
    getAuthorizedAdminTabs(['super-administrator']).map((t) => t.id),
    [
      'overview',
      'inquiries',
      'projects',
      'tickets',
      'commerce',
      'cms',
      'users',
      'audit',
    ]
  );

  assert.deepEqual(
    getAuthorizedAdminTabs(['administrator']).map((t) => t.id),
    ['overview', 'inquiries', 'projects', 'tickets', 'commerce', 'cms', 'users']
  );

  assert.deepEqual(
    getAuthorizedAdminTabs(['project-manager']).map((t) => t.id),
    ['inquiries', 'projects']
  );

  assert.deepEqual(
    getAuthorizedAdminTabs(['support-staff']).map((t) => t.id),
    ['tickets']
  );

  assert.deepEqual(
    getAuthorizedAdminTabs(['content-manager']).map((t) => t.id),
    ['cms']
  );

  assert.deepEqual(getAuthorizedAdminTabs(['customer']), []);
  assert.deepEqual(getAuthorizedAdminTabs(undefined), []);
});

test('hasAdminTabAccess enforces super-administrator-only audit logs and role boundaries', () => {
  assert.equal(hasAdminTabAccess(['administrator'], 'audit'), false);
  assert.equal(hasAdminTabAccess(['super-administrator'], 'audit'), true);
  assert.equal(hasAdminTabAccess(['support-staff'], 'users'), false);
  assert.equal(hasAdminTabAccess(['support-staff'], 'tickets'), true);
  assert.equal(hasAdminTabAccess(['project-manager'], 'inquiries'), true);
  assert.equal(hasAdminTabAccess(['project-manager'], 'tickets'), false);
  assert.equal(hasAdminTabAccess(['content-manager'], 'cms'), true);
  assert.equal(hasAdminTabAccess(['content-manager'], 'commerce'), false);
});
