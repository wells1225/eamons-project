const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { cp, mkdtemp, rm, writeFile } = require('node:fs/promises');
const { homedir } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

test('offline Firefox lesson', { timeout: 60000 }, async t => {
  const driver = spawn('geckodriver', ['--port', '0']);
  let root;
  t.after(async () => {
    try {
      if (root) await request(root, undefined, 'DELETE');
    } finally {
      driver.kill();
    }
  });
  const [line] = await once(driver.stdout, 'data');
  const host = line.toString().match(/127\.0\.0\.1:\d+/)?.[0];
  assert.ok(host, 'geckodriver must listen on localhost');

  async function request(path, body, method = 'POST') {
    const response = await fetch('http://' + host + path, {
      method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' },
    });
    const { value } = await response.json();
    if (!response.ok) throw new Error(value.error + ': ' + value.message);
    return value;
  }
  const session = await request('/session', {
    capabilities: { alwaysMatch: {
      'moz:firefoxOptions': {
        args: ['-headless'],
        prefs: { 'ui.prefersReducedMotion': 1, 'network.offline': true },
      },
    } },
  });
  root = '/session/' + session.sessionId;
  const run = script => request(root + '/execute/sync', { script, args: [] });
  const click = selector => run(`document.querySelector('${selector}').click()`);
  const read = selector => run(`return document.querySelector('${selector}').textContent.trim()`);
  const resize = (width, height) => request(root + '/window/rect', { width, height });
  const screenshot = async name => {
    if (!process.env.LAB_SCREENSHOTS) return;
    const png = await request(root + '/screenshot', undefined, 'GET');
    await writeFile(process.env.LAB_SCREENSHOTS + '/' + name + '.png', Buffer.from(png, 'base64'));
  };
  const folder = await mkdtemp(join(homedir(), 'cipher-lab-'));
  t.after(() => rm(folder, { recursive: true }));
  for (const file of ['index.html', 'lab.js', 'styles.css', 'assets', 'lessons']) {
    await cp(file, join(folder, file), { recursive: true });
  }
  await resize(1366, 900);
  await request(root + '/url', { url: pathToFileURL(join(folder, 'index.html')).href });
  assert.equal(await read('#title'), 'Diffie–Hellman');
  await screenshot('desktop');
  await resize(1280, 800);
  assert.ok(await run('return document.querySelector("#play").getBoundingClientRect().bottom <= innerHeight'));
  await resize(1366, 900);
  await click('#next');
  assert.equal(await read('#messages .alice'), 'A = 8');
  await click('#play');
  await click('#alice [data-change="1"]');
  assert.equal(await read('#play'), 'Play');
  assert.equal(await read('#count'), 'Step 1 of 5');
  assert.equal(await read('#messages .alice'), 'A');
  assert.equal(await read('#bob dd'), '—');
  await click('#messages .alice');
  assert.equal(await read('.math strong'), '5 to the power of 7 mod 23 = 17');
  assert.equal(await read('.math strong sup'), '7');
  await click('#steps .step:last-child button');
  assert.equal(await read('#bob dd'), '17');
  assert.equal(await read('#bob dl div:last-child dd'), '15');
  assert.equal(await read('#alice dl div:last-child dd'), '15');

  await run('document.querySelector("#a").value = "1"; document.querySelector("#a").dispatchEvent(new Event("input"))');
  await click('#steps .step:last-child button');
  assert.match(await read('.details:not([hidden]) p'), /19 matches public B/);
  for (const person of ['#alice', '#bob']) {
    assert.equal(await read(person + ' dl div:last-child dt'), 'Shared s');
    assert.equal(await read(person + ' dl div:last-child dd'), '19');
  }

  for (const value of ['', '0', '22', '5.4', '-2', '4e0']) {
    await run(`const box = document.querySelector('#a'); box.value = '${value}'; box.dispatchEvent(new Event('input'))`);
    assert.ok(await read('#error'));
    assert.equal(await read('#messages'), '');
    assert.equal(await read('#bob dl div:last-child dd'), '—');
    assert.ok(await run('return document.querySelector("#play").disabled'));
  }
  await click('#alice [data-change="1"]');
  assert.equal(await read('#error'), '');

  async function checkEdits(selector, first, second) {
    const times = await request(root + '/execute/async', { args: [selector, first, second], script: `
      const [selector, first, second, done] = arguments;
      const samples = [], box = document.querySelector(selector);
      function edit() {
        const [value, expected] = samples.length % 2 ? first : second;
        const start = performance.now();
        box.value = value;
        box.dispatchEvent(new Event('input'));
        requestAnimationFrame(() => requestAnimationFrame(() => {
          samples.push(performance.now() - start);
          document.querySelector('.packet.alice').click();
          const actual = document.querySelector('.packet.alice').textContent;
          if (actual !== expected) return done([]);
          if (samples.length === 10) done(samples);
          else requestAnimationFrame(edit);
        }));
      }
      requestAnimationFrame(edit);
    ` });
    assert.equal(times.length, 10);
    times.sort((a, b) => a - b);
    const median = (times[4] + times[5]) / 2;
    t.diagnostic(`${selector} 10 edits through two animation frames, median ${median} ms, range ${times[0]}–${times[9]} ms`);
    assert.ok(median <= 100, 'median over 100 ms');
  }
  await checkEdits('#a', ['6', 'A = 8'], ['7', 'A = 17']);

  const press = value => request(root + '/actions', { actions: [{
    type: 'key', id: 'keyboard', actions: [{ type: 'keyDown', value }, { type: 'keyUp', value }],
  }] });
  await press('\uE014');
  assert.equal(await read('#count'), 'Step 3 of 5');
  await press('\uE012');
  assert.equal(await read('#count'), 'Step 2 of 5');
  await run('document.querySelector("#a").focus()');
  await press('\uE014');
  assert.equal(await read('#count'), 'Step 2 of 5');
  await run('document.activeElement.blur()');
  await press(' ');
  assert.equal(await read('#play'), 'Pause');
  await click('#rsa');
  assert.equal(await read('#play'), 'Play');
  assert.equal(await read('#count'), 'Step 1 of 5');
  assert.equal(await read('.math strong'), '5 × 11 = 55');
  const labels = await run(`return [...document.querySelectorAll('.packet')].map(button =>
    button.getAttribute('aria-label'))`);
  assert.deepEqual({
    privatePrimes: /Bob’s private primes.*p = 5.*q = 11/.test(await read('#parameters')),
    publicKey: labels[0].includes('(n, e)'),
    ciphertext: /\bc\b/.test(labels[1]),
  }, { privatePrimes: true, publicKey: true, ciphertext: true });
  await click('.packet.bob');
  assert.equal(await read('.math strong'), '(55, 3)');
  await click('.packet.alice');
  assert.equal(await read('.packet.alice'), 'c = 13');
  assert.equal(await read('.math strong sup'), '3');
  assert.equal(await run(`return getComputedStyle(document.querySelector('.packet.alice span')).animationName`), 'none');
  assert.ok(await run(`return matchMedia('(prefers-reduced-motion: reduce)').matches`));
  await click('#play');
  await new Promise(resolve => setTimeout(resolve, 4900));
  assert.equal(await read('#play'), 'Play');
  assert.equal(await read('#bob dl div:last-child dd'), '7');
  assert.equal(await read('.math strong sup'), '27');
  await screenshot('rsa');
  await checkEdits('#m', ['7', 'c = 13'], ['8', 'c = 17']);
  await click('#reset');
  await click('#dh');
  await click('#play');
  await click('#rsa');
  for (let i = 0; i < 5; i++) await click('#play');
  await new Promise(resolve => setTimeout(resolve, 4900));
  assert.equal(await read('#count'), 'Step 2 of 5', 'one timer after repeated play, pause and switch');
  await click('#guide');
  assert.equal(await read('#play'), 'Play');
  await press('\uE014');
  assert.equal(await read('#count'), 'Step 2 of 5');
  await press('\uE00C');
  assert.ok(await run('return !document.querySelector("dialog").open'));
  await run('document.querySelector("#m").value = "55"; document.querySelector("#m").dispatchEvent(new Event("input"))');
  assert.ok(await read('#error'));
  assert.equal(await read('#messages'), '');
  assert.deepEqual(await run(`return performance.getEntriesByType('resource')
    .filter(entry => !entry.name.startsWith('file:')).map(entry => entry.name)`), []);

  await resize(1280, 1300);
  for (const width of [320, 390, 768, 924, 1200]) {
    const wrapper = join(folder, 'screen.html');
    await writeFile(wrapper, `<!doctype html><body style="margin:0"><iframe style="border:none" src="index.html" width="${width}" height="1350"></iframe>`);
    await request(root + '/url', { url: pathToFileURL(wrapper).href + '?' + width });
    await request(root + '/frame', { id: 0 });
    assert.equal(await run('return innerWidth'), width);
    for (const selector of ['#dh', '#rsa']) {
      await click(selector);
      for (let i = 0; i < 5; i++) {
        if (i) await click('#next');
        assert.equal(await read('#count'), `Step ${i + 1} of 5`);
        assert.ok(await run('return document.querySelector(".math").getBoundingClientRect().width > 0'));
        const overflow = await run(`return [...document.querySelectorAll('html, .heading, #parameters, .person, .values, .math, .step, .controls, .private, dl div')]
          .filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.className || el.tagName)`);
        assert.deepEqual(overflow, [], `${width}px ${selector} step ${i + 1}`);
      }
      if (width === 320 || width === 390) await screenshot('phone-' + width + selector.slice(1));
    }
    await request(root + '/frame', { id: null });
  }
});
