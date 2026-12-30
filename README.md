# Flash Nine · Photo Finish

Start with [Last Three](game/Last-Three.html). Come back for [Photo Finish](game/takes/Photo-Finish.html) once you can beat Orange. Both games play locally. Choose 中文 for Chinese.

**One pilot. One camera. One very picky director.** The script says you must finish exactly 100 ahead. A win by 200 ruins the take. Watch the gap move across the scale. The middle tick marks the target. Your first take has to match the second, even when Orange changes a move. Use the same two buttons and rewind to the first choice that made the shot impossible. One star for each unassisted take.

The seven-digit replay preserves both pilots' decisions. The audience can reopen the score in Crowd Final. That table plays by ordinary comeback rules, where any lead counts.

From the project root, run the commands below with Python 3.10+ and Node 20+. The second command selects the paired takes, rebuilds the new page from Last Three and tests 128 routes against the in-memory host. The main game instructions follow.

    python3 build-last.py
    python3 test_photo.py

# Flash Nine · Last Three

**[Play Last Three now](game/Last-Three.html)**. A spectator has just watched Blue fall behind. Take over for the last three gates with two buttons. Play on a single screen. No sign-in or install.

The rival's next three moves are public. **A** banks all cargo plus 100. **D** goes for Gold. Each consecutive pickup is worth more. If both pilots reach for Gold, both drop their cargo. The lower bank earns 250 unless the banks are tied. At gate nine all remaining cargo is safe.

One win opens a rematch. The same scores return, but the rival changes a single move. Can you still win? Try without hints for a star. Lose and rewind to the first choice that made winning impossible. Eight pairs take you from protecting a streak to deliberately giving one up.

**Hand the finish to another fan.** Copy any seven-digit finish into [Crowd Final](game/Crowd-Final.html), including leading zeros. Open the round. This time, save the new losing pilot, who may be Orange. A draw goes to Blue. The whole nine-gate race is available for editing. These are constructed practice races and the codes prove no attendance or identity.

**How it was built.** We reconstructed legal six-gate positions and examined all eight continuations per rival. We selected pairs with exactly one winning route each. In five pairs you have to adjust a move before the rival changes theirs. In all eight rematches, copying the first winning sequence fails. These are properties of the selected puzzles. Popularity and retention at a venue have yet to be measured.

From a fresh checkout, run these steps from the root with Python 3.10 or newer and Node.js 20 or newer.

    python3 -B build-last.py
    python3 -B test_last.py
    node probe.cjs

The included PyCharm configurations build this mode and run the checks. The tests compare all 128 outcomes with an independent scoring implementation, check every failed route's rewind, execute the page scripts in both languages and pass every result through the host room. Original four game effects and procedural aircraft are shared with Crowd Run. OpenAI Codex assisted with the design, implementation and tests. The extra footage is a programmatic replay with scripted inputs.

# Flash Nine · Crowd Final

**[Judge a crowd round first](game/Crowd-Final.html)** or [run the live host](ROOM.md). One pair flies and every spectator can try to beat the same result. This page opens the offline pass-and-play version. The live fan screens require the optional Python desk. The original pilot game remains playable by itself.

**[Play Crowd Run](game/Crowd-Run.html)** on one screen. Unzip the project and open that file in a modern desktop browser. Everything needed for play is inside it, including the four sound effects. You can also open the top-level `index.html`.

**Which key would you press?** On the first screen, Orange is going for gold. Blue has 200 points in cargo. Choose **A** to bank it or **D** to force a collision. Compare both finishes, then try **N**. The first three positions are fixed. Later trios draw from a bag of legal finishes. They do not give points in a race.

Press **2** to share a keyboard. Blue chooses **A** to bank or **D** for gold. Orange uses **J** or **L**. Each pilot gets one choice per gate. The screen hides both choices until the reveal. Tap the controls for touch play. Press **1** for a solo race or **3** for a tougher rival.

A lone gold pickup adds 200 cargo, then 260, 320 and up to 380 on consecutive gates. Banking saves cargo plus 100. If both go for gold, both lose cargo and whoever had fewer banked points gains 250. Equal banks earn no bonus. The ninth gate banks any cargo left.

**Pass the keyboard at the finish.** The next visitor takes the trailing side, or Blue in a tie. Change a gate with **1–9**. The rival repeats the original choices. Both totals can move. Can you take the lead with the fewest possible changes?

[Booth guide and example race](BOOTH.md) · [Development and testing](AI_SHOWCASE.md) · [License](LICENSE)

**Then ask the other fan to fight back.** A win opens **C**. The rival keeps the original route or changes one of two gates. One new line must win all three races. Check the margins, inspect a replay with **I** and return to the cards. **C** from the title starts the recorded counter drill immediately.

