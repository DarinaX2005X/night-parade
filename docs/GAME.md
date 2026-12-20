# The rules of the night

`src/game/` is the whole game without a screen or a speaker. It has no dependencies, runs in Node, and gives the same night for the same seed and the same hands.

```js
import {createGame} from '../src/game/index.mjs'
const game = createGame({seed: 7})            // storage defaults to localStorage, `save` overrides it
game.step(dt, {x, y, hurry, beat})            // world direction -1..1, beat from the music clock
game.hit(beat)                                // the drum → {quality, combo, groove, tier, radius}
game.power('bass', beat)                      // 'bass' | 'brass' | 'keys' → {ok, ready}
for (const event of game.drain()) …           // everything that happened since the last call
```

`node --test tests/game-*.mjs` checks the rules. `node tools/game-nights.mjs 10` plays four kinds of player through ten minutes and prints what each of them saw.

## Hands

| Call | What it does |
|---|---|
| `call()` | Whatever `state.prompt` says: talk, start a scene, open the stage. With one answer left on a page it takes it |
| `choose(id)` | Picks an option of `state.talk` |
| `say(text)` | Typed words, only when `state.talk.freeText`. Sends a `talk` event and waits for `reply` |
| `reply(id, {line, action} \| null)` | The server's answer. `null`, a late answer or an action that was not offered falls back to a written line |
| `close()` | Ends a conversation. Walking away does the same |
| `book(district, 'chalk' \| 'sealed')` | Pays a stage crew. Sealed spends one wax seal |
| `openSet(opener)` | `'drum'`, `'bass'`, `'brass'` or `'keys'`, standing on a stage that is booked |
| `buy('seal' \| 'dressing' \| 'lamps', district?)` | Spends marks |
| `equip(slot, item)` · `grant(item)` | `grant` only accepts sealed editions. Everything else is earned inside |
| `track(id)` | Follows a quest from the journal, `'stage'` for the next stage, `null` for whatever is close |
| `skipIntro()` · `save()` · `persist()` | `save()` returns a plain object that `createGame({save})` accepts |

## State

Read it, never write it. It is the same object every frame.

- `lead`, `band`, `crowd` as in the contract. `z` is height, below zero in the river. Moods: `walk`, `sleepy` for the first steps out of the door, `listen`, `dance`, `march`, `wet`, `play`, `leave`, `wait`, `talk`. Only people with `joined` belong to the parade. Scene guests carry `kind: 'guest'`, a `name` and a word for `look`.
- `awake[i]`, `lit[i]` run from 0 to 1. A home that has met the parade before sleeps at .3, with its lamp left on.
- `clerks[]` add `note` 0..1, how much of the form is written, and `lit`, whether the beam has you. `beam.angle` is the full width of the light in radians.
- `bridge` is Copper Bridge: `state` is `safe`, `strain`, `breaking`, `down`, `load` 0..1 and four `bays` with `bend` in world units and `drop` 0..1.
- `board` is what the public can read: `{venue, sealed, guess, line}`. `guess` is the stage Registrar Ledger has sent people to.
- `saying` is the one line being spoken now, with `x, y` or the `id` of a person in the crowd. `hint` is the teaching line `{key, text}`, with keys `drum`, `walk`, `quiet`, `bass`, `brass`, `keys`.
- `talk` is the open page `{who, name, line, options, freeText, waiting, said, live}`. `live` is true when the words came from the model.
- `echo` is Kai listening: `{got, need}`.
- `ask` is somebody at a window who wants a small favour: `{house, x, y, door, does, kind, got, need, left}`. `does` is `beat`, `hush`, `power`, `groove` or `come`. It lapses quietly.
- `set` is a show in progress: `phase` is `count`, `call`, `answer`, `lead`, `echo` or `all`; `pattern` holds hits in beats from the top of the bar, `hits` says which have landed (1 good, 2 perfect), `mine` is true when the drum should play, `start` is the beat of bar one.
- `scenes[]` carry `phase` (`idle`, its own names, `after`), `outcome`, `cast`, `props` and sometimes `cue` `{pattern, hits, at, got, need, mine}` for the rhythm they are asking for.
- `objective` is the near thing to do, with a walkable `path`. `journal` has `near` and `far`.
- `tonight` is the night's own rule: `{id, title, line}`, and `dx, dy` when there is wind. `recap` is the last show.
- `profile` is everything a screen needs: rank, marks, seals, bonds, stars, quests, call sheet, wardrobe.
- `profile.equipped` has a place for each musician: `mara`, `bass`, `brass`, `keys`, `drum`, `ring`, `lantern`.

## Events

