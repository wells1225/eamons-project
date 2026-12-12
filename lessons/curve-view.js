'use strict';

function realConstruction(a, b, double) {
  const cubic = x => x ** 3 + a * x + b;
  const turn = Math.sqrt(-a / 3);
  const bounds = a < 0 ? [-5, -turn, turn, 5] : [-5, 5];
  const roots = [];
  for (let i = 1; i < bounds.length; i++) {
    let lo = bounds[i - 1], hi = bounds[i];
    if (cubic(lo) * cubic(hi) > 0) continue;
    for (let j = 0; j < 48; j++) {
      const mid = (lo + hi) / 2;
      if (cubic(lo) * cubic(mid) <= 0) hi = mid;
      else lo = mid;
    }
    roots.push(lo);
  }
  const point = x => ({ x, y: Math.sqrt(Math.max(0, cubic(x))) });
  const left = Math.min(roots[0], 0) - 0.55;
  let best;
  for (const offset of [0.35, 0.75, 1.25, 2, 3, 4]) {
    const P = point(roots.at(-1) + offset);
    const Q = double ? P : point(P.x + 2);
    const slope = double ? (3 * P.x ** 2 + a) / (2 * P.y) : (Q.y - P.y) / (Q.x - P.x);
    const x = slope ** 2 - P.x - Q.x;
    const sum = { x, y: slope * (P.x - x) - P.y };
    const right = Math.max(Q.x, x, P.x + 1) + 0.65;
    const top = Math.max(point(right).y, Math.abs(sum.y), a < 0 ? point(-turn).y : 0) * 1.08;
    const spacing = Math.min(Math.abs(P.x - x) / (right - left), Math.abs(Q.x - x) / (right - left),
      Math.abs(sum.y) / top, P.y / top);
    if (!best || spacing > best.spacing) best = { P, Q, slope, sum, left, right, top, spacing };
  }
  return { ...best, roots, point };
}

function drawReal(a, b, double) {
  const { P, Q, slope, sum, roots, point, left, right, top } = realConstruction(a, b, double);
  const X = x => 16 + 268 * (x - left) / (right - left);
  const Y = y => 150 - 134 * y / top;
  const path = (start, end) => {
    const samples = Array.from({ length: 181 }, (_, i) => {
      const x = start + (end - start) * (1 - Math.cos(Math.PI * i / 180)) / 2;
      return point(x);
    });
    const branch = sign => samples.map(({ x, y }) => X(x).toFixed(2) + ',' + Y(sign * y).toFixed(2));
    return 'M' + branch(1).reverse().join(' ') + ' L' + branch(-1).join(' ');
  };
  const line = x => Y(P.y + slope * (x - P.x));
  const mark = ({ x, y }, label, color) => `
    <circle cx="${X(x)}" cy="${Y(y)}" r="5" fill="${color}"/>
    <text x="${X(x) + 8}" y="${Y(y) - 7}">${label}</text>`;
  byId('plot').innerHTML = `
    <path class="axis" d="M10 150H290 M${X(0)} 8V292"/>
    <text x="285" y="165">x</text><text x="${X(0) + 6}" y="14">y</text>
    <path class="continuous" d="${path(roots.at(-1), right)} ${roots.length === 3 ? path(roots[0], roots[1]) : ''}"/>
    <path class="secant" d="M16 ${line(left)} L284 ${line(right)}"/>
    <path class="reflection" d="M${X(sum.x)} ${Y(-sum.y)}V${Y(sum.y)}"/>
    <circle cx="${X(sum.x)}" cy="${Y(-sum.y)}" r="4" fill="white" stroke="#b45208"/>
    ${mark(P, 'P', '#08756c')}${double ? '' : mark(Q, 'Q', '#6741bd')}
    ${mark(sum, 'R', '#c45b07')}`;
  const pair = ({ x, y }) => `(${x.toFixed(2)}, ${y.toFixed(2)})`;
  byId('operation').textContent = double ? 'Double P with a tangent' : 'Add P and Q with a chord';
  byId('construction-note').textContent = double
    ? 'The tangent touches P twice, counting multiplicity. Its slope is (3x² + a) / (2y).'
    : 'Draw the line through P and Q. Its slope is the change in y divided by the change in x.';
  byId('real-math').textContent = `P ≈ ${pair(P)}\n` + (double ? '' : `Q ≈ ${pair(Q)}\n`) +
    `Slope ≈ ${slope.toFixed(3)}\nR = ${double ? '2P' : 'P + Q'} ≈ ${pair(sum)}`;
}

