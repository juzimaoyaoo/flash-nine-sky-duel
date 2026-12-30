# Crowd Run · Testing a handoff

For Crowd Final I ran PyCharm’s inspections on isolated project copies with the checked-in profile. Its missing-return warning pointed at a lock covering validation, mutation and a response. I split state validation and mutation into an explicit _apply path under the lock, returning the completed snapshot after the lock. The original warning alone was not proof of a runtime failure. PyCharm’s bundled unittest helper then ran the six room cases including concurrent receipts, replacing a vote and reopening the same code with a fresh round ID. A separate parity check exercises the browser and Python scores. These are tool-assisted development runs, not live event data. See [the desk workflow](ROOM.md).

A fan should not need a free keyboard. The new portrait view uses two nine-bit routes, a mode and decimal error detection. The offline test in review/stands.cjs starts two separate copies and plays through the first and best attempts. In seats.cjs a second scoring implementation checks every one of the 262,144 ordered route pairs against exhaustive alternatives. For 182,690 pairs, winning with the fewest changes still leaves more than one possible winning margin. Each pair has equal weight in this count. Player behavior and real queue times remain unmeasured. The test also checks 786,432 race encodings, every one-digit substitution and every adjacent unequal swap. Any player can generate a valid code.

A visitor inherits the losing side of the race they just saw. Fixing the other pilot's choices creates a puzzle. A collision at one gate may change a later bonus, so the game recalculates both scores after every edit.

OpenAI Codex assisted with game design, code, simulations, input debugging, documentation and the scripted demonstration. The demo drives the game with predetermined inputs and adds captions and key indicators. The [booth guide](BOOTH.md) gives the same race for two people to try. The game reuses the project's procedural art and four Sound effects.

* `review/finish.cjs` enumerates all 131,072 histories through Orange's ninth decision and checks every finish in `src/deck.js`. We grouped positions by both pilots' bank and cargo and the announced final move. A positive load identifies the current streak. In 2,248 distinct positions, exactly one move wins outright. Only 695 of those require a bank. After the three teaching examples, a fresh random bit selects the winning side of the control pad on each draw. The chosen bag then gives up a random position. Both bags refill when one empties. Leaving the exercise resets the sequence.
* `audit.cjs` independently checks all 119,274 distinct ordered wins. In 8,417 the winning side already beats all nine changes. The remaining 110,857 have two alternative counters and a verified route within three changes. Not all of these wins occur after a minimum-change comeback. The audit separately counts those reachable from the first puzzle.
* `review/counter.cjs` checks the assembled HTML with simulated input.
* `balance.cjs` checks 262,144 route pairs against an independent scoring calculation. It verifies minimum changes against winning alternatives and follows hints. The fixed policies and seeds are development tests. They cannot predict human win rates.
* `review/input.cjs` replays input events against the standalone source with simulated drawing and audio. It covers double taps, overlapping choices, focus loss and deadline timing. A key dispatched after a completed reveal cannot revise that outcome.
* `review/timeline.cjs` checks two scenarios across ten frame intervals. A gate settles once per flight. Phase transitions occur on frames, so slow rendering can extend a match. These are software checks. A live queue and real device latency remain unmeasured.

JetBrains PyCharm ran offline inspection using the included FlightDesk profile on a development copy. Warnings remain, including dynamic JavaScript references. Use **Build Crowd Run** to rebuild the standalone page. The inspections and runtime checks cover different failure modes.

## Earlier development notes for Sky Duel

# The bug a victory screen could hide

A duel ends with the same winning score every time you replay it. On a crowded booth floor, a volunteer looking at that screen could easily miss a worse problem. Did the database quietly give the winner two entries? And could the next visitor race that winner without putting the old score on the board again?

## One course, two independent judges

Classic records a seed and at most one lane and timestamp per gate for each pilot. A single monotonic clock determines when each gate closes. The display can lower its resolution on a slow machine without changing any scoring deadlines.

