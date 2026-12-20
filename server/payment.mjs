// Dedicated watch-only zecd 0.10.0 on loopback. There is no payment simulator here.
import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, isAbsolute, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const RPC = 'http://127.0.0.1:18232/';
const PRICE = 1_000_000;
const AMOUNT = `0.${String(PRICE).padStart(8, '0')}`;
const DEPTH = 10;
const PAGE = 100;
const HASH = /^[0-9a-f]{64}$/;
const isHash = value => typeof value === 'string' && HASH.test(value);
const integer = n => Number.isSafeInteger(n) && n >= 0;
const empty = a => Array.isArray(a) && a.length === 0;
const orchardOnly = a => Array.isArray(a) && a.length === 1 && a[0] === 'orchard';
const pending = () => ({ status: 'pending' });
const review = () => ({ status: 'review' });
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

async function snapshot(rpc) {
  const tip = await rpc('getblockchaininfo');
  if (tip.chain !== 'test') throw unavailable();
  const wallet = await rpc('getwalletinfo');
  if (wallet.private_keys_enabled !== false || wallet.transparent || wallet.import_error ||
      wallet.fetch_memos === false) throw unavailable();
  const age = Math.floor(Date.now() / 1000) - tip.time;
  if (!integer(tip.blocks) || !isHash(tip.bestblockhash) || tip.blocks !== tip.headers ||
      !integer(tip.time) || age < -300 || age > 1800 || tip.initialblockdownload !== false ||
      tip.warnings !== '' || tip.upgrades?.['37a5165b']?.status !== 'active' ||
      wallet.scanning !== false || !integer(wallet.enhanced_through) ||
      wallet.enhanced_through < tip.blocks) return null;
  return tip;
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

async function inspectHistory(rpc, target, tip) {
  let note;
  for (let offset = 0; ; offset += PAGE) {
    // Bounded scan of a dedicated small wallet. Never approve a truncated history.
    if (offset >= 2000) return review();
    const rows = await rpc('z_listtransactions', [PAGE, offset, true]);
    if (!Array.isArray(rows) || rows.length > PAGE) throw unavailable();
    for (const row of rows) {
      if (row.address !== target.address && row.diversifier_index !== target.index &&
          row.memoStr !== target.memo) continue;
      if (row.status === 'expired') continue;
      if (note || row.address !== target.address || row.diversifier_index !== target.index ||
          row.category !== 'receive' || row.outgoing !== false || row.change !== false ||
          row.pool !== 'ironwood' || row.amountZat !== PRICE || !isHash(row.txid) ||
          !integer(row.outindex) || !empty(row.walletconflicts)) return review();
      note = row;
    }
    if (rows.length < PAGE) break;
  }
  if (!note || note.status === 'waiting') return pending();
  if (note.status !== 'mined' || !matchesMemo(note, target.memo) ||
      !integer(note.blockheight) || !isHash(note.blockhash) || !integer(note.confirmations) ||
      note.blockheight > tip.blocks) return review();
  if (note.confirmations < DEPTH || note.confirmations !== tip.blocks - note.blockheight + 1) return pending();
  if (await rpc('getblockhash', [note.blockheight]) !== note.blockhash) return pending();
  const raw = await rpc('getrawtransaction', [note.txid, true]);
  if (!shielded(raw, note)) return review();
  const after = await snapshot(rpc);
  if (!after || after.blocks !== tip.blocks || after.bestblockhash !== tip.bestblockhash) return pending();
  const reference = digest(`test/${note.txid}/ironwood/${note.outindex}`);
  return { status: 'confirmed', reference };
}

// Tests inject a synthetic HTTP transport and cookie reader. No environment
// setting can replace the loopback endpoint or turn a fixture into a payment.
export function createPayments(env = process.env, { request = fetch, readCookie = readFile } = {}) {
  const file = env.NP_ZECD_COOKIE_FILE;
  const pathFromRoot = typeof file === 'string' ? relative(ROOT, file) : '';
  const ready = env.NP_ZCASH_NETWORK === 'testnet' && typeof file === 'string' && isAbsolute(file) &&
    basename(file) === '.cookie' && (pathFromRoot.startsWith('..' + sep) || isAbsolute(pathFromRoot));

  async function run(orderId, inspect) {
    if (!ready || typeof orderId !== 'string' || !/^[a-zA-Z0-9_-]{16,128}$/.test(orderId)) throw unavailable();
    try {
      const cookie = (await readCookie(file, 'utf8')).trim();
      if (!/^__cookie__:[!-~]{16,256}$/.test(cookie)) throw unavailable();
      const rpc = client(cookie, request);
      const tip = await snapshot(rpc);
      if (!tip) {
        if (inspect) return pending();
        throw unavailable();
      }
      const target = await derive(rpc, orderId);
      if (inspect) return await inspectHistory(rpc, target, tip);
      const { address, memo } = target;
      const uri = `zcash:${address}?amount=${AMOUNT}&memo=${Buffer.from(memo).toString('base64url')}`;
      return { address, uri, amount: AMOUNT, memo };
    } catch {
      // RPC bodies, exceptions, paths, and identifiers stay out of the router.
      throw unavailable();
    }
  }
  return { ready, invoice: id => run(id, false), inspect: id => run(id, true) };
}
