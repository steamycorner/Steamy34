    // ======================================================================
    //  (3.39, Discord wishes) The look-alike finder - in a file of its own,
    //  so it can be used outside steamy34 too: it needs nothing but a browser.
    //  It loads nothing by itself: files come in through a read() you give it.
    //
    //  Pictures
    //    const a = laFinder.print(imgOrVideoOrBitmap)   // { h: fingerprints, px, rs, sd }
    //    laFinder.far(a.h, b.h)                         // 0 … 256 bits apart; up to GATE: worth a closer look
    //    laFinder.farCut(a, b.h)                        // the same, with b as a cut-out of a
    //    laFinder.sayPicture(laFinder.compare(a, b))       // 1 the same, 0 another version, -1 something else
    //  Videos (mp4)
    //    const read = async (from, to) => ArrayBuffer   // the bytes from … to-1 of the file
    //    const m = await laFinder.openMp4(read)         // its index: m.d seconds, m.id (equal: the same video track)
    //    const v = { d: m.d, id: m.id, m, f: await laFinder.frames(m, laFinder.spread(m.d)) }
    //    const s = laFinder.likely(v, w)                // the shifts (seconds) worth a closer look; none: two videos
    //    laFinder.sayVideo(await laFinder.closer(v, w, s))
    //  laFinder.pack(h) / unpack(text): fingerprints as a short text, to keep them.
    //  A webm: v = await laFinder.openWebm(its first 3 MB or so, is that all of it?)
    //
    //  How it works: a picture becomes 256 bits (its slowest light waves), once
    //  as it is and once without plain borders. A generous limit on those bits
    //  only picks the pairs; then one picture is laid on the other, edge by edge
    //  (crops, borders), and what still differs decides: nothing - the same; a
    //  part of it - another version. A video is read through its index: the list
    //  of frame sizes names the video track (with or without sound), and single
    //  frames from all over its length are loaded as a tiny mp4 made of them.
    // ======================================================================
    const laFinder = (() => {
        const P = 96;                 // a picture is kept P × P
        const S = 64, H = 16;         // the waves: H × H of an S × S grey copy
        const GATE = 54;              // bits apart (of 256): up to here a pair gets the closer look
        const CUT_GATE = 8;           // the same for the first 64 bits of a cut-out
        const FULL = [0, 0, P, P];
        const COS = Array.from({ length: H }, (_, u) => Float64Array.from({ length: S }, (_, x) => Math.cos((2 * x + 1) * u * Math.PI / (2 * S))));
        const ORDER = Array.from({ length: H * H }, (_, i) => i).sort((a, b) => Math.max(a >> 4, a & 15) - Math.max(b >> 4, b & 15) || a - b); // slow waves first
        const pads = {};
        const pad = (name, w, h) => {
            if (!pads[name]) { const c = document.createElement('canvas'); c.width = w; c.height = h; pads[name] = c.getContext('2d', { willReadFrequently: true }); }
            const g = pads[name];
            g.imageSmoothingEnabled = true;
            try { g.imageSmoothingQuality = 'high'; } catch (e) {}
            return g;
        };

        // ---- Fingerprints ------------------------------------------------
        function bits(v) { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return (((v + (v >>> 4)) & 0x0F0F0F0F) * 0x01010101) >>> 24; }
        function ham(a, b) { let n = 0; for (let i = 0; i < 8; i++) n += bits(a[i] ^ b[i]); return n; }
        // the 256 bits of the part r of what's on the P × P pad
        function hashPad(r) {
            const g = pad('small', S, S);
            g.drawImage(pads.pic.canvas, r[0], r[1], r[2], r[3], 0, 0, S, S);
            const d = g.getImageData(0, 0, S, S).data, L = new Float64Array(S * S);
            for (let i = 0; i < S * S; i++) L[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
            const T = new Float64Array(H * S), F = new Float64Array(H * H);
            for (let y = 0; y < S; y++) for (let u = 0; u < H; u++) { let v = 0; for (let x = 0; x < S; x++) v += L[y * S + x] * COS[u][x]; T[u * S + y] = v; }
            for (let u = 0; u < H; u++) for (let w = 0; w < H; w++) { let v = 0; for (let y = 0; y < S; y++) v += T[u * S + y] * COS[w][y]; F[w * H + u] = v; }
            F[0] = 0;
            const mid = Float64Array.from(F).sort()[H * H / 2], out = new Uint32Array(8);
            ORDER.forEach((o, i) => { if (F[o] > mid) out[i >> 5] |= 1 << (i & 31); });
            return out;
        }
        function toPad(p) {
            const g = pad('pic', P, P), im = g.createImageData(P, P);
            for (let i = 0; i < P * P; i++) { im.data[i * 4] = p.px[i * 3]; im.data[i * 4 + 1] = p.px[i * 3 + 1]; im.data[i * 4 + 2] = p.px[i * 3 + 2]; im.data[i * 4 + 3] = 255; }
            g.putImageData(im, 0, 0);
        }
        // the box inside plain borders (bars, a white frame); all of it when there are none
        function inside(px) {
            const lum = (x, y) => { const i = (y * P + x) * 3; return px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; };
            const plain = (at, like) => {
                let sum = 0, lo = 255, hi = 0;
                for (let i = 0; i < P; i++) { const l = at(i); sum += l; lo = Math.min(lo, l); hi = Math.max(hi, l); }
                return hi - lo < 14 && (like == null || Math.abs(sum / P - like) < 8) ? sum / P : null;
            };
            const most = Math.floor(P * 0.4);
            const side = f => {
                const like = plain(i => f(0, i));
                if (like == null) return 0;
                let k = 1;
                while (k < most && plain(i => f(k, i), like) != null) k++;
                return k >= most - 1 ? 0 : k + 0.6;
            };
            const t = side((k, i) => lum(i, k)), b = side((k, i) => lum(i, P - 1 - k)), l = side((k, i) => lum(k, i)), r = side((k, i) => lum(P - 1 - k, i));
            return [l, t, P - l - r, P - t - b];
        }
        // A picture, a bitmap, a canvas or a video's current frame → its print
        function print(src) {
            const w = src.videoWidth || src.naturalWidth || src.width, h = src.videoHeight || src.naturalHeight || src.height;
            if (!w || !h) return null;
            const g = pad('pic', P, P);
            g.clearRect(0, 0, P, P);
            g.drawImage(src, 0, 0, w, h, 0, 0, P, P);
            const d = g.getImageData(0, 0, P, P).data, px = new Uint8ClampedArray(P * P * 3);
            let sum = 0, sq = 0;
            for (let i = 0; i < P * P; i++) {
                px[i * 3] = d[i * 4]; px[i * 3 + 1] = d[i * 4 + 1]; px[i * 3 + 2] = d[i * 4 + 2];
                const l = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
                sum += l; sq += l * l;
            }
            const rs = [FULL], r = inside(px);
            if (r[2] < P - 1 || r[3] < P - 1) rs.push(r);
            const mean = sum / (P * P);
            return { px, rs, h: rs.map(hashPad), sd: Math.sqrt(Math.max(0, sq / (P * P) - mean * mean)) }; // (sd: nearly 0 = one colour all over, says nothing)
        }
        const far = (a, b) => { let m = 256; for (const x of a) for (const y of b) m = Math.min(m, ham(x, y)); return m; };

        // Left, right, top, bottom cut off: the usual crops
        const CUTS = [[0.06, 0.06, 0.06, 0.06], [0, 0, 0.12, 0], [0, 0, 0, 0.12], [0.12, 0, 0, 0], [0, 0.12, 0, 0], [0.1, 0.1, 0, 0], [0, 0.1, 0.1, 0], [0.1, 0, 0, 0.1], [0, 0, 0.1, 0.1], [0, 0.08, 0, 0.08], [0.08, 0, 0.08, 0]];
        const part = (r, k) => [r[0] + r[2] * k[0], r[1] + r[3] * k[2], r[2] * (1 - k[0] - k[1]), r[3] * (1 - k[2] - k[3])];
        function cuts(p) {
            if (!p.cuts) { toPad(p); const r = p.rs[p.rs.length - 1]; p.cuts = CUTS.map(k => hashPad(part(r, k))); }
            return p.cuts;
        }
        const farCut = (p, h) => far(cuts(p), h);

        // Fingerprints ⇄ text, 6 bits a character: 43 characters each
        const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', CODE = new Uint8Array(128);
        for (let i = 0; i < 64; i++) CODE[ABC.charCodeAt(i)] = i;
        function write(w, n) { // w: 32-bit words, n: how many bits of them
            let out = '';
            for (let at = 0; at < n; at += 6) { const k = at >> 5, s = at & 31; let v = w[k] >>> s; if (s > 26 && k + 1 < w.length) v |= w[k + 1] << (32 - s); out += ABC[v & 63]; }
            return out;
        }
        function readInto(out, at, text, from, n) { // at: the first word to fill
            for (let b = 0, c = from; b < n; b += 6, c++) { const v = CODE[text.charCodeAt(c) & 127], k = at + (b >> 5), s = b & 31; out[k] |= v << s; if (s > 26 && ((b >> 5) + 1) * 32 < n) out[k + 1] |= v >>> (32 - s); }
        }
        const pack = hs => hs.map(h => write(h, 256)).join('');
        function unpack(text) {
            const out = [];
            for (let at = 0; at + 43 <= String(text || '').length; at += 43) { const h = new Uint32Array(8); readInto(h, 0, text, at, 256); out.push(h); }
            return out;
        }
        // … and the cut-outs, only their first 64 bits each: enough to pick pairs (CUT_GATE) without the picture
        const packCuts = p => cuts(p).map(h => write(h.subarray(0, 2), 64)).join('');
        function unpackCuts(text) { const out = new Uint32Array(CUTS.length * 2); for (let i = 0; i < CUTS.length; i++) readInto(out, i * 2, text, i * 11, 64); return out; }

        // ---- The closer look at two pictures ------------------------------
        // running sums: the average colour of any rectangle is a handful of additions
        function sums(p) {
            const W = P + 1, t = new Uint32Array(W * W * 3);
            for (let y = 0; y < P; y++) for (let q = 0; q < 3; q++) { let row = 0; for (let x = 0; x < P; x++) { row += p.px[(y * P + x) * 3 + q]; t[((y + 1) * W + x + 1) * 3 + q] = t[(y * W + x + 1) * 3 + q] + row; } }
            return t;
        }
        function cells(t, r, G) { // (the borders may lie in the middle of a dot)
            const W = P + 1, L = (G + 1) * 3, edge = new Float64Array((G + 1) * L), out = new Float32Array(G * G * 3);
            const X = new Int32Array(G + 1), FX = new Float64Array(G + 1);
            for (let i = 0; i <= G; i++) { const x = Math.min(P, Math.max(0, r[0] + r[2] * i / G)); X[i] = Math.min(P - 1, Math.floor(x)); FX[i] = x - X[i]; }
            for (let j = 0; j <= G; j++) {
                const y = Math.min(P, Math.max(0, r[1] + r[3] * j / G)), y0 = Math.min(P - 1, Math.floor(y)), fy = y - y0;
                for (let i = 0; i <= G; i++) {
                    const a = (y0 * W + X[i]) * 3, c = a + W * 3, fx = FX[i], e = j * L + i * 3;
                    for (let q = 0; q < 3; q++) edge[e + q] = (t[a + q] * (1 - fx) + t[a + 3 + q] * fx) * (1 - fy) + (t[c + q] * (1 - fx) + t[c + 3 + q] * fx) * fy;
                }
            }
            const area = Math.max(1e-6, r[2] * r[3] / (G * G));
            for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const e = j * L + i * 3; for (let q = 0; q < 3; q++) out[(j * G + i) * 3 + q] = (edge[e + L + 3 + q] - edge[e + L + q] - edge[e + 3 + q] + edge[e + q]) / area; }
            return out;
        }
        // How badly two grids fit, light evened out. share: 0.67 leaves the worst third out (a changed part
        // doesn't count), 1 takes everything (a flat drawing: what moves is only a small part of it)
        function misfit(a, b, share) {
            const n = a.length / 3, e = new Float32Array(n);
            for (let q = 0; q < 3; q++) {
                let ma = 0, mb = 0, xx = 0, yy = 0;
                for (let i = 0; i < n; i++) { ma += a[i * 3 + q]; mb += b[i * 3 + q]; }
                ma /= n; mb /= n;
                for (let i = 0; i < n; i++) { xx += (a[i * 3 + q] - ma) ** 2; yy += (b[i * 3 + q] - mb) ** 2; }
                const k = xx > n ? Math.min(1.6, Math.max(0.6, Math.sqrt(yy / xx))) : 1;
                for (let i = 0; i < n; i++) e[i] += Math.abs((a[i * 3 + q] - ma) * k - b[i * 3 + q] + mb);
            }
            e.sort();
            let s = 0;
            const k = Math.floor(n * share);
            for (let i = 0; i < k; i++) s += e[i];
            return s / k;
        }
        // Which part of one is the other? The usual crops first, then each edge moves until nothing fits better
        function lineUp(p, q, tp, tq, share) {
            const tries = [];
            const go = (x, tx, y, ty, ry) => {
                const grid = cells(ty, ry, 16);
                for (const r of x.rs) for (const k of [[0, 0, 0, 0], ...CUTS]) tries.push({ r, k: k.slice(), e: misfit(cells(tx, part(r, k), 16), grid, share), x, tx, y, ty, ry, grid });
            };
            for (const r of q.rs) go(p, tp, q, tq, r);
            for (const r of p.rs) go(q, tq, p, tp, r);
            tries.sort((a, b) => a.e - b.e);
            let best = null;
            for (const c of tries.slice(0, 3)) {
                for (const step of [0.04, 0.02, 0.01, 0.005]) for (let on = true, n = 0; on && n < 6; n++) {
                    on = false;
                    for (let i = 0; i < 4; i++) for (const s of [step, -step]) {
                        const k = c.k.slice();
                        k[i] += s;
                        if (k[i] < 0 || k[i] > 0.25) continue;
                        const e = misfit(cells(c.tx, part(c.r, k), 16), c.grid, share);
                        if (e < c.e - 0.01) { c.e = e; c.k = k; on = true; }
                    }
                }
                if (!best || c.e < best.e) best = c;
            }
            return [{ p: best.x, t: best.tx, r: part(best.r, best.k) }, { p: best.y, t: best.ty, r: best.ry }];
        }
        // Two grids: light and colour strength evened out, then the spots that clearly differ:
        // their share, and the biggest clump of them
        function spots(a, b, G) {
            const LIM = 60, n = G * G, off = new Float32Array(n), w = new Float32Array(n);
            for (let q = 0; q < 3; q++) {
                let k = 1, add = 0;
                w.fill(1);
                for (let it = 0; it < 6; it++) {
                    let sw = 0, ma = 0, mb = 0, xx = 0, xy = 0;
                    for (let i = 0; i < n; i++) { sw += w[i]; ma += w[i] * a[i * 3 + q]; mb += w[i] * b[i * 3 + q]; }
                    ma /= sw; mb /= sw;
                    for (let i = 0; i < n; i++) { const u = a[i * 3 + q] - ma; xx += w[i] * u * u; xy += w[i] * u * (b[i * 3 + q] - mb); }
                    k = xx > 1 ? Math.min(1.6, Math.max(0.6, xy / xx)) : 1;
                    add = mb - k * ma;
                    for (let i = 0; i < n; i++) { const e = Math.abs(b[i * 3 + q] - (k * a[i * 3 + q] + add)); w[i] = e < 10 ? 1 : 10 / e; }
                }
                for (let i = 0; i < n; i++) off[i] += Math.abs(b[i * 3 + q] - Math.max(0, Math.min(255, k * a[i * 3 + q] + add)));
            }
            let all = 0, clump = 0;
            for (let i = 0; i < n; i++) if (off[i] > LIM) all++;
            const todo = [];
            for (let i = 0; i < n; i++) {
                if (off[i] <= LIM) continue;
                let size = 0;
                todo.push(i); off[i] = 0;
                while (todo.length) {
                    const c = todo.pop(), x = c % G;
                    size++;
                    for (const m of [x ? c - 1 : -1, x < G - 1 ? c + 1 : -1, c - G, c + G]) if (m >= 0 && m < n && off[m] > LIM) { off[m] = 0; todo.push(m); }
                }
                clump = Math.max(clump, size);
            }
            return { all: all / n, clump };
        }
        // Two prints → { c: the biggest clump of different spots (of 24 × 24), f: on a finer grid (48 × 48),
        // all: the share of different spots, h: bits apart once they lie on top of each other }
        function fit(p, q) {
            const tp = sums(p), tq = sums(q);
            const look = (A, B) => {
                const a = spots(cells(A.t, A.r, 24), cells(B.t, B.r, 24), 24), f = spots(cells(A.t, A.r, 48), cells(B.t, B.r, 48), 48);
                toPad(A.p); const ha = hashPad(A.r);
                toPad(B.p); const hb = hashPad(B.r);
                return { c: a.clump, f: f.clump, all: Math.round(a.all * 1000) / 1000, h: ham(ha, hb) };
            };
            let top = null;
            p.rs.forEach((r, i) => q.rs.forEach((s, j) => { const h = ham(p.h[i], q.h[j]); if (!top || h < top.h) top = { h, r, s }; }));
            const one = look({ p, t: tp, r: top.r }, { p: q, t: tq, r: top.s });
            if (one.c <= 2 && one.f <= 12) return one;
            let best = one;
            for (const share of [0.67, 1]) {
                const two = look(...lineUp(p, q, tp, tq, share));
                if (two.c < best.c || (two.c === best.c && two.f < best.f)) best = two;
                if (best.c <= 2 && best.f <= 16) break;
            }
            return best;
        }
        // … for two pictures: another version only when their fingerprints (or a cut-out's) really are near
        const NOTHING = { c: 576, f: 2304, all: 1, h: 256 };
        function compare(p, q) {
            const m = fit(p, q);
            return sayPicture(m) === 1 || Math.min(far(p.h, q.h), farCut(p, q.h), farCut(q, p.h)) <= GATE ? m : NOTHING;
        }
        // line: the biggest clump that's still "the same" (2)
        function sayPicture(m, line = 2) { return !m ? null : m.c <= line && m.f <= line * 8 ? 1 : m.h <= 72 && m.all <= 0.35 ? 0 : -1; }

        // ---- An mp4's index ------------------------------------------------
        const word = (v, o) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
        const big = (v, o) => v.getUint32(o) * 4294967296 + v.getUint32(o + 4);
        function* boxes(v, from, to) {
            while (from + 8 <= to) {
                let n = v.getUint32(from), head = 8;
                if (n === 1) { if (from + 16 > to) return; n = big(v, from + 8); head = 16; } else if (n === 0) n = to - from;
                if (n < head || from + n > to) return;
                yield { kind: word(v, from + 4), from, in: from + head, to: from + n };
                from += n;
            }
        }
        const child = (v, b, kind) => { if (b) for (const c of boxes(v, b.in, b.to)) if (c.kind === kind) return c; return null; };
        // read(from, to) → the bytes, or null. Resolves null for anything that isn't a plain mp4
        // (a webm, a file in fragments …). size: the whole file, if you know it
        async function openMp4(read, size = Infinity) {
            const START = 65536, head = await read(0, Math.min(START, size));
            if (!head || head.byteLength < 64) return null;
            const v = new DataView(head);
            if (word(v, 4) !== 'ftyp') return null;
            let at = 0, moov = null;
            for (let i = 0; i < 12 && !moov && at + 8 < size; i++) {
                let w = v, o = at;
                if (at + 16 > head.byteLength) { const more = await read(at, at + 16); if (!more || more.byteLength < 16) return null; w = new DataView(more); o = 0; }
                let n = w.getUint32(o);
                if (n === 1) n = big(w, o + 8);
                if (n < 8) return null;
                if (word(w, o + 4) === 'moov') moov = { at, n }; else at += n;
            }
            if (!moov || moov.n > 12e6) return null;
            const buf = moov.at + moov.n <= head.byteLength ? head.slice(moov.at, moov.at + moov.n) : await read(moov.at, moov.at + moov.n);
            if (!buf || buf.byteLength < moov.n) return null;
            try { return index(buf, read); } catch (e) { return null; }
        }
        function index(buf, read) {
            const v = new DataView(buf), u = o => v.getUint32(o);
            for (const t of boxes(v, 8, buf.byteLength)) {
                if (t.kind !== 'trak') continue;
                const mdia = child(v, t, 'mdia'), hdlr = child(v, mdia, 'hdlr');
                if (!hdlr || word(v, hdlr.in + 8) !== 'vide') continue;
                const table = child(v, child(v, mdia, 'minf'), 'stbl'), mdhd = child(v, mdia, 'mdhd'), tkhd = child(v, t, 'tkhd'), stsd = child(v, table, 'stsd');
                const scale = v.getUint8(mdhd.in) ? u(mdhd.in + 20) : u(mdhd.in + 12);
                const z = child(v, table, 'stsz'), one = u(z.in + 4), N = u(z.in + 8);
                if (!N || N > 2e6 || !scale) return null;
                const size = new Uint32Array(N);
                for (let i = 0; i < N; i++) size[i] = one || u(z.in + 12 + i * 4);
                const runs = (b, signed) => { const out = new Float64Array(N), c = u(b.in + 4); let k = 0; for (let i = 0; i < c; i++) { const n = u(b.in + 8 + i * 8), x = signed ? v.getInt32(b.in + 12 + i * 8) : u(b.in + 12 + i * 8); for (let j = 0; j < n && k < N; j++) out[k++] = x; } return out; };
                const dur = runs(child(v, table, 'stts')), cb = child(v, table, 'ctts'), late = cb ? runs(cb, true) : new Float64Array(N);
                const show = new Float64Array(N);
                let now = 0, first = Infinity, last = 0;
                for (let i = 0; i < N; i++) { show[i] = now + late[i]; now += dur[i]; first = Math.min(first, show[i]); last = Math.max(last, show[i]); }
                const sb = child(v, table, 'stss'), key = [];
                if (sb) { const c = u(sb.in + 4); for (let i = 0; i < c; i++) key.push(u(sb.in + 8 + i * 4) - 1); } else for (let i = 0; i < N; i++) key.push(i);
                if (!key.length) return null;
                const co = child(v, table, 'stco') || child(v, table, 'co64'), C = u(co.in + 4), chunk = i => (co.kind === 'stco' ? u(co.in + 8 + i * 4) : big(v, co.in + 8 + i * 8));
                const sc = child(v, table, 'stsc'), E = u(sc.in + 4), pos = new Float64Array(N);
                let k = 0;
                for (let e = 0; e < E; e++) {
                    const from = u(sc.in + 8 + e * 12), per = u(sc.in + 12 + e * 12), to = e + 1 < E ? u(sc.in + 20 + e * 12) : C + 1;
                    for (let c = from; c < to && k < N; c++) { let p = chunk(c - 1); for (let j = 0; j < per && k < N; j++) { pos[k] = p; p += size[k++]; } }
                }
                if (k < N) return null;
                // the list of frame sizes names the video track: the same with another sound, or none
                let h1 = 2166136261, h2 = 5381;
                for (let i = 0; i < N; i++) { h1 = Math.imul(h1 ^ size[i], 16777619); h2 = Math.imul(h2, 33) ^ size[i]; }
                const cut = b => new Uint8Array(buf.slice(b.from, b.to));
                return { read, N, size, pos, key, t: Float64Array.from(show, x => (x - first) / scale), d: (last - first + dur[N - 1]) / scale,
                    id: N >= 24 ? N + '.' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36) : '', stsd: cut(stsd), tkhd: cut(tkhd) };
            }
            return null;
        }

        // ---- Single frames: a tiny mp4 with only those in it ---------------
        const u32 = (...x) => { const b = new Uint8Array(x.length * 4), v = new DataView(b.buffer); x.forEach((n, i) => v.setUint32(i * 4, n >>> 0)); return b; };
        const join = l => { const o = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let p = 0; l.forEach(x => { o.set(x, p); p += x.length; }); return o; };
        const text = s => Uint8Array.from(s, c => c.charCodeAt(0));
        const box = (kind, ...l) => { const c = join(l); return join([u32(c.length + 8), text(kind), c]); };
        // runs: [{ from, to, a, buf }] - frames from … to (the first one a whole picture), whose bytes start at a
        function tiny(m, runs) {
            const STEP = 100, WAIT = 1600, sizes = [], late = [], keys = [], where = []; // (thousandths of a second)
            let now = 0, base = 0;
            for (const r of runs) {
                const ids = [];
                for (let i = r.from; i <= r.to; i++) ids.push(i);
                const place = new Map(ids.slice().sort((a, b) => m.t[a] - m.t[b]).map((x, i) => [x, i]));
                keys.push(sizes.length + 1);
                ids.forEach((i, j) => { sizes.push(m.size[i]); late.push((place.get(i) - j) * STEP + WAIT); where.push(base + m.pos[i] - r.a); });
                r.show = now + place.get(r.to) * STEP;
                now += ids.length * STEP;
                base += r.buf.byteLength;
            }
            const tkhd = m.tkhd.slice(), tv = new DataView(tkhd.buffer);
            if (tv.getUint8(8)) { tv.setUint32(28, 1); tv.setUint32(36, 0); tv.setUint32(40, now); } else { tv.setUint32(20, 1); tv.setUint32(28, now); }
            const moov = start => box('moov', box('mvhd', u32(0, 0, 0, 1000, now, 0x10000, 0x1000000, 0, 0, 0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000, 0, 0, 0, 0, 0, 0, 2)),
                box('trak', tkhd, box('edts', box('elst', u32(0, 1, now, WAIT, 0x10000))),
                    box('mdia', box('mdhd', u32(0, 0, 0, 1000, now, 0x55c40000)), box('hdlr', u32(0, 0, 0x76696465, 0, 0, 0), new Uint8Array(1)),
                        box('minf', box('vmhd', u32(1, 0, 0)), box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))),
                            box('stbl', m.stsd, box('stts', u32(0, 1, sizes.length, STEP)), box('ctts', u32(0, sizes.length, ...late.flatMap(c => [1, c]))), box('stss', u32(0, keys.length, ...keys)),
                                box('stsc', u32(0, 1, 1, 1, 1)), box('stsz', u32(0, 0, sizes.length, ...sizes)), box('stco', u32(0, where.length, ...where.map(o => o + start))))))));
            const ftyp = box('ftyp', text('isom'), u32(512), text('isomiso2avc1mp41')), start = ftyp.length + moov(0).length + 8;
            return new Blob([ftyp, moov(start), u32(base + 8), text('mdat'), ...runs.map(r => r.buf)], { type: 'video/mp4' });
        }
        const once = (v, ev, ms) => new Promise(r => {
            const end = ok => { clearTimeout(t); v.removeEventListener(ev, yes); v.removeEventListener('error', no); r(ok); };
            const yes = () => end(true), no = () => end(false), t = setTimeout(no, ms);
            v.addEventListener(ev, yes); v.addEventListener('error', no);
        });
        // Prints of a playable blob's frames: at = [[second to go to, its name in the result], …]
        async function play(blob, at, info) {
            const url = URL.createObjectURL(blob), v = document.createElement('video'), out = [];
            v.muted = true; v.playsInline = true; v.preload = 'auto';
            try {
                const first = once(v, 'loadeddata', 8000);
                v.src = url;
                if (!(await first)) return out;
                if (info) info.d = isFinite(v.duration) ? v.duration : 0;
                for (const [go, name] of typeof at === 'function' ? at() : at) {
                    if (Math.abs(v.currentTime - go) > 0.001) { const there = once(v, 'seeked', 6000); v.currentTime = go; if (!(await there)) break; }
                    const p = print(v);
                    if (p) { p.t = name; out.push(p); }
                }
            } catch (e) {} finally {
                try { v.removeAttribute('src'); v.load(); } catch (e) {}
                URL.revokeObjectURL(url);
            }
            return out;
        }
        const nearest = (m, t) => { let to = 0; for (let i = 0, b = Infinity; i < m.N; i++) { const e = Math.abs(m.t[i] - t); if (e < b) { b = e; to = i; } } return to; };
        const wholeBefore = (m, i) => { let k = m.key[0]; for (const x of m.key) if (x <= i) k = x; else break; return k; };
        const span = (m, from, to) => { let a = Infinity, z = 0; for (let i = from; i <= to; i++) { a = Math.min(a, m.pos[i]); z = Math.max(z, m.pos[i] + m.size[i]); } return [a, z]; };
        const price = (m, t) => { const to = nearest(m, t), [a, z] = span(m, wholeBefore(m, to), to); return z - a; };
        // The frames at these seconds, as prints with their real second (.t). exact: the very frame (loads what it
        // is built from, too); else the nearest whole picture, one small piece of the file each. cap: bytes at most
        async function frames(m, times, { exact = false, cap = 4e6, stop = null } = {}) {
            const runs = [], had = new Set();
            let used = 0;
            for (const t of times) {
                let to = nearest(m, t), from = wholeBefore(m, to);
                if (!exact) { let b = Infinity; for (const k of m.key) { const e = Math.abs(m.t[k] - t); if (e < b) { b = e; from = k; } } to = from; }
                if (had.has(to)) continue;
                had.add(to);
                const [a, z] = span(m, from, to);
                if (used + z - a > cap) continue;
                used += z - a;
                runs.push({ from, to, a, z, t: m.t[to] });
            }
            let next = 0;
            await Promise.all([0, 1, 2].map(async () => { while (next < runs.length && !(stop && stop())) { const r = runs[next++]; try { r.buf = await m.read(r.a, r.z); } catch (e) {} if (r.buf && r.buf.byteLength < r.z - r.a) r.buf = null; } }));
            const ok = runs.filter(r => r.buf);
            return ok.length ? play(tiny(m, ok), ok.map(r => [r.show / 1000 + 0.05, r.t])) : [];
        }
        // Where to look first: the very first frame and 8 spots over the whole length
        const spread = d => [0].concat(Array.from({ length: 8 }, (_, i) => (i + 0.5) / 8 * d));

        // ---- A webm has no such index at hand: its first few MB, played -------
        // (a browser says all of a cut-off file is there and shows its last picture from then on:
        // the time of the last block of pictures in it says how far it really goes)
        function webmUntil(buf) {
            const b = new Uint8Array(buf);
            for (let i = b.length - 24; i >= 0; i--) {
                if (b[i] !== 0x1f || b[i + 1] !== 0x43 || b[i + 2] !== 0xb6 || b[i + 3] !== 0x75) continue;
                for (let k = i + 5; k < i + 13; k++) if (b[k] === 0xe7 && b[k + 1] > 0x80 && b[k + 1] <= 0x88) { let t = 0; for (let j = 0; j < b[k + 1] - 0x80; j++) t = t * 256 + b[k + 2 + j]; return t / 1000; }
            }
            return 0;
        }
        // buf: the start of the file (or all of it: whole) → { d, until, id: '', f, at }, null: can't be played
        async function openWebm(buf, whole) {
            const blob = new Blob([buf], { type: 'video/webm' }), info = {}, off = 0.008; // (just past the start of a frame, not on its edge)
            const until = () => (whole ? info.d : Math.min(info.d, webmUntil(buf)));
            const f = await play(blob, () => [...new Set(spread(info.d).concat([0.5, 1.5, 3, 5, 8, 12, 18, 25]))].filter(t => !t || t < until() - 0.1).sort((a, b) => a - b).map(t => [t + off, t]), info);
            if (!info.d || !f.length) return null;
            return { d: info.d, until: until(), id: '', f, at: ts => play(blob, ts.map(t => [Math.min(t + off, info.d - 0.02), t])) };
        }

        // ---- Two videos ------------------------------------------------------
        // v: { d, id, f: [{ t, h, sd }], m (its index) or at(times) → prints, until: the last second at() can give }
        // Could they be one video? → the shifts (seconds) worth a closer look, the likeliest first;
        // .score: how likely (to look at the best ones only, when there are many)
        function likely(x, y) {
            if (x.id && x.id === y.id) return Object.assign(['id'], { score: 999 });
            const LOOSE = 88, dd = y.d - x.d, shifts = new Map();
            let close = 0, best = 256;
            for (const p of x.f) for (const q of y.f) {
                if (p.sd < 6 || q.sd < 6) continue;
                const h = far(p.h, q.h);
                if (h > LOOSE) continue;
                close++; best = Math.min(best, h);
                const s = Math.round((q.t - p.t) * 4) / 4;
                shifts.set(s, Math.max(shifts.get(s) || 0, 256 - h));
            }
            const sameLength = Math.abs(dd) < Math.max(0.15, x.d * 0.004);
            if (!close || (!sameLength && close < 2 && best > 50)) return [];
            const out = shiftsFor(x, y, shifts);
            out.score = (sameLength ? 60 : 0) + 256 - best + Math.min(8, close) * 8;
            return out;
        }
        function shiftsFor(x, y, shifts) {
            const dd = y.d - x.d, out = [0];
            if (Math.abs(dd) > 0.12) out.push(dd);
            for (const [s] of [...(shifts || [])].sort((a, b) => b[1] - a[1])) if (out.length < 5 && !out.some(z => Math.abs(z - s) < 0.12)) out.push(s);
            return out;
        }
        const middle = a => a.slice().sort((x, y) => x - y)[(a.length - 1) >> 1];
        const shots = (v, times, cap) => (v.m ? frames(v.m, times, { exact: true, cap }) : v.at(times));
        // The same moments of both, the cheapest ones to load → { h, c, f, all, n } (the middle of up to 4), null: can't tell
        async function closer(x, y, shifts, cap = 12e6) {
            if (shifts[0] === 'id') return { h: 0, c: 0, f: 0, all: 0, n: 9 };
            let best = null;
            for (const s of shifts) {
                const a = Math.max(0, -s);
                let b = Math.min(x.d, y.d - s);
                if (b - a < Math.min(x.d, y.d) * 0.5) continue;
                if (x.until) b = Math.min(b, x.until); // (only a part of it is there)
                if (y.until) b = Math.min(b, y.until - s);
                const L = b - a;
                if (L < 0.2) continue;
                // (a whole picture + 0.1 s: cheap, and not right on a cut, where one frame off is another scene)
                const all = [], pick = [];
                for (let i = 0; i < 24; i++) all.push(a + (i + 0.5) / 24 * L);
                if (x.m) x.m.key.forEach(k => all.push(x.m.t[k] + 0.1));
                if (y.m) y.m.key.forEach(k => all.push(y.m.t[k] - s + 0.1));
                const can = all.filter(t => t >= a + 0.02 && t < b - 0.05).map(t => ({ t, z: Math.floor((t - a) / L * 4), n: (x.m ? price(x.m, t) : 0) + (y.m ? price(y.m, t + s) : 0) })).sort((p, q) => p.n - q.n);
                for (const c of can) if (pick.length < 4 && !pick.some(p => p.z === c.z)) pick.push(c);
                const got = [];
                for (const some of [pick.slice(0, 2), pick.slice(2)]) { // two moments first; the others only if those fit
                    const ts = some.map(p => p.t).sort((p, q) => p - q);
                    if (!ts.length) break;
                    const fx = await shots(x, ts, cap / 2), fy = await shots(y, fx.map(f => f.t + s), cap / 2);
                    for (const p of fx) {
                        const q = fy.find(z => Math.abs(z.t - p.t - s) < 0.06);
                        if (q && (p.sd >= 6 || q.sd >= 6)) got.push(Object.assign(fit(p, q), { h: far(p.h, q.h) }));
                    }
                    if (got.length && got.every(e => e.h > 64)) break;
                }
                if (!got.length) continue;
                const z = { n: got.length };
                ['h', 'c', 'f', 'all'].forEach(k => { z[k] = middle(got.map(e => e[k])); });
                if (!best || z.h < best.h) best = z;
                if (best.h < 26 && best.n > 1) break;
            }
            return best;
        }
        function sayVideo(m, line = 2) { return !m ? null : m.h <= 26 && m.c <= line + 1 ? 1 : m.h <= 42 && m.all <= 0.35 ? 0 : -1; }

        return { GATE, CUT_GATE, CUTS: CUTS.length, print, far, farCut, cuts, ham, bits, pack, unpack, packCuts, unpackCuts, fit, compare, sayPicture, openMp4, openWebm, frames, play, spread, likely, shiftsFor, closer, sayVideo };
    })();
