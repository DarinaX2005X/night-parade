// Reads a dedicated watch-only zecd over loopback. It can see payments and never make one.
// There is no payment simulator here and no setting that turns one on.
import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, isAbsolute, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const RPC = 'http://127.0.0.1:18232/';
const PAGE = 100;
const MAX_ROWS = 2000;
// A wallet clock can run behind ours. Look a little further back than the order itself.
const SLACK = 7200;
const HASH = /^[0-9a-f]{64}$/;
const isHash = value => typeof value === 'string' && HASH.test(value);
const integer = n => Number.isSafeInteger(n) && n >= 0;
const empty = a => Array.isArray(a) && a.length === 0;
const orchardOnly = a => Array.isArray(a) && a.length === 1 && a[0] === 'orchard';
const waiting = () => ({ status: 'waiting', confirmations: 0 });
const syncing = () => ({ status: 'syncing' });
const review = why => ({ status: 'review', why });
const digest = input => createHash('sha256').update(input).digest('hex');
const unavailable = () => new Error('Testnet checkout unavailable');

// ZIP 32 diversifier indices are unsigned 88-bit integers. Preserve their JSON
// tokens in both directions, even if they exceed the JS safe integer range.
function readNumber(key, value, context) {
  if (key === 'diversifier_index') {
    if (typeof value !== 'number' || !/^\d{1,27}$/.test(context.source)) throw unavailable();
    return BigInt(context.source);
  }
  if (key === 'amountZat' && (typeof value !== 'number' || !/^-?\d+$/.test(context.source))) {
    throw unavailable();
  }
  return value;
}

function client(cookie, request) {
  const signal = AbortSignal.timeout(12_000);
  const authorization = 'Basic ' + Buffer.from(cookie).toString('base64');
  return async (method, params = []) => {
    const id = randomUUID();
    const response = await request(RPC, {
      method: 'POST', redirect: 'error', signal,
      headers: { authorization, 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '1.0', id, method, params })
    });
    if (!response.ok || !response.body) throw unavailable();
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.byteLength;
      if (size > 2_097_152) throw unavailable();
      chunks.push(chunk);
    }
    const reply = JSON.parse(Buffer.concat(chunks).toString('utf8'), readNumber);
    if (reply.id !== id || reply.error !== null || reply.result == null) throw unavailable();
    return reply.result;
  };
}

// 'ready' means every block and memo up to the tip has been read, which is what it takes to call
// something paid. For a few seconds after each block the wallet is only 'reading'. It still
// follows the chain then, so a buyer can be given an address. 'behind' is good for nothing.
async function look(rpc) {
  const tip = await rpc('getblockchaininfo');
  if (tip.chain !== 'test') throw unavailable();
  const wallet = await rpc('getwalletinfo');
  if (wallet.private_keys_enabled !== false || wallet.transparent || wallet.import_error ||
      wallet.fetch_memos === false) throw unavailable();
  const age = Math.floor(Date.now() / 1000) - tip.time;
  const lag = tip.headers - tip.blocks;
  if (!integer(tip.blocks) || !isHash(tip.bestblockhash) || !integer(lag) || lag > 3 ||
      !integer(tip.time) || age < -300 || age > 1800 ||
      tip.warnings !== '' || tip.upgrades?.['37a5165b']?.status !== 'active') return { tip, state: 'behind' };
  const read = lag === 0 && tip.initialblockdownload === false && wallet.scanning === false &&
    integer(wallet.enhanced_through) && wallet.enhanced_through >= tip.blocks;
  return { tip, state: read ? 'ready' : 'reading' };
}

async function snapshot(rpc) {
  const { tip, state } = await look(rpc);
  return state === 'ready' ? tip : null;
}

