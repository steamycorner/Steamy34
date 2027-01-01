    // ======================================================================
    //  (3.28, from the user) Look-alikes: the closer look at a pair
    //  The fingerprints (23e, 23i) only say which posts might belong together.
    //  (3.39) The finder (23m) then lays one picture on the other, or the same
    //  moments of two videos, and measures what still differs: nothing - the
    //  same picture (1); a part of it - another version (0): other clothes, a
    //  futa version, a text; else something different (-1).
    //  What it measured per pair is kept (steamy34_la_vd3), so the line between
    //  "same" and "version" can move later: (F21) your own "Same picture" /
    //  "Alternative version" / "Not a look-alike" marks (steamy34_la_user) win
    //  for their pair, and teach where that line is.
    // ======================================================================
    const LA_VAR_KEY = 'steamy34_la_vd3';      // "a|b" → [clump, clump on the finer grid, share of different spots, bits apart, kind]
    //   kind: 0 two pictures, 1 two videos, 2 one of each (never more than a version), 3 two videos, only by their thumbnails
    const LA_USER_KEY = 'steamy34_la_user';    // "a|b" → your mark: 1 the same picture, 0 a variant / not a look-alike
    const LA_DET_MAX = 2;                      // the biggest clump of different spots that is still "the same picture"
    const LA_LOOK_MAX = isPhoneLayout() ? 80e6 : 400e6; // (bytes of video for closer looks, per page)
    const laStores = {};
    // (3.39) What the older rulers measured means something else now: not kept. Your answers stay.
    try { ['steamy34_la_detail', 'steamy34_la_vd', 'steamy34_la_vd2', 'steamy34_la_pics', 'steamy34_videodetail'].forEach(k => { if (GM_getValue(k, null) !== null) GM_deleteValue(k); }); } catch (e) {}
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
            if (!Array.isArray(d)) continue;
            samples.push({ d: d[4] === 1 ? d[0] - 1 : Math.max(d[0], Math.ceil(d[1] / 8)), same: u[k] === 1 }); // (see sayPicture / sayVideo in 23m)
        }
        let best = LA_DET_MAX, err = Infinity;
        for (let t = 0; t <= 8; t++) {
            const e = samples.reduce((n, x) => n + ((x.d <= t) !== x.same ? 1 : 0), 0);
            if (e < err || (e === err && Math.abs(t - LA_DET_MAX) < Math.abs(best - LA_DET_MAX))) { err = e; best = t; }
        }
        return (laDetMaxCache = best);
    }
    // 1 same, 0 version, -1 something else, undefined not measured yet
    function laVarOf(key) {
        const u = laUserLoad(), not = laNotLoad()[key];
        if (key in u) return u[key] === 1 ? 1 : not ? -1 : 0;
        if (not) return -1;
        const d = laVarLoad()[key];
        if (!Array.isArray(d)) return undefined;
        const m = { c: d[0], f: d[1], all: d[2], h: d[3] }, line = laDetMax();
        const v = d[4] === 1 ? laFinder.sayVideo(m, line) : laFinder.sayPicture(m, line);
        return d[4] === 2 ? Math.min(0, v) : v;
    }
    // … and when a pair couldn't be measured (a picture didn't load): nearly equal fingerprints count
    function laSays(a, b, d) {
        a = String(a); b = String(b);
        const v = laVarOf(laPairKey(a, b));
        return v !== undefined ? v : d > LA_ROUGH ? -1 : laIsVideo(a) !== laIsVideo(b) ? 0 : 1;
    }
    // (3.37) The posts you said are the same picture as this one ((3.39) say = 0: another version of it)
    let laOwnMap = null;
    const LA_NONE = new Set();
    function laOwnSame(id, say = 1) {
        if (!laOwnMap) {
            laOwnMap = new Map();
            const u = laUserLoad(), not = laNotLoad(), add = (a, b) => { if (!laOwnMap.has(a)) laOwnMap.set(a, new Set()); laOwnMap.get(a).add(b); };
            for (const k in u) { if (not[k] && u[k] !== 1) continue; const s = u[k] === 1 ? '1:' : '0:', [a, b] = k.split('|'); if (a && b) { add(s + a, b); add(s + b, a); } }
        }
        return laOwnMap.get(say + ':' + id) || LA_NONE;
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

    // ---- Measuring ----
    const laKind = (a, b) => { const x = laIsVideo(a), y = laIsVideo(b); return x && y ? 1 : x !== y ? 2 : 0; };
    // Two videos: null = their files can't be compared (now)
    async function laMeasureVideos(a, b) {
        const ra = laVidLoad()[a], rb = laVidLoad()[b];
        if (ra && rb && ra.i && ra.i === rb.i) return { c: 0, f: 0, all: 0, h: 0 }; // (the same video track: one may have no sound)
        if (vpSaveData() || vpTraffic > LA_LOOK_MAX || Date.now() < vpRest) return null;
        const x = await laVidAgain(a), y = x && await laVidAgain(b);
        if (!y) return null;
        const shifts = laFinder.likely(x, y);
        return laFinder.closer(x, y, shifts.length ? shifts : laFinder.shiftsFor(x, y));
    }
    // A picture that may be a still from a video: the video's frame that is nearest to it
    async function laMeasureStill(id, p) {
        const rec = laVidLoad()[id];
        if (!rec || vpSaveData() || vpTraffic > LA_LOOK_MAX) return null;
        const near = laVidOpen(rec).f.map(f => ({ t: f.t, d: Math.min(laFinder.far(f.h, p.h), laFinder.farCut(p, f.h)) })).sort((x, y) => x.d - y.d)[0];
        if (!near || near.d > 88) return null;
        const v = await laVidAgain(id), got = v && (v.m ? await laFinder.frames(v.m, [near.t]) : await v.at([near.t]));
        return got && got[0] ? laFinder.compare(got[0], p) : null;
    }
    // Measures a pair and keeps it (also one you marked: it teaches the line). false: couldn't
    async function laMeasure(a, b, hints) {
        a = String(a); b = String(b);
        let kind = laKind(a, b), m = kind === 1 ? await laMeasureVideos(a, b) : null;
        if (!m) {
            const [p, q] = await Promise.all([laPicOf(a, hints && hints[a]), laPicOf(b, hints && hints[b])]);
            if (!p || !q) return false;
            m = laFinder.compare(p, q);
            if (kind === 2 && laFinder.sayPicture(m) === -1) m = await laMeasureStill(...(laIsVideo(a) ? [a, q] : [b, p])) || m;
            if (kind === 1) { const x = videoLengthOf(a), y = videoLengthOf(b); kind = x && y && Math.abs(x - y) > Math.max(0.3, x * 0.02) ? 2 : 3; }
        }
        const key = laPairKey(a, b);
        laVarLoad()[key] = [m.c, m.f, Math.round(m.all * 1000) / 1000, m.h, kind];
        laStoreSave(LA_VAR_KEY, 20000, key);
        if (key in laUserLoad()) laDetMaxCache = null;
        return true;
    }
    // 1, 0, -1, or null: can't tell
    async function laVerdict(a, b, hints) {
        const v = laVarOf(laPairKey(String(a), String(b)));
        if (v !== undefined) return v;
        return await laMeasure(a, b, hints) ? laVarOf(laPairKey(String(a), String(b))) : null;
    }

    // Pairs the marks are waiting on: measured in the background - pictures two at a time, videos one
    const laVarTried = new Set(), laVarQueued = new Set(), laVarQueue = [], laVidQueue = [], laVarBusy = { pics: 0, vids: 0 };
    // Measured as what the two are known to be now? (a video's thumbnail can come long before the video)
    function laMeasured(a, b) {
        const d = laVarLoad()[laPairKey(a, b)];
        if (!Array.isArray(d)) return false;
        const kind = laKind(a, b);
        return kind !== 1 ? d[4] === kind : d[4] === 1 || (d[4] !== 0 && !(laVidLoad()[a] && laVidLoad()[b]));
    }
    // d: how many bits apart. null: not known yet (it's on its way)
    function laPairKnown(a, b, d) {
        a = String(a); b = String(b);
        const key = laPairKey(a, b);
        if (laMeasured(a, b) || laVarTried.has(key)) return laSays(a, b, d);
        if (!laVarQueued.has(key)) {
            laVarQueued.add(key);
            const vids = laKind(a, b) === 1;
            (vids ? laVidQueue : laVarQueue).push([a, b]);
            if (vids) { if (!laVarBusy.vids) laVarWork(laVidQueue, 'vids'); } else if (laVarBusy.pics < 2) laVarWork(laVarQueue, 'pics');
        }
        const v = laVarOf(key);
        return v === undefined ? null : v;
    }
    async function laVarWork(queue, kind) {
        laVarBusy[kind]++;
        try {
            while (queue.length) {
                while (typeof cloudflarePaused === 'function' && cloudflarePaused()) await new Promise(r => setTimeout(r, 2000));
                const [a, b] = queue.shift(), key = laPairKey(a, b);
                try { await laMeasure(a, b); } catch (e) {}
                laVarTried.add(key); // (once per page)
                laRepaintSoon();
                await new Promise(r => setTimeout(r, 40));
            }
        } finally { laVarBusy[kind]--; }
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
            await pause(0);
        }
    }