**Watching with friends?** Open [In the Stands](game/Crowd-Run.html#stands) on another device, or press **T** at the title. Use the same build on both. The seven digits at a race finish let every spectator try a comeback at once, even while the host starts the next race. Each fan chooses privately, presses Enter and compares the margin aloud. The code stores the two routes and the race type. It cannot prove where a race came from. No account, connection or score upload is involved.

## Rebuild and check Crowd Run

Use Python 3.10+ and Node.js 20+ in the extracted project directory. Both use their standard libraries. The Python build also runs from the **Build Crowd Run** configuration in PyCharm after you select a Python interpreter.

```sh
python3 -B rebuild-crowd.py
node review/finish.cjs
node review/input.cjs
node review/timeline.cjs
node balance.cjs
node audit.cjs
node review/counter.cjs
node review/stands.cjs
node seats.cjs
```

The build writes `game/Crowd-Run.html`. Sources live in `src` alongside the shared engine, scenery, aircraft and effects in `game`. The balance and counter audits enumerate all nine-gate route pairs. Allow time for those tests.

## Earlier games included in this archive

Open [Sky Duel](game/index.html) for the earlier modes described below. They use their own rules and controls. Crowd Run keeps its match in memory and does not write to their leaderboards.

# Flash Nine · Sky Duel

**Can you win by scoring less? Two fans fly. The next person in line gets a chance to change the winner.**

[Play](https://juzimaoyaoo.github.io/flash-nine-sky-duel/game/) · [Open the second screen](https://juzimaoyaoo.github.io/flash-nine-sky-duel/game/board.html) · [Run an offline booth](BOOTH.md) · [Development notes](AI_SHOWCASE.md)

![Two original jets face the nine-ring challenge](media/launch.jpg)

## Pocket Race • a rematch you can keep

A booth has one keyboard and a line of people. Press **P** when a Crown Run result offers **Take this race**. Watch the deposits change gate by gate. Left and right step through the original nine gates. Space pauses or resumes. Which cargo would you try to wipe out?

Choose **C** to change the outcome alone, **V** for a pair, or **S** to download that challenge as a single HTML game. Open the file in a desktop browser even without a connection. The leading pilot becomes the orange rival. Blue is the pilot who lost. The file contains the course seed, the two settled routes, the game and its four sound effects. No nickname, scoreboard, button times, playback history or storage from the booth travels with it. The offline copy has a temporary scoreboard in memory only.

On a fresh home screen press **P** for a sample, or [play the saved demo from the video](Runback.html). An original loss is required for a real handoff. Ties and routes without an eligible rescue do not offer a race download. A practice ticket always identifies itself. A pocket game cannot award booth points.

After editing any game files, run `python3 -B make_pocket.py` and `node tests/test_pocket.cjs` from this folder. The download library packages this project's own scripts and sounds. The demo in this folder uses a scripted duel. The saved file format is for entertainment only. It does not certify the identity of players or authenticate a high score.

## Two-gate rescue · try X with a friend

One loss can become the next two visitors’ challenge. Start with **X** or open [the two-gate practice](game/index.html#relay). Blue trails by 1,120. One change cannot beat Orange. The three cards show how the final scores move **after both changes**. The first change is common to all three cards. Choose where to finish.

1. Player 2 picks a finish using J K L.
2. Player 1 steers to the first color with A S D. A countdown shows when the next pilot takes over.
3. Player 2 flies the second color with J K L. Each pilot gets one press. On touch, tap the matching lane.
4. Watch the two outlined gates. The books settle again using both new choices and the original opponent. Wrong route? Space retries the same puzzle. A completed rescue passes the next call to your teammate.

<details><summary>Practice solution</summary>

Press J. Once the runway appears, press D for mint. Wait for the pilot switch. Press K for gold. Banking first saves 100. Clashing last wipes Orange’s unbanked streak. 700 against 1,820 becomes 700 against 660.

</details>

After any non-practice Crown Run the game tries the original one-gate search first. If one gate cannot win, it tests paired interventions in chronological order. When a pair is available, press V after the race for the relay or C to fly both legs alone. Seven decisions stay fixed. Remixes never replace a ranked result. Ties, too many unplayed gates and some large deficits have no suitable rescue. Those rounds offer an explicitly labeled exhibition.

## Tag Team · one calls, one flies

Press **V**. Player 2 picks a card with **J K L**. Player 1 gets one press on **A S D** to fly the color on that card. A second press cannot undo the first one. Win and swap jobs. A missed ring keeps the puzzle and roles, but breaks the streak. The flight window drops from 3.2 to 2.4 to 1.6 seconds. Three steals win the set. On a touchscreen hand the controls to your partner after the card.

On the opening example, press **K**, wait for the runway, then **A**. Both jets meet in gold. Press Space after the replay. You can also press V after a completed Crown Run. When a one-gate comeback exists, the team inherits that course and the score to beat. Every relay is unranked. No account, downloads or services are needed to play.

## Steal the Win · the audience gets a turn

Press **C** on a fresh page. You lost 600 to 1,180. Three cards show what one change would do to both final scores. Which one wins? Call A, S or D, then steer with the same three keys or tap the lane buttons. A ring marks the target. The orange pilot is locked. Press Space after the replay. Try for three wins in a row as your steering window drops from 3.2 to 2.4 to 1.6 seconds.

<details><summary>First puzzle solution</summary>

Pick **S**, then steer **A**. Smash into the other pilot at gate seven. You give up a 100-point deposit. They lose their 460 cargo and the 320 they would have collected. You now win 500 to 400.

</details>

After the opening puzzle, 729 exhibitions rotate through the line. A, S and D are equally likely to be right across the deck. Sometimes the second-best move only ties. After a missed ring, the replay names the lane for that call. A first wrong decision earns a hint. A second one reveals a winning move. Press Space to retry the same puzzle.

To make a puzzle of your own, finish a Crown Run. Look for **C / Flip This Race**. The game tries one change at a time, keeps the other eight decisions and the entire opponent line, and looks for three different gates with exactly one winning move among the cards. The trailing pilot becomes blue. The same course appears in the steering challenge. If neither one nor two gates can produce a puzzle, the game offers a labeled exhibition instead. No remix changes the standings.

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
