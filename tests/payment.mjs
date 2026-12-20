import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createPayments } from '../server/payment.mjs';

const order = 'fixture-12345678-1234';
const env = {
  NP_ZCASH_NETWORK: 'testnet',
  NP_ZECD_COOKIE_FILE: fileURLToPath(new URL('../../../fictional/.cookie', import.meta.url))
};
const issue = /Testnet checkout unavailable/;
const fakeCookie = '__cookie__:fictional-test-value';
const hash = c => c.repeat(64);
const height = 4_250_000;

const price = 1_000_000;
const waiting = { status: 'waiting', confirmations: 0 };
const syncing = { status: 'syncing' };

// HTTP envelopes mirror zecd 0.11.0. Invented data only. No network, file or wallet access.
function fixture() {
  const state = {
    chain: {
      chain: 'test', blocks: height, headers: height, bestblockhash: hash('1'),
      time: Math.floor(Date.now() / 1000), warnings: '', initialblockdownload: false,
      upgrades: { '37a5165b': { name: 'NU6.3', status: 'active' } }
    },
    wallet: { private_keys_enabled: false, scanning: false, enhanced_through: height },
    owner: { ismine: true, isvalid_orchard: true, receiver_types: ['orchard'] },
    raw: {
      version: 6, txid: hash('2'), blockhash: hash('3'), height: height - 9, confirmations: 10,
      vin: [], vout: [], vShieldedSpend: [], vShieldedOutput: [], valueBalanceZat: 0,
      orchard: { actions: [], valueBalanceZat: 0 },
      ironwood: {
        actions: [{ cmx: hash('4') }, { cmx: hash('5') }], valueBalanceZat: 10000,
        flags: { enableSpends: true, enableOutputs: true }
      }
    },
    rows: [], calls: [], requests: [], receivers: new Map(), canonical: hash('3')
  };
  const readCookie = async () => fakeCookie;
  const request = async (url, options) => {
    state.requests.push({ url, options });
    const { id, method, params } = JSON.parse(options.body, (key, value, ctx) =>
      key === '2' && typeof value === 'number' ? JSON.rawJSON(ctx.source) : value);
    state.calls.push({ method, params });
    const handlers = {
      getblockchaininfo: () => state.chain,
      getwalletinfo: () => state.wallet,
      z_getaddressforaccount: () => {
        const index = params[2];
        if (!state.receivers.has(index.rawJSON)) {
          state.receivers.set(index.rawJSON, 'utest1' + ('qrs'[state.receivers.size]).repeat(104));
        }
        state.receiver = { address: state.receivers.get(index.rawJSON), diversifier_index: index };
        return { account: 0, receiver_types: ['orchard'], ...state.receiver };
      },
      getaddressinfo: () => ({ ...state.receiver, ...state.owner }),
      z_listtransactions: () => state.rows.slice(params[1], params[1] + params[0]),
      getblockhash: () => state.canonical,
      getrawtransaction: () => state.raw
    };
    const result = handlers[method]();
    const reply = { id, result, error: null };
    state.adjust?.(method, reply);
    return new Response(JSON.stringify(reply));
  };
  const payments = createPayments(env, { readCookie, request });
  state.invoice = (key = order) => payments.invoice(key, price);
  state.inspect = (key = order, options) => payments.inspect(key, { amount: price, need: 3, ...options });
  state.probe = () => payments.probe();
  state.receive = async (changes = {}) => {
    const { memo, address } = await state.invoice();
    const note = {
      address, diversifier_index: state.receiver.diversifier_index, txid: state.raw.txid,
      amountZat: 1_000_000, memo: Buffer.from(memo).toString('hex'), memoStr: memo,
      category: 'receive', pool: 'ironwood', change: false, outgoing: false, status: 'mined',
      blockheight: height - 9, blocktime: Math.floor(Date.now() / 1000) - 250, confirmations: 10, blockhash: state.raw.blockhash,
      outindex: 1, walletconflicts: [], ...changes
    };
    state.rows.push(note);
    return note;
  };
  return state;
}

test('disabled by default and for non-testnet, relative or repo cookie paths', async () => {
  for (const config of [{}, { ...env, NP_ZCASH_NETWORK: 'mainnet' },
    { ...env, NP_ZECD_COOKIE_FILE: './.cookie' },
    { ...env, NP_ZECD_COOKIE_FILE: fileURLToPath(new URL('../.cookie', import.meta.url)) }]) {
    const p = createPayments(config);
    assert.equal(p.ready, false);
    await assert.rejects(p.invoice(order, price), issue);
    await assert.rejects(p.inspect(order, { amount: price }), issue);
    assert.deepEqual(await p.probe(), { ok: false, reason: 'not_configured', height: null });
  }
  const f = fixture();
  await assert.rejects(f.invoice('bad\nreference'), issue);
  for (const amount of [undefined, 0, -1, 1.5, '1000000', 10_000_001])
    await assert.rejects(f.inspect(order, { amount }), issue);
  assert.equal(f.calls.length, 0);
});

