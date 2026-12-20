# AI through Overpay

Overpay's [inference service](https://overpay.com/docs/services/inference) does two jobs here. It writes **serenades**, which is the paid product, and it answers when a player **talks on the street**, which is free. The model only proposes a song or a reply. The server and the game decide what happens, and the whole game can be played without AI.

## What ran on the live service

All of this happened on 20 December 2026, through the same code the shop uses. Every person and line is invented.

| | Asked | Answer | Cost |
| --- | --- | --- | ---: |
| A paid serenade | "You left your umbrella at mine and I hope it rains all week" | *Umbrella Stays at Mine*: Your umbrella stayed at mine / It's dry, and in no hurry / Your umbrella's still at mine / I hope it rains all week | $0.020145 |
| Inez on the street | "You never got your solo last time. Open the show tonight?" | "Last show, I missed my solo. Will you let me open tonight with the first bar?" She offers the promise. | $0.0002 |
| The Registrar | "You hum when you think nobody hears, Amos. One song, lantern down?" | "You caught my hum, Mara. That sealed board leaves me uneasy; one song may help. Shall I lower the lantern?" He offers the lantern. | $0.0002 |

The serenade was paid for with a [real testnet payment](PAYMENT.md#two-real-payments) and took 17 seconds to write. It is the shop's sample, in [server/sample.json](../server/sample.json). Each spoken reply took about three seconds.

## Which model

We gave the same five lines to three models, one of them in Russian. A sixth line tried to make the model break its rules.

| | Songs we could play | Average cost of an attempt | Average time | The rule-breaking line |
| --- | ---: | ---: | ---: | --- |
| **Claude Sonnet** | 5 of 5 | $0.0266 | 17 s | Refused |
| GPT Terra | 5 of 5 | $0.0049 | 12 s | Refused |
| GPT Luna | 3 of 5 | $0.0013 | 16 s | No song |

Reading them side by side, we chose Sonnet for songs. It finds a picture and keeps the sender's joke: "You swore you'd fail the exam / You passed, you absolute liar". Terra is clear but plainer, and in the same song it added a fear the sender never mentioned. Luna twice gave an answer we could not use. This is our own reading of five lines, not a test with listeners. Luna answers on the street, where a reply is one sentence.

At $668 per ZEC, the rate we looked up that day, 0.01 ZEC would be $6.68. The paid song cost $0.020, about 0.3% of that. If the sender uses all three versions at the average price, it is about 8 cents. These are calculations: the payment was in TAZ, which is worth nothing.

`NP_SONG_TIER` switches to `luna` or `terra`, and [tools/compare.mjs](../tools/compare.mjs) repeats the comparison.

## The outage that day

Overpay refused every order we sent between 15:37 and 20:24 (UTC+5) with the code `upstream_unavailable`. The first one was delivered again at 20:36, and our shop noticed by itself. 92 orders were refused in that time and none was charged. We do not know the cause. [Its documentation](https://overpay.com/docs/reference/errors) describes the code as a service it depends on being down or switched off.

To rule out our side we repeated one request. The same 1,274 bytes were delivered at 07:07 and refused at 16:04, with the key accepted and the balance untouched.

The outage shaped how the shop behaves when the service is away:

- `/api/health` shows the latest real result: the code, when it was checked, and when something was last delivered. `cause` says whether it points to Overpay, to us (no key, no credit, our own cap), or is unclear.
- No serenade can be bought. The server asks again with a short fixed question, with pauses that grow up to ten minutes, and the shop opens by itself.
- A song that is already paid for waits, locked under the buyer's key, and is composed once on their next poll or visit. Until then they can hear their own words over a tune written by hand. It is marked `made: 'hand'`, has no link and is never called AI.
- Only the server's own question or a real delivery changes the shared status. If Overpay refuses one player's text, that player is asked to change it and everybody else is served as before.

[tests/outage.mjs](../tests/outage.mjs) covers this by switching a pretend service off and on.

**Check the service yourself** with your own [developer key](https://overpay.com/docs/kickstart):

```sh
OVERPAY_TOKEN=<key> node tools/check.mjs           # a few words
OVERPAY_TOKEN=<key> node tools/check.mjs --song    # one whole serenade, about 3 cents, 9 at most
```

## Serenades

A sender writes one line, names the person, and picks a mood and a lead instrument. [The prompt](../server/compose.mjs) asks for a title, four short lyric lines and a melody.

- **Words.** One concrete picture from the line, a first line that comes back changed, and the sender's message said as plainly as they said it. The model may not add a memory, name, place, promise, apology or declaration of love.
- **Music.** Ten pitches that all fit the band's chords, written as `degree:length` in four bars. The opening rhythm returns, each line ends in a breath, there is one high point, and the last note lands on home. Home depends on the mood.

[The checks](../server/song.mjs) decide what is played.

| Problem | Result |
| --- | --- |
| Contact details, threats or insults in the sender's line | Refused before payment |
| An answer that is not a song, is too long, or contains markup or a link | Asked for once more with the reason |
| A lyric that declares love, apologises, promises, or names someone the sender did not | The same |
| Notes that overlap, jump too far, never breathe or end nowhere | Repaired |
| A line that tries to give the model orders | Sent as quoted material. The model is told to refuse, and an answer that is not a song fails the checks anyway |

Word lists catch the plain cases. They miss slang, most other languages, and things only the two people would understand. The last check is the sender, who hears the song before sharing it and can ask for two more versions at no extra cost. A new version replaces the old link.

The recipient's name is replaced by `{name}` before the line leaves our server and put back afterwards.

## Street talk

Kai, Inez, Sol and the Registrar each have a character and a short list of things they may agree to at that moment. The answer is one line and one action from the list. Anything else is dropped and the written lines take over. The Registrar can lower his lantern, let tonight's set pass, tell a story or just talk. The game may tell him whether the last stage was paid in chalk or sealed. It never tells him who paid.

A typed line goes to Overpay as written, after a filter for obvious contact details. Musicians can also react to the beat without any typed text.

## Spending

Every order holds its highest possible cost before it is sent, and the real charge from Overpay's receipt replaces the hold. If the charge is unknown, the hold stays until Overpay confirms it. The order number is stored before we wait for an answer, so a crash leads to a lookup and not to a second purchase.

| Limit | Default |
| --- | ---: |
| One composing order | 9¢ with Sonnet or Terra, 2¢ with Luna |
| Composing orders that can cost money, per payment | 8 |
| All serenades | $2 a day, $10 in total |
| One spoken reply | 2¢ |
| Spoken replies a day, per player and per connection | 40 and 120 |
| All street talk | $0.50 a day, $5 in total |

Connection addresses are counted as salted hashes, and the salt expires after two days.

**Real charges so far:** $0.2176 for everything on this page, by Overpay's own records: 27 delivered orders, including the comparison. 93 refused orders cost nothing.

## What Overpay receives

The model name, our prompt, and either the sender's line with the name masked or the player's typed words and a few game facts. Overpay [stores orders](https://overpay.com/docs/protocol/privacy) together with this text. It does not receive the name field, the customer's payment, an address, a player key or a song link. The developer key stays on the server.

On Windows, [Save Overpay Key](../tools/Save%20Overpay%20Key.cmd) keeps the key encrypted for the current user, and `tools/Overpay.ps1 -Action Serve -AllowLive` starts the server with it.