The browser scores immediately. The Python event desk independently regenerates the course from the seed and recomputes the result. Both pilot rows and one receipt commit together. A retry with the same ID and inputs returns the board again. A changed replay under the same ID is rejected. The replay on screen never calls the scoring endpoint. The handoff keeps the previous winner in memory as a rival.

The first browser-only build checked for duplicate IDs in the top nine. A zero-point flight fell off the board, then a retry counted it again. Now the local fallback keeps its own daily list of flight IDs. Run `node tests/test_board.cjs` to repeat that exact failure case. The booth uses SQLite receipts instead.

## Tools and authorship

Binbin Xu commissioned this competition build and directed the choice to pursue an original game and a code-driven demonstration. OpenAI Codex assisted extensively with the concept, implementation, procedural artwork, debugging, tests and demo production. Sound generated the four short game effects. There is no recorded music, player footage, borrowed game art or external gameplay API. The exhibition uses scripted inputs. The one-minute Steal the Win film runs the game and projector in two local JavaScript contexts with simulated time, channel delivery and key events. The production renderer draws both screens on Canvas. Captions, transitions and game sound effects are mixed separately. Scores come from the game.

JetBrains PyCharm 2026.3.2 was used for project configuration, code inspections and formatting via its bundled command-line tools. The inspection profile, module and local Python run configuration are committed. The AI assistance came from Codex. No use of Junie or Air is claimed.

The first project inspection identified ambiguous optional stroke parameters in the jet and HUD renderers, unused JavaScript constants, a redundant Python path variable, and asynchronous UI calls whose results were ignored. The drawing helpers now explicitly default their optional outline to null. The HTTP handlers send their JSON response and return explicitly. The UI marks intentional background calls while the publish function handles retries. A second pass also flagged reliance on the loop's last vector in a test. The test now checks that its dataset is nonempty and selects the final record explicitly.

To repeat the checks on macOS, run the following from this directory, adjusting the PyCharm location if needed.

```sh
BIN="${PYCHARM_HOME:?Set PYCHARM_HOME to your PyCharm application directory}/Contents/bin"
"$BIN/inspect.sh" "$PWD" "$PWD/.idea/inspectionProfiles/FlightDesk.xml" \
  "$(mktemp -d)" -d "$PWD" -v2
```

For formatting the bundled formatter was run with `-allowDefaults -r -m '*.js,*.py,*.cjs'` on a staging copy. The three Python syntax trees were compared before adopting the formatted files. Remaining IDE warnings include dynamic CommonJS resolution and HTTP on the loopback address. Runtime checks matter here.

## Evidence from the test runs

* A real two-player keyboard run in desktop Chrome produced FOX 100, EON 780. After replay and handoff, the isolated local database held one receipt and two scores.
* The automated cross-check exercised 1,280 flights, including 320 ghost challenges. All 17,280 gate checks and cumulative totals agreed. The HTTP harness compared 1,280 uploads and 1,280 board reads with the browser engine.
* Eight concurrent local clients sent 3,000 requests for 1,000 distinct two-player flights. The board retained nine leaders. The service tests also cover interrupted writes, date changes and restarts.
* Twelve simulated UI groups cover simultaneous touches, key repeats, replay isolation, focus changes, quota failures, handoff and screen updates. Re-entering a suspended tab used to pause it again on its first visible frame. Resume now resets the last-frame timestamp.

These are local software tests. No live audience trial or measured improvement in booth throughput is claimed.

## The second design pass

Codex helped replace the single timing decision with a second game about bluffing. A pilot can change lanes freely, but the two lanes are resolved together at each deadline. A deterministic simulation compares five fixed policies on the same 1,024 courses per policy. A first rival punished even a late read too often. The current rival visibly commits and allows a short counter. These are scripted experiments, with no claim of human playtest results. The classic server still validates classic scores only.


## When the queue inherits the loss

The first crowd version asked for a choice from the cargo totals. That left the consequences of the next two gates invisible. The next version showed both score changes, but the visitor only had to do arithmetic. Now one person can spot the answer and someone else has to fly it. The pilot has a shorter steering window on each win in a set of three.