test('ZIP 321 invoice is stable per order and uses exact integer diversifiers over loopback', async () => {
  const f = fixture();
  const original = await f.invoice();
  const index = f.receiver.diversifier_index.rawJSON;
  assert.ok(BigInt(index) > BigInt(Number.MAX_SAFE_INTEGER) && BigInt(index) < 2n ** 88n);
  assert.deepEqual(await f.invoice(), original);
  const next = await f.invoice(order + '-2');
  assert.notEqual(original.address, next.address);
  assert.notEqual(original.memo, next.memo);
  assert.notEqual(f.receiver.diversifier_index.rawJSON, index);
  assert.equal(original.amount, '0.01000000');
  assert.equal(original.uri, 'zcash:' + original.address + '?amount=0.01000000&memo=' +
    Buffer.from(original.memo).toString('base64url'));
  assert.ok(!original.memo.includes(order));
  for (const { url, options } of f.requests) {
    assert.equal(url, 'http://127.0.0.1:18232/');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.authorization, 'Basic ' + Buffer.from(fakeCookie).toString('base64'));
    assert.ok(!options.body.includes(order));
  }
});

test('repeated inspection returns one stable internal output reference without wallet fields', async () => {
  const f = fixture();
  const note = await f.receive();
  const receipt = await f.inspect();
  assert.equal(receipt.status, 'paid');
  assert.match(receipt.reference, /^[0-9a-f]{64}$/);
  assert.deepEqual(Object.keys(receipt), ['status', 'confirmations', 'reference', 'extra']);
  assert.notEqual(receipt.reference, note.txid);
  note.memo = note.memo.padEnd(1024, '0');
  assert.deepEqual(await f.inspect(), receipt);
  assert.deepEqual(await f.inspect(order + '-2'), waiting);
  assert.deepEqual(f.calls.find(c => c.method === 'getrawtransaction').params, [note.txid, true]);
  assert.deepEqual(f.calls.find(c => c.method === 'getblockhash').params, [note.blockheight]);
});

test('wrong network, signer, ownership or receiver types never produce an invoice', async () => {
  for (const change of [
    f => f.chain.chain = 'main', f => f.chain.chain = 'regtest',
    f => f.wallet.private_keys_enabled = true, f => f.wallet.fetch_memos = false,
    f => f.owner.ismine = false, f => f.owner.diversifier_index = 1,
    f => f.owner.receiver_types = ['orchard', 'transparent']
  ]) {
    const f = fixture();
    change(f);
    await assert.rejects(f.invoice(), issue);
    await assert.rejects(f.inspect(), issue);
  }
});

test('a wallet still reading the last block can give an address but never confirms a payment', async () => {
  for (const [change, usable] of [
    [f => f.chain.headers += 3, true], [f => f.chain.initialblockdownload = true, true],
    [f => f.wallet.enhanced_through = null, true], [f => f.wallet.scanning = { pending_enhancements: 1 }, true],
    [f => f.chain.headers += 4, false], [f => f.chain.headers = null, false],
    [f => f.chain.time -= 1900, false], [f => f.chain.warnings = 'network mismatch', false]
  ]) {
    const f = fixture();
    assert.deepEqual(await f.probe(), { ok: true, reason: null, height });
    await f.receive();
    change(f);
    assert.deepEqual(await f.inspect(), syncing);
    assert.deepEqual(await f.probe(), { ok: usable, reason: usable ? null : 'behind', height });
    if (usable) assert.match((await f.invoice()).uri, /^zcash:utest1/);
    else await assert.rejects(f.invoice(), issue);
  }
});

test('a buyer sees the note at once, then each confirmation, then paid at the agreed depth', async () => {
  const f = fixture();
  assert.deepEqual(await f.inspect(), waiting);
  const note = await f.receive({ status: 'waiting', confirmations: 0, blockheight: undefined, blockhash: undefined });
  assert.deepEqual(await f.inspect(), { status: 'seen', confirmations: 0, extra: 0 });
  for (const depth of [1, 2]) {
    Object.assign(note, { status: 'mined', confirmations: depth, blockheight: height - depth + 1, blockhash: hash('3') });
    assert.deepEqual(await f.inspect(), { status: 'seen', confirmations: depth, extra: 0 });
  }
  Object.assign(note, { confirmations: 3, blockheight: height - 2 });
  Object.assign(f.raw, { confirmations: 3, height: height - 2 });
  assert.equal((await f.inspect()).status, 'paid');
  assert.equal((await f.inspect(order, { need: 10 })).status, 'seen');
});

