    // ---- (3.22) Tag counter: how well tagged a post is ----
    // A small "🏷 42" on thumbnails (and on the cards of the versions fan), and a
    // summary on top of the post page's tag list and the popup's tags:
    // "42 tags" with a bar and how many of each type. Dupes or versions of the
    // same picture: the best-tagged one is seen at a glance.
    // Colour: under 10 tags amber (barely tagged), 10–24 neutral, 25+ green.
    // Setting tagCount: 'always' | 'hover' | 'off'.
    const TC_META = /^(score|rating|id|width|height|parent|md5|status|user|sort|source|date|updated):/;
    const TC_ICON = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.4" fill="currentColor"/></svg>';
    const TC_TYPES = [['artist', 'artist', 'artists'], ['character', 'character', 'characters'], ['copyright', 'series', 'series'], ['general', 'general', 'general'], ['metadata', 'meta', 'meta']];

    function thumbTagCount(thumb) {
        const img = thumb && thumb.querySelector('img');
        if (!img) return 0;
        return thumbTags(img).trim().split(' ').filter(t => t && !TC_META.test(t)).length;
    }

    function tagTier(n) { return n < 10 ? 'low' : n < 25 ? 'mid' : 'good'; }

    function tagCountTitle(n) {
        return n + (n === 1 ? ' tag' : ' tags') + (n < 10 ? ' – barely tagged' : n < 25 ? '' : ' – well tagged');
    }

    function addTagCounts(thumbs) {
        if (!CONFIG.tagCount || CONFIG.tagCount === 'off') return;
        (thumbs || document.querySelectorAll('.image-list span.thumb, span.thumb')).forEach(thumb => {
            if (thumb.querySelector(':scope > .s34-tc')) return;
            const n = thumbTagCount(thumb);
            if (!n) return;
            const b = document.createElement('span');
            b.className = 's34-tc s34-tc-' + tagTier(n);
            b.innerHTML = TC_ICON;
            b.append(String(n));
            b.title = tagCountTitle(n);
            thumb.appendChild(b);
        });
    }

    // counts: { type: number } -> the summary block (or null with no tags)
    function tagSummaryEl(counts, tag) {
        const total = Object.values(counts).reduce((a, b) => a + b, 0);
        if (!total) return null;
        const el = document.createElement(tag || 'div');
        el.className = 's34-tagsum s34-tc-' + tagTier(total);
        el.title = tagCountTitle(total);
        const head = document.createElement('div');
        head.className = 's34-tagsum-head';
        const big = document.createElement('b');
        big.innerHTML = TC_ICON;
        big.append(total + (total === 1 ? ' tag' : ' tags'));
        const word = document.createElement('span');
        word.className = 's34-tagsum-word';
        word.textContent = total < 10 ? 'barely tagged' : total < 25 ? 'tagged' : 'well tagged';
        head.append(big, word);
        const bar = document.createElement('div');
        bar.className = 's34-tagsum-bar';
        // a full bar at 40 tags
        const fill = document.createElement('i');
        fill.style.width = Math.min(100, Math.round(total / 40 * 100)) + '%';
        bar.appendChild(fill);
        const types = document.createElement('div');
        types.className = 's34-tagsum-types';
        const known = TC_TYPES.map(t => t[0]);
        TC_TYPES.concat(Object.keys(counts).filter(k => !known.includes(k)).map(k => [k, k, k])).forEach(([key, one, many]) => {
            const n = counts[key];
            if (!n) return;
            const s = document.createElement('span');
            s.className = 's34-tagsum-t s34-tagsum-' + key;
            s.textContent = n + ' ' + (n === 1 ? one : many);
            types.appendChild(s);
        });
        el.append(head, bar, types);
        return el;
    }

    function postPageTagCounts(doc) {
        const counts = {};
        (doc || document).querySelectorAll('#tag-sidebar li[class*="tag-type-"]').forEach(row => {
            const m = row.className.match(/tag-type-([a-z]+)/);
            if (m && getTagFromRow(row)) counts[m[1]] = (counts[m[1]] || 0) + 1;
        });
        return counts;
    }

    function setupPostTagSummary() {
        if (!CONFIG.tagCount || CONFIG.tagCount === 'off' || !isPostView) return;
        const list = document.querySelector('#tag-sidebar');
        if (!list || list.querySelector(':scope > .s34-tagsum')) return;
        const el = tagSummaryEl(postPageTagCounts(document), 'li');
        if (el) list.insertBefore(el, list.firstChild);
    }

    // the popup: on top of its tags (counts from what the popup knows)
    function addPopupTagSummary(box, groups) {
        if (!CONFIG.tagCount || CONFIG.tagCount === 'off' || !box) return;
        const counts = {};
        Object.keys(groups || {}).forEach(k => { if (groups[k] && groups[k].length) counts[k] = groups[k].length; });
        const el = tagSummaryEl(counts);
        if (el) box.insertBefore(el, box.firstChild);
    }

    const TC_CSS = `
        .s34-tc { position: absolute; right: 6px; bottom: 6px; z-index: 4; display: inline-flex; align-items: center; gap: 3px;
            padding: 2px 6px; border-radius: 99px; background-color: rgba(20,20,24,0.82) !important; color: #e8e8ee !important;
            font: 700 10.5px/1.4 system-ui, -apple-system, Segoe UI, sans-serif; pointer-events: auto; cursor: default; transition: opacity .15s; }
        .s34-tc svg { flex: none; opacity: .8; }
        .s34-tc.s34-tc-low { color: #ffc46b !important; }
        .s34-tc.s34-tc-good { color: #7ee07e !important; }
        html.s34-tc-hover span.thumb .s34-tc { opacity: 0; }
        html.s34-tc-hover span.thumb:hover .s34-tc { opacity: 1; }
        html.s34-selecting .image-list span.thumb .s34-tc { display: none !important; }
        /* "Below the picture": the ♥ and marks sit in the strip, the top right corner is free */
        html.s34-tx-below span.thumb .s34-tc { bottom: auto; top: 6px; }
        @media ${typeof THUMB_NO_HOVER === 'string' ? THUMB_NO_HOVER : '(hover: none)'} {
            html.s34-tc-hover span.thumb .s34-tc { opacity: 1; }
        }
        .s34-vfan-card .s34-tc { right: 6px; top: 6px; bottom: auto; }

        /* (strong selectors: the tag list's group-title rules and the dark mode's "no backgrounds" must not reach it) */
        html body .s34-tagsum, html body #tag-sidebar > li.s34-tagsum { flex-basis: 100%; box-sizing: border-box; margin: 0 0 8px !important; padding: 8px 10px !important; border-radius: 10px;
            background-color: var(--s34-panel-2, #26262c) !important; border: 1px solid var(--s34-border, rgba(255,255,255,.1)) !important; list-style: none !important; cursor: default; }
        html body .s34-tagsum .s34-tagsum-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
        html body .s34-tagsum .s34-tagsum-head b { display: inline-flex !important; align-items: center; gap: 5px; margin: 0 !important; text-transform: none !important; letter-spacing: 0 !important;
            font: 700 13px/1.3 system-ui, -apple-system, Segoe UI, sans-serif !important; color: var(--s34-fg, #e8e8ee) !important; }
        html body .s34-tagsum .s34-tagsum-head b svg { width: 13px; height: 13px; }
        html body .s34-tagsum .s34-tagsum-word { font: 600 11px/1.3 system-ui, sans-serif !important; color: var(--s34-muted, #9a9aa6) !important; }
        html body .s34-tagsum.s34-tc-low .s34-tagsum-word { color: #e0a040 !important; }
        html body .s34-tagsum.s34-tc-good .s34-tagsum-word { color: #4cbf6a !important; }
        html body .s34-tagsum .s34-tagsum-bar { height: 4px; margin: 6px 0; border-radius: 99px; background-color: rgba(127,127,140,.25) !important; overflow: hidden; }
        html body .s34-tagsum .s34-tagsum-bar i { display: block; height: 100%; border-radius: inherit; background-color: #8a8a96 !important; }
        html body .s34-tagsum.s34-tc-low .s34-tagsum-bar i { background-color: #e0a040 !important; }
        html body .s34-tagsum.s34-tc-good .s34-tagsum-bar i { background-color: #4cbf6a !important; }
        html body .s34-tagsum .s34-tagsum-types { display: flex; flex-wrap: wrap; gap: 3px 10px; font: 600 11px/1.4 system-ui, sans-serif !important; }
        html body .s34-tagsum .s34-tagsum-artist { color: var(--s34-t-artist, #ff8a80) !important; }
        html body .s34-tagsum .s34-tagsum-character { color: var(--s34-t-char, #7ee07e) !important; }
        html body .s34-tagsum .s34-tagsum-copyright { color: var(--s34-t-copy, #d68cff) !important; }
        html body .s34-tagsum .s34-tagsum-general { color: var(--s34-t-gen, #8ab4f8) !important; }
        html body .s34-tagsum .s34-tagsum-metadata { color: var(--s34-t-meta, #ffb86b) !important; }
        html body .s34-pv-tags > .s34-tagsum { margin: 2px 0 10px !important; }
        html.s34-theme-white { --s34-t-artist: #b3261e; --s34-t-char: #1e7b34; --s34-t-copy: #7b2fa8; --s34-t-gen: #2c5fcc; --s34-t-meta: #a35400; --s34-t-sticky: #b3245a; }
        html.s34-theme-white body .s34-tagsum.s34-tc-low .s34-tagsum-word { color: #a35400 !important; }
        html.s34-theme-white body .s34-tagsum.s34-tc-good .s34-tagsum-word { color: #1e7b34 !important; }
    `;
    if (CONFIG.tagCount && CONFIG.tagCount !== 'off') {
        const st = document.createElement('style');
        st.id = 's34-tag-count';
        st.textContent = TC_CSS;
        (document.head || document.documentElement).appendChild(st);
        if (CONFIG.tagCount === 'hover') document.documentElement.classList.add('s34-tc-hover');
    }
    onReady(() => setTimeout(() => {
        try { setupPostTagSummary(); addTagCounts(); } catch (e) { console.warn('[steamy34] Tag counter:', e); }
    }, 0));
