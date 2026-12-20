# Musician dialogue through Overpay

## Scope and evidence

One server client serves Kai, Inez and Sol. The browser can fall back to authored dialogue. The remote model can suggest one line and one choice. The player and the game decide what changes.

The implementation follows the [inference service](https://overpay.com/docs/services/inference), [public listing schema](https://overpay.com/api/v1/listings/7d695e95-6c9c-5a26-a685-57fec7f8bfad), [order endpoints](https://overpay.com/docs/reference/orders) and [order fields](https://overpay.com/docs/reference/objects). The listing was read without authentication on December 20, 2026. Local fixtures exercise the wire format. A controlled live operator diagnostic on December 20 used the actual service adapter and one fictional question. The original GPT-5 Mini order was rejected with upstream_unavailable and settled at zero after refund. The updated listing variant `~openai/gpt-luna-latest` returned `openai/gpt-6-luna`. The delivered line asked Mara to find Sol, recalled the missed solo and offered the permitted promise action. The matching receipt recorded 0.0124 cents, or $0.000124. A subsequent read confirmed delivery. The alias can resolve to a future model. No provider key, raw order ID or private player text is included.

This was an inference-only diagnostic. A player purchase, access restoration with a real payment and the paid in-game sequence are still unverified.

## Server contract

`createInference()` is disabled by default. Readiness requires the server-only `OVERPAY_ENABLED=1` switch and a nonempty `OVERPAY_TOKEN`. Readiness checks configuration only. Keep credentials out of static files, builds, version control and logs. Before any authorized live test, use a dedicated developer key with an expiry and a small spend limit. See [Overpay developer accounts](https://overpay.com/docs/kickstart). The browser should receive only gameplay output or a fallback.

1. Check consent, entitlement and turn uniqueness on the server. Reserve the client's `ceiling` from the chapter budget atomically before calling `run`. Save a distinct random UUID for this turn in that transaction.
2. Call `await client.run({kind,text,context,allowed}, onOrder, requestKey)` with that UUID. The server sends it as the idempotency key and the buyer's opaque session label. Overpay remembers a key for 24 hours. Keep local uniqueness for the chapter lifetime. The client never automatically resubmits a POST. Omitting the optional UUID generates an in-memory key and loses the ability to recover a missing order ID after a crash.
3. Persist the provider's order ID in `onOrder(orderId)`. The client awaits this callback before checking order details. The service deadline for one run is 18 seconds. Keep the callback short.
4. On success, settle once for `cost` and release the rest of the reservation. The result is `{line,action,orderId,cost}`. Discard a stale proposal in gameplay even if the order still needs settlement. Never apply a late story choice automatically.
5. An error exposes a safe `code`, `orderId` when known, and `cost`. A known integer includes zero. A failed dialogue can have a positive cost. When cost is null or missing, **keep the full reservation** and show the local dialogue. A network failure cannot prove that no money moved.
6. Use `await client.reconcile(orderId,requestKey)` for read-only recovery. With a lost ID use `reconcile(null,requestKey)`. The latter requires exactly one matching order before fetching its details. A terminal record returns `{orderId,status,cost}`. Pending, ambiguous or missing results return null. Network and identity errors can throw. In either case leave the reservation untouched until the order is resolved. Retry reads with backoff. Investigate persistent discrepancies in the account ledger before releasing funds. No recovery step invokes inference.

## Cost and delivery

The Luna alias advertised a one-cent minimum at review time. Each request fixes `authorization_cents` at 2, or 20,000 integer microdollars, and limits the model to 768 output tokens. The serialized buyer note is at most 4 KiB. The provider [guarantees the authorization ceiling](https://overpay.com/docs/protocol/authorize-capture-release). A pricing change that requires a larger authorization must leave the turn unavailable. The client never raises its ceiling on a refusal.

The authoritative receipt is a terminal [order](https://overpay.com/docs/protocol/orders) with matching `captured_cents` and `settled_amount_cents`. One cent equals 10,000 microdollars. The client rejects sub-microdollar precision and inconsistent or out-of-range amounts. A confirmed full refund or unpaid cancellation can settle at zero. A pending capture stays reserved. Usage estimates and model-generated numbers never determine the debit. Partial output, binary downloads, tool calls, provider errors and malformed dialogue cannot change the story.

## Data boundary

The [Overpay privacy guide](https://overpay.com/docs/protocol/privacy) says orders are stored and sellers see the buyer note. Explain this before accepting a typed line. Tell players to omit private details, contact information, credentials and payment data. The basic text filter catches some obvious identifiers and links. It cannot detect all sensitive information.

The note contains a server-authored musician profile, game facts, allowed actions and a separate user message. The only free-form input is that message, up to 240 UTF-16 code units. The game facts are bounded trust, the latest outcome, promise and Sol request flags, joined and rehearsed musicians, and route. Extra fields such as custom goals, wallet details, entitlement IDs and raw saves are never copied into the prompt. The fixed service request pays with the developer account's merchant credits. It never asks the model to handle a transaction. The client does not write prompts to disk. Keep request and response bodies out of application logs.

## Offline verification

Run `node --test tests/inference.mjs` with Node 22. The suite injects an in-memory transport and synthetic environment for every case. It covers opt-in, payload filtering, strict bounds, order recording, polling, exact settlement, malformed replies, refusal, network interruption, duplicate keys and read-only recovery. Repeat with updated fixtures whenever the listing contract changes. A supervised, separately authorized live order remains necessary to validate provider latency, model behavior and the actual ledger entry.

## Windows operator helper

The [local key entry window](../tools/Save%20Overpay%20Key.cmd) invokes [Overpay.ps1](../tools/Overpay.ps1) in Save mode. Use a named, expiring [developer key](https://overpay.com/account/api_keys) with a small total spend cap. The hidden prompt saves an encrypted string under the current Windows profile in LocalAppData. [Windows DPAPI](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.security/convertfrom-securestring) protects it at rest. Programs running as that Windows user can recover it. Never send the token to another person or paste it into chat, source, a browser game field or a command line. Clear the clipboard after use. Revoke the key on Overpay when done.

Save and Status do not connect to Overpay. Inspect reads only the last local diagnostic order, redacting credentials, dialogue and order identifiers. It places no new order. No ordinary game process loads the protected file. Run the following from the repository in PowerShell only for the indicated authorization.

- Check for a saved file with `.\tools\Overpay.ps1 -Action Status`. This does not test the account.
- With permission to incur a maximum $0.02 provider charge, run `.\tools\Overpay.ps1 -Action Probe -AllowLive`. The [diagnostic](../tools/probe.mjs) places one order using a fictional question to Inez, without a player payment. An uncertain result keeps a pending record under the ignored local data directory. Verify it before any repeat. This is an operator diagnostic, separate from a paid chapter.
- With separate approval for paid chapters and the testnet daemon configured, start a fresh server with `.\tools\Overpay.ps1 -Action Serve -AllowLive`. This supplies the token to the child process. Keep its terminal private and stop the live service after testing. Never run the operator launcher from a public-facing web service.
