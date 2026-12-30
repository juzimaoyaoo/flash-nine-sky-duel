"""Recalculate all score lines and the hardest target at the least cost."""
import struct
import subprocess
from pathlib import Path

from arena import settle, Challenge

HOME = Path(__file__).resolve().parent


def main():
    buf = subprocess.check_output(['node', 'review/sweep.cjs'], cwd=HOME)
    if len(buf) != 262144*8:
        raise ValueError('Missing rows')
    tally = [0, 0, 0, 0]
    for other in range(512):
        scores = [settle(mine, other) for mine in range(512)]
        margin = [a-b for a, b in scores]
        for mine, (left, right) in enumerate(scores):
            side = int(left > right)
            offset = mine*512 + other
            x, y, best, fewest, flip = struct.unpack_from('<HHHBB', buf, offset*8)
            if (left, right, side) != (x, y, flip):
                raise ValueError((mine, other, 'score'))
            tally[fewest] += 1
            if side:
                reverse = struct.unpack_from('<HHHBB', buf, 8*(other*512+mine))
                if reverse[2:4] != (best, fewest):
                    raise ValueError((mine, other, 'orientation'))
                continue
            optimum = min(((mine ^ mask).bit_count(), -value)
                          for mask, value in enumerate(margin) if value > 0)
            if optimum != (fewest, -best):
                raise ValueError((mine, other, 'target'))
    # Exercise the real room constructor across all pilot types, including wins on either side.
    seats = 0
    for index in range(0, 786432, 179):
        challenge = Challenge(str(11*(index+1)).zfill(7))
        card = challenge.card
        row = struct.unpack_from('<HHHBB', buf, 8*(index % 262144))
        if tuple((*card['scores'], card['target'], card['limit'], card['side'])) != row:
            raise ValueError((index, 'room'))
        if card['kind'] != index // 262144:
            raise ValueError((index, 'pilot type'))
        seats += 1
    print('PASS 262144 scores, sides, targets and minimum counts.', tally[1:],
          seats, 'sampled actual constructors, three encodings.')


if __name__ == '__main__':
    main()
