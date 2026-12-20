# AI through Overpay

Overpay's [inference service](https://overpay.com/docs/services/inference) does two jobs here. It writes **serenades**, which is the paid product, and it answers when a player **talks on the street**, which is free. The model only proposes a song or a reply. The server and the game decide what happens, and the whole game can be played without AI.

## The outage of 20 December 2026

From 15:37 to our last check at 20:14 (UTC+5) on 20 December, Overpay accepted our orders and refused every one of them. The clearest evidence is one request sent twice:

| | 07:07 | 16:04 |
| --- | --- | --- |
| Request | One question to Inez, 1,274 bytes, SHA-256 starting `3906fa5e209ec1ba` | The same bytes |
| Model and hold | `~openai/gpt-luna-latest`, 2¢ | The same |
| Overpay's answer | Delivered: she asked Mara to find Sol and offered the promise | Rejected, `upstream_unavailable` |
| Charged | $0.000124 | $0 |

When the second one was sent, the key was accepted, the account held $49.999876 and the public listing was open and allowed 1 to 500 cents for this model.

Overpay's records show 93 orders from this project by then. One was delivered. The other 92 were rejected with the same code and cost nothing. 91 of those came after 15:37, for 11 models from 7 makers, and many were prompts of only a few words. The message reads "The model provider could not serve this request", and [Overpay's documentation](https://overpay.com/docs/reference/errors) describes the code as a service it depends on being down or switched off. We do not know the cause.

So no serenade has been composed by a live model yet. The ordering, checks and repairs run in tests against a pretend Overpay that answers in the shapes we recorded.

**Check it yourself** with your own [developer key](https://overpay.com/docs/kickstart). This goes through the code the shop uses:

```sh
OVERPAY_TOKEN=<key> node tools/check.mjs           # one word
OVERPAY_TOKEN=<key> node tools/check.mjs --song    # one whole serenade, 9 cents at most
```

### What the shop does meanwhile

`/api/health` shows the latest real result: Overpay's code, when it was checked, and when a song or a spoken line was last delivered. `cause` separates three cases:

- `service`: Overpay returned this code.
- `ours`: no key, a refused key, no credit, or our own spending cap.
- `unclear`: no answer arrived, which could be either side.

No serenade can be bought while the service is away. The server asks again with a short fixed question, first after about 45 seconds and then with pauses that double up to ten minutes. When the answer is good, the shop opens by itself.

A song that is already paid for waits, locked under the buyer's key. It is composed once, on the buyer's next poll or visit. Until then they can hear their own words over a tune written by hand. That version is marked `made: 'hand'`, has no link and is never called AI.

Only the server's fixed question or a real delivery can change the shared status. If Overpay refuses one player's text, that player is asked to change it and everybody else is served as before. A single lost answer is asked again before anything closes.

[tests/outage.mjs](../tests/outage.mjs) covers all of this by switching a pretend service off and on.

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

### Which model

Claude Sonnet is set for now. That is a guess, because the comparison could not run. `NP_SONG_TIER` switches to `luna` or `terra`, and `tools/compare.mjs` is ready with six invented lines.

By Overpay's rates of 19 December, a song of about 1,500 tokens in and 400 out would cost roughly $0.0004 with Luna, $0.004 with Terra and $0.008 with Sonnet, including their 20% fee. At the rate we looked up on 20 December, $668 per ZEC, 0.01 ZEC would be $6.68. These are calculations. TAZ is worth nothing, and nobody has bought a song with real ZEC.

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

**Real charges so far:** $0.000124 for one delivered reply. The other 92 orders cost $0.

## What Overpay receives

The model name, our prompt, and either the sender's line with the name masked or the player's typed words and a few game facts. Overpay [stores orders](https://overpay.com/docs/protocol/privacy) together with this text. It does not receive the name field, the customer's payment, an address, a player key or a song link. The developer key stays on the server.

On Windows, [Save Overpay Key](../tools/Save%20Overpay%20Key.cmd) keeps the key encrypted for the current user, and `tools/Overpay.ps1 -Action Serve -AllowLive` starts the server with it.
