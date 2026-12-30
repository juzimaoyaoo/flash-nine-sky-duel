# One race, a roomful of rivals

Use the host computer for pilots. A fan who watched a race wants to try the turning point, but handing that person the keyboard holds up the next pair. Crowd Final keeps the puzzle and the live flight separate. All fans choose privately. Results appear together.

## Two ways to judge the same race

For an offline rehearsal, open [Crowd Final](game/Crowd-Final.html). Choose **Open round**, flip gates **7 and 9**, then lock. Pass the screen and choose **2 and 9**. Lock and reveal. The second seat wins by 170. Tap any set of gate numbers to inspect a result. Both guesses stayed hidden until the reveal. This is a single-screen rehearsal.

For the real room run these commands from the project directory with Python 3.10 or newer.

    python3 -B rebuild-crowd.py
    python3 -B build_arena.py
    python3 -B arena.py

1. Open http://127.0.0.1:8765/desk on the booth computer. Open http://127.0.0.1:8765/ in a different tab on that computer. The default configuration stays on loopback.
2. At the desk select **Fly a new race**. Focus the game and press **2**. Blue uses A and D, Orange J and L. Finish nine gates. The desk captures the completed race without accepting results from a spectator. Hide the pilot screen and open the new round. You can also type a code or select a fixed practice race.
3. Lock one choice on each fan screen. The desk shows only the number locked. The host can start the next pilot race during voting. A new finish waits as a proposed code. Reveal all scores from the desk before opening another round. Equal margins share rank. The best possible margin can have multiple solutions. The display gives one of them.
4. To end the event stop the process with Ctrl-C. Results live only in server memory. A random tab identifier in session storage allows a refresh to recover a receipt. A fan can pass a tablet to another player after locking. Note your seat number. The same screen marks all its seats with an asterisk. Open the previous results if you miss the reveal. One previous round is retained. A manually selected race stays selected when a pilot finishes. Use the captured code button to switch back to the last flight. Never hand out control of the desk in an unsupervised event.

The optional venue mode is for a trusted private IPv4 network only. Supply the booth computer's private interface address using --venue. The service prints a second, fan-only URL to open on the same LAN. The desk remains on loopback. HTTP is unencrypted. Do not expose this service to the internet, use it for prizes or enter identifying information. A new browser context can create another seat. First-lock protection covers duplicate and conflicting messages for the same seat, not identity or cheating. The 128-seat cap limits the size of one round. Simultaneous devices at a venue have not been tested.

## Developer workflow

Open the extracted project in PyCharm, select a Python 3.10+ interpreter and use the supplied shared configurations. **Build Crowd Run** rebuilds the pilots. **Build Crowd Final** rebuilds both room views. **Crowd Final Desk** runs the host. **Arena tests** starts temporary loopback rooms. The FlightDesk inspection profile and PyCharm's bundled Python unittest helper were used during development. See [development notes](AI_SHOWCASE.md).

    python3 -B test_arena.py
    node review/arena.cjs
    python3 -B parity.py

The first command tests the Python room, including concurrent real HTTP traffic. The second executes the shipped scripts with simulated elements and a loopback service. The last recomputes all ordered score lines, sides, minimum changes and best margins against the browser rules, then checks 4,394 live constructors. Node 20+ is needed only for the latter two commands and the extended offline audits.

## A better question than “Did I win?”

Try Twin 1A, then Twin 1B. Both end at 900 to 2,320, both allow one change, and both can win by 150. The opponent moved a bank. Does the same answer still work? The second pair raises the limit to two. These are authored test puzzles drawn from legal scores. The booth can replace them with an audience race.
