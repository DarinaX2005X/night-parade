# Bellwater by ear

## How Copper Bridge warns the player

Walk onto the timber, let the group catch up, then back away. The first creak is a slow drag. As the load grows, the joints slip faster, the rail squeals and two dry cracks mark rising stress. Backing away releases the strain. Only the [bridge simulation](../src/bridge.mjs) decides when the deck gives way.

| Time from fracture | Sound |
| --- | --- |
| 0 s | A close snap travels across the boards. Clapping and footsteps stop. One breath catches, with more voices for a larger group. |
| 0.35 s | The support tears loose. A low beam resonance falls in pitch. Individual planks knock together on alternating sides. |
| 0.95 and 1.30 s | The first section hits the water, then another surge answers across the channel. These two groups cover the separate planks' impacts. |
| Until 3.2 s | Air escapes the water, a stray board knocks and the spray settles back into the harbor. |

The game sends the simulation state, load and elapsed fracture time on each update. Each impact fires once. A late frame starts partway into a continuing sound and skips expired hits. Stopping the run fades active sources over 35 ms. No wall-clock timer can restart the collapse.

## Street signatures

| District | Underfoot and nearby |
| --- | --- |
| Low Moon | Stone heels and gutter drops on Wick Lane, voices and clinks at the market, ringing steel on Copper, low boards on Lantern Quay and hollow stage planks at the Moon Shell |
| Glass Hill | A dry wooden step under two pitched glass rims with long reflections |
| Switchyard | Bright metal heels and paired couplings with a short steel answer |
| Ferry End | Dull planks, two dry chain strikes and a low horn offshore |
| The Salt Pans | Grainy soles, a hard tap and a pipe breathing an open fifth |
| Rainmarket | Tile, short reflections under cloth and a moving run of gutter drops |
| Ropewalk | Muted steps, four wheel clicks and a low plucked line |

Rain watch raises the high wash across town and lengthens the gutter runs. First shift brings more frequent couplings and a quicker wheel. These are ambient details. They do not signal a scheduled train or tell the player that a ferry can be boarded.

Shoes land every half stride. Listeners answer beats two and four. Send the total recruited and the waiting line separately as `crowd` and `queue`. At curtain use the admitted audience and an empty line. Pass the return value from `music.finale()` to `cue('finale', endBeat)` so the audience answers the held chord on beat four of the last bar.

## Sources and checks

The [effects](../src/foley.mjs) are original AI-assisted Web Audio synthesis. Seeded noise, damped resonances and pitch contours form the materials. The wordless calls use pulse trains, breath and vowel resonances. No performer recordings, cloned voices, sample packs, external audio services or third-party tracks are used in this module. These notes document source provenance and grant no public release or artist rights.

Run `python tests/foley.py` with Python Playwright and Chrome. The offline stereo fixture drives the actual bridge model through loading, retreat and collapse. At 48 kHz, the fracture sequence peaked at 0.1821 of full scale on the isolated effects bus. Repeating updates gave the same measured energy within tolerance. Stopping at the break silenced the later impacts. Separate checks cover district changes, backbeats, empty and full finales, and restart at 44.1 and 48 kHz.

`python tests/foley.py --listen` writes a short mono WAV to standard output. It places the collapse before a compressed seven-district walk and raises the level for listening. This isolated audition informed the creak and splash design. It does not verify the live mix with music, phone speakers or how readily players recognize danger.