test('a moving chain never counts as paid', async () => {
  const f = fixture();
  const note = await f.receive({ confirmations: 9 });
  assert.equal((await f.inspect()).status, 'seen'); // depth and height disagree
  note.confirmations = 10;
  f.canonical = hash('6');
  assert.equal((await f.inspect()).status, 'seen'); // the block was replaced
  f.canonical = note.blockhash;
  let checks = 0;
  f.adjust = (method, reply) => {
    if (method === 'getblockchaininfo' && ++checks === 2) reply.result.bestblockhash = hash('7');
  };
  assert.equal((await f.inspect()).status, 'seen'); // the tip moved while we read
  f.adjust = null;
  f.rows.length = 0;
  assert.deepEqual(await f.inspect(), waiting); // reorganised away
});

test('wrong address, amount, pool, memo or direction goes to review with its reason', async () => {
  for (const [fields, why] of [
    [{ address: 'other' }, 'address'], [{ diversifier_index: 7 }, 'address'],
    [{ amountZat: 999999 }, 'amount'], [{ amountZat: 1000001 }, 'amount'],
    [{ pool: 'transparent' }, 'pool'], [{ pool: 'orchard' }, 'pool'], [{ pool: 'sapling' }, 'pool'],
    [{ memoStr: 'other' }, 'memo'], [{ memo: '00' }, 'memo'], [{ memo: undefined, memoStr: undefined }, 'memo'],
    [{ outgoing: true }, 'shape'], [{ category: 'send' }, 'shape'], [{ change: true }, 'shape'],
    [{ walletconflicts: ['x'] }, 'shape'], [{ status: 'other' }, 'shape'], [{ outindex: 2 }, 'transparent']
  ]) {
    const f = fixture();
    await f.receive(fields);
    assert.deepEqual(await f.inspect(), { status: 'review', why }, JSON.stringify(fields));
    if (fields.outindex) continue;
    // The same mistake is already visible before it is mined.
    Object.assign(f.rows[0], { status: fields.status ?? 'waiting' });
    assert.equal((await f.inspect()).status, 'review');
  }
  const f = fixture();
  await f.receive({ status: 'expired', confirmations: -1 });
  assert.deepEqual(await f.inspect(), waiting); // never mined, so the buyer still has the money
});

test('reject transparent, cross-pool, wrong raw tx and missing Ironwood', async () => {
  for (const fields of [
    { vin: [{}] }, { vout: [{}] }, { vShieldedSpend: [{}] }, { orchard: { actions: [{}] } },
    { ironwood: null }, { blockhash: hash('9') }, { txid: hash('9') }, { version: 7 }
  ]) {
    const f = fixture();
    await f.receive();
    Object.assign(f.raw, fields);
    assert.deepEqual(await f.inspect(), { status: 'review', why: 'transparent' });
  }
});

test('finds an older page, grants a double payment once and refuses a truncated scan', async () => {
  const f = fixture();
  const unrelated = { address: 'unrelated', diversifier_index: 8, status: 'mined', blocktime: Math.floor(Date.now() / 1000) };
  f.rows = Array(100).fill(unrelated);
  const note = await f.receive();
  const first = await f.inspect();
  assert.equal(first.status, 'paid');
  // A second payment is reported for a refund. The first one keeps the order.
  f.rows[0] = { ...note, txid: hash('b'), blockheight: height, confirmations: 1 };
  assert.deepEqual(await f.inspect(), { ...first, extra: 1 });
  f.rows[0] = { ...note, txid: hash('b'), amountZat: 5, blockheight: height - 20, confirmations: 21 };
  assert.deepEqual(await f.inspect(), { ...first, extra: 1 });
  f.rows = [note, ...Array(1999).fill(unrelated)];
  assert.deepEqual(await f.inspect(), { status: 'review', why: 'history' });
  // Pages that are older than the order are never read.
  const since = Math.floor(Date.now() / 1000) - 300;
  f.rows = [...Array(99).fill(unrelated), note, ...Array(3000).fill({ ...unrelated, blocktime: since - 90_000 })];
  f.calls.length = 0;
  assert.equal((await f.inspect(order, { since })).status, 'paid');
  assert.equal(f.calls.filter(c => c.method === 'z_listtransactions').length, 2);
});

test('failed, malformed and mismatched RPC replies remain generic', async () => {
  for (const request of [
    async () => { throw Error('private details'); },
    async () => new Response('sensitive', { status: 401 }),
    async () => new Response('{bad'),
    async () => Response.json({ id: 'bad', error: null, result: {} }),
    async () => new Response('x'.repeat(2_097_153))
  ]) {
    const p = createPayments(env, { readCookie: async () => fakeCookie, request });
    await assert.rejects(p.inspect(order, { amount: price }), { message: 'Testnet checkout unavailable' });
  }
});