async function derive(rpc, orderId) {
  const index = BigInt('0x' + digest('night-parade/test/receiver/v1/' + orderId).slice(0, 22));
  const memo = 'NP1-' + digest('night-parade/test/memo/v1/' + orderId).slice(0, 32);
  const result = await rpc('z_getaddressforaccount', [0, ['orchard'], JSON.rawJSON(index.toString())]);
  const { address } = result;
  if (result.account !== 0 || result.diversifier_index !== index || !orchardOnly(result.receiver_types) ||
      typeof address !== 'string' || !/^utest1[023456789acdefghjklmnpqrstuvwxyz]{60,200}$/.test(address)) {
    throw unavailable();
  }
  const owner = await rpc('getaddressinfo', [address]);
  if (owner.address !== address || owner.ismine !== true || owner.isvalid_orchard !== true ||
      !orchardOnly(owner.receiver_types) || owner.diversifier_index !== index) throw unavailable();
  return { address, index, memo };
}

function matchesMemo(note, memo) {
  // zecd can return the compact bytes or the zero-padded ZIP 302 field.
  const hex = Buffer.from(memo).toString('hex');
  if (typeof note.memo !== 'string' || note.memoStr !== memo) return false;
  const bytes = note.memo.toLowerCase();
  return bytes === hex || bytes === hex.padEnd(1024, '0');
}

function shielded(raw, note) {
  // Reject transparent, Sapling and legacy Orchard flows, including migrations.
  // Unknown transaction versions must be reviewed against their wire format.
  return raw.version === 6 && raw.txid === note.txid && raw.height === note.blockheight &&
    raw.blockhash === note.blockhash && raw.confirmations === note.confirmations &&
    empty(raw.vin) && empty(raw.vout) && empty(raw.vShieldedSpend) && empty(raw.vShieldedOutput) &&
    raw.valueBalanceZat === 0 && empty(raw.orchard?.actions) && raw.orchard.valueBalanceZat === 0 &&
    Array.isArray(raw.ironwood?.actions) && isHash(raw.ironwood.actions[note.outindex]?.cmx) &&
    raw.ironwood.flags?.enableSpends === true && raw.ironwood.flags.enableOutputs === true &&
    integer(raw.ironwood.valueBalanceZat);
}

// Everything the wallet received at this order's address, under its index or with its memo.
async function received(rpc, target, since) {
  const found = [];
  for (let offset = 0; ; offset += PAGE) {
    // Never decide on a truncated history.
    if (offset >= MAX_ROWS) return null;
    const rows = await rpc('z_listtransactions', [PAGE, offset, true]);
    if (!Array.isArray(rows) || rows.length > PAGE) throw unavailable();
    found.push(...rows.filter(row => row.address === target.address ||
      row.diversifier_index === target.index || row.memoStr === target.memo));
    // Pages run from the newest to the oldest, so an order never needs the years before it.
    const older = row => row.status === 'mined' && integer(row.blocktime) && row.blocktime < since - SLACK;
    if (rows.length < PAGE || rows.every(older)) return found;
  }
}

// What is wrong with a note, judged before it is mined. An empty string means nothing.
function fault(row, target, amount) {
  if (row.address !== target.address || row.diversifier_index !== target.index) return 'address';
  if (row.category !== 'receive' || row.outgoing !== false || row.change !== false ||
      !isHash(row.txid) || !integer(row.outindex) || !empty(row.walletconflicts)) return 'shape';
  if (row.pool !== 'ironwood') return 'pool';
  if (row.amountZat !== amount) return 'amount';
  if (!matchesMemo(row, target.memo)) return 'memo';
  return row.status === 'waiting' || row.status === 'mined' ? '' : 'shape';
}

