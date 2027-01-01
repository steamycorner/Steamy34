    // ======================================================================
    //  (3.25, a Discord wish) Look-alikes - the same picture uploaded more
    //  than once. Each thumbnail gets a small fingerprint ((3.39) made and
    //  compared by the finder in 23m: smaller, re-saved, cropped or framed
    //  copies are found, other versions are told apart).
    //  - Collections: "Find look-alikes" groups them, with each one's tag
    //    count and score, the best-tagged one marked - keep it, take the
    //    rest out (Undo).
    //  - Downloads: before downloading, a look-alike of a post you already
    //    downloaded under another number asks first.
    //  The thumbnails are loaded like downloads (GM, the page itself can't
    //  read rule34's pictures); only the fingerprints are kept, on this
    //  device. Nothing is sent anywhere.
    // ======================================================================
    const LA_KEY = 'steamy34_la_prints';        // post → its fingerprints as text ('-': one colour all over)
    const LA_OLD_KEY = 'steamy34_lookalikes';   // ((3.39) the small ones from before, see laUpgrade)
    const LA_LIMIT = 30000;     // fingerprints kept (about 165 characters each)
    const LA_ROUGH = 16;        // so few of the 256 bits apart: the same picture, also when nothing better can be looked at
    const LA_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="11" height="13" rx="2"/><path d="M8 6V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-5"/></svg>';
    const LA_CUT_CHARS = 121;   // … the first ones are the cut-outs' (11 × 11), then 43 for each fingerprint
    let laHashes = null, laSaveTimer = null;

    function laLoad() {
        if (!laHashes) {
            try { const v = GM_getValue(LA_KEY, {}); laHashes = v && typeof v === 'object' ? v : {}; } catch (e) { laHashes = {}; }
        }
        return laHashes;
    }
    // (every new one goes into the search, too: 23f)
    const laNewNow = new Set(); // (made on this page)
    function laPut(id, text) { laLoad()[id] = text; laIdx.fresh.push(String(id)); }
    function laSave() {
        clearTimeout(laSaveTimer);
        laSaveTimer = setTimeout(() => {
            const h = laLoad();
            // ((3.39) what another tab found meanwhile stays)
            try { const now = GM_getValue(LA_KEY, {}); if (now && typeof now === 'object') Object.keys(now).forEach(k => { if (!h[k]) laPut(k, now[k]); }); } catch (e) {}
            const ids = Object.keys(h);
            // ((3.29) what you downloaded goes last: old posts have the lowest numbers, and those went first -
            // (3.39) so did the ones you're just looking at)
            if (ids.length > LA_LIMIT) {
                const dl = downloaded || loadDownloaded();
                const rank = k => (laNewNow.has(k) ? 2 : dl[k] ? 1 : 0);
                [0, 1, 2].flatMap(r => ids.filter(k => rank(k) === r)).slice(0, ids.length - LA_LIMIT).forEach(k => delete h[k]);
            }
            try { GM_setValue(LA_KEY, h); } catch (e) {}
        }, 500);
    }

    // A post page's picture or sample → its thumbnail (much smaller to load)
    function laThumbUrl(src) {
        if (!src || /^data:/.test(src)) return '';
        let u;
        try { u = new URL(src, location.href); } catch (e) { return ''; }
        const m = u.pathname.match(/\/\/?(?:images|samples)\/(\d+)\/(?:sample_)?([0-9a-f]{16,})\.\w+$/i);
        if (m) return u.origin + '/thumbnails/' + m[1] + '/thumbnail_' + m[2] + '.jpg';
        return u.href;
    }

    function laFetch(url, timeout) {
        return new Promise(resolve => {
            try {
                GM_xmlhttpRequest({
                    method: 'GET', url, responseType: 'blob', timeout: timeout || 15000,
                    headers: { Referer: location.origin + '/' },
                    onload: r => resolve(r.status >= 200 && r.status < 300 && r.response ? r.response : null),
                    onerror: () => resolve(null), ontimeout: () => resolve(null)
                });
            } catch (e) { resolve(null); }
        });
    }

    // A picture's file → its print (with the small picture itself), null: can't be read
    async function laPrintBlob(blob) {
        let bmp;
        try { bmp = await createImageBitmap(blob); } catch (e) { return null; }
        try { return laFinder.print(bmp); } catch (e) { return null; } finally { try { bmp.close(); } catch (e) {} }
    }
    // … as the text that's kept
    const laPrintText = p => (p.sd < 6 ? '-' : laFinder.packCuts(p) + laFinder.pack(p.h));
    // The last prints with their small pictures stay in memory for the closer look (23j); a post's
    // thumbnail is loaded again when it's needed later
    const laPics = new Map(), laPicWait = new Map(), LA_PICS = isPhoneLayout() ? 80 : 240;
    function laPicKeep(id, p) {
        laPics.delete(id); laPics.set(id, p);
        if (laPics.size > LA_PICS) laPics.delete(laPics.keys().next().value);
    }
    function laPicOf(id, thumb, timeout) {
        id = String(id);
        if (laPics.has(id)) { const p = laPics.get(id); laPicKeep(id, p); return Promise.resolve(p); }
        if (laPicWait.has(id)) return laPicWait.get(id);
        const job = (async () => {
            const url = laThumbUrl(thumb || laThumbsLoad()[id] || '');
            const blob = url && await laFetch(url, timeout);
            const p = blob && await laPrintBlob(blob);
            if (p) laPicKeep(id, p);
            return p || null;
        })().catch(() => null).finally(() => laPicWait.delete(id));
        laPicWait.set(id, job);
        return job;
    }

    // The fingerprint of a post (kept), loading its thumbnail when it's new
    async function laHashOf(id, thumb, timeout) {
        const h = laLoad();
        if (id && h[id]) return h[id];
        const p = await laPicOf(id, thumb, timeout);
        if (!p) return null;
        const v = laPrintText(p);
        if (id && !h[id]) { laNewNow.add(String(id)); laPut(id, v); laSave(); }
        return v;
    }

    // (3.39) The fingerprints from before can't be compared with the new ones. Most posts get
    // theirs again while you browse; what you downloaded or collected is done here, quietly: one
    // small thumbnail a second, going on where it stopped. The old list is the to-do list.
    async function laUpgrade() {
        if (!CONFIG.lookAlikeWarn && !CONFIG.lookAlikeMarks) return;
        let old = null;
        try { old = GM_getValue(LA_OLD_KEY, null); } catch (e) {}
        if (!old || typeof old !== 'object') return;
        const pics = Object.assign({}, laThumbsLoad(), getDlThumbs()), mine = laHaveSet();
        getCollections().forEach(c => c.posts.forEach(p => { if (p.thumb && !pics[p.id]) pics[p.id] = p.thumb; }));
        const todo = Object.keys(old).filter(id => mine.has(id) && !laLoad()[id] && laThumbUrl(pics[id])).sort((a, b) => a - b);
        const keep = () => { try { if (todo.length) GM_setValue(LA_OLD_KEY, Object.fromEntries(todo.map(id => [id, 1]))); else GM_deleteValue(LA_OLD_KEY); } catch (e) {} };
        keep();
        for (let n = 1; todo.length; n++) {
            while (document.hidden || cloudflarePaused() || vpSaveData()) await pause(5000);
            const id = todo.pop();
            await laHashOf(id, pics[id]).catch(() => null);
            if (n % 20 === 0 || !todo.length) keep();
            await pause(1000);
        }
    }
    setTimeout(() => laUpgrade().catch(() => {}), 20000);

    // items: [{ id }], pairs: the pairs that are the same picture ("a|b") → groups (lists of items), biggest first
    function laGroups(items, same) {
        const at = new Map(items.map((it, i) => [String(it.id), i])), parent = items.map((_, i) => i);
        const find = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
        const tie = (a, b) => { if (at.has(a) && at.has(b)) { const x = find(at.get(a)), y = find(at.get(b)); if (x !== y) parent[y] = x; } };
        same.forEach(([a, b]) => tie(a, b));
        items.forEach(it => laOwnSame(it.id).forEach(k => tie(String(it.id), k)));
        const by = new Map();
        items.forEach((it, i) => { const r = find(i); if (!by.has(r)) by.set(r, []); by.get(r).push(it); });
        return Array.from(by.values()).filter(g => g.length > 1).sort((a, b) => b.length - a.length);
    }

    // Tag count and score from the tags a post was saved with
    function laTagCount(tags) { return tags ? String(tags).trim().split(/\s+/).filter(t => t && !TC_META.test(t)).length : null; }
    function laScore(tags) { const m = String(tags || '').match(/(?:^|\s)score:(-?\d+)/); return m ? parseInt(m[1], 10) : null; }

    // ---- The window -------------------------------------------------------
    // scope: { collection: id } one collection · { all: true } every collection
    function openLookAlikes(scope) {
        if (document.querySelector('.s34-la-overlay')) return;
        const w = openWindow({ cls: 's34-la-overlay', icon: LA_ICON, title: 'Look-alikes', width: 860 });
        const job = { stop: false };
        const under = document.querySelector('.s34-coll-overlay');
        if (under) under.classList.add('s34-under-popup'); // (Esc closes this one first, then the collections are back)
        w.onClose = () => { job.stop = true; if (under) under.classList.remove('s34-under-popup'); if (typeof w.onChange === 'function') w.onChange(); };
        const cols = () => getCollections().filter(c => scope.all || c.id === scope.collection);
        const scopeName = () => scope.all ? 'all your collections' : '"' + ((cols()[0] || {}).name || '') + '"';

        // every post once (a post in several collections: once, with each name)
        function gather() {
            const byId = new Map();
            cols().forEach(c => c.posts.forEach(p => {
                const k = String(p.id);
                if (!byId.has(k)) byId.set(k, { id: k, thumb: p.thumb || '', tags: p.tags || '', cols: [] });
                const it = byId.get(k);
                it.cols.push(c.name);
                if (!it.thumb && p.thumb) it.thumb = p.thumb;
                if (!it.tags && p.tags) it.tags = p.tags;
            }));
            return Array.from(byId.values());
        }

        let same = []; // the pairs that are the same picture
        async function scan() {
            job.stop = false; // ((3.33.2) a new look isn't "stopped early" because the last one was)
            const posts = gather();
            w.setSub(`In ${scopeName()} · ${posts.length} post${posts.length === 1 ? '' : 's'}`);
            w.body.replaceChildren();
            const prog = document.createElement('div');
            prog.className = 's34-la-prog';
            prog.innerHTML = '<div class="s34-la-prog-text"></div><div class="s34-la-bar"><i></i></div><button type="button" class="s34-btn">Stop</button>';
            prog.querySelector('button').addEventListener('click', () => { job.stop = true; });
            w.body.appendChild(prog);
            const text = prog.querySelector('.s34-la-prog-text'), fill = prog.querySelector('.s34-la-bar i');
            const h = laLoad();
            const todo = posts.filter(p => !h[p.id] && p.thumb);
            let done = 0, failed = 0;
            const show = () => {
                text.textContent = todo.length ? `Looking at the pictures… ${done} / ${todo.length} new` + (failed ? ` · ${failed} didn't load` : '') : 'Comparing…';
                fill.style.width = (todo.length ? Math.round(done / todo.length * 100) : 100) + '%';
            };
            show();
            let next = 0;
            const worker = async () => {
                while (!job.stop && next < todo.length) {
                    const p = todo[next++];
                    while (typeof cloudflarePaused === 'function' && cloudflarePaused() && !job.stop) await new Promise(r => setTimeout(r, 1500));
                    const v = await laHashOf(p.id, p.thumb);
                    if (!v) failed++;
                    done++;
                    show();
                    await new Promise(r => setTimeout(r, 40));
                }
            };
            await Promise.all([worker(), worker(), worker(), worker()]);
            if (!w.overlay.isConnected) return;
            posts.forEach(p => { p.hash = h[p.id] || ''; });
            // (3.28) the finer check for each pair that looks alike: a variant isn't the same picture
            const hints = {}, ids = new Set(posts.map(p => String(p.id))), pairs = new Map();
            posts.forEach(p => { if (p.thumb) hints[String(p.id)] = p.thumb; });
            text.textContent = 'Comparing…';
            for (const p of posts) {
                if (!w.overlay.isConnected) return;
                await laSearchSlow(String(p.id));
                laNear(String(p.id)).forEach(x => { if (ids.has(x.id)) pairs.set(laPairKey(String(p.id), x.id), x); });
            }
            const list = Array.from(pairs.keys(), k => k.split('|'));
            if (list.length) { text.textContent = 'Checking the details…'; await laVerdictsFor(list, hints, () => job.stop || !w.overlay.isConnected); }
            if (!w.overlay.isConnected) return;
            same = list.filter(([a, b]) => laSays(a, b, pairs.get(a + '|' + b).d) === 1);
            render(posts, { stopped: job.stop, failed, noThumb: posts.filter(p => !p.thumb && !h[p.id]).length });
        }

        function render(posts, info) {
            w.body.replaceChildren();
            const groups = laGroups(posts, same);
            const head = document.createElement('div');
            head.className = 's34-la-head';
            const looked = posts.filter(p => p.hash).length;
            const extra = [info.stopped ? 'stopped early – the rest next time' : '', info.failed ? `${info.failed} picture${info.failed === 1 ? '' : 's'} didn't load` : '',
                info.noThumb ? `${info.noThumb} without a picture` : ''].filter(Boolean).join(' · ');
            head.textContent = groups.length
                ? `${groups.length} picture${groups.length === 1 ? '' : 's'} saved more than once – ${groups.reduce((n, g) => n + g.length, 0)} posts. ★ = the best tagged.`
                : `No look-alikes among ${looked} post${looked === 1 ? '' : 's'}.`;
            if (extra) { const s = document.createElement('small'); s.textContent = ' (' + extra + ')'; head.appendChild(s); }
            w.body.appendChild(head);
            groups.forEach(g => w.body.appendChild(groupEl(g)));
            if (groups.length) {
                const note = document.createElement('div');
                note.className = 's34-win-note';
                note.textContent = 'Compared by their thumbnails, only on this device. Click a picture to open the post.';
                w.body.appendChild(note);
            }
            fillScores(groups);
        }

        function bestOf(g) {
            // ((3.37) the one you marked ★ Better, else the best tagged)
            const up = x => (laWorseOf(x.id).some(k => g.some(y => String(y.id) === k)) && !g.some(y => String(y.id) === laBetterOf(x.id)) ? 1 : 0);
            return g.slice().sort((a, b) => up(b) - up(a) || (laTagCount(b.tags) || 0) - (laTagCount(a.tags) || 0) || (laScore(b.tags) || 0) - (laScore(a.tags) || 0) || b.id - a.id)[0];
        }

        function groupEl(g) {
            const box = g.box = document.createElement('div');
            box.className = 's34-la-group';
            const best = bestOf(g);
            const top = document.createElement('div');
            top.className = 's34-la-gtop';
            const t = document.createElement('b');
            t.textContent = `${g.length} uploads of the same picture`;
            const keep = document.createElement('button');
            keep.type = 'button';
            keep.className = 's34-btn s34-la-keep';
            keep.textContent = 'Keep ★, take the others out';
            keep.title = 'Takes the other ' + (g.length - 1) + ' out of ' + scopeName() + ' – Undo brings them back';
            keep.addEventListener('click', () => takeOut(g.filter(x => x !== best).map(x => x.id)));
            top.append(t, keep);
            const row = document.createElement('div');
            row.className = 's34-la-row';
            g.slice().sort((a, b) => (a === best ? -1 : b === best ? 1 : 0)).forEach(p => {
                const card = document.createElement('div');
                card.className = 's34-la-card' + (p === best ? ' s34-la-best' : '');
                card.dataset.id = p.id;
                const link = document.createElement('a');
                link.href = postPageUrl(p.id);
                link.target = '_blank';
                link.rel = 'noopener';
                link.appendChild(thumbOrPlaceholder(p.thumb, p.id));
                const n = laTagCount(p.tags), sc = laScore(p.tags);
                const meta = document.createElement('div');
                meta.className = 's34-la-meta';
                meta.innerHTML = '<span class="s34-la-id"></span><span class="s34-la-tags"></span><span class="s34-la-score"></span>';
                meta.querySelector('.s34-la-id').textContent = (p === best ? '★ ' : '') + '#' + p.id + (isDownloaded(p.id) ? ' · ⬇' : '');
                meta.querySelector('.s34-la-tags').textContent = n == null ? '🏷 ?' : '🏷 ' + n + ' tag' + (n === 1 ? '' : 's');
                meta.querySelector('.s34-la-score').textContent = sc == null ? '' : '▲ ' + sc;
                if (scope.all) { const cn = document.createElement('span'); cn.className = 's34-la-cols'; cn.textContent = p.cols.join(', '); meta.appendChild(cn); }
                const out = document.createElement('button');
                out.type = 'button';
                out.className = 's34-la-out';
                out.textContent = '✕';
                out.title = 'Take this one out of ' + scopeName();
                out.addEventListener('click', () => takeOut([p.id]));
                card.append(link, meta, out);
                row.appendChild(card);
            });
            box.append(top, row);
            return box;
        }

        // posts saved without their tags: tag count + score from the API, if there's a key
        async function fillScores(groups) {
            if (typeof hasApiKey !== 'function' || !hasApiKey()) return;
            const missing = groups.flat().filter(p => !p.tags).slice(0, 40);
            // (3.33.2) ★ is picked again once a group's tags are here - "Keep ★" waits until then
            const open = g => g.some(p => missing.includes(p));
            const keepBtn = g => g.box.querySelector('.s34-la-keep');
            if (!job.stop) groups.filter(open).forEach(g => { const k = keepBtn(g); k.disabled = true; k.textContent = 'Counting tags…'; });
            const settle = g => {
                if (!g.box.isConnected) return;
                const old = g.box, out = Array.from(old.querySelectorAll('.s34-la-gone')).map(c => c.dataset.id), done = old.classList.contains('s34-la-settled');
                old.replaceWith(groupEl(g));
                g.box.querySelectorAll('.s34-la-card').forEach(c => { if (out.includes(c.dataset.id)) c.classList.add('s34-la-gone'); });
                if (done) g.box.classList.add('s34-la-settled');
            };
            for (const p of missing.slice()) {
                if (job.stop || !w.overlay.isConnected) return;
                const mine = groups.find(g => g.includes(p));
                if (!mine.box.isConnected) return; // (looked again meanwhile)
                try {
                    const r = (await apiPosts('id:' + p.id, 1))[0];
                    if (!r) continue;
                    p.tags = r.tags + (r.score != null ? ' score:' + r.score : '');
                    const card = w.body.querySelector(`.s34-la-card[data-id="${p.id}"]`);
                    if (card) {
                        const n = laTagCount(p.tags), sc = laScore(p.tags);
                        card.querySelector('.s34-la-tags').textContent = '🏷 ' + n + ' tag' + (n === 1 ? '' : 's');
                        card.querySelector('.s34-la-score').textContent = sc == null ? '' : '▲ ' + sc;
                    }
                } catch (e) {
                } finally {
                    missing.splice(missing.indexOf(p), 1);
                    if (!open(mine)) settle(mine);
                }
            }
        }

        function takeOut(ids) {
            const set = new Set(ids.map(String));
            const all = getCollections();
            // (3.28.3) Undo puts back only what was taken out - it used to write
            // back a copy of every collection, losing what was added meanwhile
            const gone = [];
            let n = 0;
            all.forEach(c => {
                if (!scope.all && c.id !== scope.collection) return;
                c.posts.forEach((p, i) => { if (set.has(String(p.id))) gone.push({ col: c.id, name: c.name, entry: p, index: i }); });
                const k = c.posts.length;
                c.posts = c.posts.filter(p => !set.has(String(p.id)));
                n += k - c.posts.length;
            });
            saveCollections(all);
            ids.forEach(id => { const card = w.body.querySelector(`.s34-la-card[data-id="${id}"]`); if (card) card.classList.add('s34-la-gone'); });
            w.body.querySelectorAll('.s34-la-group').forEach(gr => { if (gr.querySelectorAll('.s34-la-card:not(.s34-la-gone)').length < 2) gr.classList.add('s34-la-settled'); });
            showToast(`Took ${n} post${n === 1 ? '' : 's'} out.`, 'Undo', () => {
                restoreToCollections(gone);
                if (w.overlay.isConnected) scan();
                if (typeof w.onChange === 'function') w.onChange();
            }, 9000);
        }

        scan();
        return w;
    }

    // ---- Before a download: a look-alike you already have? ----------------
    // Resolves { id, dist, thumb } of the closest downloaded look-alike, or null.
    // Waits at most ~2.5 s for this post's picture; slower: no question.
    async function lookAlikeDownloaded(id, thumbSrc) {
        if (!CONFIG.lookAlikeWarn || !CONFIG.trackDownloads || !thumbSrc) return null;
        const dl = (downloaded || loadDownloaded());
        // (3.37) you said yourself it's the same as one you have
        const told = Array.from(laOwnSame(id)).find(k => dl[k] && laBetterOf(k) !== String(id));
        if (told) { let thumb = ''; try { thumb = getDlThumbs()[told] || ''; } catch (e) {} return { id: told, dist: 0, thumb }; }
        const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
        if (!(await within(laHashOf(id, thumbSrc, 2500), 2600))) return null;
        laSearch(String(id));
        const near = laNear(String(id)).filter(x => dl[x.id] && laBetterOf(x.id) !== String(id));
        let best = null;
        // (3.28) a variant of what you have (futa version, other clothes …) doesn't ask
        for (const c of near.slice(0, 4)) {
            await within(laVerdict(id, c.id, { [String(id)]: thumbSrc }).catch(() => null), 2500);
            if (laSays(id, c.id, c.d) === 1) { best = { id: c.id, dist: c.d }; break; }
        }
        if (best) { try { best.thumb = getDlThumbs()[best.id] || ''; } catch (e) { best.thumb = ''; } }
        return best;
    }

    // A new download: keep its fingerprint for the question next time
    function rememberLookAlike(id, thumb) {
        if (!CONFIG.lookAlikeWarn || !id || !thumb || laLoad()[id]) return;
        laHashOf(id, thumb).catch(() => {});
    }

    // (3.29, a Discord wish) "Look at my older downloads too" in the Downloads
    // window: fingerprints for downloads from before 3.25, from the thumbnails
    // steamy34 knows (kept with a download since 3.8, or in a collection).
    // Slowly, with Stop; what's done is kept, so it goes on where it stopped.
    // It keeps running when the window is closed, as long as the page is open.
    let laOldJob = null;
    function laOldTodo() {
        const h = laLoad(), dl = loadDownloaded() || {}, pics = Object.assign({}, getDlThumbs());
        getCollections().forEach(c => c.posts.forEach(p => { if (p.thumb && !pics[p.id]) pics[p.id] = p.thumb; }));
        const missing = Object.keys(dl).filter(id => !h[id]);
        const todo = missing.filter(id => laThumbUrl(pics[id])).sort((a, b) => dl[b] - dl[a]);
        return { todo, pics, known: Object.keys(dl).length - missing.length, noPic: missing.length - todo.length };
    }
    async function laOldRun() {
        const { todo, pics } = laOldTodo();
        const job = laOldJob = { stop: false, done: 0, failed: 0, total: todo.length, show: () => {} };
        let next = 0;
        const worker = async () => {
            while (!job.stop && next < todo.length) {
                const id = todo[next++];
                while (cloudflarePaused() && !job.stop) await pause(1500);
                if (job.stop) return;
                if (!(await laHashOf(id, pics[id]).catch(() => null))) job.failed++;
                job.done++;
                job.show();
                // (laSave waits for a quiet moment, and there is none here)
                if (job.done % 50 === 0) { try { GM_setValue(LA_KEY, laLoad()); } catch (e) {} }
                await pause(150);
            }
        };
        await Promise.all([worker(), worker()]);
        laSave();
        laOldJob = null;
        return job;
    }
    function addOlderLookAlikes(body) {
        if (!CONFIG.lookAlikeWarn || !CONFIG.trackDownloads) return;
        const at = body.querySelector('.s34-fi');
        const row = document.createElement('div');
        row.className = 's34-fi s34-la-old';
        const num = n => n.toLocaleString('en-US');
        const noPicText = n => (n ? ` ${num(n)} older one${n === 1 ? ' has' : 's have'} no picture steamy34 knows.` : '');
        const running = () => {
            row.classList.add('s34-fi-say');
            row.innerHTML = '<div class="s34-la-prog"><div class="s34-la-prog-text"></div><div class="s34-la-bar"><i></i></div><button type="button" class="s34-btn">Stop</button></div>';
            const job = laOldJob;
            job.show = () => {
                row.querySelector('.s34-la-prog-text').textContent = `Looking at your older downloads… ${num(job.done)} / ${num(job.total)}` + (job.failed ? ` · ${num(job.failed)} didn't load` : '');
                row.querySelector('.s34-la-bar i').style.width = Math.round(job.done / job.total * 100) + '%';
            };
            row.querySelector('button').addEventListener('click', () => { job.stop = true; });
            job.show();
            job.end = job.end || job.run.then(() => {
                const s = laOldTodo();
                showToast(job.stop ? 'Stopped – it goes on from here next time.' : `Done – the look-alike question knows ${num(s.known)} of your downloads now.`);
            });
            job.end.then(() => { if (row.isConnected) idle(job); });
        };
        const idle = last => {
            const s = laOldTodo();
            row.classList.toggle('s34-fi-say', !!last); // ((3.35) the Downloads window shows the text only when it's news)
            if (!s.todo.length && !last) { row.remove(); return; }
            row.innerHTML = (s.todo.length ? `<button type="button" class="s34-fi-pick">${LA_ICON}<span>Look at my older downloads too</span></button>` : '') + '<span class="s34-fi-hint"></span>';
            row.querySelector('.s34-fi-hint').textContent = s.todo.length
                ? `Before a download, steamy34 asks if you have the same picture under another number. It doesn't know ${num(s.todo.length)} of your older downloads yet – this looks at their thumbnails, slowly.` + noPicText(s.noPic)
                : `The look-alike question knows ${num(s.known)} of your downloads now.` + noPicText(s.noPic);
            const go = row.querySelector('button');
            if (go) go.addEventListener('click', () => { if (!laOldJob) { const run = laOldRun(); laOldJob.run = run; } running(); });
        };
        if (at) at.after(row); else body.prepend(row);
        if (laOldJob) running(); else idle(null);
    }

    function confirmLookAlike(match, thumbSrc) {
        return new Promise(resolve => {
            const overlay = document.createElement('div');
            overlay.className = 's34-overlay s34-confirm-overlay s34-la-confirm';
            overlay.innerHTML = `
                <div class="s34-confirm" role="dialog" aria-modal="true">
                    <div class="s34-confirm-icon">${LA_ICON}</div>
                    <div class="s34-confirm-title">${match.better === 'offer' ? 'There\'s a better one' : match.better ? 'You have the better one already' : 'You have this picture already'}</div>
                    <div class="s34-confirm-text">${match.better === 'offer' ? 'You marked <b></b> as the better one. Download that one instead?' : match.better ? 'You marked <b></b> as the better one, and you downloaded it. Download this one too?' : 'It looks the same as <b></b>, which you downloaded before. Download this one too?'}</div>
                    <div class="s34-la-pair"><figure><figcaption>This one</figcaption></figure><figure><figcaption>${match.better === 'offer' ? '★ Better' : 'Downloaded'}</figcaption></figure></div>
                    <label class="s34-confirm-check"><input type="checkbox"> Don't ask about look-alikes again</label>
                    <div class="s34-confirm-foot">
                        <button type="button" class="s34-btn" data-act="no">Cancel</button>
                        ${match.better === 'offer' ? '<button type="button" class="s34-btn" data-act="yes">This one anyway</button><button type="button" class="s34-btn s34-primary" data-act="better">★ The better one</button>'
                            : '<button type="button" class="s34-btn s34-primary" data-act="yes">Download anyway</button>'}
                    </div>
                </div>`;
            const says = { yes: true, better: 'better' };
            overlay.querySelector('.s34-confirm-text b').textContent = 'post #' + match.id;
            const figs = overlay.querySelectorAll('.s34-la-pair figure');
            figs[0].prepend(thumbOrPlaceholder(laThumbUrl(thumbSrc), ''));
            figs[1].prepend(thumbOrPlaceholder(match.thumb, match.id));
            const check = overlay.querySelector('input[type="checkbox"]');
            let done = false;
            function finish(ok) {
                if (done) return;
                done = true;
                document.removeEventListener('keydown', onKey, true);
                overlay.remove();
                if (check.checked) {
                    saveSettingsNow({ lookAlikeWarn: false });
                    showToast('Won\'t ask about look-alikes again – turn it back on in Settings → Download.');
                }
                resolve(ok);
            }
            function onKey(e) {
                if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); }
                else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); const f = document.activeElement && overlay.contains(document.activeElement) && document.activeElement.closest('[data-act]'); finish(f ? says[f.dataset.act] || false : match.better === 'offer' ? 'better' : true); } // (3.28.3, FC14) Enter does what the focused button says
                else if (e.code === CONFIG.downloadKey) { e.preventDefault(); e.stopPropagation(); }
            }
            overlay.addEventListener('click', e => {
                const act = e.target.closest('[data-act]');
                if (act) finish(says[act.dataset.act] || false);
                else if (e.target === overlay) finish(false);
            });
            document.addEventListener('keydown', onKey, true);
            document.body.appendChild(overlay);
            overlay.querySelector('.s34-primary').focus();
        });
    }

    // Both together: true = go on with the download
    async function lookAlikeOk(id, thumbSrc) {
        if (document.querySelector('.s34-la-confirm')) return false;
        // (3.37) you marked another one as better: that one instead?
        const top = CONFIG.lookAlikeWarn ? laBetterOf(id) : '';
        if (top) {
            const have = isDownloaded(top), thumb = laThumbsLoad()[top] || '';
            const say = await confirmLookAlike({ id: top, thumb, better: have ? 'have' : 'offer' }, thumbSrc);
            if (say !== 'better') return say;
            showToast('Downloading #' + top + ', the better one…');
            let ok = false;
            try { ok = await downloadPostById(top, thumb); } catch (e) {}
            showToast(ok ? 'Downloaded #' + top + '.' : 'The download of #' + top + ' didn\'t work – open the post and try it there.');
            return false;
        }
        let m = null;
        try { m = await lookAlikeDownloaded(id, thumbSrc); } catch (e) { m = null; }
        return m ? confirmLookAlike(m, thumbSrc) : true;
    }

    const LA_CSS = `
        .s34-la-prog { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 14px 4px; }
        .s34-la-prog-text { font-size: 13px; min-width: 240px; }
        .s34-la-bar { flex: 1 1 160px; height: 6px; border-radius: 3px; overflow: hidden; background-color: rgba(127,127,127,.25) !important; }
        .s34-la-bar i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #ff5f8f, #8b3dff) !important; transition: width .2s; }
        .s34-la-head { font-size: 13.5px; margin: 2px 0 12px; }
        .s34-la-head small { opacity: .7; }
        .s34-la-group { margin: 0 0 14px; padding: 10px 12px 12px; border-radius: 12px; background-color: var(--s34-panel-2, #26262c) !important; border: 1px solid var(--s34-border, rgba(255,255,255,.1)); }
        .s34-la-group.s34-la-settled { opacity: .45; }
        .s34-la-gtop { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; font-size: 13px; }
        .s34-la-gtop b { flex: 1; }
        .s34-la-keep { font-size: 12px !important; padding: 5px 10px !important; }
        .s34-la-row { display: flex; gap: 10px; overflow-x: auto; padding-bottom: 2px; }
        .s34-la-card { position: relative; flex: 0 0 150px; display: flex; flex-direction: column; gap: 5px; border-radius: 9px; padding: 5px; }
        html body .s34-la-card { border: 2px solid transparent !important; }
        html body .s34-la-card.s34-la-best { border-color: #ff5f8f !important; }
        html body .s34-la-best .s34-la-id { color: #ff5f8f !important; }
        .s34-la-card.s34-la-gone { opacity: .3; pointer-events: none; }
        .s34-la-card .s34-tile-img { height: 150px; display: flex; align-items: center; justify-content: center; border-radius: 6px; overflow: hidden; background-color: rgba(0,0,0,.25) !important; font-size: 12px; }
        .s34-la-card .s34-tile-img img { max-width: 100%; max-height: 100%; object-fit: contain; }
        .s34-la-meta { display: flex; flex-wrap: wrap; gap: 2px 8px; font-size: 11.5px; line-height: 1.35; }
        .s34-la-id { width: 100%; font-weight: 600; }
        .s34-la-cols { width: 100%; opacity: .65; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .s34-la-out { position: absolute; top: 9px; right: 9px; width: 24px; height: 24px; border-radius: 50%; border: 0; cursor: pointer; font-size: 12px; line-height: 24px; padding: 0;
            color: #fff !important; background-color: rgba(0,0,0,.6) !important; opacity: 0; transition: opacity .15s; }
        .s34-la-card:hover .s34-la-out, .s34-la-out:focus-visible { opacity: 1; }
        @media (hover: none) { .s34-la-out { opacity: .85; } }
        .s34-la-pair { display: flex; gap: 12px; justify-content: center; margin: 4px 0 10px; }
        .s34-la-pair figure { margin: 0; text-align: center; font-size: 11.5px; opacity: .9; }
        .s34-la-pair .s34-tile-img { width: 120px; height: 120px; display: flex; align-items: center; justify-content: center; border-radius: 8px; overflow: hidden; background-color: rgba(0,0,0,.25) !important; }
        .s34-la-pair .s34-tile-img img { max-width: 100%; max-height: 100%; object-fit: contain; }
        .s34-la-pair figcaption { margin-top: 4px; }
        .s34-coll-la { margin: 4px 0 10px; }
        .s34-coll-import { margin-left: 8px; }
    `;
    { const st = document.createElement('style'); st.id = 's34-look-alikes'; st.textContent = pageCss(LA_CSS); (document.head || document.documentElement).appendChild(st); }
