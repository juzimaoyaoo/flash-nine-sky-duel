/* Flash Nine — two original airframes. Coordinates in hull units, north is forward.
   Only static paint goes into supersampled layers. The rolling surfaces, exhaust
   streams, light pools and sparks are driven by the current flight state. */
;(() => {
    'use strict'
    const ink = '#081936', rim = '#204271', black = '#06152d', white = '#fffdfa', tau = Math.PI * 2
    const paint = [
        {
            pearl: '#edfefe',
            ivory: '#bceaff',
            gray: '#6896c3',
            metal: '#435e99',
            light: '#81ffff',
            hot: '#c5ffff',
            hi: '#24d9fa',
            mid: '#117ecb',
            lo: '#194291',
            shade: '#132d65',
            tip: '#ffd057',
            flame: '#30d7ff',
            trail: '#116eff'
        },
        {
            pearl: '#fff9d9',
            ivory: '#ffd99f',
            gray: '#c37e70',
            metal: '#743956',
            light: '#ffe559',
            hot: '#ffface',
            hi: '#ff9340',
            mid: '#f7402e',
            lo: '#bd203c',
            shade: '#63193c',
            tip: '#61f6ff',
            flame: '#ffae31',
            trail: '#ff3527'
        }
    ]
    const {sin, abs} = Math
    const paths = new Map(), cache = new Map()
    let g

    function path(d, f, b = null, w = 1.7) {
        let q = paths.get(d)
        if (!q) {
            q = new Path2D(d);
            paths.set(d, q)
        }
        if (f) {
            g.fillStyle = f;
            g.fill(q)
        }
        if (b) {
            g.lineWidth = w;
            g.strokeStyle = b;
            g.stroke(q)
        }
    }

    function line(d, b, w) {
        path(d, null, b, w)
    }

    function egg(x, y, r, s, f, b = null, w = 1.3) {
        g.beginPath();
        g.ellipse(x, y, r, s, 0, 0, tau)
        if (f) {
            g.fillStyle = f;
            g.fill()
        }
        if (b) {
            g.strokeStyle = b;
            g.lineWidth = w;
            g.stroke()
        }
    }

    function grad(a, b, c, d, ...colors) {
        const z = g.createLinearGradient(a, b, c, d)
        colors.forEach((col, i) => z.addColorStop(i / (colors.length - 1), col));
        return z
    }

    function shade(x, y, r, color) {
        const z = g.createRadialGradient(x, y, 0, x, y, r)
        z.addColorStop(0, color);
        z.addColorStop(1, color.slice(0, 7) + '00')
        egg(x, y, r, r, z)
    }

    function setup(c) {
        c.lineCap = 'round';
        c.lineJoin = 'round'
    }

    function layer(key, left, top, width, height, draw) {
        let old = g, bitmap = cache.get(key)
        if (!bitmap) {
            if (typeof OffscreenCanvas === 'function') bitmap = new OffscreenCanvas(width * 3, height * 3)
            else if (typeof document !== 'undefined' && document.createElement) {
                bitmap = document.createElement('canvas');
                bitmap.width = width * 3;
                bitmap.height = height * 3
            }
            if (!bitmap || !bitmap.getContext) {
                draw();
                return
            }
            const ctx = bitmap.getContext('2d')
            if (!ctx) {
                draw();
                return
            }
            g = ctx;
            g.scale(3, 3);
            g.translate(-left, -top);
            setup(g);
            draw();
            g = old
            cache.set(key, bitmap)
        }
        g.drawImage(bitmap, left, top, width, height)
    }

    function mirror(draw) {
        draw();
        g.save();
        g.scale(-1, 1);
        draw();
        g.restore()
    }

// Ice: uninterrupted leading edge and concave swallowtails.
    function ray(c) {
        let wing = 'M6 -37Q26 -43 55 -36Q87 -29 103 -52Q100 -13 76 12Q57 32 49 69Q38 53 38 32L9 46Z'
        g.save();
        g.translate(0, 3.3);
        path(wing, c.shade, ink, 3.5);
        g.restore()
        path(wing, grad(70, -44, 44, 40, white, c.pearl, c.ivory, c.gray), ink, 2.8)
        path('M12 -30Q46 -37 63 -29Q87 -22 101 -48Q96 -12 73 11Q54 32 49 65L41 33L23 19Z', grad(37, -28, 72, 39, c.light, c.hi, c.mid, c.lo), rim, 1.3)
        path('M54 -34Q87 -29 101 -48Q93 -19 79 -13Q71 -24 54 -34Z', c.lo)
        path('M78 -29Q94 -34 101 -48L95 -24L87 -17Z', c.tip)
        path('M33 -29Q60 -24 76 -12L53 4L33 -6Z', c.pearl)
        path('M34 -21L65 -11L54 -4L34 -10Z', c.gray)
        path('M42 -3L70 -8Q57 7 53 25L40 12Z', c.ivory, ink, 1.3)
        path('M50 5L65 -5Q57 4 54 15Z', white)
        path('M47 24Q53 15 59 15Q49 35 47 54L41 35Z', c.lo)
        line('M24 -37Q50 -38 69 -32M80 -33Q90 -36 97 -43', white, 2.4)
        line('M91 -20Q79 0 67 10Q56 24 51 45', c.light, 2.3)
        line('M84 -18L77 -10 M81 -19L75 -13', c.shade, 1.5)
        path('M14 -32L30 -41L42 -29L48 5L31 43L15 37Z', grad(15, 0, 51, -15, c.lo, c.mid, c.pearl, c.gray), ink, 2)
        path('M29 -40L42 -29L42 -17L24 -24Z', c.hi)
        line('M29 -36L36 -29L37 -21', white, 1.6)
        path('M28 -16L42 -10L45 7L40 17L36 7Z', c.shade, ink, 1.7)
        line('M34 -10L41 -7 M36 -4L42 -1 M38 2L43 5', c.hi, 1.7)
        path('M20 3L39 30L29 45L8 32Z', c.shade, ink, 2)
        egg(50, -21, 2.4, 2.4, ink);
        egg(50, -21, 1.1, 1.1, white)
    }

// Fire: stepped feather blades with a dark underwing between them.
    function phoenix(c) {
        const fin = 'M7 -40L28 -47Q55 -32 81 -15L104 17L78 8L95 41L66 25L78 59L50 40L48 67L23 45L7 27Z'
        g.save();
        g.translate(0, 3);
        path(fin, c.shade, ink, 3.4);
        g.restore()
        path(fin, grad(42, -43, 29, 43, c.pearl, c.ivory, c.gray, c.shade), ink, 3)
        path('M23 -37L34 -40L79 -13L101 15L64 -3L29 -11Z', grad(58, -32, 52, 7, c.hi, c.mid, c.lo), ink, 1.7)
        path('M45 -29L76 -10L84 0L66 -10Z', c.light)
        path('M32 -12L76 5L92 38L65 22L43 16Z', grad(39, -10, 81, 30, c.hi, c.mid, c.lo), ink, 1.8)
        path('M51 2L73 10L86 30L68 16Z', white)
        path('M40 7L66 25L76 56L53 39L36 20Z', grad(41, 5, 63, 54, c.hi, c.mid, c.lo), ink, 1.7)
        path('M47 19L62 29L70 46L56 33Z', c.light)
        path('M17 1L49 32L47 64L30 42Z', c.mid, ink, 1.8)
        path('M35 27L45 39L46 54L37 43Z', c.ivory)
        line('M35 -40L78 -14L96 8M80 14L89 32M64 26L72 49', white, 2.2)
        path('M11 -29L28 -49L41 -33L54 4L43 25L21 42L13 12Z', grad(18, 0, 52, -18, c.lo, c.mid, c.hi, c.pearl), ink, 2.2)
        path('M27 -44L39 -30L50 1L37 -6Z', c.pearl)
        path('M22 -30L33 -19L42 12L32 5Z', c.shade, ink, 1.7)
        line('M26 -23L33 -17 M29 -15L36 -10 M31 -7L38 -2', c.hi, 1.6)
        line('M30 -39L39 -26L44 -11', white, 1.8)
        path('M15 -4L44 22L31 45L12 30Z', c.shade, ink, 1.8)
        egg(46, -26, 2.4, 2.4, ink);
        egg(46, -26, 1.1, 1.1, c.tip)
    }

    function engine(c) {
        path('M-9 -27L1 -34L13 -23L17 4L11 17L-11 17L-15 5Z', grad(-16, 0, 16, 0, c.shade, c.gray, c.pearl, c.metal), ink, 2.5)
        path('M-12 -8L-4 -26L0 -29L10 -21L14 -4L7 3L-7 3Z', grad(-14, 0, 14, 0, c.lo, c.mid, c.hi, c.light), ink, 1.6)
        path('M-12 -12L-4 -27L-1 -28L-5 -8L-10 -3Z', white)
        line('M4 -22L9 -15L10 -9', c.hot, 1.8)
        path('M-13 1Q0 -5 14 1L13 14H-12Z', grad(-13, 1, 13, 1, c.metal, c.ivory, c.gray, c.shade), ink, 1.8)
        for (let x = -9; x < 10; x += 6) {
            g.fillStyle = rim;
            g.fillRect(x, 2, 2, 6)
        }
        egg(0, 15, 13, 8, ink, ink, 2)
        egg(0, 15, 10, 5.9, c.lo, c.light, 1.6)
        egg(0, 15, 7.2, 3.8, c.hot, white, 1.6)
    }

    function flap(c, fire) {
        const outline = fire ? 'M-4 -15L9 -6L13 14L5 26L-7 6Z' : 'M-4 -13L5 -17L11 -4L6 21L-5 32L-9 12Z'
        path(outline, grad(-9, 0, 12, 0, c.shade, c.mid, c.hi), ink, 2)
        path(fire ? 'M0 -10L6 -5L9 13L4 18Z' : 'M3 -12L7 -3L4 18L-2 24Z', c.pearl)
        line('M-5 -6L0 -3', c.tip, 2)
    }

    function hull(c, fire) {
        const body = fire ? 'M0 -74L9 -49L18 -34L22 -6L16 27L8 44L0 64L-8 44L-16 27L-22 -6L-18 -34L-9 -49Z' : 'M0 -74Q9 -67 16 -42L21 -13L16 24L0 53L-16 24L-21 -13L-16 -42Q-9 -67 0 -74Z'
        g.save();
        g.translate(0, 4);
        path(body, c.shade, ink, 3.4);
        g.restore()
        path(body, grad(-22, -4, 23, 0, c.metal, c.ivory, c.pearl, c.gray, c.shade), ink, 2.7)
        path('M0 -72L11 -41L0 -28L-11 -41Z', grad(-12, -63, 10, -60, c.lo, c.mid, c.hi, c.light), ink, 1.5)
        line('M1 -67L-4 -48', white, 1.8)
        mirror(() => {
            path('M11 -45L20 -29L22 -7L14 18L10 -8Z', c.mid, ink, 1.3)
            path('M12 -40L17 -30L19 -14L14 -19Z', c.pearl)
            path('M10 -6L18 1L14 17L7 25L3 18Z', c.pearl, ink, 1.6)
            line('M14 6L10 17', c.gray, 2)
        })
        // Smoked curved canopy with horizon glint and interior roll bar.
        path('M0 -50C12 -44 15 -16 10 -5Q0 6 -10 -5C-15 -16 -12 -44 0 -50Z', grad(-6, -44, 6, -4, '#90faff', '#2495c9', '#0d416e', '#0e2447'), ink, 3.5)
        path('M-10 -22Q-1 -29 11 -25L10 -18Q1 -22 -10 -14Z', '#7febe8aa')
        path('M-8 -26Q-7 -40 0 -46L-2 -35Z', '#fffef4')
        line('M-11 -14Q0 -22 11 -14', ink, 2)
        line('M3 -44L8 -32', c.tip, 1.6)
        egg(0, -8, 5.3, 3.8, black)
        // Contrasting instrument strip and a canopy frame that wraps behind the pilot.
        line('M-7 -6Q0 -1 7 -6', c.mid, 1.3)
        line('M-3 -11L1 -12', c.tip, 1.1)
        if (fire) {
            path('M-8 -49L-10 -29L-17 -46Z M8 -49L10 -29L17 -46Z', c.hi, ink, 1.5)
            line('M-15 -43L-11 -35 M15 -43L11 -35', c.light, 1.2)
        }
        path(fire ? 'M-9 2L0 11L9 2L9 27L0 61L-9 27Z' : 'M-10 3L0 10L10 3L9 26L0 50L-9 26Z', grad(-9, 15, 10, 16, c.lo, c.mid, c.hi, c.lo), ink, 2)
        path('M-8 6L0 13L8 6L5 15L0 20L-6 15Z', c.pearl)
        path('M0 17L4 25L0 45L-4 25Z', c.light, ink, 1.4)
        line('M0 21L0 34', white, 2.1)
    }

    function jet(c, t, power, bank, sign) {
        const q = sin(t * 28 + sign), s = sin(t * 14 - sign)
        const length = 105 + 78 * power + 5 * s + 3 * q
        const dx = bank * 22 + sign * 5 + s * 3
        // Tapered wake, white-hot throat and phase-locked shocks.
        g.save()

        function flame(w, h, f) {
            const d = dx * h / length
            g.beginPath();
            g.moveTo(-w * .72, -4)
            g.bezierCurveTo(-w * 1.25, 9, d * .48 - w * .48 + q * 2, h * .49, d, h)
            g.bezierCurveTo(d * .65 + w * .51 + q * 2, h * .53, w * 1.35, 11, w * .72, -4)
            g.closePath();
            g.fillStyle = f;
            g.fill()
        }

        flame(20 + power * 5, length, grad(0, 0, dx, length, c.trail + 'b0', c.trail + '79', c.trail + '08'))
        flame(13 + q + power * 4, length * .93, grad(0, 0, dx, length, c.hot, c.flame + 'f0', c.trail + '33'))
        flame(8 + 3 * power, length * .69, grad(0, 0, dx * .75, length * .73, white, white + 'e9', c.hot + '00'))
        flame(4.2 + power, length * .42, white)
        // Pressure diamonds disperse in the wake. A new pulse starts inside
        // the throat, so the wrap never draws a detached sprite behind the jet.
        for (let i = 0; i < 3; i++) {
            const f = (i + ((t * 2.42 + sign * .13 + 1) % 1)) / 3
            const x = dx * f * .74 + q * 1.2, y = 6 + f * length * .71
            const r = (6 + power * 2) * (1 - f * .8)
            g.save();
            g.globalAlpha *= sin(f * Math.PI) * .77
            g.beginPath();
            g.moveTo(x, y - 2 * r);
            g.lineTo(x + r, y)
            g.lineTo(x, y + r * 3.1);
            g.lineTo(x - r, y);
            g.closePath()
            g.fillStyle = white;
            g.fill();
            g.restore()
        }
        for (let i = -1; i <= 1; i += 2) {
            let a = 15 + power * 2
            g.beginPath();
            g.moveTo(i * (a - 4), 5)
            g.bezierCurveTo(i * a, length * .25, dx * .55 + q * 5 + i * a * .28, length * .67, dx, length * .96)
            g.strokeStyle = grad(0, 3, 0, length * .97, c.hot + '00', c.hot + 'bd', c.flame + '00')
            g.lineWidth = .85 + .5 * power;
            g.stroke()
        }
        for (let j = 0; j < 7; j++) {
            const f = (t * (1.6 + .18 * (j % 4)) + j * .618 + sign * .19 + 1.5) % 1
            const x = dx * f * f + (j % 2 ? 1 : -1) * (9 + ((j * 23) % 17) * f) + 1.9 * sin(11 * f + j)
            const y = f * length
            g.save();
            g.globalAlpha *= sin(f * Math.PI)
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + dx * .04, y + 2 + j % 5 + power * 4);
            g.lineWidth = j % 3 ? 1.3 : 2.2
            g.strokeStyle = j % 3 ? c.hot : white;
            g.stroke();
            g.restore()
        }
        g.restore()
    }

    function wingtips(c, fire, sign, t, power, bank) {
        const xx = fire ? 102 : 100, yy = fire ? 12 : -43, u = (t * 1.4 + sign * .17 + 1) % 1
        g.save()
        let length = 25 + power * 52
        g.beginPath();
        g.moveTo(xx, yy);
        g.quadraticCurveTo(xx + 8, yy + 18, xx + sign * bank * 17, yy + length)
        g.strokeStyle = grad(xx, yy, xx, yy + length, white + 'c8', white + '00');
        g.lineWidth = 1.55;
        g.stroke()
        if (power > .35) {
            g.globalAlpha *= .84 * sin(u * 3.14159)
            g.beginPath();
            g.moveTo(xx + 5, yy + length * u);
            g.lineTo(xx + 5 + sign * bank * 2, yy + length * u + 10);
            g.strokeStyle = white;
            g.lineWidth = 1.35;
            g.stroke()
        }
        g.restore()
    }

    globalThis.wing = function wing(ctx, x, y, scale = 1, bank = 0, player = 0, t = 0, power = .5) {
        if (!(scale > 0)) return
        t = Math.max(0, t)
        const fire = player === 1, c = paint[+fire], id = fire ? 'r' : 'b'
        power = Math.min(1, Math.max(0, power));
        bank = Math.max(-1, Math.min(1, bank))
        const turn = abs(bank), flapTime = sin(t * 5.6 + player * 2.2)
        const old = g;
        g = ctx;
        g.save()
        try {
            setup(g)
            g.translate(x, y);
            g.scale(scale, scale)
            g.rotate(bank * .245)
            // Project a shallow roll, retaining the thickness of the cockpit.
            g.scale(1 - .155 * turn * turn, 1)
            const ex = fire ? 25 : 23, ey = fire ? 28 : 25
            for (let side = -1; side <= 1; side += 2) {
                g.save();
                g.translate(side * ex, ey + 15);
                jet(c, t, power, bank, side);
                g.restore()
            }
            for (let side = -1; side <= 1; side += 2) {
                const facing = bank * side
                g.save()
                g.scale(side * (1 + facing * .035), 1)
                g.rotate(facing * .055 + flapTime * .009)
                wingtips(c, fire, side, t, power, bank)
                layer(id + 'w', 1, -60, 109, 139, () => fire ? phoenix(c) : ray(c))
                // Ailerons and fin strakes rotate about the aft spar.
                g.save();
                g.translate(fire ? 42 : 45, fire ? 21 : 15)
                g.rotate((fire ? -.21 : .14) + facing * .19 + flapTime * .048)
                layer(id + 'f', -13, -22, 31, 59, () => flap(c, fire));
                g.restore()
                const tipX = 96, tipY = fire ? 8 : -37
                if (facing < 0) {
                    g.save();
                    g.globalAlpha *= .45 * abs(facing)
                    if (fire) line('M38 -37L78 -12L92 7', white, 2.4)
                    else line('M29 -37Q74 -22 97 -42', white, 2.5)
                    g.restore()
                }
                shade(tipX, tipY, 10 + power * 3, c.light + 'ac')
                egg(tipX, tipY, 1.65, 1.65, white)
                g.restore()
            }
            for (let side = -1; side <= 1; side += 2) {
                g.save();
                g.translate(side * ex, ey);
                g.scale(side, 1)
                layer(id + 'e', -21, -38, 44, 66, () => engine(c))
                shade(0, 16, 15 + power * 9, c.flame + '9d');
                egg(0, 16, 7.2 + sin(33 * t) * .7, 3.1, white)
                g.restore()
            }
            g.translate(-bank * 5, -1)
            layer(id + 'h', -27, -79, 54, 153, () => hull(c, fire))
            const sheen = sin(t * 2.5) * 2 + bank * 3
            egg(sheen - 4, -32, 1.35, 3.4, '#ffffffdb')
            shade(0, 27, 7 + power * 5, c.light + '68')
        } finally {
            g.restore();
            g = old
        }
    }
})()
