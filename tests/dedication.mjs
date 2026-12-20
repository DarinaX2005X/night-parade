import test from 'node:test';
import assert from 'node:assert/strict';
import { createLetterShop, demoLetter, simulatedObservation } from '../src/dedication.mjs';

const expected = part => ({ part, gig: 'night-letters', edition: 1 });

function expectNoRelease(observation) {
  const shop = createLetterShop();
  assert.equal(shop.observe(observation), 'rejected');
  assert.equal(shop.score('brass'), undefined);
  assert.equal(shop.score('keys'), undefined);
}

test('both commissions expose only immutable public music metadata', () => {
  for (const part of ['brass', 'keys']) {
    const release = demoLetter(part);
    assert.deepEqual(release, expected(part));
    assert.deepEqual(Reflect.ownKeys(release).sort(), ['edition', 'gig', 'part']);
    assert.equal(Object.isFrozen(release), true);
    assert.strictEqual(demoLetter(part), release);
    assert.deepEqual(JSON.parse(JSON.stringify(release)), expected(part));
  }
  for (const part of ['bass', 'BRASS', '__proto__', null, { part: 'keys' }]) {
    assert.throws(() => demoLetter(part), RangeError);
  }
});

test('first and second confirmations wait, third releases one answer', () => {
  const shop = createLetterShop();
  const note = simulatedObservation('keys');
  for (const tip of [note.height, note.height + 1]) {
    assert.equal(shop.observe({ ...note, tip }), 'pending');
    assert.equal(shop.score('keys'), undefined);
  }
  assert.equal(shop.observe(note), 'published');
  assert.deepEqual(shop.score('keys'), expected('keys'));
  assert.equal(shop.score('brass'), undefined);
});

test('rescan is idempotent, output reuse fails, extra payment held for review', () => {
  const shop = createLetterShop(), note = simulatedObservation('brass');
  assert.equal(shop.observe(note), 'published');
  const first = shop.score('brass');
  assert.equal(shop.observe({ ...note, tip: 425 }), 'duplicate');
  assert.equal(shop.observe({ ...note, tx: 'demo-extra' }), 'review');
  const other = { ...simulatedObservation('keys'), tx: note.tx };
  assert.equal(shop.observe(other), 'rejected');
  assert.equal(shop.score('keys'), undefined);
  assert.equal(shop.observe({ ...other, index: 1 }), 'published');
  assert.strictEqual(shop.score('brass'), first);
});

test('wrong recipient, network, pool, shielding, value, mining window or extra fields fail', () => {
  const note = simulatedObservation('brass');
  for (const change of [
    { receiver: 'fixture-other' }, { receiver: simulatedObservation('keys').receiver },
    { network: 'mainnet' }, { pool: 'transparent' }, { shieldedOnly: false },
    { zatoshis: 999999 }, { zatoshis: 1000001 }, { zatoshis: '1000000' },
    { height: 399 }, { height: 421, tip: 423 }, { tip: 399 }, { tip: NaN },
    { tx: '' }, { index: -1 }, { index: 0.5 }, { privateField: 'fixture' }
  ]) expectNoRelease({ ...note, ...change });
  expectNoRelease(null);
  const { memo, ...incomplete } = note;
  expectNoRelease(incomplete);
});

test('memo requires exact version, part, reservation and all 512 bytes', () => {
  const note = simulatedObservation('brass');
  for (const text of ['NL|2|brass|T01', 'NL|1|keys|T01', 'NL|1|brass|T02',
    'NL|1|brass|T01|extra', 'NL|1|brass|T01\0hidden', '']) {
    const memo = new Uint8Array(512);
    memo.set(new TextEncoder().encode(text));
    expectNoRelease({ ...note, memo });
  }
  for (const memo of [simulatedObservation('keys').memo, note.memo.slice(0, 511),
    new Uint8Array(513), 'NL|1|brass|T01', null]) expectNoRelease({ ...note, memo });
});

test('a different valid note leaves exactly the same independent guest view', () => {
  const shop = createLetterShop(), note = simulatedObservation('keys');
  assert.equal(shop.observe({ ...note, tx: 'fixture-fresh', index: 3, height: 420, tip: 422 }), 'published');
  note.memo.fill(255);
  assert.deepEqual(shop.score('keys'), expected('keys'));
  assert.equal(createLetterShop().score('keys'), undefined);
});
