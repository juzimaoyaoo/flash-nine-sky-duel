# Flash Nine · Sky Duel

**Can you win by scoring less? Two fans fly. The next person in line gets one move to change the winner.**

[Play](https://juzimaoyaoo.github.io/flash-nine-sky-duel/game/) · [Open the second screen](https://juzimaoyaoo.github.io/flash-nine-sky-duel/game/board.html) · [Run an offline booth](BOOTH.md) · [Development notes](AI_SHOWCASE.md)

![Two original jets face the nine-ring challenge](media/launch.jpg)

## Steal the Win · the audience gets a turn

Press **C** on a fresh page. You lost 600 to 1,180. Three cards show what one change would do to both final scores. Which one wins? Call A, S or D, then steer with the same three keys or tap the lane buttons. A ring marks the target. The orange pilot is locked. Press Space after the replay. Try for three wins in a row as your steering window drops from 3.2 to 2.4 to 1.6 seconds.

<details><summary>First puzzle solution</summary>

Pick **S**, then steer **A**. Smash into the other pilot at gate seven. You give up a 100-point deposit. They lose their 460 cargo and the 320 they would have collected. You now win 500 to 400.

</details>

To make a puzzle of your own, finish a Crown Run. Look for **C / Flip This Race**. The game tries one change at a time, keeps the other eight decisions and the entire opponent line, and looks for three different gates with exactly one winning move among the cards. The trailing pilot becomes blue. The same course appears in the steering challenge. If a race cannot produce a puzzle, the game offers a labeled exhibition instead. No remix changes the standings.

## Crown Run · 21.51 seconds

Follow the nearest row. Distant rings brighten as you approach. The jet banks across lanes and its trailing wake follows the path you flew. The lit control shows your current choice immediately. The last command **before** a gate closes decides the result, even if the wing is still banking.

Press **3** for a rival or **4** for two humans. Press Space. Steer with **A S D** and **J K L** or use the two color-coded touch panels.

![A close pass over the islands](media/crown.jpg)

New to the duel? Press **3**, then **T** for practice. The CPU commits 1,050 ms before each of the first three gates, 850 ms for the next three and 650 ms for the last three. The first six offer a steering cue. Read the final three yourself. At the finish, press **T** again to race the regular CPU or rematch to practice. Practice stays off the daily board and spectator display.

Try a bluff. Show gold, then peel off to mint before impact. A lone crown pays 200 cargo, then 260, 320 and up to 380 each. Two pilots in gold wipe out both loads. The storm wipes yours. Mint locks in your cargo plus 100 even if both pilots land there. Banked points are safe. At the ninth gate all surviving cargo banks automatically. The high bank wins. No steering means no points until you join.

The CPU commits once per gate, 260–769 ms before impact. Look for LOCKED. It uses only the steering history available at that instant. Replay shows both paths, including feints. Press B from home for the daily standings. The two modes keep separate scores. Crown Run uses a browser-local top nine for human pilots and a live second window. Classic also supports a Python-validated leaderboard and the departing winner's ghost.

## Classic · A handoff that leaves a rival in 18.9 seconds

Two visitors pick callsigns, then fly the same course. A gold ring appears in one of three lanes. Press once to bank 100 points, or wait until the shrinking white ring meets gold for 300. A wrong or early press locks that gate. The nine windows shorten as you fly.

One visitor on their own? Choose **Race last flight** after a handoff. The outgoing winner's actual inputs fly alongside you. A visitor can set a challenge for the next person in line without leaving their name or email. Only the new pilot earns a fresh score.

| What to do | Controls |
| --- | --- |
| Choose a mode | 3 Crown CPU, 4 Crown duel, 1 classic solo, 2 classic duel, E for the previous flight after a handoff |
| Change callsigns and start | Click a name or press A or J. Space launches. |
| Pick a lane | A S D for blue and J K L for orange. Tap the colored controls on touch screens. Solo also accepts left, down, right or a tap on a ring. |
| Pause or resume | P or the pause control. Losing focus pauses play. |
| Read the finish | Each bar shows points. The number below is how many milliseconds early the pilot pressed. A cross means a miss. |
| Play again | Space for a rematch, R to replay, N for new pilots. The finish clears after 15 seconds. |
| Prepare the screen | M toggles sound, F fullscreen, B opens the board from the menu. |

![In-game duel with a gold target](media/duel.jpg)

## For a live event

Run `python3 -B booth.py` with Python 3.10+ on the booth computer. No installs beyond the interpreter and a modern browser. Open [play](http://127.0.0.1:8749/) and [the projector](http://127.0.0.1:8749/board.html) in separate windows of the same browser profile. Drag the second window onto the crowd display. Use the exact address above for both. No internet is needed.

The projector shows the current gate, the pilots' scores and the gap to today's high. The browser shares transient scores and anonymous puzzle states over BroadcastChannel. For Classic, the Python desk regenerates the course, checks every tap and atomically stores a ranked result for both players. Replays are watch-only. The desk can recover the board from SQLite after a restart.

The public demo uses that browser's local storage. It has no global ranking. The projector on the demo uses the same browser profile and origin. If storage is blocked, scores last in the playing tab only. Opening `game/index.html` directly also works for single-screen play. Use the desk for a real booth. A supervised kiosk is assumed. Replay validation cannot establish who pressed a key.

## Check the build

Use Python 3.10+ and Node.js 20+ on PATH. No npm or pip packages are required. From the project root run

```sh
python3 -B -m unittest discover -s tests -v
node tests/test_ui.cjs
node tests/test_board.cjs
node tests/test_crown.cjs
node tests/test_flip.cjs
node tests/test_motion.cjs
```

The Python suite covers database transactions, retries, date changes, local file serving and 1,280 JavaScript flight vectors. The UI suite runs the game and input handlers with a simulated clock and inert drawing operations. It cannot measure screen latency. For an independent check, play a duel, replay it, press N, race the winner, then look for two flights and three scores on an empty board.

## Credits

Binbin Xu · Event Mini Game entry for Sky's the Limit 2026. The windward islands, airframes, HUD and effects are drawn in code. Four generated sound effects, no music. [Tool use and testing](AI_SHOWCASE.md) · [MIT license](LICENSE).
