# Night Parade

**[Watch the full demo on YouTube · 1080p](https://www.youtube.com/watch?v=dIkW66bV-nY)**

[![Mara the drummer in a sleeping harbour street, with the title Night Parade and a button that says Start the parade](docs/screens/title.webp)](https://night-parade-zec.vercel.app/)

**The city is asleep and you have a drum.** Night Parade is a 3D music game for the browser. Hit the drum on the beat and a ring of light runs down the street. Windows open, lamps catch, and people come out in their coats and follow you.

It also does something for a real person. Write one line to someone, and the band turns it into a song under their window. You pay in shielded Zcash, so it can stay a secret who sent it.

**[Play in the browser](https://night-parade-zec.vercel.app/)** · free, no account, no wallet · Games & Entertainment · Overpay Open for Business

![The same street twice: dark and blue on the left, lit and full of people on the right](docs/screens/wake.webp)

## 1. Team

[Darina](https://github.com/DarinaX2005X) led the idea, game direction, design, integration and testing.

<details>
<summary>What was built during Build Weekend, and credits</summary>

The whole project was made on December 20, 2026. The first version in this repository was a flat drawn street, and the [history](https://github.com/DarinaX2005X/night-parade/commits/main) shows how it was replaced by the present 3D game.

Claude and Codex assisted with research, code, 3D models, music, writing, testing and documentation. Nothing in the city, the cast or the score comes from an asset pack. Buildings, people and instruments are modelled in code, and every sound is synthesised in the browser.

Reused work: [three.js](https://threejs.org/) r180 ([MIT](art/THREE-LICENSE.txt)), the fonts Ranchers, Sansita and the handwriting face ([licences](art/ui-fonts-LICENSE.txt)), Barlow Condensed for the shop signs ([licence](art/barlow-condensed-LICENSE.txt)), and [zecd](https://zecd.org/) as the payment wallet. esbuild is used only to make the production build.

</details>

## 2. Project description

You are Mara, and you have one borrowed hour before the first shift. The street behind you is awake and the street ahead is still dark.

| | |
|---|---|
| ![The band playing on the Moon Shell stage in front of a crowd](docs/screens/stage.webp) | ![Inez the trumpeter listening to Mara, with three answers and a free line to type](docs/screens/inez.webp) |
| **Keep time.** A good rhythm widens the ring, adds parts to the song and brings more people. On stage you play back what each musician gives you. | **Talk people round.** Inez wants the first note, and she remembers if you promised it and gave it to someone else. Pick an answer or type your own. |
| ![A chalk board that names the stage, and a choice between chalk and a wax seal](docs/screens/booking.webp) | ![Mara dressed as a firebird in the wardrobe](docs/screens/firebird.webp) |
| **Pay in chalk or under a seal.** The Registrar wants to know who funds the parade, and he reads the public board. Chalk is free, and his clerks will be waiting. A seal keeps them guessing. | **Dress the band.** 46 pieces to wear. Nine are free, 33 are earned and four are sold for shielded ZEC. None of them changes a score. |

There are seven districts to wake, 16 street scenes with different endings, 20 ranks, 37 achievements and three new small jobs every day. The band has powers too: Kai's bass makes a crowd march in step, so [Copper Bridge](docs/screens/bridge.webp) holds instead of dropping everyone in the canal.

![The band plays a serenade under somebody's window, with the title of the song on a red card](docs/screens/serenade.webp)

**Who pays, and for what.** A serenade is a gift for someone you know. You write the line and choose the mood and who leads. An AI model writes the lyrics and the melody, the game checks them, and the band plays them. The other person gets a link, opens it, and the parade is already coming down their street. They need no account and no knowledge of the game.

![The listener answers on the drum and two panes of a window are lit](docs/screens/answer.webp)

**The listener plays too.** After the verse the musician you chose plays one bar taken from the song and gives the turn. The listener taps it back, a pane of the window lights up for every stroke, and the band goes on with their part. A miss only brings the bar round again, and anyone who prefers to listen hears the whole song. They learn nothing about the payment, and the page does not report that it was opened.

## 3. Zcash integration

**Why shielded.** A serenade is often a secret. An ordinary payment would leave a public record from the sender to the shop at the moment the song appeared. With a shielded payment the chain shows only that some transaction happened.

1. The shop makes a new address and memo for each order and shows them as a [ZIP 321](https://zips.z.cash/zip-0321) request with a QR code.
2. A watch-only [zecd](https://zecd.org/) wallet reads the chain. It holds a viewing key and cannot spend.
3. The order is paid after three blocks, about a minute on testnet, if the address, memo, amount and shielded pool all match and no other order has used that note.
4. The song is written, or the outfit is unlocked, once.

| Who | Can learn | Cannot learn |
|---|---|---|
| Anyone reading the chain | That a shielded transaction happened, with its time and fee | Sender, recipient, amount, memo |
| The shop's database | Orders, states and costs | The line, the name, the song, or which order made it |
| Overpay and the model | The sender's line, with the name replaced | The name, the payment, the link |
| The person who gets the link | The song and what the sender's own words give away | The sender, the order, the payment |

The operator handles the line in the clear while the song is being made, so you trust the operator not to record it. [The full account of payments, privacy and limits](docs/PAYMENT.md).

**Two real purchases.** On December 20, 2026 I bought one of each with shielded testnet ZEC.

| | Seen after sending | Paid after three blocks | Transaction |
|---|---|---|---|
| A serenade for Dana | 7 s | 86 s | `f4b8e880…e76722` |
| The Firebird outfit | under 1 s | 63 s | `5e896c48…e52775` |

The song was written once and its link opened for a stranger. The outfit arrived once, and another key could not claim it. [What was checked](docs/PAYMENT.md#two-real-payments).

**In the game itself** the choice between chalk and a seal teaches the difference between a public and a shielded payment by its consequences. After a set the review says what the Registrar read on the board, where he sent his clerks, and what the other choice would have changed. It uses play money and needs no wallet.

**AI through Overpay.** Every song and every typed conversation goes through [Overpay's inference API](https://overpay.com/docs/services/inference), from the server only, with a spending cap per order, per day and in total. The model proposes and the game decides: an answer outside the allowed actions is ignored, and a song that cannot be played is repaired or refused. [Prompts, checks, models and real costs](docs/INFERENCE.md).

The paid serenade cost $0.020 of AI. At $668 per ZEC, the rate that day, its price of 0.01 ZEC would be $6.68, so a real sale would cover the model many times over. A spoken reply costs about $0.0002, and those are free for the player. This is what Inez wrote from the line "You left your umbrella at mine and I hope it rains all week":

> **Umbrella Stays at Mine**<br>
> Your umbrella stayed at mine<br>
> It's dry, and in no hurry<br>
> Your umbrella's still at mine<br>
> I hope it rains all week

## 4. Installation

You need [Node.js](https://nodejs.org/) 22 or newer and a current desktop or mobile browser with WebGL 2.

```sh
git clone https://github.com/DarinaX2005X/night-parade.git
cd night-parade
```

The game has no runtime packages to install.

## 5. Running the project

```sh
node server.mjs
```

Open http://127.0.0.1:4212/ and press **Start the parade**.

| | Keyboard and mouse | Touch |
|---|---|---|
| Drum | Space, or click the drum | Tap the drum |
| Walk | WASD or arrows, Shift to hurry | Left half of the screen |
| Look | Drag the right half, wheel, Q and F, C for another view, V to reset | Right half, pinch |
| Talk, answer | E, then the numbers | Tap |
| Band powers | 1, 2, 3 | Their buttons |

The game is complete this way. The shop says it is closed until payments and AI are configured.

<details>
<summary>Turn on testnet payments, AI and the production build</summary>

**Payments** need Linux or WSL2. No Zcash node is required.

```sh
bash tools/testnet.sh setup     # downloads zecd, checks its hash, makes a merchant account
bash tools/testnet.sh run       # starts the watch-only wallet
NP_ZCASH_NETWORK=testnet NP_ZECD_COOKIE_FILE=$HOME/night-parade-testnet/watch/.cookie node server.mjs
```

**AI** needs your own [Overpay developer key](https://overpay.com/docs/kickstart) with a small limit. Add `OVERPAY_ENABLED=1` and `OVERPAY_TOKEN` to the server's environment.

**Production build** bundles everything into a few files in `dist/`.

```sh
npm ci
npm run build
NP_SITE=dist node server.mjs
```

[Hosting notes](docs/PAYMENT.md#hosting)

</details>

## 6. Testing

```sh
npm ci
node --test tests/*.mjs
```

All 246 tests should pass in under a minute. They need no wallet, key, network or money.

| What they cover | Where |
|---|---|
| Every ending of every scene, saves, rewards that cannot be claimed twice, a player who presses everything | `tests/game-*.mjs` |
| Wrong amount or memo, an unshielded payment, paying twice, a reorganised chain, a restart in the middle | `tests/payment.mjs`, `tests/api.mjs`, `tests/store.mjs` |
| The AI service going away and coming back, one player's refused text not affecting others, bad model output, instructions hidden in a message | `tests/outage.mjs`, `tests/song.mjs`, `tests/inference.mjs` |
| Keys, stick, camera, sound, outfits and what the public build may contain | the rest |

`node tools/game-nights.mjs 10` plays ten minutes as four kinds of player and prints what each one met. `node tools/check.mjs` asks Overpay through the shop's own code with your key.

In the running game, **Settings → Service status** shows whether payments and AI are working right now, with the real reason when they are not.

## 7. Project limitations

- Payments work on the Zcash testnet only. Testnet coins have no value, and no real sale is claimed. Wrong, double and reorganised payments were tested against prepared replies, not on the live network.
- A serenade link opens for anyone who has it. The sender can withdraw it.
- The word checks on a message catch plain insults, threats and contact details. They miss slang and most languages other than English. The sender hears the song before sharing it.
- The shop runs in one small container with its watch-only wallet. If that container stops, a new one takes over within seconds. If it cannot be reached at all, the shop closes and the game goes on.
- AI on the public page is limited to 10 dollars in total. After that the characters answer from their written lines and no new serenades are sold. The container's own address can be called directly, which gets past the limit per connection but not past the limits per day and in total ([details](docs/PAYMENT.md#hosting)).
- Progress is kept in the browser. Clearing its data removes it. There is no cloud save.
- Frame rate was measured on one laptop with Intel Iris Xe graphics, where it holds 60 frames a second at 2560×1600 with 95 people on the street. Phones were checked at phone size in a desktop browser, not on a handset.
- The code has had no independent security audit.

## 8. Demo

[Watch the full demo on YouTube in 1080p](https://www.youtube.com/watch?v=dIkW66bV-nY)

[Play Night Parade](https://night-parade-zec.vercel.app/). Everything is switched on there, and nothing needs an account.

- **Talk to a musician.** Walk up to Kai, Inez or Sol, or meet the Registrar on the bridge, and type what you want to say. The answer comes from a live model.
- **Hear a serenade.** Choose **Send a serenade**, then **Hear what Inez made of that line**. That song was really paid for. You can also set your own words to a tune the band knows, for free.
- **Buy one.** Write a line for someone and pay 0.01 TAZ from a Zcash testnet wallet with shielded funds. TAZ are free test coins, for example from [this faucet](https://faucet.testnet.valargroup.dev/). After three blocks the song is written and you get the link.

**Settings → Service status** shows whether payments and AI are working at this moment.

I tried the whole way through the public page on December 20. The line was "Thank you for driving four hours just to fix my terrible shelf". The payment was confirmed two and a half minutes after the shop saw it, the song was written in 21 seconds, and its link opened for somebody else without a key. Then we stopped the shop's container. The new one had the order and the song, and nothing was charged twice.

> **Four Hours for a Shelf**<br>
> Four hours of road for a shelf<br>
> Long way for something so small<br>
> Four hours of road for my shelf<br>
> Thank you. You fixed it all.

The [two earlier purchases](docs/PAYMENT.md#two-real-payments) were made while the shop still ran on the operator's computer. Their orders and the gift link moved to the public shop and work there.

[Rules, state and events of the game](docs/GAME.md) · [How the song works](docs/SOUND.md) · [Payments and privacy](docs/PAYMENT.md) · [AI through Overpay](docs/INFERENCE.md)
