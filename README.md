# Night Parade

![Night Parade](art/name.svg)

**Lead a street band through Bellwater. Every turn changes the song.**

Games & Entertainment · Overpay Open for Business

Run **`node server.mjs`** with Node 22.23.5 and open [the game](http://127.0.0.1:4212/). Choose **Start parade** and hold ↑. Walk near Kai to hear the double bass enter. At the water, steer right if you want to bring a big crowd.

**Current build** · The game, local story and seven connected districts run without an account, payment or API key. Server adapters implement testnet receipt checks and metered Overpay dialogue. Both adapters passed local contract tests. A live Overpay diagnostic delivered a validated Inez reply for $0.000124. Shielded customer checkout and the full paid-chapter flow still need a live test.

## 1. Team

Darina ([@DarinaX2005X](https://github.com/DarinaX2005X)) · Project owner and creative direction. Development, art, music, writing, test design and documentation used substantial AI assistance. The same local project contains both game and server.

## 2. Project description

A music game for people who want to make an arrangement by playing together with a fictional band. Who you find, where you walk, what you promise and which people reach the venue determine the performance.

| Choose | What to try |
|---|---|
| **Start parade** | Play the guided opening with no deadline. On the regular bill, reach Moon Shell with twelve listeners before the curtain. A weak bridge bends under a heavy procession. Turn back at the warning or take the broad quay. |
| **City tour** | Open the tour book and choose three different stages. Gather the crew, answer street calls, stop near the venue and decide who opens. Each shift changes the city. Rehearsals and carts cost fictional marks. |
| **Story chapter** | Choose the free story. Find Inez near Copper Bridge and promise her the opening. Find Sol to the east. At the Shell, keep your promise or give Sol the cue. Play again and listen to how Inez remembers it. |
| **Free walk** | Explore all seven districts, including the winding house, covered passages and salt works. |
| **Soundcheck** | Change Mara's costume, see a turn close up, layer instruments and play earned answers. The silent Motion Test compares the two renderers on the same turn. |

[Street atlas](art/atlas.svg) · [Crossing physics](docs/BRIDGE.md) · [Original score](docs/MUSIC.md) · [Street sounds](docs/SOUND.md)

## 3. Zcash integration

The optional product is a personal edition of **Last Ferry, One Promise**. The test configuration quotes 0.01 TAZ. **Testnet coins have no monetary value.** The free edition uses written conversations. A confirmed order gives access to personal dialogue with the three musicians through one server-side Overpay service. They can suggest invitations, rehearsals, the opening solo and route changes. The engine checks each suggestion again when the player accepts. A model has no payment authority.

- [Checkout](server/payment.mjs) creates an order-specific shielded testnet request and checks a watch-only zecd wallet for the receiver, memo, amount, active chain, pool and confirmation depth. [Wallet requirements and trust](docs/PAYMENT.md).
- [Chapter ledger](server/api.mjs) records a single grant per payment output and a separate random nonce per conversation. A chapter has a $0.12 provider budget and up to twelve metered turns. Each turn reserves two cents before dispatch and settles against the reported cost. Ambiguous charges keep their reservation until reconciliation.
- [Dialogue](server/inference.mjs) sends the typed line, selected character and limited game facts only after opt-in. Overpay retains the submitted text with the provider order. The game does not send wallet details, receipt IDs or the rest of the save. The seller can still associate its own orders with requests. [Inference and privacy boundaries](docs/INFERENCE.md).

A recovery code is a bearer credential. Anyone with it can use the remaining allowance. Protect it like a password. Restoring access does not move a local band history. Clearing browser data without keeping the code can prevent access. The separate **Night Letters** study, accessible inside Story chapter, uses fictional observations and never submits an order.

## 4. Installation

Use Node 22.23.5, including its built-in SQLite module, and a current browser with Canvas 2D and Web Audio. No npm packages or build step are required. An experimental SQLite warning on Node 22 is expected. For the optional Python tests install NumPy and Playwright, with Google Chrome available locally.

## 5. Running the project

Run `node server.mjs` from the root. The HTTP listener binds to 127.0.0.1 on port 4212. The normal launch needs no credentials. The server exposes only game files from its allowlist. Keep the service, ledger and credentials private. Do not serve the repository with an unrestricted static server.

Use arrows, WASD or a continuous drag. Release to stop. Press Escape to pause, R to restart a walk and E to speak when a musician is near. Hold Shift or Hurry to travel quickly in the open city. The tutorial can be skipped and replayed in Settings. Turning off the layered street view selects the original paper figures.

For an authorized operator test only, follow [testnet setup](docs/PAYMENT.md) and [Overpay setup](docs/INFERENCE.md). The server requires `NP_ZCASH_NETWORK=testnet`, `NP_ZECD_COOKIE_FILE`, `OVERPAY_ENABLED=1` and `OVERPAY_TOKEN` together. Keep the cookie outside the checkout and the token in the server environment. Enabling real inference consumes credits even with a testnet customer payment. No mainnet mode is provided.

## 6. Testing

```sh
node --test tests/*.mjs
python tests/music.py --tour
python tests/music.py --mix
python tests/foley.py
python tests/play.py
```

The last command needs the running local server on 4212. It uses timed keyboard input in Chrome. [Checks and observed outcomes](docs/VERIFICATION.md) separate real play, simulation, offline audio renders and adapter fixtures. No external account is required for those tests.

## 7. Limitations

The local game models bands, crowds and architecture on authored street surfaces. Its 2.5D bodies are animated projected parts. The simulation has soft separation, approximate hand and foot contact, and visible overlap in dense queues. The current campaign has seven venues, a repeating three-show tour, one story chapter and a small wardrobe. Progress and character memory use browser storage. No cloud save or multiplayer.

A local SQLite ledger under `.data` holds the chapter and request references. It needs a persistent backup for restoration. A trusted watch-only server is required. This development service has no public hosting, multi-tenant deployment or independent security audit. No real buyer, guest artist, profit or measured retention is claimed.

## 8. Demo and provenance

[Play locally](http://127.0.0.1:4212/) · [Open the story](http://127.0.0.1:4212/?story) · [Compare motion](http://127.0.0.1:4212/?motion)

No public demo or submission has been made. The initial Low Moon study and the production work began on December 20, 2026. The first repository revision preserved that study. Later revisions added the tour, voices, physics, server and checks. Illustrations and synthesized music were made for this game. No third-party recordings. Barlow Condensed and DM Sans are distributed under their respective [Barlow](art/barlow-condensed-LICENSE.txt) and [DM Sans](art/dm-sans-LICENSE.txt) licenses.
