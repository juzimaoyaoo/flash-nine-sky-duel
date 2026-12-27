/* Flash Nine | The Windward Islands
 * Original procedural scenery. No textures, network, or external dependencies.
 * Sky(ctx, elapsedSeconds, speedLineIntensity, seed) | world 1600 x 900.
 */
;(function () {
    'use strict'
    const W = 1600, H = 900, X = 800, Y = 305, PI = Math.PI, TAU = 2 * PI
    const sat = x => x < 0 ? 0 : x > 1 ? 1 : x, ramp = x => (x = sat(x), x * x * (3 - 2 * x)),
        frac = x => x - Math.floor(x)
    const random = n => () => ((n = Math.imul(n, 1664525) + 1013904223 >>> 0) / 4294967296)
    let make, sky, clouds, isles, veils, blade, streaks

    function tools(g) {
        const box = (c, x, y, w, h) => {
            g.fillStyle = c;
            g.fillRect(x, y, w, h)
        }
        const oval = (c, x, y, w, h, a = 0) => {
            g.fillStyle = c;
            g.beginPath();
            g.ellipse(x, y, w, h, a, 0, TAU);
            g.fill()
        }
        const line = (c, w, ...a) => {
            g.beginPath();
            g.moveTo(a[0], a[1]);
            for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
            g.lineWidth = w;
            g.strokeStyle = c;
            g.stroke()
        }
        const poly = (c, ...a) => {
            g.beginPath();
            g.moveTo(a[0], a[1]);
            for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
            g.closePath();
            g.fillStyle = c;
            g.fill()
        }
        const fade = (x, y, x2, y2, ...cs) => {
            let f = g.createLinearGradient(x, y, x2, y2);
            cs.forEach((c, i) => f.addColorStop(i / (cs.length - 1), c));
            return f
        }
        const glow = (x, y, w, c, m = c.slice(0, 7) + '00') => {
            const f = g.createRadialGradient(x, y, 0, x, y, w);
            f.addColorStop(0, c);
            f.addColorStop(1, m);
            box(f, x - w, y - w, w * 2, w * 2)
        }
        return {g, box, oval, line, poly, fade, glow}
    }

    // A rising stack of water vapour. Blend sphere height fields, warp their
    // outlines at three frequencies and shade the relief with afternoon light.
    function puff(n) {
        const w = 492, h = 262, C = make(w, h), g = C.getContext('2d'), R = random(n)
        const a = new Float32Array(w * h), noise = new Float32Array(128 * 128)
        for (let k = 0; k < noise.length; k++) noise[k] = R() - .5

        function N(x, y) {
            let i = x | 0, j = y | 0, u = x - i, v = y - j, b = (i & 127) + (j & 127) * 128
            return (noise[b] * (1 - u) + noise[(b + 1) & 16383] * u) * (1 - v) + (noise[(b + 128) & 16383] * (1 - u) + noise[(b + 129) & 16383] * u) * v
        }

        function lump(x, y, z, r, q, detail) {
            const x1 = Math.min(w - 1, Math.ceil(x + r)), y1 = Math.min(h - 1, Math.ceil(y + r * q))
            for (let j = Math.max(1, (y - r * q) | 0); j < y1; j++) {
                let yy = (j - y) / q, m = r * r - yy * yy, k = j * w
                for (let i = Math.max(1, (x - r) | 0); i < x1; i++) {
                    let v = m - (i - x) ** 2
                    if (v <= 0) continue
                    let d = z + Math.sqrt(v), o = a[k + i], soft = Math.max(0, 9 - Math.abs(d - o))
                    a[k + i] = Math.max(d, o) + soft * soft / 36
                }
            }
            if (detail) for (let k = 0; k < (detail === 2 ? 11 : 7); k++) {
                let angle = R() * TAU, j = .45 + R() * .51
                lump(x + Math.cos(angle) * r * j, y + Math.sin(angle) * q * r * j, z + r * (R() * .53 - .15), r * (.16 + R() * .27), .8 + .2 * R(), detail - 1)
            }
        }

        lump(245, 181, -3, 183, .29, 0)
        for (let i = 0; i < 9; i++) {
            let x = 53 + 48 * i, q = Math.sin(i * PI / 8), r = 27 + q * (30 + R() * 38)
            lump(x, 181 - q * (23 + R() * 30), R() * 13 - 2, r, .76 + R() * .23, 2)
        }
        const D = g.createImageData(w, h), pix = D.data
        const colors = [[60, 79, 166], [65, 110, 188], [73, 139, 198], [91, 169, 209], [149, 210, 225], [201, 235, 239], [245, 247, 228], [255, 251, 226]]
        for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
            const coarse = N(x * .043, y * .043), fine = N(x * .2 + 25, y * .2)
            const u = (x + coarse * 15 + fine * 4) | 0,
                v = (y + N(y * .051, x * .051) * 12 + N(y * .26, x * .26) * 3) | 0
            if (u < 2 || v < 2 || u >= w - 2 || v >= h - 2) continue
            const j = v * w + u, z = a[j]
            if (!z) continue
            const dx = (a[j - 2] - a[j + 2]) * .25, dy = (a[j - 2 * w] - a[j + 2 * w]) * .25
            const light = (-.53 * dx - .87 * dy + .26) / Math.sqrt(dx * dx + dy * dy + 1)
            let shade = 0
            for (let d = 7; d < 79 && v > d; d += 13) shade = Math.max(shade, (a[j - w * d - (d * .57 | 0)] - z - .28 * d) / (8 + d))
            let b = sat(.42 + .34 * light + (140 - y) * .0029 + fine * .066 + coarse * .07 - .18 * sat(shade) + R() * .019)
            const c = b * 6.99, k = c | 0, f = c - k, p = (y * w + x) * 4
            for (let m = 0; m < 3; m++) pix[p + m] = colors[k][m] + (colors[k + 1][m] - colors[k][m]) * f
            pix[p + 3] = 255 * sat(z * .34) * sat(x / 23) * sat((w - x) / 23) * sat((y - 1) / 12) * sat((h - y) / 37)
        }
        g.putImageData(D, 0, 0);
        return C
    }

    function landscape() {
        const c = make(W, H), {box, poly, oval, glow, fade} = tools(c.getContext('2d')), R = random(317)
        box(fade(0, 0, 0, H, '#114080', '#08659b', '#1689a5', '#244e8d', '#212860', '#111a46'), 0, 0, W, H)
        glow(45, 294, 701, '#8adceea1');
        glow(1540, 241, 697, '#35c9e8b5');
        glow(773, 362, 588, '#10395e89')
        // Scattered light, cirrus and a bright left-hand solar disk
        for (let i = 0; i < 76; i++) {
            let x = R() * W, y = R() * 383, w = R() * 345
            poly(i % 2 ? '#cff6ff0c' : '#91c8fb17', x, y, x + w, y - 17, x + w * .61, y - 4, x + 31, y + 4)
        }
        for (let i = 0; i < 16; i++) {
            let a = .1 + R() * 1.62, b = a + .006 + R() * .09
            poly(fade(163, 76, 470, 650, '#ffecc15c', '#fff6dc00'), 163, 76, 163 + 1400 * Math.cos(a), 76 + 1400 * Math.sin(a), 163 + 1400 * Math.cos(b), 76 + 1400 * Math.sin(b))
        }
        // Distant reefs and high clouds are below the static haze.
        const skyG = c.getContext('2d')
        for (let side = 0; side < 2; side++) {
            for (let k = 0; k < 4; k++) {
                let w = 302 + k * 87, y = side * 46 - 176 + k * 14
                skyG.globalAlpha = .48 + .08 * k
                skyG.drawImage(clouds[(k + side) % 4], side ? 1485 - k * 31 : -265 - k * 45, y, w, w * .53)
            }
            for (let k = 0; k < 5; k++) {
                let w = 584 - k * 55, x = side ? 1120 + 37 * k : -133 + 19 * k
                skyG.globalAlpha = .76;
                skyG.drawImage(clouds[(k + side) % 4], x, 414 + k * 63, w, w * .55)
            }
            skyG.globalAlpha = 1
            for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) {
                let x = (side ? 1 : -1) * (290 + i * 78 + R() * 70), y = 358 + 54 * j + R() * 55
                let w = 83 + R() * 197
                skyG.globalAlpha = .12 + .16 * j;
                skyG.drawImage(clouds[(2 * i + j + side) % clouds.length], X + x - w * .5, y - w * .43, w, w * .5);
                skyG.globalAlpha = 1
            }
        }
        glow(163, 76, 408, '#ffebb75a');
        glow(163, 76, 180, '#ffe4a98f');
        glow(163, 76, 85, '#fff7d5cd');
        oval('#fff9e0', 163, 76, 25, 25)
        return c
    }

    // Basalt crags and a meadow with one navigational landmark.
    function island(n, kind) {
        const R = random(n), C = make(540, 620), {g, poly, line, oval, box, fade, glow} = tools(C.getContext('2d'))
        g.translate(270, 258)

        function fir(x, y, k, c) {
            poly(c, x, y, x - k * .17, y - 1, x - k * .09, y - k * .32, x - k * .14, y - k * .29, x - k * .03, y - k * .66, x, y - k, x + k * .14, y - k * .28, x + k * .09, y - k * .32, x + k * .18, y)
            poly('#65b7a38a', x, y - k, x - k * .09, y - k * .34, x - k * .17, y - 1, x - k * .04, y - k * .26)
        }

        function stone(x, y, w, h) {
            poly('#214d71', x - w * .53, y, x - w * .18, y + h * .62, x + w * .12, y + h, x + w * .47, y + h * .45, x + w * .6, y)
            poly('#386789', x - w * .53, y, x - w * .18, y + h * .62, x + w * .12, y + h, x - w * .1, y + h * .22, x + w * .12, y)
            poly('#183a61', x - w * .06, y, x + w * .17, y + h * .86, x + w * .29, y, x + w * .07, y - 1)
            poly('#447e88', x - w * .5, y, x + w * .5, y, x + w * .24, y - 8, x - w * .3, y - 6)
        }

        // Rock spires behind the tree line
        for (let i = 0; i < 10; i++) {
            let sign = kind === 0 ? -1 : 1
            let x = (85 + i * 13) * sign, y = -9 - R() * 21, w = 29 + R() * 39, h = 28 + R() * 93 * Math.sin(i * .37)
            poly('#1d5c76', x - w, y, x - w * .27, y - h * .62, x, y - h, x + w * .23, y - h * .47, x + w, y)
            poly('#5e9e9d', x - w, y, x - w * .26, y - h * .62, x, y - h, x - w * .09, y - h * .45, x - w * .31, y)
            poly('#b6dfc8', x - w * .19, y - h * .72, x, y - h, x - w * .05, y - h * .78, x + w * .16, y - h * .65, x, y - h * .68)
        }
        for (let i = 0; i < 89; i++) {
            let x = R() * 419 - 210;
            fir(x, -9 - R() * 26, 16 + R() * 50, '#19526a')
        }
        poly('#132e58', -217, -6, -197, 48, -124, 138, -87, 226, -29, 250, 5, 298, 85, 212, 104, 155, 173, 105, 222, 2)
        for (let i = 0; i < 19; i++) {
            let x = -209 + i * 23.2
            stone(x, -8 + R() * 26, 41 + R() * 33, 37 + (1 - Math.abs(x) / 233) * (90 + R() * 150))
        }
        for (let i = 0; i < 24; i++) {
            let x = R() * 390 - 195, y = R() * 50 + 5
            line('#5eaaa29e', 1 + R() * 2, x, y, x + 8, y + R() * 46)
        }
        for (let i = 0; i < 15; i++) {
            let x = R() * 440 - 220, q = 11 + R() * 12
            stone(x, 220 - Math.abs(x) * .54 + R() * 81, q * .8, q * 1.6)
        }
        // Ribbon of spray breaking into the lower haze.
        let a = kind === 0 ? 99 : -126
        poly(fade(0, 2, 0, 299, '#cefffc', '#51bedc88', '#327fb800'), a - 24, -3, a + 20, 1, a + 16, 134, a + 31, 317, a - 19, 310, a - 20, 176)
        for (let i = 0; i < 13; i++) {
            let x = a - 20 + R() * 38
            line(fade(0, 10, 0, 285, '#feffff98', '#7ae6ee00'), R() * 3 + 1, x, 4, x + 4, 178, x + 14, 267)
        }
        // Lit grass ledge
        poly('#2a7d79', -229, -14, -143, -49, 16, -38, 150, -42, 224, -6, 172, 17, 84, 8, 6, 24, -78, 7, -145, 22)
        poly('#79be83', -216, -17, -117, -41, 115, -44, 224, -6, 125, 3, 41, -7, -100, 6)
        poly('#bbd482', -196, -26, -106, -47, 106, -45, 162, -29, -34, -7, -81, -17)
        for (let i = 0; i < 18; i++) {
            let x = R() * 391 - 194, y = R() * 26 - 35
            poly(i % 3 ? '#76b981' : '#ffdf97', x, y, x + R() * 38, y - 3, x + 14, y + 1)
        }

        function house(x, y, w) {
            let h = w * .64
            box('#fbe8b2', x, y - h, w, h);
            box('#a36b52', x + w * .65, y - h, w * .35, h)
            poly('#f3d39a', x - 1, y - h, x + w * .35, y - h * 1.64, x + w * .73, y - h)
            poly('#a3403b', x + w * .35, y - h * 1.64, x + w * .75, y - h * 1.62, x + w * 1.1, y - h, x + w * .67, y - h)
            line('#fc7852', 3, x - 3, y - h, x + w * .34, y - h * 1.66, x + w * .73, y - h)
            box('#34536a', x + w * .24, y - h * .64, w * .21, h * .64)
            box('#733b36', x + w * .78, y - h * 1.93, w * .1, h * .67)
        }

        house(-58, -26, 33);
        house(-105, -21, 42);
        house(74, -32, 38)
        if (kind < 2) {
            g.save();
            g.translate(19, -26)
            poly('#fff2cc', -32, 0, -16, -126, 16, -126, 34, 0)
            poly('#d39d80', 7, -125, 16, -126, 34, 0, 14, 0)
            for (let y of [-99, -43]) {
                let w = 32 + y * .129
                poly('#ef5237', -w, y, w, y, w + 4, y + 26, -w - 4, y + 26)
                poly('#a33f44', 10, y, w, y, w + 4, y + 26, 12, y + 26)
            }
            box('#275064', -10, -27, 15, 27)
            if (kind === 0) {
                for (let y of [-117, -64]) box('#253f54', -7, y, 7, 12)
                box('#183a59', -28, -132, 56, 9);
                box('#fff1aa', -15, -158, 30, 26)
                for (let x of [-18, -4, 14]) box('#244769', x, -160, 4, 29)
                for (let x = -27; x <= 27; x += 9) box('#224664', x, -144, 1.8, 13)
                box('#264464', -28, -145, 56, 2);
                box('#264464', -24, -162, 48, 4)
                poly('#b8423d', -23, -162, 0, -184, 23, -162);
                poly('#fa7851', -22, -162, 0, -184, 3, -162)
                box('#172d55', -1.5, -193, 3, 12);
                oval('#fbb35f', 0, -194, 4, 4)
                glow(-8, -152, 25, '#ffe895e0')
            } else {
                poly('#ab4542', -24, -120, 0, -153, 24, -120);
                poly('#fa7950', -24, -120, 0, -153, -5, -120)
            }
            g.restore()
        }
        for (let j = 0; j < 27; j++) {
            let x = R() * 420 - 210
            if (Math.abs(x - 18) > 60) fir(x, 6 + R() * 15, 14 + R() * 48, j % 2 ? '#22616b' : '#194357')
        }
        for (let i = 0; i < 80; i++) {
            let x = R() * 431 - 215, y = 7 + 12 * R()
            if (Math.abs(x - a) > 25) oval(i % 3 ? '#29807c' : '#5fab81', x, y, 8 + R() * 12, 5 + R() * 9)
        }
        return C
    }

    function init(g) {
        make = (w, h) => {
            if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h)
            if (typeof document !== 'undefined') {
                const c = document.createElement('canvas');
                c.width = w;
                c.height = h;
                return c
            }
            return new g.canvas.constructor(w, h)
        }
        clouds = [6, 2183, 470, 936].map(puff);
        isles = [0, 1, 2].map(i => island(23715 + i * 782, i));
        sky = landscape()
        blade = make(200, 200)
        const t = tools(blade.getContext('2d'));
        t.g.translate(100, 100)
        for (let i = 0; i < 4; i++) {
            t.line('#633f37', 4, 0, 0, 0, -93)
            t.poly('#ffefc6', 0, -93, 17, -93, 12, -28, 0, -18)
            t.line('#c87550', 2, 0, -93, 17, -93, 12, -28)
            for (let v = 0; v < 4; v++) t.line('#cb9059', 1, 0, -90 + v * 16, 16 - v, -90 + v * 16)
            t.g.rotate(PI / 2)
        }
        t.oval('#fda349', 0, 0, 8, 8)
        veils = make(W, H)
        const v = tools(veils.getContext('2d'))
        v.g.scale(2, 2)
        v.box(v.fade(0, 0, 0, 450, '#0d215010', '#1a2a6700', '#1125641c', '#101c5788', '#080e3eed'), 0, 0, 800, 450)
        const f = v.g.createLinearGradient(0, 0, 800, 0)
        ;[[0, 0], [.10, .02], [.185, .40], [.242, .69], [.32, .66], [.48, .46], [.69, .66], [.76, .69], [.815, .40], [.90, .02], [1, 0]].forEach(([x, a]) => f.addColorStop(x, 'rgba(12,39,84,' + a + ')'))
        v.box(f, 0, 0, 800, 450)
        let R = random(3306);
        streaks = Array.from({length: 94}, () => [R() * TAU, R(), R(), R()])
    }

    function birds(g, t) {
        g.beginPath()
        for (let i = 0; i < 18; i++) {
            let z = i % 9, j = i < 9 ? 1 : -1, u = frac(t * .054 + (j > 0 ? .15 : .69))
            let x = X + j * (u * 2120 - 981 - Math.abs(z - 4) * 42),
                y = 156 + 56 * j + Math.sin(t * .53 + i * .25) * 11 + z * 14
            let w = 5 + Math.sin(i * 51) * 2, h = Math.sin(t * 6.7 + i) * w * .65
            g.moveTo(x - w, y + h);
            g.quadraticCurveTo(x - w * .38, y - 3, x, y + 1.3);
            g.quadraticCurveTo(x + w * .47, y - 3, x + w, y + h)
        }
        g.strokeStyle = '#defbffd0';
        g.lineWidth = 1.7;
        g.stroke()
    }

    function draw(g, t, speed, seed, travel) {
        g.save();
        g.drawImage(sky, 0, 0)
        const smooth = g.imageSmoothingEnabled

        // Forward translation. Each object's projection grows as 1/z.
        function cloud(k, x, y, w, a) {
            if (x + w * .5 < 0 || x - w * .5 > W || y - w * .26 > H || y + w * .27 < 0 || a < .002) return
            // Keep the cloud ink grain sharp without filtering all layers at once.
            g.imageSmoothingEnabled = false
            g.globalAlpha = a;
            g.drawImage(clouds[k & 3], x - w * .5, y - w * .26, w, w * .53)
            g.imageSmoothingEnabled = smooth
        }

        function peak(k, x, y, w, a) {
            const q = w / 540
            if (a < .01 || x - w * .5 > W || x + w * .5 < 0) return
            g.globalAlpha = a;
            g.drawImage(isles[k], x - w / 2, y - 258 * q, w, 620 * q)
            if (k === 0) {
                const z = .45 + .37 * Math.sin(t * 2.7);
                g.fillStyle = 'rgba(255,248,178,' + z + ')';
                g.beginPath();
                g.arc(x + 16 * q, y - 178 * q, 6 * q, 0, TAU);
                g.fill()
            }
            if (k === 1) {
                g.save();
                g.translate(x + 19 * q, y - 149 * q);
                g.rotate(t * .64);
                g.drawImage(blade, -100 * q, -100 * q, 200 * q, 200 * q);
                g.restore()
            }
        }

        for (let j of [-1, 1]) {
            const u = frac((t+travel*1.5) * .029 + (j > 0 ? .24 : .09)), z = 1 / (1 - .76 * u)
            peak(2, X + j * 259 * z, Y + (j > 0 ? -72 : -116) * z, 107 * z, .62 * ramp(u * 5))
            for (let i = 0; i < 2; i++) {
                let u = frac((t+travel*2.2) * .043 + i / 2 + (j > 0 ? .12 : .33)), z = 1 / (1 - u * .74)
                cloud(i + (j > 0 ? 1 : 0), X + j * (374 + i * 24) * z, Y + (107 + i * 17) * z, 345 * z, .92 * ramp(u * 5) * ramp((1 - u) * 7))
            }
        }
        g.globalAlpha = 1;
        birds(g, t)
        for (let j of [-1, 1]) {
            // A wide orbit holds the principal landmarks at the edge of the arena.
            const phase = t * .32 + j * .91 + travel * .33
            const k = 1 / (1 - .084 * Math.sin(phase)), q = j === 1 ? 392 : 433
            peak(j === 1 ? 1 : 0, X + j * (616 + 15 * Math.sin(phase)) * k, Y + (j < 0 ? 33 : -5) * k + Math.sin(t * .53 + j) * 9, q * k, 1)
            for (let i = 0; i < 3; i++) {
                let u = frac((t+travel*2.8) * .067 + i / 3 + j * .085), z = 1 / (1 - .75 * u)
                cloud(i + (j === 1 ? 2 : 1), X + j * (424 + i * 17) * z, Y + (175 + i % 2 * 56) * z, 388 * z, ramp(u * 5.5) * ramp((1 - u) * 8))
            }

        }
        g.globalAlpha = 1;
        g.drawImage(veils, 0, 0)
        const v = sat(speed || 0)
        g.beginPath()
        for (let i = 0; i < streaks.length; i++) {
            const [a, p, q, h] = streaks[i], u = frac(t * (.28 + .4 * q) + p + .001 * ((seed | 0) % 127)),
                z = 1 / (1 - .94 * u)
            let dx = Math.cos(a) * 298, dy = Math.sin(a) * 151, d = z * z * .056 * (.1 + v) * h
            g.moveTo(X + dx * z, Y + dy * z);
            g.lineTo(X + dx * (z + d), Y + dy * (z + d))
        }
        g.strokeStyle = 'rgba(213,251,255,' + (.08 + .20 * v) + ')';
        g.lineWidth = .88 + v;
        g.stroke()
        g.restore()
    }

    globalThis.Sky = function (g, t, speed, seed, travel=0) {
        if (!sky) init(g)
        draw(g, t, speed, seed, travel)
    }
})()
