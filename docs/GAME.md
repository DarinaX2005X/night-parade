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
- `saying` is the one line being spoken now, with `x, y` or the `id` of a person in the crowd. `hint` is the teaching line `{key, text}`, with keys `drum`, `walk`, `bass`, `quiet`.
- `talk` is the open page `{who, name, line, options, freeText, waiting, said, live}`. `live` is true when the words came from the model.
- `echo` is Kai listening: `{got, need}`.
- `set` is a show in progress: `phase` is `count`, `call`, `answer`, `lead`, `echo` or `all`; `pattern` holds hits in beats from the top of the bar, `hits` says which have landed (1 good, 2 perfect), `mine` is true when the drum should play, `start` is the beat of bar one.
- `scenes[]` carry `phase` (`idle`, its own names, `after`), `outcome`, `cast`, `props` and sometimes `cue` `{pattern, hits, at, got, need, mine}` for the rhythm they are asking for.
- `objective` is the near thing to do, with a walkable `path`. `journal` has `near` and `far`.
- `tonight` is the night's own weather, see below. `recap` is the last show.
- `profile` is everything a screen needs: rank, marks, seals, bonds, stars, quests, call sheet, wardrobe.
- `profile.equipped` has a place for each musician: `mara`, `bass`, `brass`, `keys`, `drum`, `ring`, `lantern`.

## Events

`ring` `wake` `lamp` `join` `leave` `scene` `reward` `rank` `achievement` `star` `caught` `power` `set` `bridge` `say` from the contract, and also `groove` (a tier reached for the first time), `bond`, `quest`, `story`, `gift`, `sheet`, `district`, `night`, `book`, `tram`, `equip`, `objective`, `intro` and `talk`, the request for the server.

`scene` fires on every phase change, and once with `phase: 'end'`, the `outcome` and `says`, one sentence for the street to keep. `set` with `phase: 'bow'` carries the whole result.

## How a night works

**The drum.** A tenth of a beat either side is perfect, a fifth is good. Groove climbs through Tap, Strut, Swing and Roar, each with a wider ring. From Swing on, the beat between two beats counts as well.

**Waking.** A ring travels down streets and stops at corners. The top floors only answer a trumpet or a Roar. Walking past a window also wakes it, slowly.

**The crew and the board.** Chalk is free and public, and clerks will be waiting at the stage. A seal costs one wax seal, and Ledger has to guess. He guesses from habit: play one stage more than half the time and he will be there. Two bars in a beam cost a fifth of the crowd. Corners, side streets and Sol's waltz all break it.

**Copper Bridge.** About a dozen people walk over it safely. More than that needs Kai, who keeps everybody in step. If it goes, everybody gets wet and nobody is lost, and the ferrymen have it back up within half a minute.

**Scenes.** Each of the sixteen has at least two endings. The first time an ending is seen it pays in full. On later nights the corner has moved on, and remembers which ending you got.

**Nights.** Three shows end a night. The city goes back to bed with a lamp on for every home you have met, and the next night has its own rule.

## Adding a scene

Put its corner in `scenes/spots.mjs` and a definition in one of the scene files: `setup`, `tick`, `hit`, `power`, `prompt`, `call`, `after` and a list of `outcomes`. Scripts only use the tools passed in as `$`, so they cannot pay twice or leave someone stranded. `tests/game-scenes.mjs` fails until every outcome on the list has a way to be reached.
