    // =====================================================================
    //  DOWNLOADS WINDOW (Beta 3.8) - every post you downloaded, by month (3.35)
    // =====================================================================
    // The sidebar tile where Settings used to be (Settings moved into the top
    // menu: "steamy34 Settings", on every page). Pictures: kept with each new
    // download (DLTHUMBS_KEY); older downloads didn't keep one - with an API
    // key the picture is looked up through the API (only for tiles you can
    // see), without one they show their number.
    const DLTHUMBS_KEY = 'steamy34_dlthumbs';
    const DLTHUMBS_LIMIT = 30000; // ((3.35) was 6,000 - in parts, like the download tags in file 23)
    const DLTHUMBS_NEW = 4000;
    const DLTHUMBS_PART = 2000;
    const DL_ICON_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/></svg>';
    const DLW_PAGE = 120;
    const DLW_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    function newestDlThumbs() {
        try { const v = GM_getValue(DLTHUMBS_KEY, {}); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; }
    }
    function getDlThumbs() {
        const parts = readParts(DLTHUMBS_KEY);
        return parts.length ? Object.assign({}, ...parts.reverse(), newestDlThumbs()) : newestDlThumbs();
    }
    // (3.28.3, a cleanup) the oldest downloads go first, not the lowest post numbers
    // (newId: the download just made - its picture comes in before its date does)
    function saveNewestDlThumbs(all, newId) {
        let ids = Object.keys(all);
        if (ids.length > DLTHUMBS_NEW) {
            const dates = loadDownloaded() || {}, when = id => (id === String(newId) ? Date.now() : dates[id] || 0);
            ids.sort((a, b) => when(a) - when(b));
            while (ids.length > DLTHUMBS_NEW) {
                const part = {};
                ids.splice(0, DLTHUMBS_PART).forEach(id => { part[id] = all[id]; delete all[id]; });
                addPart(DLTHUMBS_KEY, part, (DLTHUMBS_LIMIT - DLTHUMBS_NEW) / DLTHUMBS_PART);
            }
        }
        GM_setValue(DLTHUMBS_KEY, all);
    }
    function setDlThumbs(all) { dropParts(DLTHUMBS_KEY); saveNewestDlThumbs(all); }

    function rememberDlThumb(id, src) {
        if (!id || !src || /^data:/.test(src)) return;
        const all = newestDlThumbs();
        all[id] = src;
        saveNewestDlThumbs(all, id);
    }

    // A picture we already know from somewhere: kept, a collection, this page
    function knownThumb(id, thumbs) {
        if (thumbs[id]) return thumbs[id];
        const inColl = collIndex().get(String(id));
        if (inColl && inColl.thumb) return inColl.thumb;
        const t = allThumbs().find(x => String(thumbPostId(x)) === String(id));
        const img = t && t.querySelector('img');
        return img ? img.getAttribute('src') : '';
    }

    function downloadedList() {
        loadDownloaded();
        return Object.keys(downloaded).map(id => ({ id, time: downloaded[id] })).sort((a, b) => b.time - a.time);
    }

    function updateDownloadsCount() {
        const b = document.querySelector('.s34-hub [data-hub="dl"] small');
        if (!b) return;
        const n = CONFIG.trackDownloads ? downloadedList().length : 0;
        b.textContent = n ? n + (n === 1 ? ' post' : ' posts') : 'none yet';
    }

    // Every download with what steamy34 knows about it: artist, characters and
    // series from the download tags, the rest from collections that hold the post
    function downloadsModel() {
        const hist = new Map(getDlHistory().map(h => [String(h.id), h]));
        const inColls = new Map();
        getCollections().forEach(c => c.posts.forEach(p => { if (p.tags) inColls.set(String(p.id), (inColls.has(String(p.id)) ? inColls.get(String(p.id)) + ' ' : '') + p.tags); }));
        const bl = blockedTagSet();
        return downloadedList().map(p => {
            const h = hist.get(p.id) || {}, extra = inColls.get(p.id) || '';
            const typed = { artist: [].concat(h.artist || []), character: [].concat(h.character || []), copyright: [].concat(h.copyright || []) };
            if (extra) extra.split(/\s+/).forEach(t => { const k = typed[tagTypes.get(t.toLowerCase())]; if (k && !k.includes(t)) k.push(t); });
            const tags = typed.artist.concat(typed.character, typed.copyright);
            const all = extra ? tags.join(' ') + ' ' + extra : tags.join(' ');
            const day = new Date(p.time);
            return Object.assign(p, typed, {
                text: all.toLowerCase().replace(/_/g, ' '),
                hit: all && bl.size ? blockedTagsOf(all, bl) : [],
                // (very old marks may have no real date)
                month: p.time > 9e11 ? day.getFullYear() * 12 + day.getMonth() : -1
            });
        });
    }

    // (3.35, the user's pick "mix of A and C") Months with a bar at the side to
    // jump, tiles that say who it is, Sort, and a search box that shows whom it
    // found. Only the months near what you see get their tiles: all others keep
    // the exact space free, so the scroll bar and the jumps stay right.
    function openDownloadsWindow() {
        if (document.querySelector('.s34-dlw-overlay')) return;
        const w = openWindow({ cls: 's34-dlw-overlay s34-coll-overlay', icon: DL_ICON_SVG, title: 'Downloads', width: 820 });
        const num = n => n.toLocaleString('en-US');
        const phone = isPhoneLayout();
        const CUT = phone ? 6 : 15; // tiles per month before "Show more"
        const SORTS = { new: 'Newest first', old: 'Oldest first', az: 'Artist A–Z' };
        const make = (cls, tag, text) => { const e = document.createElement(tag || 'div'); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
        let model = [], thumbs = {}, known = [], list = [], sections = [];
        let query = '', pick = null, sort = 'new', shown = DLW_PAGE, showBlocked = false;
        let lookups = 0, onMonth = null, tileHeight = 0, io = null;
        const more = {}, shownNow = new Set();
        let scroller, bar, tools, ops, slim, input, hitList, sortMenu;

        function load() {
            model = CONFIG.trackDownloads ? downloadedList().length ? downloadsModel() : [] : [];
            thumbs = getDlThumbs();
            countKnown();
        }
        // Who's in there, most downloaded first (for the search box)
        function countKnown() {
            const count = new Map();
            model.forEach(p => ['artist', 'character', 'copyright'].forEach(kind => p[kind].forEach(tag => {
                const k = kind + ' ' + tag, x = count.get(k);
                if (x) x.n++; else count.set(k, { kind, tag, name: prettyTag(tag).toLowerCase(), n: 1 });
            })));
            known = Array.from(count.values()).sort((a, b) => b.n - a.n);
        }

        // ---- Searching ----
        function found() {
            if (pick) return model.filter(p => p[pick.kind].includes(pick.tag));
            const q = query.trim().toLowerCase().replace(/^#/, '');
            if (!q) return model.slice();
            if (/^\d+$/.test(q)) return model.filter(p => String(p.id).startsWith(q));
            const words = q.replace(/_/g, ' ').split(/\s+/);
            return model.filter(p => words.every(x => p.text.includes(x)));
        }
        const hitsOpen = () => hitList && hitList.style.display === 'block';
        function closeHits() { if (hitList) hitList.style.display = 'none'; }
        function showHits() {
            const q = query.trim().toLowerCase().replace(/_/g, ' ');
            const hits = !q || pick || /^#?\d+$/.test(q) ? [] : known.filter(k => k.name.includes(q)).slice(0, 7);
            hitList.replaceChildren(...hits.map(k => {
                const li = make('s34-ac-' + k.kind, 'li');
                li.append(make('', 'b', prettyTag(k.tag)), make('', 'small', k.kind === 'copyright' ? 'series' : k.kind), make('', 'i', num(k.n)));
                li.addEventListener('mousedown', e => { e.preventDefault(); choose(k); });
                return li;
            }));
            hitList._hits = hits;
            hitList.style.display = hits.length ? 'block' : 'none';
        }
        function choose(k) {
            pick = k; query = prettyTag(k.tag); input.value = query;
            clearTimeout(input._t);
            closeHits(); fromStart();
        }
        function moveHit(step) {
            const all = Array.from(hitList.children), at = all.findIndex(x => x.classList.contains('s34-ac-active'));
            if (at >= 0) all[at].classList.remove('s34-ac-active');
            const to = at < 0 ? (step > 0 ? 0 : all.length - 1) : (at + step + all.length) % all.length;
            all[to].classList.add('s34-ac-active');
            all[to].scrollIntoView({ block: 'nearest' });
        }
        function buildSearch() {
            const wrap = make('s34-ac-wrap s34-dlw-find');
            input = make('s34-dlw-filter', 'input');
            input.type = 'search'; input.autocomplete = 'off'; input.spellcheck = false;
            input.placeholder = phone ? 'Artist, character, series, #number' : 'Filter: artist, character, series or #number';
            input.setAttribute('aria-label', 'Search your downloads');
            hitList = make('s34-ac-list', 'ul');
            input.addEventListener('input', () => {
                query = input.value; pick = null; showHits();
                clearTimeout(input._t);
                input._t = setTimeout(fromStart, 200);
            });
            input.addEventListener('focus', showHits);
            input.addEventListener('blur', closeHits);
            input.addEventListener('keydown', e => {
                e.stopPropagation();
                if (!hitsOpen()) return;
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); moveHit(e.key === 'ArrowDown' ? 1 : -1); }
                else if (e.key === 'Enter') {
                    e.preventDefault();
                    const at = Array.from(hitList.children).findIndex(x => x.classList.contains('s34-ac-active'));
                    choose(hitList._hits[Math.max(0, at)]);
                }
            });
            wrap.append(input, hitList);
            return wrap;
        }
        // Esc closes the open list first, then the window
        function onEsc(e) {
            if (e.key !== 'Escape' || w.overlay.classList.contains('s34-under-popup')) return;
            if (!hitsOpen() && !(sortMenu && !sortMenu.hidden)) return;
            e.preventDefault(); e.stopPropagation();
            closeHits(); if (sortMenu) sortMenu.hidden = true;
        }
        function onAnyClick(e) { if (sortMenu && !sortMenu.hidden && !e.target.closest('.s34-dlw-sort')) sortMenu.hidden = true; }
        window.addEventListener('keydown', onEsc, true);
        document.addEventListener('click', onAnyClick, true);
        w.onClose = () => { window.removeEventListener('keydown', onEsc, true); document.removeEventListener('click', onAnyClick, true); clearTimeout(input && input._t); if (io) io.disconnect(); };

        function buildSort() {
            const wrap = make('s34-coll-morewrap s34-dlw-sort'), open = make('', 'button', 'Sort: ' + SORTS[sort] + ' ▾');
            sortMenu = make('s34-coll-menu');
            sortMenu.hidden = true;
            Object.keys(SORTS).forEach(k => {
                const b = make('', 'button', (sort === k ? '✓ ' : '') + SORTS[k]);
                b.dataset.sort = k;
                b.addEventListener('click', () => { sort = k; buildOps(); fromStart(); });
                sortMenu.appendChild(b);
            });
            open.addEventListener('click', () => { sortMenu.hidden = !sortMenu.hidden; });
            wrap.append(open, sortMenu);
            return wrap;
        }
        function buildOps() {
            ops.replaceChildren(buildSort());
            blacklistToggle(ops, model.filter(p => p.hit.length).length, showBlocked, v => { showBlocked = v; buildOps(); draw(); });
        }
        // "Mark a folder as downloaded" + "Look at my older downloads too"
        function buildSlim() {
            slim.replaceChildren();
            addFolderImport(slim, reload); // (3.23)
            addOlderLookAlikes(slim);      // (3.29)
        }

        // ---- The window ----
        function build() {
            w.body.replaceChildren();
            w.overlay.classList.toggle('s34-dlw-full', !!model.length);
            scroller = make('s34-dlw-scroll'); bar = make('s34-dlw-bar'); slim = make('s34-dlw-slim');
            if (!CONFIG.trackDownloads) {
                w.setSub('Posts you download show up here');
                w.body.appendChild(make('s34-win-empty', 'div', '"Remember downloaded posts" is off (Settings → Downloads) – turn it on and your downloads collect here.'));
                return;
            }
            buildSlim();
            if (!model.length) {
                w.setSub('Posts you download show up here');
                w.body.append(slim, make('s34-win-empty', 'div', 'Nothing yet – download a post (popup, post page, or the ⬇ on a thumbnail) and it shows up here.'));
                return;
            }
            tools = make('s34-win-tools');
            ops = make('s34-win-tools s34-dlw-ops');
            tools.appendChild(buildSearch());
            if (!phone) tools.appendChild(ops); // (on a phone they scroll with the list, see draw)
            buildOps();
            const split = make('s34-dlw-split');
            split.append(scroller, bar);
            w.body.append(tools, split);
            let waiting = false;
            scroller.addEventListener('scroll', () => {
                if (waiting) return;
                waiting = true;
                requestAnimationFrame(() => { waiting = false; if (scroller.isConnected) { fillNear(); markMonth(); } });
            }, { passive: true });
            draw();
        }
        function fromStart() {
            shown = DLW_PAGE;
            Object.keys(more).forEach(k => delete more[k]);
            draw(); scroller.scrollTop = 0; fillNear(); markMonth();
        }
        // (a new list of downloads: marked, undone)
        function reload() {
            const y = scroller ? scroller.scrollTop : 0;
            load(); build();
            if (model.length) { scroller.scrollTop = y; fillNear(); markMonth(); }
        }
        // Only this one post went or came back: search, sorting and place stay
        function changeOne(p, back) {
            model = model.filter(x => x.id !== p.id);
            if (back) { const at = model.findIndex(x => x.time < p.time); model.splice(at < 0 ? model.length : at, 0, p); }
            countKnown();
            if (!model.length || !scroller || !scroller.isConnected) { build(); return; }
            buildOps(); draw();
        }

        function draw() {
            const y = scroller.scrollTop;
            if (io) io.disconnect();
            io = lookupWatcher();
            list = found();
            sections = []; onMonth = null;
            const total = model.length, posts = num(total) + ' post' + (total === 1 ? '' : 's') + ' you downloaded';
            w.setSub(list.length < total ? `${num(list.length)} of ${posts}` : posts + (sort === 'az' ? ' · by artist' : ' · by month'));
            const rows = phone ? [ops, slim] : [slim];
            if (!list.length) rows.push(make('s34-win-empty', 'div', `Nothing matches "${query.trim()}". Older downloads don't always know their artist.`));
            if (sort === 'az') {
                const name = p => prettyTag(p.artist[0] || '').toLowerCase();
                list = list.map(p => [name(p), p]).sort((a, b) => (!a[0]) - (!b[0]) || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : b[1].time - a[1].time)).map(x => x[1]);
                const grid = make('s34-tiles');
                grid.append(...list.slice(0, shown).map((p, n) => tile(p, n)));
                rows.push(grid);
                if (list.length > shown) rows.push(moreButton(`Show more (${num(list.length - shown)})`, () => { shown += DLW_PAGE; draw(); }));
                bar.replaceChildren(); bar.hidden = true;
                scroller.replaceChildren(...rows);
            } else {
                const months = new Map();
                list.forEach(p => { if (!months.has(p.month)) months.set(p.month, []); months.get(p.month).push(p); });
                const up = sort === 'old' ? 1 : -1;
                const order = Array.from(months.keys()).sort((a, b) => (a < 0) - (b < 0) || (a - b) * up);
                if (up > 0) months.forEach(ps => ps.reverse());
                list = [].concat(...order.map(k => months.get(k)));
                let start = 0;
                order.forEach(k => {
                    const ps = months.get(k), head = make('s34-dlw-month'), grid = make('s34-tiles');
                    head.append(make('', 'b', monthName(k)), make('', 'span', num(ps.length)));
                    const s = { k, ps, head, grid, start, n: Math.min(ps.length, more[k] || CUT), full: false };
                    start += ps.length;
                    sections.push(s);
                    rows.push(head, grid);
                    if (ps.length > s.n) rows.push(moreButton(`Show more (${num(ps.length - s.n)} from ${k < 0 ? 'before' : DLW_MONTHS[k % 12]})`, () => { more[k] = s.n + 60; draw(); }));
                });
                bar.hidden = !order.length;
                scroller.replaceChildren(...rows);
                if (sections.length) fill(sections[0]);
                holdSpace();
            }
            scroller.scrollTop = y;
            fillNear(); markMonth();
        }
        const monthName = k => (k < 0 ? 'No date known' : DLW_MONTHS[k % 12] + ' ' + Math.floor(k / 12));
        function moreButton(text, go) { const b = make('s34-win-more', 'button', text); b.addEventListener('click', go); return b; }

        // ---- Only what's near gets its tiles ----
        function fill(s) {
            if (s.full) return;
            s.full = true;
            s.grid.style.minHeight = '';
            s.grid.append(...s.ps.slice(0, s.n).map((p, i) => tile(p, s.start + i)));
        }
        // (the row's own height: measured on screen it's too small while the window grows open)
        const rowHeight = s => (s ? parseFloat(getComputedStyle(s.grid).gridTemplateRows) || 0 : 0);
        function holdSpace() {
            const first = sections.find(s => s.full && s.grid.firstChild);
            const h = rowHeight(first);
            if (!h) return;
            tileHeight = h;
            const st = getComputedStyle(first.grid), gap = parseFloat(st.rowGap) || 0, cols = st.gridTemplateColumns.split(' ').length;
            sections.forEach(s => { if (!s.full) { const r = Math.ceil(s.n / cols); s.grid.style.minHeight = (r * h + (r - 1) * gap) + 'px'; } });
        }
        function fillNear() {
            if (!sections.length) return;
            const now = rowHeight(sections.find(s => s.full && s.grid.firstChild));
            if (now && Math.abs(now - tileHeight) > 0.5) holdSpace(); // (the window became wider or narrower)
            const from = scroller.scrollTop - 700, to = scroller.scrollTop + (scroller.clientHeight || 800) + 700;
            sections.filter(s => !s.full && s.head.offsetTop < to && s.grid.offsetTop + s.grid.offsetHeight > from).forEach(fill);
        }

        // ---- The bar: years, and the months of the open one ----
        function markMonth() {
            if (!sections.length) return;
            const at = scroller.scrollTop + 60, end = scroller.scrollTop > 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
            let s = sections[0];
            sections.forEach(x => { if (x.head.offsetTop <= at) s = x; });
            // (the last months are too short to reach the top: a jump there still counts)
            if (end && jumped != null && sections.some(x => x.k === jumped)) s = sections.find(x => x.k === jumped); else if (!end) jumped = null;
            paintBar(s.k);
        }
        let jumped = null;
        const yearOf = k => (k < 0 ? -1 : Math.floor(k / 12));
        function paintBar(k) {
            if (k === onMonth) return;
            onMonth = k;
            const years = Array.from(new Set(sections.map(s => yearOf(s.k))));
            bar.replaceChildren();
            years.forEach(y => {
                const mine = sections.filter(s => yearOf(s.k) === y);
                const b = make('s34-dlw-year' + (y < 0 && k < 0 ? ' s34-on' : ''), 'button', y < 0 ? 'No date' : String(y));
                b.addEventListener('click', () => jump(mine[0]));
                bar.appendChild(b);
                if (y >= 0 && y === yearOf(k)) mine.forEach(s => {
                    const m = make(s.k === k ? 's34-on' : '', 'button', DLW_MONTHS[s.k % 12].slice(0, 3));
                    m.setAttribute('aria-label', monthName(s.k));
                    m.addEventListener('click', () => jump(s));
                    bar.appendChild(m);
                });
            });
            const on = bar.querySelector('.s34-on');
            if (on) { const t = on.offsetTop - bar.offsetTop; if (t < bar.scrollTop || t + on.offsetHeight > bar.scrollTop + bar.clientHeight) bar.scrollTop = t - bar.clientHeight / 2; }
        }
        function jump(s) {
            jumped = s.k;
            scroller.scrollTop = s.head.offsetTop - 4;
            fillNear(); markMonth();
        }

        // ---- One download ----
        function dayText(p) {
            if (p.month < 0) return '';
            const d = new Date(p.time);
            return ' · ' + d.getDate() + ' ' + DLW_MONTHS[d.getMonth()].slice(0, 3) + (sort === 'az' ? ' ' + d.getFullYear() : '');
        }
        function tile(p, n) {
            const el = make('s34-tile'), link = make('', 'a');
            el.dataset.id = p.id;
            link.href = postPageUrl(p.id);
            link.target = '_blank';
            link.rel = 'noopener';
            link.addEventListener('click', e => {
                if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                w.overlay.classList.add('s34-under-popup');
                openInPopup(n);
            });
            const src = knownThumb(p.id, thumbs);
            link.appendChild(thumbOrPlaceholder(src, p.id));
            if (!src) { el.classList.add('s34-tile-nopic'); if (io) io.observe(el); }
            const cap = make('s34-tile-cap');
            const who = p.character.length ? p.character : p.copyright;
            cap.append(
                p.artist.length ? make('s34-tile-title', 'div', p.artist.map(prettyTag).join(', ')) : make('s34-tile-title s34-dlw-unknown', 'div', 'no artist known'),
                make('s34-dlw-who', 'div', who.map(t => prettyTag(t).replace(/(.) \(.*/, '$1')).join(', ')),
                make('s34-tile-sub', 'div', '#' + p.id + dayText(p)));
            const acts = make('s34-tile-acts'), rm = make('', 'button', '×');
            rm.setAttribute('aria-label', 'Forget this download (the file stays on your computer)');
            rm.addEventListener('click', () => {
                unmarkDownloaded([p.id]);
                showDownloadedState();
                updateDownloadsCount();
                changeOne(p, false);
                showToast('Forgotten – the file itself stays where it is.', 'Undo', () => {
                    markDownloadedOnly([p.id]);
                    loadDownloaded(); downloaded[p.id] = p.time; GM_setValue(DOWNLOADED_KEY, downloaded);
                    showDownloadedState(); updateDownloadsCount(); if (w.overlay.isConnected) changeOne(p, true);
                });
            });
            acts.appendChild(rm);
            el.append(link, cap, acts);
            if (p.hit.length && !showBlocked && !shownNow.has(p.id)) coverBlockedTile(el, link, p.hit, () => { shownNow.add(p.id); uncoverTile(el); });
            return el;
        }

        // The popup gets small stand-in thumbnails, ← / → go through your downloads
        // in the order shown (200 each way, more when you get there)
        function openInPopup(at) {
            const posts = list, pics = thumbs;
            const stand = p => {
                const s = document.createElement('span');
                s.className = 'thumb';
                s.innerHTML = '<a></a>';
                s.firstChild.href = postPageUrl(p.id);
                const im = new Image();
                im.alt = '';
                im.loading = 'lazy'; // (never on the page itself: nothing loads for the 400)
                const src = knownThumb(p.id, pics);
                if (src) im.src = src;
                s.dataset.s34TypeUnknown = '1';
                s.firstChild.appendChild(im);
                return s;
            };
            const from = Math.max(0, at - 200);
            const stands = posts.slice(from, at + 200).map(stand);
            const left = () => from + stands.length < posts.length;
            openPopup(stands[at - from], {
                thumbs: () => stands,
                state: () => (left() ? 'more' : 'done'),
                more: () => { stands.push(...posts.slice(from + stands.length, from + stands.length + 200).map(stand)); }
            });
        }

        // Older downloads without a picture: with an API key, look them up
        // (only the tiles you can see, one at a time, within the API's limit)
        function lookupWatcher() {
            if (!hasApiKey()) return null;
            const watcher = new IntersectionObserver(entries => entries.forEach(async en => {
                if (!en.isIntersecting) return;
                watcher.unobserve(en.target);
                if (lookups > 60 || !w.overlay.isConnected) return;
                lookups++;
                const id = en.target.dataset.id;
                try {
                    const data = await apiGet({ s: 'post', id });
                    const raw = (Array.isArray(data) ? data : data && Array.isArray(data.post) ? data.post : [])[0];
                    const src = raw && String(raw.preview_url || '');
                    if (!src) return;
                    rememberDlThumb(id, src);
                    thumbs[id] = src;
                    const box = en.target.querySelector('.s34-tile-img');
                    if (box) { const cover = box.querySelector('.s34-tile-blcover'), im = new Image(); im.alt = ''; im.src = src; box.replaceChildren(im); if (cover) box.appendChild(cover); }
                    en.target.classList.remove('s34-tile-nopic');
                } catch (e) {}
            }), { root: scroller });
            return watcher;
        }

        load();
        build();
    }

    const DLW_CSS = `
        .s34-dlw-full .s34-win { height: min(86vh, 860px); }
        .s34-dlw-full .s34-win-body { flex: 1; min-height: 0; overflow: hidden; }
        .s34-dlw-full .s34-win-body > * { flex: none; }
        .s34-dlw-find { flex: 1 1 240px; width: auto; }
        .s34-dlw-find .s34-dlw-filter { width: 100%; box-sizing: border-box; }
        .s34-dlw-find ul.s34-ac-list li { display: flex; gap: 10px; align-items: center; padding: 7px 10px !important; font-size: 13px; }
        .s34-dlw-find li b { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
        .s34-dlw-find li small { opacity: .75; }
        .s34-dlw-find li i { min-width: 26px; text-align: right; font-style: normal; font-weight: 700; }
        .s34-dlw-ops button { white-space: nowrap; }
        .s34-win .s34-dlw-sort .s34-coll-menu { min-width: 160px; }
        .s34-dlw-slim { display: flex; flex-wrap: wrap; gap: 8px; }
        .s34-dlw-slim .s34-fi { margin: 0; padding: 0; border: none; background: none !important; }
        .s34-dlw-slim .s34-fi:has(.s34-fi-result), .s34-dlw-slim .s34-fi-say { flex: 1 1 100%; padding: 10px 12px; border: 1px solid var(--s34-border, rgba(255,255,255,.1)); background-color: var(--s34-panel-2, #26262c) !important; }
        .s34-dlw-slim .s34-fi-hint { display: none; }
        .s34-dlw-slim .s34-fi-say .s34-fi-hint { display: block; }
        .s34-dlw-split { flex: 1 !important; min-height: 0; display: flex; gap: 12px; }
        .s34-dlw-scroll { flex: 1; min-width: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; position: relative; padding-right: 6px; }
        .s34-dlw-scroll > * { flex: none; }
        .s34-dlw-month { display: flex; align-items: baseline; gap: 8px; margin: 6px 0 -2px; }
        .s34-dlw-month b { font-size: 15px; }
        .s34-dlw-month span { font-size: 12px; opacity: .55; }
        .s34-dlw-who { font-size: 11.5px; line-height: 16px; min-height: 16px; opacity: .8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .s34-dlw-overlay .s34-tile-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .s34-dlw-unknown { font-style: italic; opacity: .5; }
        .s34-win .s34-dlw-scroll .s34-win-more { margin: 0 auto; }
        .s34-dlw-bar { flex: none; width: 58px; overflow-y: auto; scrollbar-width: none; display: flex; flex-direction: column; }
        .s34-dlw-bar::-webkit-scrollbar { display: none; }
        .s34-dlw-bar[hidden] { display: none; }
        .s34-win .s34-dlw-bar button { flex: none; height: 28px; padding: 0 8px !important; border: 0 !important; border-radius: 0; background: none !important; box-shadow: none; color: inherit !important; font: 500 12px system-ui, sans-serif; text-align: right; white-space: nowrap; opacity: .6; cursor: pointer; }
        .s34-win .s34-dlw-bar button.s34-dlw-year { font-weight: 800; font-size: 13px; opacity: 1; }
        .s34-win .s34-dlw-bar button:hover { opacity: 1; }
        .s34-win .s34-dlw-bar button.s34-on { opacity: 1; font-weight: 800; box-shadow: inset 3px 0 0 var(--s34n-acc, #ff5f8f); }
        @media (max-width: 760px), (pointer: coarse) and (max-width: 1000px) {
            .s34-dlw-find { flex-basis: 100%; }
            .s34-dlw-split { gap: 6px; }
            .s34-dlw-scroll { padding-right: 0; }
            .s34-dlw-bar { width: 44px; }
            .s34-win .s34-dlw-bar button { padding: 0 4px !important; }
            .s34-win .s34-dlw-bar button.s34-dlw-year { font-size: 12px; }
            .s34-win .s34-dlw-sort .s34-coll-menu { left: 0; right: auto; }
        }
        @media (max-width: 760px) { .s34-dlw-scroll .s34-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    `;
    { const st = document.createElement('style'); st.id = 's34-downloads-window'; st.textContent = pageCss(DLW_CSS); (document.head || document.documentElement).appendChild(st); }

    // Settings in rule34's top menu ("steamy34 Settings"), on every page with
    // that menu (computers - on phones it folds into ☰, which has Settings).
    // Resolves true when it's there.
    function addNavSettings() {
        if (isPhoneLayout()) return false;
        // ((4.0) with the new top menu it sits in the small row at the top right)
        const nav = document.querySelector('#header .s34-nav-util') || document.querySelector('#navbar');
        if (!nav) return false;
        if (document.querySelector('#header .s34-nav-steamy, #navbar .s34-nav-steamy')) return true;
        const gear = document.createElement('div');
        gear.className = 's34-gear s34-gear-nav';
        gear.title = 'steamy34 Settings · ' + CURRENT_VERSION;
        makeKeyClickable(gear, 'steamy34 Settings');
        const icon = new Image();
        icon.src = logoData();
        icon.alt = '';
        const label = document.createElement('span');
        label.textContent = 'steamy34 Settings';
        gear.append(icon, label);
        gear.addEventListener('click', openSettings);
        const li = document.createElement('li');
        li.className = 's34-nav-steamy';
        li.appendChild(gear);
        nav.appendChild(li);
        return true;
    }
