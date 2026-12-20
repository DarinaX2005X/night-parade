# What happened on Copper Bridge?

The owner reported an immediate loss near the wrong bridge. In the approved kit I reproduced a **timeout on the bridge** and a **short audience at curtain**. The exact inputs of the reported run are unknown.

In the kit, entering Copper sets the route name and later a long queue emits a split cue. Neither ends a booking. The end condition in `booking.mjs` is the time remaining. Full House allows 28 seconds and closes early eight beats after the first foot reaches the Shell. On the centered approach, I reached Copper at 8.68 seconds, logged the split event at 10.48, reached the Shell at 15.33 and had 8 of 12 listeners there at 19.63. An extra 18.2 seconds spent at the market turn put Mara at y = 686 on Copper when the 28-second limit expired. These are simulations of the kit code. They explain plausible outcomes without identifying which one the owner saw.

## The production crossing

In Full House with the damaged span active, approach the western bridge and watch the rivets. A small band can cross. With a large crowd in tow, **turn south on the first warning**, clear the market entrance and head east along the river to the wide quay. Staying on the bridge risks a collapse under the procession. Lantern Quay and the ordinary bookings keep their existing crossing rules.

Every simulation tick counts feet on the actual wooden span. The instrument cases and drum add weight. The stone abutments take more of a walker's weight than the middle of the bridge does. Four timber sections share that load through coupled, damped springs. Stress opens splits in the grain and warms the rail lights. A brief contact unloads when people step off. A sustained overload releases the section with the greatest bend first. The loaded side determines which support turns out first. This is an authored model for the game, with projected motion and tuned thresholds.

During retreat the listeners turn back, release their queue positions and regroup in the market. Their feet still move there. Once a section gives way, steering stops. The camera, audio and cast follow the same break clock. Each bay pitches, drops with increasing speed and displaces water on impact. Anyone at the edge staggers back. Those on the broken deck follow its transform, disappear under the spray, then surface in cork rings. The booking holds its result until the wake settles, even if the gig clock would otherwise expire during the fall. Retry creates fresh springs, queues and walking paths.

## Reproducible paths

Run `node --test tests/bridge.mjs` and `node tests/crowd.mjs` from the repository root. The tests steer at full input toward each point, switching targets within five world units. Times below use the 60 Hz simulation clock.

| Run | Route after (0, 975) | Observed outcome |
|---|---|---|
| Damaged Copper | (−235, 975), (−235, 450), (0, 450), (0, 130) | Strain at 8.68 s, break at 10.63 s, loss at 13.83 s |
| Lantern Quay | (440, 975), (440, 450), (0, 450), (0, 130) | No load on Copper. Listener 12 arrived at 19.88 s |
| Retreat | (−235, 975), (−235, 690), (−235, 875), (350, 875), (350, 510), (95, 185) | Strain relieved. Listener 12 arrived at 24.83 s, winning Full House |
| Late turn | Same retreat, turning at y = 620 | The approaching crowd overloaded the deck before it could clear |

These timings depend on the route, the walkers recruited and how long they spend on the deck. The tests also move the same concentrated weight between opposite ends, check that the corresponding bay falls first, release a brief overload, carry a loss past the clock cutoff and start a fresh game.

## Visual and timing checks

I inspected the crossing at world scale in an isolated Chrome canvas with the harbor and cast. The original narrow opening and two bowed copper ribs frame the new cracks. The red bearings are visible beside the procession. Once the banks separate, the dark water covers the old planks. The first version let cork rings overlap other listeners' faces. The revised landing positions left all eight faces visible in the sampled centered run. Reduced motion suppresses lamp pulsing, extra spray droplets and bobbing while retaining the stepped failure and the same warning interval.

An isolated headless desktop Chrome check timed 280 calls to the two bridge drawing passes around the failure. Canvas command submission took about 1.9 ms at the median and 2.9 ms at the 95th percentile on this shared machine. The probe excluded the rest of the scene and GPU presentation. It gives no full-game or phone frame-rate guarantee. The test suite does not measure player understanding or real touch comfort.