`ring` `wake` `lamp` `join` `leave` `scene` `reward` `rank` `achievement` `star` `caught` `power` `set` `bridge` `say` from the contract, and also `groove` (a tier reached for the first time), `bond`, `quest`, `story`, `gift`, `sheet`, `district`, `night`, `book`, `ask`, `patron` (a district's lamps paid for), `tram` (`from`, `to`, everybody has moved: the moment for a fade), `equip`, `objective`, `intro` and `talk`.

`talk` is the request for the server: `{id, kind, text, allowed, context}`. Its `id` is the serial number that `reply` wants back. The integrator adds a fresh UUID and the player's consent before it goes to `/api/talk`.

`scene` fires on every phase change, and once with `phase: 'end'`, the `outcome` and `says`, one sentence for the street to keep. `set` with `phase: 'bow'` carries the whole result.

## How a night works

**The drum.** A tenth of a beat either side is perfect, a fifth is good. Groove climbs through Tap, Strut, Swing and Roar, each with a wider ring. From Swing on, the beat between two beats counts as well.

**Waking.** A ring travels down streets and stops at corners. The top floors only answer a trumpet or a Roar. Walking past a window also wakes it, slowly.

**The crew and the board.** Chalk is free and public, and clerks will be waiting at the stage. A seal costs one wax seal, and Ledger has to guess. He guesses from habit: play one stage more than half the time and he will be there. Two bars in a beam cost a fifth of the crowd. Corners, side streets and Sol's waltz all break it.

**Copper Bridge.** About a dozen people walk over it safely. More than that needs Kai, who keeps everybody in step. If it goes, everybody gets wet and nobody is lost, and the ferrymen have it back up within half a minute.

**Scenes.** Each of the sixteen has at least two endings. The first time an ending is seen it pays in full. On later nights the corner has moved on, and remembers which ending you got.

**Nights.** Three shows end a night. The city goes back to bed with a lamp on for every home you have met, and the next night has its own rule: a moon so close the top floors are up already, fog that passes sound from lamp to lamp, a wind that stretches a ring one way, an inspection, a payday, a sleeping baby.

**Between scenes.** People at open windows ask for small favours, and the band talks among itself. Every exchange is heard once.

**Marks** buy wax seals, fireworks for a set, gifts for the band, and, at the night board, lamps that stay lit in a whole district for good.

## Who and what a scene puts on the street

`look` is a word for the cast, `type` a word for the world. Anything not drawn yet can stand in as a townsperson or be left out, the rules do not mind. People with `z` above zero are up something. `afloat` means in a boat, `aboard` means on the tram.

| Scene | People: look, poses | Things: type, states and numbers |
|---|---|---|
| baker | `baker` knead, wave | `bench`, `dough` soft, risen, flat and `rise` 0..1 |
| cat | `cat` loaf, leap, sulk | three `awning` still, bounce; `button` or `pencil` mouth, given |
| window | `widow` behind-glass, lean; `neighbour` hidden, lean, gone | two `window` shut, slam, open; `instrument-shadow` bass, brass, keys |
| registrar | `registrar` hum, listen, river, dance | `lantern` lit, down |
| lamplighter | `lamplighter` asleep, ferns | `ladder` up, down; `fern-cart` full, squashed |
| laundry | `laundress` basket, laugh | five `washing-line` hanging, flying, stuck, gone, `width` |
| rope | two `ropemaker` turn | `skipping-rope` turning, caught, arch, bow, `from`, `to`, `turn` 0..1, on the ground at 0; `flag` red, gold, violet, teal |
| mayor | `mayor` sleepwalk, wave, gone | `door` ajar, open |
| ferrymen | two `ferryman` shout, row | `rowboat` |
| statue | `statue` salute, telescope, one-leg, sneeze, tiptoe, stretch, tea; `bruno` salute | `plinth` empty, bruno |
| boats | `kid` crouch, cheer, accuse | two `paper-boat` ready, won, lost, `run` 0..1; `finish-line` |
| fisher | `fisherman` fish, hold | `water-moon` whole, shaken, caught, many, `lift` 0..1; `fishing-rod` cast, tug, rest |
| tram | `conductor` ride | `tram` away, running, stopped, moving along `y` |
| suitcase | `porter` lean | `suitcase` shut, open, `knock` 0 or 1 |
| chess | `professor`, `chessplayer` sit | `chessboard` stuck, scattered, swap, rain, `moves`; `umbrella` |
| dyer | `dyer` stir | four `vat` still, shaking, glowing, `colour` |

People who follow you out of a scene join `crowd` with the same `look`: `cat`, `neighbour`, `ferryman`, `statue`, `bruno`, `professor`. Everybody else in the crowd has a number from 0 to 23.

`index.mjs` also exports `boardAt`, where the night board stands in the market, and `tramStops`, one on each square.

## Adding a scene

Put its corner in `scenes/spots.mjs` and a definition in one of the scene files: `setup`, `tick`, `hit`, `power`, `prompt`, `call`, `after` and a list of `outcomes`. Scripts only use the tools passed in as `$`, so they cannot pay twice or leave someone stranded. `tests/game-scenes.mjs` fails until every outcome on the list has a way to be reached.
