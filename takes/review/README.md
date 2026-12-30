# Photo Finish independent check

Run from this directory in the working tree with Python 3.10+ and Node 20+.

    python3 -B check.py
    node photo.cjs

The first command reads ../deck.json, enumerates all nine gates for each route from zero, and writes cases.json, trials.json and stats.json. The scorer values cargo by total streak length. compat.cjs compares every gate to the old game and checks each seven-digit code. The Python test submits all 128 results to the existing Cloud9Arena Room interface in memory and compares its scoring with an exhaustive search over all 511 nonempty changes per route. The host retains its own ordinary comeback objective. The second command exercises the Pursuit controller embedded in ../Photo-Finish.html using the old shared libraries. It checks grading, the actual generated codes, repair points, closest attainable finish and retry. No browser, network or human play is measured.

The current deck starts at [63,33,1,3]. All 16 trials have one exact solution each, with 23 overshoots and 89 shorts across the 112 misses. No first solution works on its own rematch. Four rematches require changing an earlier move than Orange does.

For the shortcut counts, each case gets one attempt. A rolling policy evaluates every path up to the stated horizon using bank plus cargo. It executes only the first action, then plans from the new state. Near means smallest absolute distance from +100. Maximize means largest lead. Ties between first actions are reported separately.

| Policy | Exact finishes out of 16 |
| --- | --- |
| Best fixed three moves | 3 |
| Best fixed two moves with an optimal finish | 5 |
| Follow Orange at every gate | 2 |
| Invert Orange at every gate | 1 |
| One gate nearest +100 | 6 |
| Two gates nearest +100, ties B / G | 7 / 9 |
| Three gates nearest +100 | 16 |
| Three gates maximum lead | 6 |

Values marked fitted in stats.json use the entire answer key to select the best rule for this deck. In particular, 10/16 for the full rival lookup is an in-sample ceiling. The final action alone has 8 B and 8 G answers. Knowing only Orange's last action predicts at most 9 of the final actions correctly, assuming earlier choices are correct.
