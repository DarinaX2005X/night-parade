// Night Letters — isolated shop simulation. No wallet, network or chain verification.
// These two reserved offers use deliberately fictional receivers and transaction IDs.
const offers = [
  { part: 'brass', receiver: 'fixture-pier-A', order: 'T01', tx: 'demo-A' },
  { part: 'keys', receiver: 'fixture-pier-B', order: 'T02', tx: 'demo-B' }
];
const price = 1_000_000; // zatoshis, 0.01 TAZ (testnet only, no real value)
const firstHeight = 400, lastHeight = 420;

function offerFor(part) {
  const offer = offers.find(item => item.part === part);
  if (!offer) throw new RangeError('Unknown answer');
  return offer;
}

// Canonical decrypted memo. Only this exact ASCII record and zero padding are valid.
function memoBytes({ part, order }) {
  const bytes = new Uint8Array(512);
  bytes.set(new TextEncoder().encode(`NL|1|${part}|${order}`));
  return bytes;
}

export function simulatedObservation(part) {
  const offer = offerFor(part);
  return {
    network: 'testnet', pool: 'ironwood', shieldedOnly: true,
    tx: offer.tx, index: 0, height: firstHeight, tip: firstHeight + 2,
    receiver: offer.receiver, zatoshis: price, memo: memoBytes(offer)
  };
}

const fields = Object.keys(simulatedObservation('brass'));
function matches(note) {
  if (!note || Object.getPrototypeOf(note) !== Object.prototype ||
      Reflect.ownKeys(note).length !== fields.length ||
      !fields.every(key => Object.hasOwn(note, key))) return;
  if (note.network !== 'testnet' || note.pool !== 'ironwood' ||
      note.shieldedOnly !== true || note.zatoshis !== price ||
      typeof note.tx !== 'string' || !/^[a-zA-Z0-9-]{1,64}$/.test(note.tx) ||
      !Number.isSafeInteger(note.index) || note.index < 0 ||
      !Number.isSafeInteger(note.height) || !Number.isSafeInteger(note.tip) ||
      note.height < firstHeight || note.height > lastHeight || note.tip < note.height) return;

  const offer = offers.find(item => item.receiver === note.receiver);
  if (!offer || !(note.memo instanceof Uint8Array) || note.memo.length !== 512) return;
  if (memoBytes(offer).every((byte, i) => byte === note.memo[i])) return offer;
}

export function createLetterShop() {
  // One reservation per answer in edition 1. Only the shop sees the note.
  const notes = new Map(), scores = new Map();
  return {
    observe(note) {
      const offer = matches(note);
      if (!offer) return 'rejected';
      const id = `${note.network}/${note.tx}/${note.pool}/${note.index}`;
      if (notes.has(id)) return notes.get(id) === offer ? 'duplicate' : 'rejected';
      if (scores.has(offer.part)) return 'review'; // second payment for a filled commission
      if (note.tip - note.height + 1 < 3) return 'pending';
      notes.set(id, offer);
      scores.set(offer.part, Object.freeze({ part: offer.part, gig: 'night-letters', edition: 1 }));
      return 'published';
    },
    score(part) { return scores.get(part); }
  };
}

const demoShop = createLetterShop();

// Public game boundary. Repeat visits retrieve the same score in this page session.
export function demoLetter(part) {
  const existing = demoShop.score(part);
  if (existing) return existing;
  demoShop.observe(simulatedObservation(part));
  return demoShop.score(part);
}
