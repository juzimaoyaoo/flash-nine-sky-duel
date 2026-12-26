# Flash Nine · Flight desk

Crown Run uses a separate local board in the browser. Press 3 for CPU or 4 for a duel, then Space to launch. Press B at home, then use the board switch to compare results within either mode. The Python storage and score verification instructions below apply to Classic only.

Use one computer and two windows. Pilot names are three-character callsigns. Use invented callsigns such as **JET** and **N09**. The large screen shows today’s nine highest individual scores. One two-player flight counts as one play.

## A turn for the line

Use **4**, then **Space** for a duel. As it finishes, ask the next visitor, “Can you win by scoring less?” Press **C** on the pilot keyboard. If the finish reads **Flip This Race**, the last race supplies the puzzle. Otherwise start a labeled exhibition. **C** from a fresh page always starts the first exhibition.

1. Give the crowd up to 30 seconds to call a card. The displayed changes apply to the **final** scores. Ties do not win.
2. The next visitor picks A, S or D at the pilot station. Steer again before the timer expires. The blue jet starts in the original lane. Tap a lane button or press A, S or D to change it.
3. Watch all nine results roll by. Space retries a loss or advances a win. Three wins complete a set. Press Esc for the next pair. Inactivity returns the game home.

Only the pilot station takes competition inputs. The second window is for spectators to call out an answer in person. The transient broadcast includes anonymized settled choices for the remix, with no raw steering history. An eligible race stays in the tab until the next Crown finish or a reload. No public scores are collected.

## Open the booth

1. Keep `booth.py` beside the `game` directory. Use Python 3.10 or newer. The server uses only the Python standard library.
2. From this directory run `python3 -B booth.py`. In PyCharm, open this folder, select a local Python interpreter and run `booth.py`. No package installation or account is needed.
3. Open [the flight deck](http://127.0.0.1:8749/) on the playing screen and [the leaderboard](http://127.0.0.1:8749/board.html) in a second window on the same computer. Move the leaderboard window to the projector or second display. Use the same address in both windows.
4. Play a round and watch for the updated ranking. Leave the terminal running. Press Ctrl+C there to close the booth. Restarting with the same data directory restores today’s board.

The service binds to IPv4 loopback only. No Wi-Fi, internet connection, cloud account or public address is required. A second device cannot reach this service. Open the local URLs above so the pages and API share an origin.

## Storage and event setup

The default database is `~/.flash-nine/booth/scores.sqlite3`. To use a fresh leaderboard for an event, select an unused private directory outside `game` before opening the windows.

```sh
python3 -B booth.py --data-dir "$HOME/.flash-nine/demo-day"
```

The `FLASHNINE_DATA_DIR` environment variable also selects a directory. The command-line flag takes precedence. Keep the directory on a writable local disk. To clear all records, stop the server and remove only the dedicated event directory you created. Keep event databases out of shared game archives.

The board rolls over at midnight according to the host computer’s local clock, on the next successful request. Only the top nine entries retain callsigns. A receipt stores the random run ID, date and a digest of the validated payload so a repeated upload cannot count twice, even after a restart or a date change. Receipts remain until the event directory is cleared. The database stores no raw tap sequences, seeds, IP addresses, account identifiers or device details. Request logging is disabled.

## How scoring works

A run has nine gates. Gate number `i` starts at zero and closes at `1900 - 75*i` ms. Each gate has a 500 ms transition after closing. A tap is either absent or a single pair `[lane, elapsed_ms]` measured from the start of its gate. Lanes are numbered 0, 1 and 2.

| Correct lane and timing | Points |
| --- | ---: |
| At least 450 ms elapsed, 0–160 ms before closing | 300 PERFECT |
| At least 450 ms elapsed, 161–380 ms before closing | 180 GREAT |
| At least 450 ms elapsed, 381 ms or more before closing | 100 SAFE |
| No tap, wrong lane or under 450 ms elapsed | 0 |

The maximum score is 2,700. A tap exactly at closing is valid. Times outside the gate are invalid and reject the entire upload. The server regenerates the lanes from the seed and calculates both players’ scores in one SQLite transaction. It accepts no client totals. A local replay demonstrates consistency between the supplied controls and the result. It cannot prove that a human made the taps or that the client measured time honestly.

## Local API

**GET `/api/board`** returns an object with `day` in YYYY-MM-DD format, `plays` and `scores`. Each score contains `name`, `points`, `perfect`, `hits`, `mean`, `at`, `id` and `side`. The side is 0 for the first pilot or 1 for the second. The timestamp is the first accepted submission time in Unix milliseconds. Mean lead uses only scoring hits and retains fractional milliseconds. A pilot with zero hits has a mean of 9999. A display may round the value and show a dash for zero hits.

Entries sort by descending points, descending perfect count, then ascending mean lead. Exact ties favor the earlier timestamp, then the run ID and side. Identical callsigns do not merge.

**POST `/api/run`** accepts a same-origin UTF-8 JSON object of at most 4,096 bytes with the media type `application/json`. Generate a new 16-character lowercase hexadecimal ID for each flight, retain it across retries and use a nonzero unsigned 32-bit seed. Supply one or two player objects, each with exactly nine taps. Use three ASCII uppercase letters or digits for each callsign.

```json
{
  "id": "dc55ef71a6293a08",
  "seed": 42,
  "players": [
    {"name": "JET", "taps": [[1,1900],[0,1664],[2,1369],null,null,null,null,null,null]},
    {"name": "N09", "taps": [null,null,null,null,null,null,null,null,null]}
  ]
}
```

For this example JET earns 580 points with one perfect and three hits. N09 earns zero. The response is the current board. Retrying an identical ID and payload returns the latest board without another play. Changing a prior ID’s payload returns HTTP 409. An invalid run does not update either pilot. After an interruption, retry exactly the same object.

**Troubleshooting.** HTTP 400 means invalid input, 403 indicates an origin or host mismatch, 413 means the payload is too large, and 415 requires JSON. For HTTP 503, check the storage directory and free space, then retry. If startup reports that the port is busy, close the previous booth before starting a second instance.

## Reproduce the checks

From this directory, use a local terminal or a PyCharm unittest run configuration with the `tests` directory as the target.

```sh
python3 -B -m unittest discover -s tests -p test_booth.py -v
FLASHNINE_STRESS_RUNS=1000 python3 -B -m unittest discover -s tests -p test_booth.py -v
```

The second command uses a POSIX shell. In PyCharm, set `FLASHNINE_STRESS_RUNS` to `1000` in the run configuration for the same workload. Each test creates and removes its own temporary directory. Optional `FLASHNINE_QA_DIR` selects an existing temporary parent. Tests use a separate ephemeral loopback port and synthetic pilot data.

The tests cover reference JavaScript lane sequences, every legal millisecond in each lane at every gate, input validation, concurrent retries, rollback during a two-player write, reopening the database, midnight rollover, ranking and local file boundaries. The longer workload sends 3,000 POST requests from eight concurrent clients for 1,000 distinct two-player flights. Timings vary by hardware. The server tests use fixture pages and do not measure frame rate or display latency.
