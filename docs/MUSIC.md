# One Hour Borrowed

Promise Inez the opening, bring Sol to the Moon Shell and listen through the little silence after her last high note. The accordion answers in the space she left. Try the same route with Sol opening. The handoff runs the other way.

## Echo a player on the street

In City tour or Story, approach a musician and choose **Echo**. Listen for four notes. A pair of brush strokes passes the turn to you. Tap the drum or press Space to copy the rhythm. The quiet clicks mark where the notes belong. The deeper drum sounds when you actually tap, even if you are late.

| Musician | What to copy | Beat offsets from the first note |
| --- | --- | --- |
| Kai | Four steady bass plucks | 0, 1, 2, 3 |
| Inez | Three quick trumpet notes, a breath, one last note | 0, ½, 1, 3 |
| Sol | Hold the first reed note, then bring the last two taps close together | 0, 1½, 2½, 3 |

The musician has four beats and Mara has four. A match brings both parts together for one more bar, with a bell on the last stroke. A missed answer leaves two retreating rim taps before the street music returns. The other player can exchange a phrase before joining. That moment of music makes no commitment on their behalf.

The lights, input windows and audio share `exchangeBeats`. Each exchange has an ID, player, phase and continuous starting beat. The game counts strikes and decides the outcome. The score adapts the notes to the chord under each attack, briefly turns down the walking band and leaves the song clock running. A new exchange or the curtain releases the previous phrase.

## What your choices sound like

The first bar of a committed show belongs to one player. For just over two seconds, even the marching rhythm steps aside. The audience can still clap.

| First player | What to listen for |
| --- | --- |
| Inez | Two short trumpet notes climb into a long F. Three high notes leave a breath for Sol. |
| Sol | The two accordion reeds climb together. The left hand folds a D minor chord under the turn. |
| Kai | The bass climbs an octave, walks down and plays the low and high D together. |
| Mara | Low drum, high skin, a run of wire taps and a roll into the next bar. Mara takes over if the promised player misses the stage. |

The last outer neighborhood visited supplies the second bar. The first player gets an answer from a bandmate, then takes the phrase back. With only one pitched instrument, the player covers both halves. With Mara alone the pitches become changes in drum tension. The whole band returns in bar three. The last bar stops short, leaves half a beat open and lands on D minor with sixth and ninth colors.

Rehearsal lets the opening player practice over Mara's beat when the harmony returns to D minor. It flips the order of the street exchanges and adds a harmony to the stage answer when the lineup allows it. Regular Low Moon gigs keep their original four-bar ending.

## Listening for the neighborhood

A common eight-bar tune lets a player recognize the band through each turn. In the outer neighborhoods a local call and answer take over every other bar. The two halves last two beats each. A player who is missing or out of earshot yields the part to someone present. Mara marks the local accents on the drum shell. The surrounding machines and footsteps live on the separate street bus.

| Neighborhood | Musical signature |
| --- | --- |
| Low Moon | The trumpet hops from A to D to F. Sol answers in the gaps, or plays the tune when the trumpet is far away. |
| Switchyard | Kai's double strokes step up like paired couplings. A higher voice echoes them. |
| Ferry End | A long accordion tone gives way to two short pickups and a wide, slow answer. |
| The Salt Pans | Kai leaves a gap between the low pipe phrase and a descending answer. |
| Glass Hill | A ladder of high, detached reed notes resolves into a sustained peak. |
| Rainmarket | Inez plays two cascading runs. The second starts lower. |
| Ropewalk | The bass circles the same note in groups of three, three and two sixteenths. |

Copper Bridge adds a pitched metal beat. Lantern Quay favors hand drums and a faster shaker. The last crossing returns in the show. At full bridge strain the score drops to 40% of its previous amplitude. On failure, the scheduler stops and the dry music and room fade together so the collapse is exposed. A restart creates a fresh score.

## Night letters

In *Two Knocks*, Inez repeats A and leaps up an octave. In *Home Tide*, Sol descends an octave from D and climbs back. Each answer takes one bar, about 2.14 seconds. The clue, street reply and stage reprises use the same pitches and rhythm. The game supplies the letter only when the reply should be heard. Another player cannot answer in its place.

## Integration

[The score](../src/music.mjs) runs at 112 BPM with swung sixteenths. The four chords Dm9, Gm9, B♭maj7 and A7 repeat with a second melodic pass. Each part has its own gain, pan and low-pass filter. A distant player sounds quieter and darker before moving into focus on recruitment.

Call `update(mix)` before `start()` and keep sending the full mix. Use `district` for the neighborhood and `zone` for the local surface. They can change independently. Pass the admitted lineup and `opener` before `finale()`. The score locks the opening, rehearsal state and last neighborhood at that call. Leave the opener undefined for ordinary gigs. The engine owns promises and attendance. A broken promise and a collapsed bridge have different effects. Only bridge failure sets the music field `broken`.

The Web Audio clock supplies continuous beats. A 38 ms timer schedules up to 145 ms ahead. Calling the finale inside that window replaces a queued street downbeat. The show starts next bar and returns the beat at its end, including a one-beat release after four bars. Pausing the audio context freezes the beat. Missed steps after a stall expire. Stop fades the master in 35 ms.

## Source and rights

Original AI-assisted music, arrangements and synthesis for Night Parade. All pitches, envelopes, percussion, periodic waves, seeded noise and reflecting-room impulses are authored in the source. No recorded performances, imported loops, downloaded samples or outside generation services are used. No guest artist participation or external distribution clearance is claimed.

## Reproduce the checks

Use Python with NumPy, Playwright and local Chrome. No server or account is required.

- `python tests/music.py --tour` compares the waveform of each opening bar, checks the absent-player fallback, compares two routes through the six outer districts, checks their return to Low Moon, and measures rehearsal and bridge failure.
- `python tests/music.py --street` checks all three calls across chord changes, delayed taps, a successful duet before recruitment, a second call over the full band, unanswered guide marks, a decline and the return to the regular song.
- `python tests/music.py --letters` checks energy at each expected pitch through the clue, live replies and stage reprises.
- `python tests/music.py --mix` checks the regular chart, a withdrawal and return, late curtain call, hot restart, live context suspension and a scripted mix with street effects.
- Add `--listen` to write local stereo WAVs under tests. In the tour takes the solo starts at 17.14 seconds.

Chrome 159.0.8154.108 rendered the isolated tour in stereo at 48 kHz. The largest absolute sample was 0.6234 of full scale. At full danger the measured per-beat RMS fell to 40% of the matching unstrained take. After failure between beats ten and eleven, the sample peak stayed under 0.0001 from beat eleven onward. The letter takes also peaked at 0.6234. The standard mixed take, including street sounds at the default settings, peaked at 0.4622.

An agent auditioned mono excerpts from the renders. The four openings were distinct, the horn left an audible gap before the accordion reply, and the score fell away cleanly on collapse. In the street tests the late drum attacks were audible after the guide clicks. The backing stayed quiet across the handoff and returned after the verdict. These checks cover the score in isolation. They do not establish phone latency, real gameplay timing, recognition by players or the balance on a particular speaker.
