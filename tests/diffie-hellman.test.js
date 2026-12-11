const { test } = require('node:test');
const assert = require('node:assert/strict');
const { trace } = require('../lessons/diffie-hellman.js');

test('only public values travel, and each result appears when calculated', () => {
  const steps = trace({ a: 6, b: 15 });
  assert.deepEqual(steps.map(step => step.message?.text), [undefined, 'A = 8', 'B = 19', undefined, undefined]);
  assert.deepEqual(steps.map(step => step.alice), [[null, null], [null, null], [19, null], [19, 2], [19, 2]]);
  assert.deepEqual(steps.map(step => step.bob), [[null, null], [8, null], [8, null], [8, null], [8, 2]]);
  assert.equal(steps[1].calculation, '5^6 mod 23 = 8');
});

test('editing Alice changes A and both results', () => {
  const steps = trace({ a: 7, b: 15 });
  assert.equal(steps[1].message.text, 'A = 17');
  assert.equal(steps[2].message.text, 'B = 19');
  assert.deepEqual(steps.at(-1).alice, [19, 15]);
  assert.deepEqual(steps.at(-1).bob, [17, 15]);
});

test('both secret calculations flag a result already visible on the channel', () => {
  for (const [a, b, match] of [
    [1, 15, /19 matches public B\b/],
    [15, 1, /19 matches public A\b/],
    [1, 1, /5 matches public A and B\b/],
  ]) {
    for (const step of trace({ a, b }).slice(3)) {
      assert.match(step.explanation, match);
      assert.match(step.explanation, /not secret/i);
    }
  }
  const normal = trace({ a: 6, b: 15 });
  assert.doesNotMatch(normal[3].explanation, /not secret/i);
  assert.match(normal[4].explanation, /Both get 2.*a × b = b × a/);
});

test('every classroom exponent pair agrees', () => {
  for (let a = 1; a <= 21; a++) {
    for (let b = 1; b <= 21; b++) {
      const last = trace({ a, b }).at(-1);
      const shared = Number(5n ** BigInt(a * b) % 23n);
      assert.equal(last.alice[1], shared);
      assert.equal(last.bob[1], shared);
    }
  }
});
