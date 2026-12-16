// Opt-in failure demonstration. Excluded from the ordinary api:test suite.
// CI executes this only when workflow_dispatch demonstrate_failure is true.
import { test } from 'node:test';
import assert from 'node:assert/strict';
test('DELIBERATE FAILURE DEMO: a failed test must block container release', () => {
  assert.equal(1, 2, 'Intentional demonstration; not a product defect');
});
