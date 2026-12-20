# Review log

December 20, 2026 · Windows, Node 22.23.5, Chrome 159.0.8154.108. The automated tests use synthetic service responses. No wallet funds were used. A separate [live Overpay diagnostic](INFERENCE.md) confirmed an AI response from GPT-6 Luna and a net cost of $0.000124 in provider credits.

## Play a complete loop

1. Start a parade with a fresh browser profile. Follow Mara's spoken-text cues to Kai. The bass enters on approach. The ticket names the risky crossing and the wide quay. Skip it or replay from Settings.
2. Walk a large band up the narrow western bridge. The lamps and load change, a seam opens, sections pitch into the water, and the occupants come up in life rings. The result follows the wake. Retry with a fresh deck. A southern turn during the warning can still reach the wide quay. See [bridge inputs](BRIDGE.md).
3. Open the story and choose the free version. Head north and west. Promise Inez the first bar. Walk east to Sol and invite him. Take the wide crossing, turn west on the north bank and stop at the stage. Choose Inez. She takes the opening and Sol answers. Play again and choose a different opener to hear the consequence.
4. Open City tour. Use the tour book to choose Brine Organ. Go south from Wick Lane and follow the arrows through the salt works. The map shows the player on an illustrated street plan. Shift or the Hurry button speeds up the walk.

In a browser run Inez opened, Sol answered and the result recorded the promise as kept. In an earlier run the dialogue opened four units outside the collection radius. Sol agreed but stayed on the quay. The city recruitment threshold now covers the entire interaction range. A second check on a 390 × 844 emulated touchscreen reached the market, skipped the lesson, opened the map, spoke to Kai and changed the suggested route to Copper. The crossing labels stayed visible on the revised map. These were automated checks, without a physical phone or a measured player study.

## Simulation and server checks

Run `node --test tests/*.mjs` from the repository root. The local run passed 68 tests and suites including the following cases.

- Walk all seven venue anchors, validate the street index and every directed venue pair. Run arrival and gate checks separately from camera tests.
- Complete three calls, reload the tour, keep and break promises, replay without duplicate settlement, honor a route request and reject stale dialogue choices.
- Require an exact simulated shielded receipt. Reject mismatches and repeated grants, recheck a missing payment and restore a chapter with the same credential.
- In SQLite, hold the maximum cost before dispatch, reject a simultaneous turn, and restore an interrupted reservation without reposting the order. A malformed response with a real charge still counts against the budget.
- Inferred lines, stale suggestions, invalid actions and no-consent paths use isolated fixtures. No real merchant key is required.

A loopback HTTP probe returned the game assets, denied access to server modules, the private SQLite directory, environment files and Git metadata, rejected a different request origin and refused both orders and dialogue without configured services. A synthetic window event can test the pause path. A headless tab is not reliable evidence of mobile background audio handling.

## Rendering and audio

Run `python tests/play.py` against the running local game. It uses a fresh Chrome context with timed key events. On a busy machine the exact positions can vary. In the integrated 1280 × 800 test, the initial overload-to-result sample ran at 33.36 animation callbacks per second. Caching the river reflections and skipping the replaced copper rail drawing brought a subsequent 4.78-second sample to 60.0, with 16.7 ms median, 16.8 ms at the 95th percentile and 31.3 ms worst. These are browser callback times on a shared Core i7-1260P machine, not scan-out measurements or a guarantee on phones.

For the score run `python tests/music.py --tour`, `python tests/music.py --mix` and `python tests/music.py --letters`. Effects use `python tests/foley.py`. Isolated renders cover the four solo opening orders, absent players, a repeated rehearsal answer, a release on collapse, the neighborhood mix, the alternative Night Letters themes and the last chord. See [music](MUSIC.md) and [sound](SOUND.md) for scope and listening notes.

## Before claiming a live integration

Follow the [payment](PAYMENT.md) and [Overpay](INFERENCE.md) operator notes only with approval for the test and its costs. The remaining live check is to associate a real testnet confirmation with the correct chapter and verify the paid response from inside that chapter. Keep profile credentials, provider order identifiers, wallet data and private text out of the evidence. Verify replay, service interruption and restoration before making a submission claim.

