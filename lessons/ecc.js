'use strict';

function eccSum(P, Q, { a, p }) {
  if (!P || !Q) return { point: P || Q };
  const mod = n => ((n % p) + p) % p;
  const doubling = P.x === Q.x && P.y === Q.y;
  const denominator = mod(doubling ? 2 * P.y : Q.x - P.x);
  if (!denominator) return { point: null, doubling };

  const numerator = mod(doubling ? 3 * P.x ** 2 + a : Q.y - P.y);
  let inverse = 1;
  while (mod(denominator * inverse) !== 1) inverse++;
  const slope = mod(numerator * inverse);
  const x = mod(slope ** 2 - P.x - Q.x);
  const y = mod(slope * (P.x - x) - P.y);
  return { point: { x, y }, doubling, numerator, denominator, inverse, slope };
}

const ecc = {
  title: 'Elliptic curve cryptography',
  description: 'Explore point addition, then follow Alice and Bob’s Diffie–Hellman exchange (ECDH).',
  parameters: [],
  people: {
    alice: { input: { id: 'u', label: 'Private u', min: 1, max: 18, initial: 3 }, rows: ['Received B', 'Shared point'] },
    bob: { input: { id: 'v', label: 'Private v', min: 1, max: 18, initial: 7 }, rows: ['Received A', 'Shared point'] },
  },
  format(point) {
    return point ? `(${point.x}, ${point.y})` : '∞';
  },
  curve(a, b, p) {
    if (![a, b].every(n => Number.isInteger(n) && n >= -9 && n <= 9)) {
      throw new RangeError('Choose integers from −9 to 9 for a and b.');
    }
    if (![11, 13, 17, 19, 23].includes(p)) {
      throw new RangeError('Choose a prime p of 11, 13, 17, 19 or 23.');
    }
    if ((4 * a ** 3 + 27 * b ** 2) % p === 0) {
      throw new RangeError('This curve is singular. Change a, b or p to make the point rules work.');
    }

    const points = [];
    for (let x = 0; x < p; x++) {
      for (let y = 0; y < p; y++) {
        if ((y ** 2 - x ** 3 - a * x - b) % p === 0) points.push({ x, y });
      }
    }
    const add = (P, Q) => eccSum(P, Q, { a, p }).point;
    function multiply(k, P) {
      let result = null;
      for (let i = 0; i < k; i++) result = add(result, P);
      return result;
    }

    const candidates = a === 2 && b === 2 && p === 17
      ? points.filter(point => point.x === 5 && point.y === 1)
      : points;
    let G;
    let order = 0;
    for (const point of candidates) {
      let multiple = point;
      let n = 1;
      while (multiple) {
        multiple = add(multiple, point);
        n++;
      }
      if (n > order) {
        G = point;
        order = n;
      }
    }
    return { a, b, p, points, G, order, add, multiply };
  },
  trace({ u, v, curve, P, Q }) {
    const { a, b, p, G, order, multiply } = curve;
    const { format } = ecc;
    const signed = n => n < 0 ? `− ${-n}` : `+ ${n}`;
    function workedSum(title, left, right) {
      const { point, doubling, numerator, denominator, inverse, slope } = eccSum(left, right, curve);
      const sum = `${format(left)} + ${format(right)}`;
      const step = { title, focus: point, alice: [null, null], bob: [null, null] };
      if (!point) {
        return {
          ...step,
          explanation: doubling
            ? 'At y = 0 the tangent is vertical. The point is its own inverse, so doubling gives the point at infinity (∞).'
            : 'These points share x and their y values add to zero modulo p. They are inverses, so their sum is the point at infinity (∞).',
          formula: doubling ? '2y = 0, so 2P = ∞' : 'P + (−P) = ∞',
          calculation: `${sum} = ∞`,
        };
      }
      const fraction = doubling
        ? `(3 × ${left.x}² ${signed(a)}) / (2 × ${left.y})`
        : `(${right.y} − ${left.y}) / (${right.x} − ${left.x})`;
      return {
        ...step,
        explanation: `${doubling ? 'For equal points, use the tangent slope.' : 'Find the slope between the two points.'} To divide modulo ${p}, multiply by the denominator’s inverse. Reduce each coordinate modulo ${p}.`,
        formula: doubling ? 'm = (3x₁² + a) / (2y₁)' : 'm = (y₂ − y₁) / (x₂ − x₁)',
        calculation: `m = ${fraction}\n${denominator} × ${inverse} ≡ 1 mod ${p}\nm = ${numerator} × ${inverse} mod ${p} = ${slope}\n` +
          `x = (${slope}² − ${left.x} − ${right.x}) mod ${p} = ${point.x}\n` +
          `y = (${slope} × (${left.x} − ${point.x}) − ${left.y}) mod ${p} = ${point.y}\n${sum} = ${format(point)}`,
      };
    }

    const multiples = [null];
    for (let i = 1; i <= u; i++) multiples.push(curve.add(multiples[i - 1], G));
    const previous = multiples[u - 1];
    const A = multiples[u];
    const B = multiply(v, G);
    const alice = multiply(u, B);
    const bob = multiply(v, A);
    const publicA = format(A);
    const publicB = format(B);
    const result = format(alice);
    let warning = '';
    if (!A || !B) {
      warning = 'A public point is ∞. Multiplying ∞ always gives ∞, so this exchange is unusable.';
    } else if (!alice) {
      warning = `The product ${u} × ${v} is a multiple of ${order}, so the result is ∞. This exchange is unusable.`;
    } else if ([publicA, publicB, format(G)].includes(result)) {
      warning = 'The result matches a public point, so it is not secret.';
    }

    return [
      {
        title: 'Choose a curve and base point',
        explanation: 'The dots satisfy the equation using remainders modulo p. Everyone knows the curve and G. The order counts additions of G until we reach ∞, the point at infinity.',
        formula: 'y² ≡ x³ + ax + b (mod p)',
        calculation: `y² ≡ x³ ${signed(a)}x ${signed(b)} (mod ${p})\nG = ${format(G)}\nOrder = ${order}, so ${order}G = ∞`,
        focus: G, alice: [null, null], bob: [null, null],
      },
      workedSum('Add P + Q', P, Q),
      workedSum('Double P', P, P),
      {
        title: 'Multiply G by u',
        explanation: 'Scalar multiplication adds copies of the same point. Alice uses her private multiplier u. The practice points P and Q do not affect the exchange.',
        formula: 'A = uG',
        multiples: multiples.slice(1),
        calculation: u === 1 ? `1G = ${format(G)}`
          : `${u - 1}G = ${format(previous)}. ${u}G = ${format(previous)} + ${format(G)} = ${publicA}`,
        focus: A, alice: [null, null], bob: [null, null],
      },
      {
        title: 'Alice sends A',
        explanation: A ? 'Alice sends the point A to Bob and keeps u private.'
          : `Alice’s u is a multiple of the order ${order}. A = ∞ makes the exchange unusable. Try a different u.`,
        formula: 'A = uG',
        calculation: `A = ${u} × ${format(G)} = ${publicA}`,
        message: { from: 'alice', symbol: 'A', text: `A = ${publicA}` },
        focus: A, alice: [null, null], bob: [publicA, null],
      },
      {
        title: 'Bob sends B',
        explanation: B ? 'Bob uses his own multiplier v with the same base point. Anyone can see A and B.'
          : `Bob’s v is a multiple of the order ${order}. B = ∞ makes the exchange unusable. Try a different v.`,
        formula: 'B = vG',
        calculation: `B = ${v} × ${format(G)} = ${publicB}`,
        message: { from: 'bob', symbol: 'B', text: `B = ${publicB}` },
        focus: B, alice: [publicB, null], bob: [publicA, null],
      },
      {
        title: 'Alice computes uB',
        explanation: `Alice multiplies Bob’s point by u. ${warning || 'She keeps this result on her side.'}`,
        formula: 'uB = u(vG)',
        calculation: `${u} × ${publicB} = ${result}`,
        focus: alice, alice: [publicB, result], bob: [publicA, null],
      },
      {
        title: 'Bob computes vA',
        explanation: `Bob gets the same point because u × v = v × u. ${warning || 'These tiny curves are for practice only.'}`,
        formula: 'vA = v(uG) = u(vG) = uB',
        calculation: `${v} × ${publicA} = ${format(bob)}`,
        focus: bob, alice: [publicB, result], bob: [publicA, format(bob)],
      },
    ];
  },
};

if (typeof module !== 'undefined') module.exports = ecc;