async function inspectHistory(rpc, target, tip, { amount, since, need }) {
  const rows = await received(rpc, target, since);
  if (!rows) return review('history');
  const live = rows.filter(row => row.status !== 'expired');
  if (!live.length) return waiting();
  const good = live.filter(row => !fault(row, target, amount));
  if (!good.length) return review(fault(live[0], target, amount));

  // The oldest exact payment buys the order. Anything else that arrived is reported, never granted.
  good.sort((a, b) => (a.blockheight ?? Infinity) - (b.blockheight ?? Infinity) ||
    (a.txid < b.txid ? -1 : a.txid > b.txid ? 1 : a.outindex - b.outindex));
  const note = good[0], extra = live.length - 1;
  const seen = (confirmations = 0) => ({ status: 'seen', confirmations, extra });
  if (note.status === 'waiting') return seen();
  if (!integer(note.blockheight) || !isHash(note.blockhash) || !integer(note.confirmations) ||
      note.blockheight > tip.blocks) return review('shape');
  if (note.confirmations !== tip.blocks - note.blockheight + 1) return seen();
  if (note.confirmations < need) return seen(note.confirmations);
  if (await rpc('getblockhash', [note.blockheight]) !== note.blockhash) return seen();
  const raw = await rpc('getrawtransaction', [note.txid, true]);
  if (!shielded(raw, note)) return review('transparent');
  // The chain must not have moved while we were reading it.
  const after = await snapshot(rpc);
  if (!after || after.blocks !== tip.blocks || after.bestblockhash !== tip.bestblockhash) return seen(note.confirmations);
  const reference = digest(`test/${note.txid}/ironwood/${note.outindex}`);
  return { status: 'paid', confirmations: note.confirmations, reference, extra };
}

// Tests inject a synthetic HTTP transport and cookie reader. No environment
// setting can replace the loopback endpoint or turn a fixture into a payment.
export function createPayments(env = process.env, { request = fetch, readCookie = readFile } = {}) {
  const file = env.NP_ZECD_COOKIE_FILE;
  const pathFromRoot = typeof file === 'string' ? relative(ROOT, file) : '';
  const ready = env.NP_ZCASH_NETWORK === 'testnet' && typeof file === 'string' && isAbsolute(file) &&
    basename(file) === '.cookie' && (pathFromRoot.startsWith('..' + sep) || isAbsolute(pathFromRoot));

  async function connect() {
    const cookie = (await readCookie(file, 'utf8')).trim();
    if (!/^__cookie__:[!-~]{16,256}$/.test(cookie)) throw unavailable();
    return client(cookie, request);
  }

  async function run(orderId, amount, work) {
    if (!ready || typeof orderId !== 'string' || !/^[a-zA-Z0-9_-]{16,128}$/.test(orderId) ||
        !integer(amount) || amount < 1 || amount > 10_000_000) throw unavailable();
    try {
      return await work(await connect());
    } catch {
      // RPC bodies, exceptions, paths, and identifiers stay out of the router.
      throw unavailable();
    }
  }

  const invoice = (orderId, amount) => run(orderId, amount, async rpc => {
    if ((await look(rpc)).state === 'behind') throw unavailable();
    const { address, memo } = await derive(rpc, orderId);
    const price = (amount / 1e8).toFixed(8);
    const uri = `zcash:${address}?amount=${price}&memo=${Buffer.from(memo).toString('base64url')}`;
    return { address, uri, amount: price, memo };
  });

  // since is the order's creation time in seconds. need is the depth that counts as paid.
  const inspect = (orderId, { amount, since = 0, need = 10 } = {}) => run(orderId, amount, async rpc => {
    const tip = await snapshot(rpc);
    if (!tip) return syncing();
    return inspectHistory(rpc, await derive(rpc, orderId), tip, { amount, since, need });
  });

  // Can a buyer pay right now, and if not, why?
  async function probe() {
    if (!ready) return { ok: false, reason: 'not_configured', height: null };
    try {
      const { tip, state } = await look(await connect());
      return { ok: state !== 'behind', reason: state === 'behind' ? 'behind' : null, height: tip.blocks };
    } catch { return { ok: false, reason: 'unreachable', height: null }; }
  }
  return { ready, invoice, inspect, probe };
}
