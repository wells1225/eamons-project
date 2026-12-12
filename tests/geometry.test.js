const { test } = require('node:test');
const assert = require('node:assert/strict');
const construct = require('../lessons/curve-view.js');

test('every real example shows distinct intersections and a reflected sum', () => {
  for (let a = -9; a <= 9; a++) {
    for (let b = -9; b <= 9; b++) {
      if (4 * a ** 3 + 27 * b ** 2 === 0) continue;
      for (const double of [false, true]) {
        const { P, Q, sum, roots, slope } = construct(a, b, double);
        const cubic = x => x ** 3 + a * x + b;
        assert.equal(roots.length, 4 * a ** 3 + 27 * b ** 2 < 0 ? 3 : 1);
        for (const x of roots) assert.ok(Math.abs(cubic(x)) < 1e-9);
        for (const { x, y } of [P, Q, sum]) assert.ok(Math.abs(y ** 2 - cubic(x)) < 1e-8);
        if (double) {
          assert.deepEqual(P, Q);
          assert.ok(Math.abs(2 * P.y * slope - 3 * P.x ** 2 - a) < 1e-9);
        } else {
          assert.ok(P.x < Q.x);
          assert.ok(Math.abs(P.y + slope * (Q.x - P.x) - Q.y) < 1e-9);
        }
        assert.ok(Math.abs(P.y + slope * (sum.x - P.x) + sum.y) < 1e-9);
        assert.ok(Math.abs(sum.x - P.x) > 0.1 && Math.abs(sum.x - Q.x) > 0.1, [a, b, double].join(','));
      }
    }
  }
});
