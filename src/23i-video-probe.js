    // ======================================================================
    //  (3.28, Discord: a wish and a bug) Videos: their length on thumbnails,
    //  and look-alikes that work for videos too
    //  - rule34's thumbnail of a video is one frame it picked, so two uploads
    //    of the same video (or a still from it) rarely share it - look-alikes
    //    never found videos.
    //  - steamy34 reads small parts of the video file itself, never all of it:
    //    its index (the length, and where each frame is). (3.39) With "Find
    //    look-alikes" on also 9 single frames from all over its length, for the
    //    finder in 23m: about 0.4 MB per video (it was 3 MB from the start only).
    //  - Only videos that are on screen, one at a time, once per video (kept
    //    on this device). Setting videoLength: 'always' | 'hover' | 'off'.
    // ======================================================================
    const VP_KEY = 'steamy34_videoinfo';   // { id: { d: seconds, t: when, x: how often it couldn't be read, nd: no length in it } }
    const VP_LIMIT = 20000;
    const VP_HEAD = 384 * 1024;            // enough for the header (length) of most videos
    const VP_WEBM = 3 * 1024 * 1024;       // a webm has no index at hand: its first few seconds
    let vpData = null, vpSaveTimer = null;
    function vpLoad() {
        if (!vpData) { try { const v = GM_getValue(VP_KEY, {}); vpData = v && typeof v === 'object' ? v : {}; } catch (e) { vpData = {}; } for (const k in vpData) if (vpData[k] && vpData[k].f) { delete vpData[k].f; delete vpData[k].ft; } } // ((3.39) the frames from before)
        return vpData;
    }
    function vpSave() {
        clearTimeout(vpSaveTimer);
        vpSaveTimer = setTimeout(() => {
            const d = vpLoad(), ks = Object.keys(d);
            if (ks.length > VP_LIMIT) ks.sort((a, b) => (d[a].t || 0) - (d[b].t || 0)).slice(0, ks.length - VP_LIMIT).forEach(k => delete d[k]);
            try { GM_setValue(VP_KEY, d); } catch (e) {}
        }, 800);
    }
    function videoLengthOf(id) { const v = vpLoad()[String(id)]; return v && v.d > 0 ? v.d : 0; }
    function videoLengthText(s) {
        if (!s) return '';
        s = Math.max(1, Math.round(s));
        const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
        return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0');
    }

    // The length in an mp4's header ("mvhd": time scale and duration) - 0 if not in this part
    function mp4Duration(buf) {
        const v = new DataView(buf), n = buf.byteLength;
        for (let i = 4; i + 32 <= n; i++) {
            if (v.getUint8(i) !== 0x6d || v.getUint8(i + 1) !== 0x76 || v.getUint8(i + 2) !== 0x68 || v.getUint8(i + 3) !== 0x64) continue; // "mvhd"
            const s = i + 4, ver = v.getUint8(s);
            let scale, dur;
            if (ver === 1) { if (s + 32 > n) return 0; scale = v.getUint32(s + 20); dur = v.getUint32(s + 24) * 4294967296 + v.getUint32(s + 28); }
            else if (ver === 0) { scale = v.getUint32(s + 12); dur = v.getUint32(s + 16); }
            else continue;
            const sec = scale ? dur / scale : 0;
            if (sec > 0 && sec < 86400) return sec;
        }
        return 0;
    }
    const vpKind = buf => {
        const b = new Uint8Array(buf, 0, Math.min(12, buf.byteLength));
        if (b.length >= 8 && String.fromCharCode(b[4], b[5], b[6], b[7]) === 'ftyp') return 'video/mp4';
        if (b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'video/webm';
        return '';
    };

    // A part of a file: range = 'bytes=0-N' (the start) or 'bytes=-N' (the end).
    // Gives up when the server sends far more than asked (it ignored the range).
    let vpTraffic = 0; // (bytes of video read on this page)
    let vpRest = 0, vpRests = 0; // ((3.39) the server said "too many": no video is read until then)
    function vpGet(url, range, most) {
        return new Promise(resolve => {
            let req = null, done = false;
            const end = r => { if (!done) { done = true; resolve(r); } };
            try {
                req = GM_xmlhttpRequest({
                    method: 'GET', url, responseType: 'arraybuffer', timeout: 25000,
                    headers: { Referer: location.origin + '/', Range: range },
                    onprogress: e => { if (e && e.loaded > most * 1.5) { try { req && req.abort && req.abort(); } catch (x) {} end(null); } },
                    onload: async r => {
                        try {
                            if (r.status === 429 || r.status === 503) { if (Date.now() > vpRest) vpRest = Date.now() + 60000 * Math.min(10, ++vpRests); return end(null); }
                            if (!(r.status === 206 || r.status === 200) || !r.response) return end(null);
                            let buf = r.response;
                            if (buf instanceof Blob) buf = await buf.arrayBuffer();
                            if (!(buf instanceof ArrayBuffer) || buf.byteLength < 16) return end(null);
                            vpTraffic += buf.byteLength;
                            const m = /content-range:\s*bytes\s+\d+-\d+\/(\d+)/i.exec(r.responseHeaders || '');
                            end({ buf, total: m ? +m[1] : r.status === 200 ? buf.byteLength : 0, whole: r.status === 200 });
                        } catch (e) { end(null); }
                    },
                    onerror: () => end(null), ontimeout: () => end(null), onabort: () => end(null)
                });
            } catch (e) { end(null); }
        });
    }

    // (3.28.3, a cleanup) "Data saver" on (phones, metered connections): only the
    // small start of each video for its length - no frames
    const vpSaveData = () => { try { return !!(navigator.connection && navigator.connection.saveData); } catch (e) { return false; } };
    // ---- (3.39) What the look-alikes know of each video ----
    // { id: { d: seconds, i: names the video track, u: '/images/…/….mp4', f: [[second, fingerprints], …], t: when, e: 1 = couldn't be read } }
    const LA_VID_KEY = 'steamy34_la_vids', LA_VID_LIMIT = 8000;
    let laVids = null, laVidTimer = null;
    const laVidSeen = new Set(); // (posts on this page that are videos)
    function laVidLoad() {
        if (!laVids) { try { const v = GM_getValue(LA_VID_KEY, {}); laVids = v && typeof v === 'object' ? v : {}; } catch (e) { laVids = {}; } }
        return laVids;
    }
    function laVidPut(id, rec) {
        laVidLoad()[id] = rec;
        laIdx.vfresh.push(String(id));
        if (laVidTimer) return;
        laVidTimer = setTimeout(() => {
            laVidTimer = null;
            const d = laVidLoad();
            try { const now = GM_getValue(LA_VID_KEY, {}); if (now && typeof now === 'object') Object.keys(now).forEach(k => { if (!d[k]) { d[k] = now[k]; laIdx.vfresh.push(k); } }); } catch (e) {} // (another tab's)
            const ks = Object.keys(d);
            if (ks.length > LA_VID_LIMIT) ks.sort((a, b) => (d[a].t || 0) - (d[b].t || 0)).slice(0, ks.length - LA_VID_LIMIT).forEach(k => delete d[k]);
            try { GM_setValue(LA_VID_KEY, d); } catch (e) {}
        }, 1500);
    }
    const laIsVideo = id => laVidSeen.has(id) || !!laVidLoad()[id] || !!vpLoad()[id];
    const laVidOpened = new WeakMap();
    function laVidOpen(rec) { // … as the finder wants it
        let v = laVidOpened.get(rec);
        if (!v) laVidOpened.set(rec, v = { d: rec.d || 0, id: rec.i || '', f: (rec.f || []).map(([t, h]) => ({ t, h: laFinder.unpack(h) })) });
        return v;
    }
    // Bytes from … to of a file (head: the start of it, already here)
    const vpPart = (url, head) => async (from, to) => {
        if (head && to <= head.byteLength) return head.slice(from, to);
        const r = await vpGet(url, 'bytes=' + from + '-' + (to - 1), to - from);
        return r && (r.whole ? r.buf.slice(from, to) : r.buf);
    };
    // The videos opened last stay open for the closer look
    const laVidLive = new Map();
    function laVidKeep(id, v) { laVidLive.delete(id); laVidLive.set(id, v); if (laVidLive.size > 6) laVidLive.delete(laVidLive.keys().next().value); }
    // got: the start of the file → opened for the finder (its index, or a webm's first seconds), null: can't be read
    async function laVidStart(url, got) {
        if (vpKind(got.buf) === 'video/mp4') {
            const m = await laFinder.openMp4(vpPart(url, got.buf), got.total || Infinity);
            return m && { d: m.d, id: m.id, m };
        }
        const r = got.whole ? got : await vpGet(url, 'bytes=0-' + (VP_WEBM - 1), VP_WEBM);
        return r && laFinder.openWebm(r.buf, r.whole || (r.total > 0 && r.buf.byteLength >= r.total));
    }
    async function laVidRead(id, url, got) {
        let v = null;
        try { v = await laVidStart(url, got); if (v && v.m) v.f = await laFinder.frames(v.m, laFinder.spread(v.d)); } catch (e) { v = null; }
        if (Date.now() < vpRest) return null; // (stopped half way: another time)
        if (!v) { laVidPut(id, { e: 1, f: [], t: Date.now() }); return null; }
        laVidPut(id, { d: Math.round(v.d * 1000) / 1000, i: v.id, u: new URL(url).pathname, t: Date.now(),
            f: v.f.filter(p => p.sd >= 6).map(p => [Math.round(p.t * 1000) / 1000, laFinder.pack(p.h)]) }); // (one colour all over says nothing)
        v.f = laVidOpen(laVidLoad()[id]).f;
        laVidKeep(id, v);
        return v;
    }
    // A known video opened again, for the closer look at a pair (23j); null: not possible now
    async function laVidAgain(id) {
        if (laVidLive.has(id)) { const v = laVidLive.get(id); laVidKeep(id, v); return v; }
        let rec = laVidLoad()[id];
        if (!rec && vpWanted(id)) {
            const m = /\/thumbnails\/+([^/]+)\/+thumbnail_([^./?]+)\./i.exec(laThumbsLoad()[id] || '');
            if (!m) return null;
            await vpProbe(id, hostsFor('video').flatMap(h => ['mp4', 'webm'].map(x => `${h}/images/${m[1]}/${m[2]}.${x}`)));
            if (laVidLive.has(id)) return laVidLive.get(id);
        }
        rec = laVidLoad()[id];
        if (!rec || rec.e || !rec.u) return null;
        for (const h of hostsFor('video')) {
            if (cloudflarePaused()) return null;
            const got = await vpGet(h + rec.u, 'bytes=0-65535', 65536);
            if (!got || !vpKind(got.buf)) continue;
            const v = await laVidStart(h + rec.u, got).catch(() => null);
            if (!v) return null;
            v.f = laVidOpen(rec).f;
            laVidKeep(id, v);
            return v;
        }
        return null;
    }

    // Does the look-alike search still want this video? (one that couldn't be read: again after a week)
    const laVidWanted = id => { const r = laVidLoad()[id]; return CONFIG.lookAlikeMarks && !vpSaveData() && (!r || (!!r.e && Date.now() - (r.t || 0) > 7 * 864e5)); };
    // Read one video: its length (and its frames when look-alikes are on) - kept
    const vpReading = new Map();
    function vpProbe(id, urls) {
        if (!vpReading.has(id)) vpReading.set(id, vpProbeNow(id, urls).finally(() => vpReading.delete(id)));
        return vpReading.get(id);
    }
    async function vpProbeNow(id, urls) {
        const known = vpLoad()[id] || {}, frames = laVidWanted(id), most = frames ? 65536 : VP_HEAD;
        let got = null, url = '';
        for (const u of urls) {
            if (typeof cloudflarePaused === 'function' && cloudflarePaused()) return false;
            const r = await vpGet(u, 'bytes=0-' + (most - 1), most);
            if (r && vpKind(r.buf)) { got = r; url = u; break; }
        }
        const rec = Object.assign({}, known, { t: Date.now() });
        if (!got && Date.now() < vpRest) return false; // (not the video's fault)
        if (!got) { rec.x = (known.x || 0) + 1; vpLoad()[id] = rec; vpSave(); return false; }
        try { rememberMediaHost('video', url); } catch (e) {}
        const type = vpKind(got.buf), vid = frames ? await laVidRead(id, url, got) : null;
        let d = known.d || (vid && vid.d) || mp4Duration(got.buf);
        // the header can sit at the end of the file: read the end too
        if (!d && type === 'video/mp4' && !got.whole) {
            const tail = await vpGet(url, 'bytes=-' + VP_HEAD, VP_HEAD);
            if (tail) d = mp4Duration(tail.buf);
        }
        if (d) { rec.d = Math.round(d * 10) / 10; delete rec.nd; }
        else rec.nd = Date.now(); // (3.33.2) no length in it: not loaded again for a month
        delete rec.x;
        vpLoad()[id] = rec;
        vpSave();
        return true;
    }

    // ---- The length on the ▶ VID label ----
    function vpPaint(t) {
        const id = String(t._s34Id || thumbPostId(t) || ''), d = videoLengthOf(id);
        const badge = t.querySelector(':scope > .s34-badge.s34-video'), pill = t.querySelector(':scope > .s34-info');
        if (pill && d) renderHoverInfo(pill, t); // ((3.38) the mouse is on it: the length came just now)
        if (!badge || !d || CONFIG.videoLength === 'off') return;
        let s = badge.querySelector('.s34-vlen');
        if (!s) { s = document.createElement('span'); s.className = 's34-vlen'; badge.appendChild(s); }
        s.textContent = ' ' + videoLengthText(d);
        badge.title = 'Video, ' + videoLengthText(d) + ' long';
    }

    // ---- Which videos to read: the ones on screen, one at a time ----
    const vpQueue = [], vpQueued = new Set();
    let vpBusy = false, vpSeen = null;
    const vpWanted = id => {
        const v = vpLoad()[id];
        if (!v) return true;
        // couldn't read it: again after an hour, a day, then every week ((3.38) was a week at
        // once - when rule34 was down for a moment, those videos had no length for a week)
        if (v.x) return Date.now() - (v.t || 0) > (v.x > 2 ? 7 * 864e5 : v.x > 1 ? 864e5 : 36e5);
        return (CONFIG.videoLength !== 'off' && !v.d && Date.now() - (v.nd || 0) > 30 * 864e5) || laVidWanted(id);
    };
    function scanVideoThumbs(thumbs) {
        if (CONFIG.videoLength === 'off' && !CONFIG.lookAlikeMarks) return;
        if (params.get('page') === 'pool') return;
        if (!vpSeen && 'IntersectionObserver' in window) {
            vpSeen = new IntersectionObserver(es => es.forEach(e => {
                if (!e.isIntersecting) return;
                vpSeen.unobserve(e.target);
                const t = e.target, id = String(t._s34Id || thumbPostId(t) || '');
                if (!id || vpQueued.has(id) || !vpWanted(id)) return;
                vpQueued.add(id);
                vpQueue.push(t);
                vpRun();
            }), { rootMargin: '300px 0px' });
        }
        Array.from(thumbs || document.querySelectorAll('.image-list span.thumb')).forEach(t => {
            const img = t.querySelector('img');
            if (!img || !isVideoThumb(img)) return;
            const id = String(t._s34Id || thumbPostId(t) || '');
            if (!id) return;
            laVidSeen.add(id);
            vpPaint(t);
            if (vpWanted(id) && vpSeen) vpSeen.observe(t);
        });
    }
    async function vpRun() {
        if (vpBusy) return;
        vpBusy = true;
        try {
            while (vpQueue.length) {
                while (cloudflarePaused() || Date.now() < vpRest) await new Promise(r => setTimeout(r, 3000));
                const t = vpQueue.shift(), img = t.querySelector('img');
                const id = String(t._s34Id || thumbPostId(t) || '');
                if (!img || !id) continue;
                let ok = false;
                try { ok = await vpProbe(id, mediaCandidates(img, true)); } catch (e) {}
                document.querySelectorAll(`span.thumb#s${id}`).forEach(vpPaint);
                vpPaint(t);
                if (ok && CONFIG.lookAlikeMarks && typeof laRepaintSoon === 'function') laRepaintSoon();
                await new Promise(r => setTimeout(r, 300));
            }
        } finally { vpBusy = false; }
    }

    const VP_CSS = `
        .s34-badge.s34-video .s34-vlen { color: inherit !important; margin-left: 1px; font-variant-numeric: tabular-nums; }
        html.s34-vlen-hover span.thumb .s34-vlen { display: none; }
        html.s34-vlen-hover span.thumb:hover .s34-vlen { display: inline; }
        @media (hover: none) { html.s34-vlen-hover span.thumb .s34-vlen { display: inline; } }
    `;
    { const st = document.createElement('style'); st.id = 's34-video-probe'; st.textContent = pageCss(VP_CSS); (document.head || document.documentElement).appendChild(st); }
    if (CONFIG.videoLength === 'hover') document.documentElement.classList.add('s34-vlen-hover');
