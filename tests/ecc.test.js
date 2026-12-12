const { test } = require('node:test');
const assert = require('node:assert/strict');
const { curve, trace, format } = require('../lessons/ecc.js');

const example = curve(2, 2, 17);
const P = { x: 5, y: 1 };
const Q = { x: 10, y: 6 };
const inputs = { curve: example, P, Q, u: 3, v: 7 };

test('only nonsingular classroom curves are allowed', () => {
  for (const args of [
    [0, 0, 17], [-3, 2, 11], [2, 3, 11], [10, 2, 13], [2, -10, 19],
    [1.5, 0, 23], [2, '2', 17], [2, 2, 29], [2, 2, 15],
  ]) {
    assert.throws(() => curve(...args), RangeError);
  }
});

test('the example has 18 finite points and a base of order 19', () => {
  assert.equal(example.points.length, 18);
  assert.deepEqual(example.G, P);
  assert.equal(example.order, 19);
  assert.deepEqual(example.add(null, P), P);
  assert.deepEqual(example.add(P, null), P);
  assert.deepEqual(example.add(P, P), { x: 6, y: 3 });
  assert.deepEqual(example.add(Q, P), { x: 3, y: 1 });
  assert.equal(example.multiply(0, P), null);
  assert.deepEqual(example.multiply(18, P), { x: 5, y: 16 });
  assert.equal(example.multiply(19, P), null);
  assert.equal(format(null), '∞');
  assert.equal(format(P), '(5, 1)');
});

test('each prime supports negative coefficients and a base of maximal order', () => {
  for (const [p, size, order] of [[11, 12, 6], [13, 8, 4], [17, 16, 4], [19, 20, 10], [23, 24, 12]]) {
    const c = curve(-1, 0, p);
    assert.equal(c.points.length, size - 1);
    assert.equal(new Set(c.points.map(format)).size, size - 1);
    for (const { x, y } of c.points) {
      assert.ok(x >= 0 && x < p && y >= 0 && y < p);
      assert.equal(y ** 2 % p, (x ** 3 - x) % p);
    }
    assert.equal(c.order, order);
    assert.ok(c.points.some(point => format(point) === format(c.G)));
    assert.equal(c.multiply(order, c.G), null);
    for (let k = 1; k < order; k++) assert.notEqual(c.multiply(k, c.G), null);
  }
});

test('the worked examples show modular arithmetic, and only A and B travel', () => {
  const steps = trace(inputs);
  assert.deepEqual(steps.map(step => format(step.focus)), [
    '(5, 1)', '(3, 1)', '(6, 3)', '(10, 6)', '(10, 6)', '(0, 6)', '(6, 3)', '(6, 3)',
  ]);
  assert.match(steps[1].calculation, /5 × 7.*1 mod 17/);
  assert.match(steps[2].calculation, /2 × 9.*1 mod 17/);
  assert.match(steps[3].calculation, /2G.*\(6, 3\)/);
  assert.deepEqual(steps.map(step => step.message?.text), [
    undefined, undefined, undefined, undefined, 'A = (10, 6)', 'B = (0, 6)', undefined, undefined,
  ]);
  assert.deepEqual(steps[4].alice, [null, null]);
  assert.deepEqual(steps[4].bob, ['(10, 6)', null]);
  assert.deepEqual(steps[6].alice, ['(0, 6)', '(6, 3)']);
  assert.deepEqual(steps[6].bob, ['(10, 6)', null]);
  assert.deepEqual(steps[7].bob, ['(10, 6)', '(6, 3)']);
  assert.doesNotMatch(steps[7].explanation, /not secret|unusable/);
  assert.deepEqual(trace({ ...inputs, P: Q, Q }).slice(3), steps.slice(3));
  assert.deepEqual(trace({ ...inputs, Q: P })[1].focus, steps[2].focus);
});

test('inverse pairs and vertical tangents have no finite sum', () => {
  const pair = trace({ ...inputs, Q: { x: 5, y: 16 } })[1];
  assert.equal(pair.focus, null);
  assert.match(pair.explanation, /inverse/i);
  const zero = { x: 0, y: 0 };
  const vertical = trace({ ...inputs, curve: curve(-1, 0, 11), P: zero, Q: zero });
  for (const step of vertical.slice(1, 3)) {
    assert.equal(step.focus, null);
    assert.match(step.explanation, /y = 0/);
    assert.match(step.calculation, /∞/);
  }
});

test('both sides flag infinity even when the two public points are finite', () => {
  const c = curve(-1, 0, 11);
  assert.equal(c.order, 6);
  for (const [u, v] of [[2, 3], [6, 1], [1, 12]]) {
    const steps = trace({ curve: c, P: c.G, Q: c.G, u, v });
    if (u === 6) assert.match(steps[4].explanation, /∞/);
    if (v === 12) assert.match(steps[5].explanation, /∞/);
    for (const step of steps.slice(6)) {
      assert.equal(step.focus, null);
      assert.match(step.explanation, /unusable/);
    }
    assert.equal(steps[7].alice[1], '∞');
    assert.equal(steps[7].bob[1], '∞');
  }
});

test('all classroom multipliers agree, with a warning if the result is public', () => {
  for (let u = 1; u <= 18; u++) {
    const results = new Set();
    for (let v = 1; v <= 18; v++) {
      const last = trace({ ...inputs, u, v }).at(-1);
      assert.equal(last.alice[1], last.bob[1]);
      results.add(last.alice[1]);
      if (u === 1 || v === 1) assert.match(last.explanation, /not secret/);
    }
    assert.deepEqual(results, new Set(example.points.map(format)));
  }
});
