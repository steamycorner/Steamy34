    // =====================================================================
    //  9i. KEEP A FILTER EVERYWHERE (3.29, off by default)
    //  Settings → Posts page: a lowest score and / or a smallest size that
    //  counts on every list - posts page, Following window, Home, other
    //  people's favourites. Posts below it are greyed out with the reason on
    //  them (or removed, on the posts page). They still open normally.
    //  Not the pins: those write the filter into each search.
    //  Pools and your own favourites are left alone - you picked those.
    //
    //  The score is on every thumbnail. The size isn't: one extra request per
    //  page asks rule34 which of these posts are big enough (the API with a
    //  key, else the same search with height / width added) - never one per post.
    // =====================================================================

    const KF_SIZE_NAMES = { 720: '720p', 1080: '1080p', 1440: '1440p', 2160: '4K' };
    const kfScore = () => Math.max(0, parseInt(CONFIG.keepScore, 10) || 0);
    const kfSize = () => Math.max(0, parseInt(CONFIG.keepSize, 10) || 0);
    const kfOn = () => !!CONFIG.keepFilter && !!(kfScore() || kfSize());
    const kfLabel = () => [kfScore() ? '★ ' + kfScore() + '+' : '', kfSize() ? (KF_SIZE_NAMES[kfSize()] || kfSize()) + (kfSize() === 2160 ? '' : '+') : ''].filter(Boolean).join(' · ');
    const kfPageExempt = () => params.get('page') === 'pool' || onOwnFavourites();

    // What's known of a post's shorter side: at least lo, below hi. Sizes never
    // change, so a post is asked about once (kept until the tab is closed).
    const KF_SIZES_KEY = 's34_sizes';
    const KF_SIZES_MAX = 4000;
    const kfBounds = new Map();
    try { JSON.parse(sessionStorage.getItem(KF_SIZES_KEY) || '[]').forEach(([id, lo, hi]) => kfBounds.set(id, [lo, hi || Infinity])); } catch (e) {}
    let kfSaveTimer = null;
    function kfLearn(id, lo, hi) {
        const b = kfBounds.get(id) || [0, Infinity];
        kfBounds.set(id, [Math.max(b[0], lo), Math.min(b[1], hi)]);
        clearTimeout(kfSaveTimer);
        kfSaveTimer = setTimeout(() => {
            try { sessionStorage.setItem(KF_SIZES_KEY, JSON.stringify(Array.from(kfBounds).slice(-KF_SIZES_MAX).map(([i, [l, h]]) => [i, l, h === Infinity ? 0 : h]))); } catch (e) {}
        }, 500);
    }
    function kfBoundsOf(thumb) {
        const id = parseInt(thumbPostId(thumb), 10) || 0;
        const m = /(\d+)\D+(\d+)/.exec(thumb.dataset.s34Size || ''); // (read while hovering)
        if (id && m) { const side = Math.min(m[1], m[2]); kfLearn(id, side, side + 1); }
        return kfBounds.get(id) || [0, Infinity];
    }
    function kfScoreOf(thumb) {
        const img = thumb.querySelector('img');
        const s = thumb.dataset.s34Score || ((img && / score:(-?\d+) /.exec(thumbTags(img))) || [])[1];
        return s == null || s === '' ? null : parseInt(s, 10);
    }

    // Why a post is below the filter ('' = it's fine, or nothing is known)
    function kfReason(thumb) {
        const s = kfScore() ? kfScoreOf(thumb) : null;
        if (s != null && s < kfScore()) return 'Score under ' + kfScore();
        if (kfSize() && kfBoundsOf(thumb)[1] <= kfSize()) return 'Lower than ' + (KF_SIZE_NAMES[kfSize()] || kfSize() + 'p');
        return '';
    }

    function kfApply(thumbs) {
        const on = kfOn(), exempt = kfPageExempt();
        thumbs.forEach(t => {
            const why = on && !(exempt && t.closest('.image-list')) ? kfReason(t) : '';
            t.classList.toggle('s34-kf-out', !!why);
            let tag = t.querySelector('.s34-kf');
            if (!why) { if (tag) tag.remove(); return; }
            if (!tag) {
                // Computers: the reason. Phones: an ⓘ - a tap shows the reason
                tag = document.createElement('button');
                tag.type = 'button';
                tag.className = 's34-kf';
                tag.innerHTML = '<i>ⓘ</i><span></span>';
                tag.addEventListener('click', e => {
                    e.preventDefault();
                    e.stopPropagation();
                    tag.classList.toggle('s34-kf-open');
                });
                t.appendChild(tag);
            }
            tag.setAttribute('aria-label', why);
            tag.querySelector('span').textContent = why;
        });
    }

    // New thumbnails on a list. query: the search they came from ('' = everything,
    // null = no search - then only the score, and sizes known already, count)
    function keepFilter(thumbs, query = null) {
        if (!kfOn() || !thumbs.length) return;
        kfApply(thumbs);
        if (query != null) kfAskSizes(thumbs, query).catch(() => {});
    }
    function kfPageQuery() {
        return params.get('page') === 'post' && params.get('s') === 'list' ? (params.get('tags') || '').replace(/\+/g, ' ').trim() : null;
    }

    async function kfAskSizes(thumbs, query) {
        const min = kfSize();
        if (!min || (kfPageExempt() && thumbs[0].closest('.image-list'))) return;
        const q0 = query === 'all' ? '' : query;
        const idOf = t => parseInt(thumbPostId(t), 10) || 0;
        const todo = thumbs.filter(t => {
            const [lo, hi] = kfBoundsOf(t), s = kfScoreOf(t);
            return idOf(t) && lo < min && hi > min && !(kfScore() && s != null && s < kfScore());
        });
        if (!todo.length) return;
        if (parseInt(parseQuery(q0).f.res, 10) >= min) return; // (the search asks for that size already)
        const done = () => {
            kfApply(thumbs);
            if (CONFIG.keepStyle === 'hide') window.dispatchEvent(new CustomEvent('s34-layout-changed'));
        };

        // The same search, narrowed to these posts. Sorted by score, a page is a
        // range of scores; otherwise a range of post numbers. (rule34 takes each
        // special word once: the search's own ones make way.)
        const byScore = /(^|\s)sort:score\b/i.test(q0) && todo.every(t => kfScoreOf(t) != null);
        const word = byScore ? 'score' : 'id';
        const nums = todo.map(byScore ? kfScoreOf : idOf);
        const base = q0.replace(new RegExp('(^|\\s)-?(?:sort|height|width|' + word + '):\\S+', 'gi'), ' ').replace(/\s+/g, ' ').trim();
        if (/\(\s*~|~\s*\)|~\s*~|\(\s*\)/.test(base)) return; // (such a word stood inside "( a ~ b )")
        const q = (base + ` ${word}:>=${Math.min(...nums)} ${word}:<=${Math.max(...nums)}`).trim();

        if (hasApiKey()) {
            try {
                const posts = await apiPosts(q, 100);
                posts.forEach(p => { const side = Math.min(p.width, p.height); if (side) kfLearn(p.id, side, side + 1); });
                done();
                return;
            } catch (e) {} // (the normal page then)
        }
        let doc;
        try {
            const r = await loadPage(plainSearchUrl(`${q} height:>=${min} width:>=${min}`), 'lookup', { ms: 20000 });
            if (!r.ok) return;
            doc = new DOMParser().parseFromString(r.html, 'text/html');
        } catch (e) {
            // (a check is waiting: ask again once it's solved)
            if (e.cloudflare || e.paused) window.addEventListener('s34-cf-passed', () => { if (kfOn()) kfAskSizes(thumbs, query).catch(() => {}); }, { once: true });
            return;
        }
        const big = new Set(Array.from(doc.querySelectorAll('span.thumb')).map(idOf));
        big.forEach(id => { if (id) kfLearn(id, min, Infinity); });
        // Not on the answer = smaller. Only if the answer is complete (less than a
        // full page), and an empty one doesn't count right after a Cloudflare
        // check: rule34 sends empty pages for a while then.
        const cf = lastCheckInfo();
        const doubtful = !big.size && (!/nobody here but us chickens/i.test((doc.body || doc.documentElement).textContent) || (cf && cf.at && Date.now() - cf.at < 20 * 60000));
        if (big.size < pageStep && !doubtful) todo.forEach(t => { if (!big.has(idOf(t))) kfLearn(idOf(t), 0, min); });
        done();
    }

    // "Remove them": a filter hardly anything passes would load page after page.
    // After 5 pages in a row with nothing to show, infinite scrolling asks first.
    const KF_DRY_PAGES = 5;
    let kfDryFrom = 0;
    function kfDry() {
        if (!kfOn() || CONFIG.keepStyle !== 'hide') return false;
        const pages = Array.from(document.querySelectorAll('.image-list')).slice(kfDryFrom).slice(-KF_DRY_PAGES);
        return pages.length === KF_DRY_PAGES && pages.every(p => {
            const all = Array.from(p.querySelectorAll('span.thumb'));
            return all.some(t => t.classList.contains('s34-kf-out')) && !all.some(t => t.offsetParent !== null);
        });
    }
    function kfKeepLooking() { kfDryFrom = document.querySelectorAll('.image-list').length; }

    // Switched on / off in the View panel
    function applyKeepFilter() {
        document.documentElement.classList.toggle('s34-kf-hide', kfOn() && CONFIG.keepStyle === 'hide');
        if (unparkPages) unparkPages(); // (pages put away while scrolling)
        kfApply(Array.from(document.querySelectorAll('span.thumb.s34-kf-out, .s34-home-grid span.thumb')));
        keepFilter(allThumbs(), kfPageQuery());
        window.dispatchEvent(new CustomEvent('s34-layout-changed'));
    }
    onReady(() => setTimeout(() => {
        if (!kfOn()) return;
        try { applyKeepFilter(); } catch (e) { console.warn('[steamy34] Keep a filter:', e); }
    }, 0));

    const KF_CSS = `
        html.s34-kf-hide .image-list span.thumb.s34-kf-out:not(.s34-touched-now) { display: none !important; }
        html:not(.s34-sfw) span.thumb.s34-kf-out img { filter: grayscale(1) blur(3px) brightness(.55) !important; transition: filter .2s; }
        html:not(.s34-sfw) span.thumb.s34-kf-out:hover img { filter: grayscale(.6) brightness(.85) !important; }
        .s34-kf {
            position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 3;
            margin: 0; padding: 4px 10px; border-radius: 999px; pointer-events: none; width: max-content; max-width: calc(100% - 12px); box-sizing: border-box;
            background: rgba(0, 0, 0, .62) !important; color: #fff !important; border: 1px solid rgba(255, 255, 255, .25) !important;
            font: 700 12px/1.2 system-ui, sans-serif; letter-spacing: .3px; text-align: center; transition: opacity .15s;
        }
        .s34-kf i { display: none; font-style: normal; }
        html.s34-tx-below .image-list .s34-kf { top: calc((100% - var(--s34-strip)) / 2); }
        @media (hover: hover) { span.thumb:hover .s34-kf { opacity: 0; } }
        html.s34-selecting .s34-kf { display: none; }
        /* one label is enough: Viewed / Downloaded / Collected is there already */
        html.s34-hide-viewed .image-list .s34-was-viewed .s34-kf, html.s34-hide-downloaded .image-list .s34-was-downloaded .s34-kf,
        html.s34-hide-coll .image-list .s34-in-coll .s34-kf { display: none; }
        @media ${PHONE_MQ} {
            .s34-kf { pointer-events: auto; padding: 6px 10px; }
            .s34-kf:not(.s34-kf-open) i { display: inline; font-size: 17px; line-height: 1; }
            .s34-kf:not(.s34-kf-open) span { display: none; }
        }
    `;
    { const st = document.createElement('style'); st.id = 's34-keep-filter'; st.textContent = pageCss(KF_CSS); (document.head || document.documentElement).appendChild(st); }
