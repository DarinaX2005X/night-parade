# Paying for Night Parade

Two things are for sale, both on the public Zcash testnet. A **serenade** is a private song written by AI for someone you name. A **sealed edition** is an outfit. Each costs 0.01 TAZ, and TAZ has no monetary value. The rest of the game is free, and nothing you buy changes a score.

Payment is shielded because of what is being bought. A serenade is often a secret, and an ordinary payment would leave a public trail from the sender to the shop at the moment the song appeared.

## What a buyer sees

1. The shop gives an address and a memo that exist for this order only, as a [ZIP 321](https://zips.z.cash/zip-0321) request. No account is needed. A private key made in the browser is the only proof of ownership.
2. The order turns to **seen** when the payment reaches the mempool, before any block.
3. After three blocks it is **paid**. The song is composed, or the outfit unlocked.
4. The sender of a serenade gets a link and decides whom to give it to.

Before it asks for money, the shop checks that the payment wallet answers, and for a serenade that the AI service does too. If not, no invoice is made.

## Two real payments

On 20 December 2026 we bought one of each from the running shop. The buyer was a separate wallet made for this game. These are the times a buyer's page would have shown.

| | Serenade | Firebird outfit |
| --- | ---: | ---: |
| Seen after sending | 7 s | under 1 s |
| One block | 36 s later | not recorded |
| Two blocks | 58 s later | 49 s later |
| **Three blocks, paid** | **86 s later** | **63 s later** |
| Testnet block | 4,766,322 | 4,766,328 |
| Transaction | `f4b8e880…e76722` | `5e896c48…e52775` |

Both transactions are fully shielded: no transparent inputs or outputs, two Ironwood actions, and a fee of 0.0001 TAZ. On a block explorer they show no address, amount or memo.

What we checked on the real orders:

- The shop refused to compose until the third block.
- The song was composed once. Asking again returned the same song at no new cost.
- The gift link opened without a key and with a stranger's key, and contained nothing about the sender, the order or the payment.
- The link with one letter changed opened nothing.
- Another key could neither claim the paid order nor see that it exists.
- The outfit appeared in the buyer's wardrobe in the browser, once, also after a reload. A stranger's browser did not get it.
- Ordering the same outfit again returned the paid order, with no new invoice.

Wrong amounts, wrong memos, double payments, expired payments and reorganisations have only been tested with made-up replies in the wallet's format.

## Why three confirmations

We recorded 78 testnet blocks on 20 December 2026 through our own wallet. They came every 22 seconds on average, and we saw none replaced. From those times we estimated the wait of a buyer who pays at a random moment.

| Blocks | Typical wait | Nine out of ten wait less than |
| ---: | ---: | ---: |
| 1 | 9 s | 33 s |
| **3** | **56 s** | **129 s** |
| 6 | 137 s | 210 s |
| 10 | 243 s | 324 s |

These are estimates from real block times. The two real purchases took 86 and 63 seconds. Seventy-eight quiet blocks also say little about rare reorganisations.

A false payment would cost us a few cents of inference for a song and nothing for an outfit, so a deep wait protects very little. One block is too few, because the newest block is the one most likely to be replaced. Three covers replacements of one or two blocks and keeps the buyer for about a minute.

A paid order is checked again whenever it is used, until it is ten blocks deep. If the payment disappears before that, an outfit is locked until it returns. A song that was already delivered cannot be taken back, and we accept that loss.

Both numbers and all prices are in [server/config.mjs](../server/config.mjs).

## What is checked

The [adapter](../server/payment.mjs) talks to a watch-only [zecd](https://zecd.org/) wallet. An order counts as paid only if all of this holds:

- The note arrived at this order's own address. The address comes from a random order number through an 88-bit index, so it can be derived again after a restart.
- The memo is this order's memo and the amount is exact.
- The note is in the Ironwood pool, where payments to Orchard addresses arrive today. The whole transaction is shielded: no transparent input or output, no Sapling, no older Orchard funds.
- It is three blocks deep, its block is still on the chain, and the chain did not move while we were looking.
- The wallet is on testnet, up to date, and holds no spending key.
- No other order has used this note.

| What happens | What the shop does |
| --- | --- |
| Wrong amount, wrong memo, or a payment that is not fully shielded | The order goes to review with the reason. Nothing is delivered. Paying correctly afterwards still works. |
| Paid twice | Delivered once. The order shows that an extra payment arrived, so it can be returned by hand. |
| The payment expires without being mined | The order waits again. The buyer still has the money. |
| The payment wallet is unreachable | No new invoices. Nothing already decided changes, and a paid song is still delivered. |
| The shop restarts | Orders, locks and unfinished work are on disk. A cut-off song is read back from Overpay, not bought again. |

There are no automatic refunds, because the shop has no spending key. A person has to send them.

## Who can learn what

| | Learns | Does not learn |
| --- | --- | --- |
| **The public chain** | That a shielded transaction happened, its time and its fee | Sender, recipient, amount, memo |
| **The shop, while it works** | The line, the name and the order behind them, and the connection's address | The sender's identity, unless they give it away |
| **The shop's database** | Orders, their states and costs, and songs it cannot read | The line, the name, the song, or which order made which song |
| **The wallet host** | Every payment to the shop, with amount, memo and time | Lines, names and songs |
| **The light wallet server** (testnet.zec.rocks) | The wallet host's address and which transactions it asks about | Amounts and memos |
| **Overpay and the model's provider** | The sender's line, with the recipient's name replaced by a placeholder. Overpay keeps it with the order | The name field, the payment, the player's key, the link |
| **The recipient** | The song, the name it is for, and whatever the sender's own words give away | The sender, the order, the payment, when it was made |

How that is done:

- A song is encrypted with a key made from its 128-bit id. We store only a hash of the id, so the link is the key. A changed or guessed id opens nothing.
- The link is stored under the sender's private key, which we never store. That is how a returning buyer finds the song and a stolen database does not.
- While a paid song waits for the AI service, the line is stored under the same key. We can compose it only while the sender's page is open or after they come back.
- The link is meant to look like `/#song=…`. Browsers do not send that part to a server, so the id stays out of access logs.
- The sender can withdraw a link at any time.

Limits worth knowing:

- Whoever has the link can open and forward it.
- The running server handles the line and the name in the clear. You trust the operator not to record them.
- Someone who holds the database and also watches the server could match orders to songs by time.
- A name written differently inside the line, such as a nickname, does reach Overpay.
- The operator's viewing key shows every payment to the shop, past and future, and cannot be revoked.

## Run it yourself

You need Node 22 or newer, and Linux or WSL2 for the wallet. You do not need to run a Zcash node.

```sh
bash tools/testnet.sh setup     # downloads zecd, checks its hash, makes a new merchant account
bash tools/testnet.sh run       # starts the watch-only wallet
NP_ZCASH_NETWORK=testnet NP_ZECD_COOKIE_FILE=$HOME/night-parade-testnet/watch/.cookie node server.mjs
```

Setup makes two wallets. The merchant wallet can spend, so move it off the machine. The watcher gets its viewing key only, listens on this computer only, and accepts seven read-only commands. zecd 0.11.0-rc1 is pinned because older versions do not follow testnet past block 4,726,000.

To follow a real payment from invoice to receipt, with timings:

```sh
node tools/testpay.mjs ../my-test-order.json
```

It prints a payment request. Pay it once from a testnet wallet that holds shielded TAZ. `node tools/books.mjs` shows the operator's sales, inference cost and remaining budget. Orders are kept in your user profile, outside this folder.

The tests need no wallet, key, network or money:

```sh
node --test tests/payment.mjs tests/api.mjs tests/store.mjs tests/host.mjs tests/publish.mjs tests/outage.mjs tests/song.mjs tests/inference.mjs
```

## Hosting

`npm ci && npm run build` turns the game into one script, one style sheet and the fonts, pictures and workers they use. The build starts at `index.html` and takes only what the page reaches, so a forgotten file cannot become public. It refuses to run while there are uncommitted changes, unless you add `-- --draft` for a local look. The host's copy has no Git history to check, so deploy from a fresh clone. Only the resulting `dist/` folder is published. File names carry a hash of their content and are cached for a year. `NP_SITE=dist node server.mjs` shows the result locally. Without a build, `node server.mjs` runs the source files as they are.

`/api` runs as [one function](../api/%5Broute%5D.mjs) around the same shop code.

A function has no disk and cannot run a wallet, so two parts live elsewhere:

- **Orders** go to a Redis database with a REST address, such as the one in Vercel's marketplace. Every write names the version it read, so two functions cannot both win an order. Without a database the shop refuses to open.
- **Payments** are watched by `node server/watch.mjs` on the computer that runs the wallet, behind an HTTPS tunnel. It answers three questions: is the wallet ready, where should this order pay, did it arrive. It needs a shared secret and passes on no wallet commands. If it cannot be reached, checkout closes and the game goes on.

| Setting | Where | Meaning |
| --- | --- | --- |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | function | The order database |
| `NP_WATCH_URL`, `NP_WATCH_SECRET` | function, and the secret on the wallet host too | The payment watcher |
| `OVERPAY_ENABLED=1`, `OVERPAY_TOKEN` | function | The AI service |
| `NP_SONG_USD_DAY`, `NP_SONG_USD_TOTAL` | function | Cap on composing, $2 and $10 by default |
| `NP_TALK_USD_DAY`, `NP_TALK_USD_TOTAL` | function | Cap on street talk, $0.50 and $5 by default |

This setup is tested with a pretend Redis. It has not been deployed.