function createCurveView(recalculate) {
  const a = byId('coef-a'), b = byId('coef-b'), prime = byId('prime');
  const pList = byId('point-p'), qList = byId('point-q');
  let curve;
  let target;
  let real;
  let double;

  function choose(first, second, useSecond) {
    byId(first).setAttribute('aria-pressed', !useSecond);
    byId(second).setAttribute('aria-pressed', useSecond);
  }

  function editPoint(list) {
    target = list;
    choose('pick-p', 'pick-q', list === qList);
  }

  function updateCurve() {
    curve = null;
    const A = a.valueAsNumber, B = b.valueAsNumber;
    const invalid = [a, b].filter(input => !Number.isInteger(input.valueAsNumber) || !input.validity.valid);
    for (const input of [a, b]) input.setAttribute('aria-invalid', invalid.includes(input));
    let error = '';
    if (invalid.length) error = 'Enter whole coefficients from −9 to 9.';
    else if (real) {
      if (4 * A ** 3 + 27 * B ** 2 === 0) error = 'Singular real curve. Change a or b.';
      else drawReal(A, B, double);
    } else {
      try {
        curve = ecc.curve(A, B, Number(prime.value));
      } catch (e) {
        if (!(e instanceof RangeError)) throw e;
        error = e.message;
      }
    }
    const term = n => (n < 0 ? ' − ' : ' + ') + Math.abs(n);
    byId('equation').textContent = invalid.length ? 'y² = x³ + ax + b' :
      `y² ${real ? '=' : '≡'} x³${term(A)}x${term(B)}` + (real ? '' : ` mod ${prime.value}`);
    byId('curve-error').textContent = error;
    byId('geometry').hidden = !real || Boolean(error);
    byId('construction').hidden = !real || Boolean(error);
    byId('point-pickers').hidden = !curve;
    byId('parameters').textContent = curve ? `G = ${ecc.format(curve.G)} · order ${curve.order}` : '';
    if (error) byId('plot').replaceChildren();
    if (curve) {
      const { points, G } = curve;
      const index = point => points.findIndex(({ x, y }) => point.x === x && point.y === y);
      for (const list of [pList, qList]) {
        list.replaceChildren(...points.map((point, i) => new Option(ecc.format(point), i)));
      }
      pList.selectedIndex = index(G);
      const twice = curve.add(G, G);
      qList.selectedIndex = twice ? index(twice) : (pList.selectedIndex + 1) % points.length;
    }
    recalculate();
  }

  function mode(showReal) {
    real = showReal;
    choose('finite', 'real', real);
    byId('modulus').hidden = real;
    document.querySelector('.panels').classList.toggle('real', real);
    byId('diagram-title').lastChild.textContent = real ? ' Curve geometry' : ' Exchange diagram';
    updateCurve();
  }

  function reset() {
    a.value = b.value = 2;
    prime.value = 17;
    double = false;
    choose('chord', 'tangent', double);
    editPoint(pList);
    mode(false);
  }

  function inputs() {
    if (!curve) return null;
    return { curve, P: curve.points[pList.selectedIndex], Q: curve.points[qList.selectedIndex] };
  }

  function render(step) {
    if (!curve) return;
    const { P, Q } = inputs();
    const scale = i => 28 + i * 250 / (curve.p - 1);
    let grid = '';
    for (let i = 0; i < curve.p; i++) {
      const x = scale(i), y = 300 - x;
      grid += `<path class="grid" d="M${x} 22V272 M28 ${y}H278"/>`;
      if (i % (curve.p > 17 ? 4 : 2) === 0 || i === curve.p - 1) {
        grid += `<text x="${x}" y="290" text-anchor="middle">${i}</text>
          <text x="18" y="${y + 4}" text-anchor="end">${i}</text>`;
      }
    }
    const dots = curve.points.map((point, i) => {
      const color = point === P ? '#08756c' : point === Q ? '#6741bd' : '#3d6fe0';
      return `<circle data-point="${i}" cx="${scale(point.x)}" cy="${300 - scale(point.y)}" r="5" fill="${color}"><title>${ecc.format(point)}</title></circle>`;
    });
    const focus = step?.focus;
    byId('plot').innerHTML = grid + '<text x="288" y="276">x</text><text x="24" y="13">y</text>' +
      dots.join('') + (focus ? `<circle class="ring" cx="${scale(focus.x)}" cy="${300 - scale(focus.y)}" r="8"/>` : '');
    byId('point-result').textContent = step ? (focus ? `Orange ring · ${ecc.format(focus)}` : '∞ · Identity point off the grid') : '';
  }

  function showMultiples(detail, multiples) {
    const label = document.createElement('label');
    label.className = 'multiples';
    label.textContent = 'Trace each addition of G';
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = 1;
    slider.max = slider.value = multiples.length;
    const value = document.createElement('output');
    slider.oninput = () => {
      const i = Number(slider.value);
      const point = multiples[i - 1];
      value.textContent = `${i}G = ${ecc.format(point)}`;
      slider.setAttribute('aria-valuetext', value.textContent);
      render({ focus: point });
    };
    label.append(slider, value);
    detail.append(label);
    slider.oninput();
  }

  for (const field of [a, b, prime]) field.oninput = updateCurve;
  for (const list of [pList, qList]) list.onchange = () => { editPoint(list); recalculate(); };
  byId('pick-p').onclick = () => editPoint(pList);
  byId('pick-q').onclick = () => editPoint(qList);
  byId('plot').onclick = event => {
    if (event.target.dataset.point === undefined) return;
    target.selectedIndex = Number(event.target.dataset.point);
    recalculate();
  };
  byId('finite').onclick = () => { if (real) mode(false); };
  byId('real').onclick = () => { if (!real) mode(true); };
  for (const id of ['chord', 'tangent']) {
    byId(id).onclick = () => {
      double = id === 'tangent';
      choose('chord', 'tangent', double);
      updateCurve();
    };
  }
  return { reset, inputs, render, showMultiples };
}

if (typeof module !== 'undefined') module.exports = realConstruction;
