const { test } = require('node:test');
const assert = require('node:assert/strict');
const { trace } = require('../lessons/rsa.js');

test('Bob sends the public key and Alice sends only the ciphertext', () => {
  const steps = trace({ m: 7 });
  assert.deepEqual(steps.map(step => step.message?.text), [undefined, undefined, '55, 3', 'c = 13', undefined]);
  assert.equal(steps[2].message.from, 'bob');
  assert.equal(steps[3].message.from, 'alice');
  assert.equal(steps[3].calculation, '7^3 mod 55 = 13');
  assert.deepEqual(steps[3].bob, [13, null]);
  assert.equal(steps[4].calculation, '13^27 mod 55 = 7');
  assert.deepEqual(steps[4].bob, [13, 7]);
});

test('all 55 messages round-trip, including zero and multiples of either prime', () => {
  for (let m = 0; m < 55; m++) {
    const last = trace({ m }).at(-1);
    assert.deepEqual(last.bob, [m ** 3 % 55, m]);
  }
});
