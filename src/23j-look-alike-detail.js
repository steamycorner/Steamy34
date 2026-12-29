    // ======================================================================
    //  (3.28, from the user) Look-alikes: variants aren't the same picture
    //  The fingerprint (23e) is a rough 8 × 8 light / dark pattern, so a futa
    //  version or other clothes - the same drawing, changed in one part - came
    //  out "the same". Two posts that look alike now get a second, finer look:
    //  a 12 × 12 grid of colours. Re-uploads differ nowhere (only compression);
    //  a variant differs clearly in a few spots. Videos: frames taken at the
    //  same moment are compared, most of them decide.
    //  (3.34) Pictures get a better ruler: 24 × 24 spots, brightness and colour
    //  strength evened out first, a small crop or border allowed for, and only
    //  the biggest clump of different spots counts. So a brighter or slightly
    //  cropped copy is "the same", and one small changed part is a variant.
    //  Frames of videos keep the 12 × 12 grid (a better one would mean loading
    //  3 MB of every known video again).
    //  What the finer look measured per pair is kept (steamy34_la_vd2), so the
    //  line between "same" and "variant" can move later: (F21) your own
    //  "Same picture" / "Alternative version" / "Not a look-alike" marks
    //  (steamy34_la_user) win for their pair, and teach where that line is.
    // ======================================================================
    const LA_DET_KEY = 'steamy34_la_pics';     // post → its thumbnail, 32 × 32 (only posts that had a look-alike)
    const LA_VAR_KEY = 'steamy34_la_vd2';      // "a|b" → the measured differences (one per frame pair; pictures: one)
    const LA_USER_KEY = 'steamy34_la_user';    // "a|b" → your mark: 1 the same picture, 0 a variant / not a look-alike
    const VP_DET_KEY = 'steamy34_videodetail'; // video → colour grids of its frames (lined up with its frame times)
    const LA_DET_MAX = 2;                      // the biggest clump of different spots that is still "the same picture"
    const LA_PIC = 32, LA_CELLS = 24;          // the kept picture, and the grid it is compared with
    const LA_SPOT = 60;                        // a spot differs: red, green and blue together, of 765
    const LA_TRIES = [1, 0.97, 0.94, 0.9];     // how much of one picture is compared with the whole other one (crops, borders)
    const laStores = {};
    // (3.34) What the old ruler measured means something else now: not kept. Your answers stay.
    try { ['steamy34_la_detail', 'steamy34_la_vd'].forEach(k => { if (GM_getValue(k, null) !== null) GM_deleteValue(k); }); } catch (e) {}
    function laStore(key) {
        if (!laStores[key]) { let v = {}; try { v = GM_getValue(key, {}) || {}; } catch (e) {} laStores[key] = { v: v && typeof v === 'object' ? v : {}, timer: null }; }
        return laStores[key].v;
    }
    // id: the entry just set - (3.28.3, a cleanup) entries used in this visit are
    // kept when the store is trimmed (number-like keys sort by number, not by age)
    function laStoreSave(key, limit, id) {
        const s = laStores[key];
        if (!s) return;
        if (!s.used) s.used = new Set();
        if (id != null) s.used.add(String(id));
        clearTimeout(s.timer);
        s.timer = setTimeout(() => {
            const ks = Object.keys(s.v);
            if (ks.length > limit) ks.filter(k => !s.used.has(k)).concat(ks.filter(k => s.used.has(k))).slice(0, ks.length - limit).forEach(k => delete s.v[k]);
            try { GM_setValue(key, s.v); } catch (e) {}
        }, 900);
    }
    const laVarLoad = () => laStore(LA_VAR_KEY);
    const laUserLoad = () => laStore(LA_USER_KEY);
    // The line: how big a clump may be for "the same picture" - 2, or what your marks say
    let laDetMaxCache = null;
    function laDetMax() {
        if (laDetMaxCache != null) return laDetMaxCache;
        const u = laUserLoad(), m = laVarLoad(), samples = [];
        for (const k in u) {
            const d = m[k];
            if (!Array.isArray(d) || !d.length) continue;
            const s = d.slice().sort((a, b) => a - b);
            samples.push({ d: s[Math.floor((s.length - 1) / 2)], same: u[k] === 1 });
        }
        let best = LA_DET_MAX, err = Infinity;
        for (let t = 0; t <= 8; t++) {
            const e = samples.reduce((n, x) => n + ((x.d <= t) !== x.same ? 1 : 0), 0);
            if (e < err || (e === err && Math.abs(t - LA_DET_MAX) < Math.abs(best - LA_DET_MAX))) { err = e; best = t; }
        }
        return (laDetMaxCache = best);
    }
    // 1 same, 0 variant, undefined not measured yet
    function laVarOf(key) {
        const u = laUserLoad();
        if (key in u) return u[key];
        const d = laVarLoad()[key];
        if (!Array.isArray(d)) return undefined;
        if (!d.length) return 1;
        const t = laDetMax(), same = d.filter(x => x <= t).length;
        return d.length - same > same ? 0 : 1;
    }
    // (3.37) The posts you said are the same picture as this one
    let laOwnMap = null;
    const LA_NONE = new Set();
    function laOwnSame(id) {
        if (!laOwnMap) {
            laOwnMap = new Map();
            const u = laUserLoad(), add = (a, b) => { if (!laOwnMap.has(a)) laOwnMap.set(a, new Set()); laOwnMap.get(a).add(b); };
            for (const k in u) if (u[k] === 1) { const [a, b] = k.split('|'); if (a && b) { add(a, b); add(b, a); } }
        }
        return laOwnMap.get(String(id)) || LA_NONE;
    }
    // (3.37, a Discord wish) "★ Better": the one of two versions you'd rather have
    // (the one with sound, the bigger one …). Kept as: the other post → the better one
    const LA_BETTER_KEY = 'steamy34_la_better';
    let laBetter = null, laWorse = null;
    function laBetterLoad(fresh) {
        if (!laBetter || fresh) { try { const v = GM_getValue(LA_BETTER_KEY, {}); laBetter = v && typeof v === 'object' ? v : {}; } catch (e) { laBetter = laBetter || {}; } laWorse = null; }
        return laBetter;
    }
    // The best one you named for this post ('' = none better): A → B → C gives C
    function laBetterOf(id) {
        const m = laBetterLoad(), seen = new Set([String(id)]);
        let at = String(id);
        while (m[at] && !seen.has(String(m[at]))) { at = String(m[at]); seen.add(at); }
        return at === String(id) ? '' : at;
    }
    // The posts this one is directly better than
    function laWorseOf(id) {
        const m = laBetterLoad();
        if (!laWorse) { laWorse = new Map(); for (const k in m) { const b = String(m[k]); if (!laWorse.has(b)) laWorse.set(b, []); laWorse.get(b).push(k); } }
        return laWorse.get(String(id)) || [];
    }
    function laIsBetter(id, others) { const m = laBetterLoad(); return others.length > 0 && others.every(o => String(m[o]) === String(id)); }
    // id is better than the others; the same click again takes it back. true: it is now
    function laSetBetter(id, others) {
        id = String(id); others = others.map(String).filter(o => o !== id);
        const m = laBetterLoad(true), on = !laIsBetter(id, others);
        if (on) {
            others.forEach(o => { m[o] = id; });
            // (it can't have one of them above itself)
            const seen = new Set([id]);
            for (let at = id; m[at]; at = String(m[at])) { if (others.includes(String(m[at])) || seen.has(String(m[at]))) { delete m[at]; break; } seen.add(String(m[at])); }
        } else others.forEach(o => { delete m[o]; });
        laWorse = null;
        try { GM_setValue(LA_BETTER_KEY, m); } catch (e) {}
        if (typeof laRepaintSoon === 'function') laRepaintSoon();
        return on;
    }
    // "Not a look-alike": neither is the better one any more
    function laClearBetter(a, b) {
        const m = laBetterLoad(true); a = String(a); b = String(b);
        if (String(m[a]) !== b && String(m[b]) !== a) return;
        if (String(m[a]) === b) delete m[a]; else delete m[b];
        laWorse = null;
        try { GM_setValue(LA_BETTER_KEY, m); } catch (e) {}
    }
    // What belongs to a post through ★ alone (another version, so not a match)
    function laStarred(id, matches) {
        const up = laBetterLoad()[id], has = new Set(matches.map(x => String(x.id)));
        return Array.from(new Set((up ? [String(up)] : []).concat(laWorseOf(id)))).filter(k => k !== String(id) && !has.has(k));
    }
    // Your mark for a pair (F21)
    function laMarkPair(a, b, same) {
        a = String(a); b = String(b);
        const key = laPairKey(a, b);
        // (3.28.3) Your answers are saved at once, on a fresh copy: another tab's
        // answers stay, and leaving the page right away loses nothing
        const u = laUserLoad();
        try { const fresh = GM_getValue(LA_USER_KEY, {}); if (fresh && typeof fresh === 'object') Object.keys(fresh).forEach(k => { if (!(k in u)) u[k] = fresh[k]; }); } catch (e) {}
        u[key] = same ? 1 : 0;
        const ks = Object.keys(u);
        if (ks.length > 20000) ks.slice(0, ks.length - 20000).forEach(k => delete u[k]);
        try { GM_setValue(LA_USER_KEY, u); } catch (e) {}
        laDetMaxCache = null;
        laOwnMap = null;
        if (same) { try { const n = laNotFresh(); if (n[key]) { delete n[key]; GM_setValue(LA_NOT_KEY, n); } } catch (e) {} }
        // measure it too (if it isn't yet), so the mark can teach the line
        if (!Array.isArray(laVarLoad()[key])) laMeasure(a, b).catch(() => {});
        if (typeof laRepaintSoon === 'function') laRepaintSoon();
    }
    const vpDetLoad = () => laStore(VP_DET_KEY);
    function vpDetSet(id, grids) { vpDetLoad()[id] = grids; laStoreSave(VP_DET_KEY, 1500, id); }

    // A picture (blob) → 32 × 32 dots, one character each (5 bits of red, green and blue)
    async function laPicBlob(src) {
        let bmp;
        try { bmp = await createImageBitmap(src); } catch (e) { return null; }
        const S = LA_PIC, F = 3, c = document.createElement('canvas'); // (drawn 3 times as big, then averaged: the same in every browser)
        c.width = c.height = S * F;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.imageSmoothingEnabled = true;
        try { g.imageSmoothingQuality = 'high'; } catch (e) {}
        g.drawImage(bmp, 0, 0, S * F, S * F);
        try { bmp.close(); } catch (e) {}
        let d;
        try { d = g.getImageData(0, 0, S * F, S * F).data; } catch (e) { return null; }
        let out = '';
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
            let v = 0;
            for (let q = 0; q < 3; q++) {
                let sum = 0;
                for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) sum += d[((y * F + j) * S * F + x * F + i) * 4 + q];
                v = v * 32 + Math.round(sum / (F * F) / 255 * 31);
            }
            out += String.fromCharCode(0x4E00 + v);
        }
        return out;
    }
    // … and back, ready to compare: { s: the sums, g: its grids }
    function laPicOpen(str) {
        const px = new Float32Array(LA_PIC * LA_PIC * 3);
        for (let i = 0; i < LA_PIC * LA_PIC; i++) {
            const v = str.charCodeAt(i) - 0x4E00;
            px[i * 3] = (v >> 10) * 255 / 31; px[i * 3 + 1] = ((v >> 5) & 31) * 255 / 31; px[i * 3 + 2] = (v & 31) * 255 / 31;
        }
        return { s: laSums(px), g: [] };
    }
    // The same picture as a video frame's grid (12 × 12), to compare it with one
    function laPicOld(p) {
        const g = laGrid(p.s, 1, 12);
        let out = '';
        for (let k = 0; k < g.length; k++) out += Math.min(15, Math.round(g[k] / 16)).toString(16);
        return out;
    }
    // A small picture (S x S, r g b bytes) with running sums: the average colour of any
    // rectangle of it is then a handful of additions (also with borders in the middle of a dot)
    function laSums(px) {
        const S = LA_PIC, W = S + 1, t = new Float64Array(W * W * 3);
        for (let y = 0; y < S; y++) for (let q = 0; q < 3; q++) {
            let row = 0;
            for (let x = 0; x < S; x++) { row += px[(y * S + x) * 3 + q]; t[((y + 1) * W + x + 1) * 3 + q] = t[(y * W + x + 1) * 3 + q] + row; }
        }
        return t;
    }
    // G x G average colours of the picture's middle (z = 1: all of it, 0.9: without the outer 5% on each side)
    function laGrid(sums, z, G) {
        const S = LA_PIC, W = S + 1, side = S * z, step = side / G, o = (S - side) / 2;
        const out = new Float32Array(G * G * 3), rows = new Float64Array((G + 1) * (G + 1) * 3);
        for (let j = 0; j <= G; j++) {
            const y = Math.min(S, o + j * step), y0 = Math.min(S - 1, Math.floor(y)), fy = y - y0;
            for (let i = 0; i <= G; i++) {
                const x = Math.min(S, o + i * step), x0 = Math.min(S - 1, Math.floor(x)), fx = x - x0;
                const a = (y0 * W + x0) * 3, b = a + 3, c = a + W * 3, d = c + 3, r = (j * (G + 1) + i) * 3;
                for (let q = 0; q < 3; q++) rows[r + q] = (sums[a + q] * (1 - fx) + sums[b + q] * fx) * (1 - fy) + (sums[c + q] * (1 - fx) + sums[d + q] * fx) * fy;
            }
        }
        const area = step * step, L = (G + 1) * 3;
        for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) for (let q = 0; q < 3; q++) {
            const r = (j * (G + 1) + i) * 3 + q;
            out[(j * G + i) * 3 + q] = (rows[r + L + 3] - rows[r + L] - rows[r + 3] + rows[r]) / area;
        }
        return out;
    }
    // Two grids: brightness and colour strength evened out first (spots that differ a lot
    // hardly count for that), then the biggest clump of clearly different spots
    function laClump(a, b) {
        const G = LA_CELLS, n = G * G, off = new Float32Array(n), w = new Float32Array(n);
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
        const todo = [];
        let best = 0;
        for (let i = 0; i < n; i++) {
            if (off[i] <= LA_SPOT) continue;
            let size = 0;
            todo.push(i); off[i] = 0;
            while (todo.length) {
                const c = todo.pop(), x = c % G;
                size++;
                for (const m of [x ? c - 1 : -1, x < G - 1 ? c + 1 : -1, c - G, c + G]) if (m >= 0 && m < n && off[m] > LA_SPOT) { off[m] = 0; todo.push(m); }
            }
            best = Math.max(best, size);
        }
        return best;
    }
    // How different two pictures are: as they are, then one of them a little cropped (a border, a crop)
    function laPicDiff(a, b) {
        const grid = (p, i) => p.g[i] || (p.g[i] = laGrid(p.s, LA_TRIES[i], LA_CELLS));
        let best = laClump(grid(a, 0), grid(b, 0));
        for (let i = 1; i < LA_TRIES.length && best > 0; i++) best = Math.min(best, laClump(grid(a, i), grid(b, 0)), laClump(grid(a, 0), grid(b, i)));
        return best;
    }

    // A video's current frame → 12 × 12 cells, R G B as one hex digit each
    async function laDetailBlob(src) {
        let bmp;
        try { bmp = await createImageBitmap(src); } catch (e) { return null; }
        const c = document.createElement('canvas');
        c.width = 48; c.height = 48;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.imageSmoothingEnabled = true;
        try { g.imageSmoothingQuality = 'high'; } catch (e) {}
        g.drawImage(bmp, 0, 0, 48, 48);
        try { bmp.close(); } catch (e) {}
        let d;
        try { d = g.getImageData(0, 0, 48, 48).data; } catch (e) { return null; }
        const sum = new Float64Array(144 * 3);
        for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
            const i = (y * 48 + x) * 4, cell = ((y >> 2) * 12 + (x >> 2)) * 3;
            sum[cell] += d[i]; sum[cell + 1] += d[i + 1]; sum[cell + 2] += d[i + 2];
        }
        let out = '';
        for (let k = 0; k < sum.length; k++) out += Math.min(15, Math.round(sum[k] / 16 / 16)).toString(16);
        return out;
    }
    // Video frames: how many cells clearly differ (all three colours together, in 16 steps each)
    function laDetDiff(a, b) {
        if (!a || !b || a.length !== b.length) return 999;
        let n = 0;
        for (let i = 0; i < a.length; i += 3) {
            const s = Math.abs(parseInt(a[i], 16) - parseInt(b[i], 16)) + Math.abs(parseInt(a[i + 1], 16) - parseInt(b[i + 1], 16)) + Math.abs(parseInt(a[i + 2], 16) - parseInt(b[i + 2], 16));
            if (s >= 4) n++;
        }
        return n <= 1 ? n : n <= 3 ? 2 : n; // (3.34: up to 3 is "the same" here - said in the pictures' numbers)
    }

    // The small picture of a post's thumbnail (loaded again only for posts that had a look-alike)
    const laDetWait = new Map();
    function laPicDetail(id, hint) {
        const d = laStore(LA_DET_KEY);
        if (d[id]) return Promise.resolve(d[id]);
        if (laDetWait.has(id)) return laDetWait.get(id);
        const p = (async () => {
            const url = laThumbUrl(hint || laThumbsLoad()[id] || '');
            if (!url) return null;
            const blob = await laFetch(url, 15000);
            const g = blob && await laPicBlob(blob);
            if (g) { d[id] = g; laStoreSave(LA_DET_KEY, 1200, id); }
            return g || null;
        })().catch(() => null).finally(() => laDetWait.delete(id));
        laDetWait.set(id, p);
        return p;
    }
    // Everything to compare of a post: its thumbnail, and a video's frames (with their moment)
    async function laEntries(id, hint) {
        const out = [], rec = typeof vpLoad === 'function' ? vpLoad()[id] : null, grids = vpDetLoad()[id];
        if (rec && rec.ft && grids) rec.ft.forEach((t, i) => { if (grids[i]) out.push({ t, g: grids[i], h: laParse(rec.f[i]) }); });
        const p = await laPicDetail(id, hint);
        if (p) { const pic = laPicOpen(p); out.push({ t: 'p', p: pic, g: rec && rec.ft && grids ? laPicOld(pic) : '', h: laParse(laLoad()[id]) }); }
        return out;
    }

    // Same picture (1), a variant (0), or can't tell (null - then the rough match stands)
    async function laVerdict(a, b, hints) {
        a = String(a); b = String(b);
        const key = laPairKey(a, b);
        if (Array.isArray(laVarLoad()[key]) || key in laUserLoad()) return laVarOf(key);
        return await laMeasure(a, b, hints) ? laVarOf(key) : null;
    }
    // Measures a pair and keeps it (also one you marked: it teaches the line). false: couldn't
    async function laMeasure(a, b, hints) {
        const key = laPairKey(a, b), m = laVarLoad();
        const [ea, eb] = await Promise.all([laEntries(a, hints && hints[a]), laEntries(b, hints && hints[b])]);
        if (!ea.length || !eb.length) return false;
        const diffs = [];
        const fa = ea.filter(e => e.t !== 'p'), fb = eb.filter(e => e.t !== 'p');
        // two videos: the frames of the same moment (only those that show the same scene)
        fa.forEach(x => {
            const y = fb.find(z => z.t === x.t);
            if (!y || !x.h || !y.h || laSame(x.h, y.h, LA_GROUP) < 0) return;
            diffs.push(laDetDiff(x.g, y.g));
        });
        if (!diffs.length) {
            // pictures, or a picture and a video: the closest pair decides
            let best = Infinity;
            ea.forEach(x => eb.forEach(y => { if (x.h && y.h && laSame(x.h, y.h, LA_GROUP) < 0) return; best = Math.min(best, x.p && y.p ? laPicDiff(x.p, y.p) : laDetDiff(x.g || laPicOld(x.p), y.g || laPicOld(y.p))); }));
            if (best === Infinity) return false;
            diffs.push(best);
        }
        m[key] = diffs;
        laStoreSave(LA_VAR_KEY, 20000, key);
        if (key in laUserLoad()) laDetMaxCache = null;
        return true;
    }

    // Pairs the marks are waiting on: checked in the background, two at a time
    const laVarTried = new Set(), laVarQueue = [], laVarQueued = new Set();
    let laVarWorkers = 0;
    function laPairKnown(a, b) {
        const key = laPairKey(String(a), String(b)), v = laVarOf(key);
        // (3.34: one you marked before the new ruler is measured once too, it teaches the line)
        if (v !== undefined && (Array.isArray(laVarLoad()[key]) || laVarTried.has(key))) return v === 1;
        if (laVarTried.has(key)) return true; // couldn't tell: the rough match stands
        if (!laVarQueued.has(key)) { laVarQueued.add(key); laVarQueue.push([String(a), String(b)]); while (laVarWorkers < 2 && laVarQueue.length) laVarWork(); }
        return v === undefined ? null : v === 1;
    }
    async function laVarWork() {
        laVarWorkers++;
        try {
            while (laVarQueue.length) {
                while (typeof cloudflarePaused === 'function' && cloudflarePaused()) await new Promise(r => setTimeout(r, 2000));
                const [a, b] = laVarQueue.shift();
                let ok = false;
                try { ok = await laMeasure(a, b); } catch (e) {}
                if (!ok) laVarTried.add(laPairKey(a, b));
                if (typeof laRepaintSoon === 'function') laRepaintSoon();
                await new Promise(r => setTimeout(r, 40));
            }
        } finally { laVarWorkers--; }
    }
    // Wait for the answers of these pairs (Following counts, the download question, collections)
    async function laVerdictsFor(pairs, hints, stop) {
        for (const [a, b] of pairs) {
            if (stop && stop()) return;
            const key = laPairKey(String(a), String(b));
            if (laVarOf(key) !== undefined || laVarTried.has(key)) continue;
            let v = null;
            try { v = await laVerdict(a, b, hints); } catch (e) {}
            if (v == null) laVarTried.add(key);
        }
    }
