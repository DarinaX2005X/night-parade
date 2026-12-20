# How the song works

Everything you hear is synthesised in the browser with Web Audio. There are no samples, recordings or outside services. The code is in [src/sound](../src/sound/index.mjs).

## One song in four sizes

"One Hour Borrowed" is 32 bars in D minor, 112 beats a minute, with a swing. [score.mjs](../src/sound/score.mjs) writes it bar by bar from what is happening in the street.

| Groove | What you hear |
|---|---|
| Tap | Mara's foot and the rim of the drum in an empty street |
| Strut, Swing | More hands on the drum, the band's parts, people clapping |
| Roar | The whole parade, with a line simple enough for a street to sing |

The size changes on a bar line. Kai, Inez and Sol are each heard round the corner before you see them. When one joins, a part comes in, and when one is missing there is a hole. Sol's waltz turns four bars into three-time. The Registrar has a motif of his own, straight where the song swings, and being caught drains the music.

## One clock

The music, the lights, the animation and the judging of a drum hit read [the same beat](../src/sound/clock.mjs). It is the beat the player is hearing now, with the output delay taken off. A hit within a tenth of a beat is perfect and within a fifth is good.

## Serenades

A serenade arrives as four lines and up to sixteen beats of notes on ten pitches that fit every chord the band plays. [tune.mjs](../src/sound/tune.mjs) makes a whole small song of it: an introduction, the verse, an answer from another player, the verse again with everybody, and an ending.

## Checks

`python tests/sound.py` plays scripted nights and a list of songs, awkward ones included, through an offline render in Chrome and measures loudness, peaks and timing. It needs Python with NumPy, SciPy and Playwright, and Google Chrome.
