# Flash Nine · Sky Duel

**One keyboard. Two pilots. Nine decisions in 18.9 seconds.**

[Play](https://juzimaoyaoo.github.io/flash-nine-sky-duel/game/) · [Open the second screen](https://juzimaoyaoo.github.io/flash-nine-sky-duel/game/board.html) · [Run an offline booth](BOOTH.md) · [Development notes](AI_SHOWCASE.md)

![Two original jets face the nine-ring challenge](media/launch.jpg)

## A handoff that leaves a rival

Two visitors pick callsigns, then fly the same course. A gold ring appears in one of three lanes. Press once to bank 100 points, or wait until the shrinking white ring meets gold for 300. A wrong or early press locks that gate. The nine windows shorten as you fly.

One visitor on their own? Choose **Race last flight** after a handoff. The outgoing winner's actual inputs fly alongside you. A visitor can set a challenge for the next person in line without leaving their name or email. Only the new pilot earns a fresh score.

| What to do | Controls |
| --- | --- |
| Choose a mode | 1 solo, 2 duel, E for the previous flight after a handoff |
| Change callsigns and start | Click a name or press A or J. Space launches. |
| Pick a lane | A S D for blue and J K L for orange. Tap the colored controls on touch screens. Solo also accepts left, down, right or a tap on a ring. |
| Pause or resume | P or the pause control. Losing focus pauses play. |
| Read the finish | Each bar shows points. The number below is how many milliseconds early the pilot pressed. A cross means a miss. |
| Play again | Space for a rematch, R to replay, N for new pilots. The finish clears after 15 seconds. |
| Prepare the screen | M toggles sound, F fullscreen, B opens the board from the menu. |

![In-game duel with a gold target](media/duel.jpg)

## For a live event

Run `python3 -B booth.py` with Python 3.10+ on the booth computer. No installs beyond the interpreter and a modern browser. Open [play](http://127.0.0.1:8749/) and [the projector](http://127.0.0.1:8749/board.html) in separate windows of the same browser profile. Drag the second window onto the crowd display. Use the exact address above for both. No internet is needed.

The projector shows the current gate, the pilots' scores and the gap to today's high. The browser shares transient scores over BroadcastChannel. The Python desk regenerates the course, checks every tap and atomically stores a ranked result for both players. Replays are watch-only. The desk can recover the board from SQLite after a restart.

The public demo uses that browser's local storage. It has no global ranking. The projector on the demo uses the same browser profile and origin. If storage is blocked, scores last in the playing tab only. Opening `game/index.html` directly also works for single-screen play. Use the desk for a real booth. A supervised kiosk is assumed. Replay validation cannot establish who pressed a key.

## Check the build

Use Python 3.10+ and Node.js 20+ on PATH. No npm or pip packages are required. From the project root run

```sh
python3 -B -m unittest discover -s tests -v
node tests/test_ui.cjs
node tests/test_board.cjs
```

The Python suite covers database transactions, retries, date changes, local file serving and 1,280 JavaScript flight vectors. The UI suite runs the game and input handlers with a simulated clock and inert drawing operations. It cannot measure screen latency. For an independent check, play a duel, replay it, press N, race the winner, then look for two flights and three scores on an empty board.

## Credits

Binbin Xu · Event Mini Game entry for Sky's the Limit 2026. The windward islands, airframes, HUD and effects are drawn in code. Four generated sound effects, no music. [Tool use and testing](AI_SHOWCASE.md) · [MIT license](LICENSE).