Codex helped explore the puzzle space. Simply changing one key can move a plane at every later gate where the pilot held a lane. Instead the remix records the decision at each gate, swaps one, and rescores all nine under the same seed. Later choices stay fixed even if the earlier collision changes how much they pay. A second algorithm in the tests calculates a payout from the length of each uninterrupted streak, independently of the flight engine.

Run `node tests/test_flip.cjs`. In a deterministic check of 4,096 generated pairs of routes and nine exhibition cases, 2,144 cases qualified. For those, all 19,296 combinations of offered card and landed lane matched the independent totals. The test checks that the other 17 decisions stay fixed. This sample was built to test software. It cannot estimate how often real visitors will generate a puzzle.

PyCharm's FlightDesk inspection caught a missing optional stroke default on the new replay dots and a stale palette variable on the old touch panel. Both were cleaned up. An input simulation also exposed a slow-frame transition that discarded overshoot after the steering window closed. The reveal now uses elapsed time from the actual deadline. Verify with `node tests/test_ui.cjs`, including the transfer from a two-player loss through an idle reset to the next visitor. There has been no in-person queue trial.


## Keeping the race in one shot

At the first finish line the old renderer removed all three rings in one frame. A new set appeared at the horizon. The clock ran continuously, yet the flight looked like nine cuts. The revised renderer puts every gate at a fixed distance on one course. The camera crosses a gate between the time its centre clears and the time its rim fades behind the pilots. The next row is already coming into focus.

Codex helped trace the cut and build the comparison. The flight path uses smooth acceleration through a lane change, with a short trail sampled from that pilot's earlier positions. Reversing a turn preserves both position and velocity. The highlighted input and the scoreboard still use the selected lane immediately. Tests cover the projection at six frame rates and reversals during a turn. Separate old and new simulations matched the full score state at 18,432 gates across 2,048 scripted races. These checks do not measure device performance.

## Calling the play together

OpenAI Codex also assisted with Tag Team, the exhibition selector, timing checks, event handling, tests and the companion gameplay clip. The clip uses scripted key events in the game loop. Its inputs, outcomes and sounds are reproducible. It contains no claim of real player attendance or reaction. The sky, ships and rings are drawn by the game. The audio uses the existing original effects. Run `node tests/test_tag.cjs` to check role swaps, retry behavior and board isolation.

## Can the people in line inherit an actual loss?

The two-gate branch is tried only after the one-gate builder fails. Two coordinate changes on a fixed tape can alter all the later bonuses and deposits. Adding up two isolated gains would give the wrong answer. We rerun the complete scoring engine. An independent test accumulates uninterrupted crown runs and exhausts all nine lane pairs for each new card in the second batch.

Run `node tests/test_link.cjs` and `node tests/test_rescue.cjs` from the project directory. In a second batch of 6,144 scripted races, 495 tied. The earlier engine offered a one-gate comeback on 2,625 of the 5,649 other games. This branch added 1,559 eligible two-gate handoffs. Several strategies repeatedly produced the same tapes. The counts describe simulated games and say nothing about visitor conversion. The 49-second film uses the game's handlers and renderer with timed keyboard input. The duel, two-gate remix and final score run in sequence. The fixture reached from X deliberately uses a different course layout than the film. Follow the lane colors.

## A keepsake with a rematch inside

The 59-second companion clip runs two isolated game sessions with scripted inputs. The first plays a full duel and invokes the save handler. The second starts with the route read from the exported HTML. The clip skips the operating system file picker. The arrows inspect a late score change before the new pair takes over. The exhibition represents no human study or event traffic.

The Python build script in this edition creates a closed, playable browser file with an inline game and sound bank. The 27-character route is the only changing input in the export. The scorer reconstructs the track and both routes to find a valid opportunity. Saved copies cannot report results. The reference tests cover reconstructed scores, case selection, malicious strings, failed handoffs, role swaps and timing. Codex assisted with this edition's gameplay, tests, packaging and video. Earlier PyCharm checks are documented above.
