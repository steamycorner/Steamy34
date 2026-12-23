    // ---- (3.32) Comments under a post, as speech bubbles ----
    // The same look as the Comments page (26h). rule34's own links are moved, not
    // copied: voting, reporting, sorting, Edit and Respond run rule34's own code
    // (it finds its parts by their ids - sc…, rc…, rcl…, ci - so those all stay).
    // Each comment keeps its #c… box: rule34 shows and hides ignored ones by it.
    // Setting sitePages.
    function letterAvatar(name, cls) {
        const t = String(name || '').trim(), av = document.createElement('span');
        av.className = 's34-lav' + (cls ? ' ' + cls : '');
        av.setAttribute('aria-hidden', 'true');
        av.textContent = (t[0] || '?').toUpperCase();
        let h = 0;
        for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) % 360; // (the same colour for the same name, every time)
        av.style.setProperty('--h', h);
        return av;
    }
    function newEl(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }
    function setupPostComments() {
        if (!CONFIG.sitePages || !isPostView || document.querySelector('.s34-pc-bar')) return;
        const wrap = document.querySelector('#post-comments'), list = wrap && wrap.querySelector('#comment-list');
        if (!list) return;
        const items = Array.from(list.children).filter(x => /^c\d+$/.test(x.id) && x.querySelector(':scope > .col1') && x.querySelector(':scope > .col2'));
        const direct = Array.from(list.childNodes).filter(n => n.nodeType === 3);
        const count = (direct.map(n => n.textContent).join(' ').match(/(\d+)\s+comments?/i) || [])[1];

        // The bar on top: how many, the order, Edit and Respond
        const bar = newEl('div', 's34-pc-bar');
        bar.appendChild(newEl('b', '', count == null ? 'Comments' : count + (count === '1' ? ' comment' : ' comments')));
        const hiddenLink = list.querySelector(':scope > #ci');
        const sort = list.querySelector('a[onclick*="comments_direction"]');
        if (sort) {
            const line = sort.parentElement, newest = /newest/i.test(line.textContent);
            sort.textContent = (newest ? 'Newest first' : 'Oldest first') + ' ⇅';
            sort.classList.add('s34-pc-sort');
            bar.appendChild(sort);
            if (line !== list) line.remove();
        }
        if (hiddenLink) {
            bar.appendChild(hiddenLink);
            // (rule34 writes the number once its script has gone through the comments)
            const none = () => hiddenLink.classList.toggle('s34-pc-none', !hiddenLink.dataset.s34Had && /\(\s*0 hidden/.test(hiddenLink.textContent));
            const watch = () => { if (!/\(\s*0 hidden/.test(hiddenLink.textContent)) hiddenLink.dataset.s34Had = '1'; none(); };
            watch();
            new MutationObserver(watch).observe(hiddenLink, { childList: true, characterData: true, subtree: true });
        }
        bar.appendChild(newEl('span', 's34-pc-gap'));
        const links = document.querySelector('.image-sublinks');
        if (links) {
            const rest = Array.from(links.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent.replace(/[|\s]+/g, ' ').trim()).filter(Boolean).join(' ');
            links.querySelectorAll('a').forEach(a => {
                const on = a.getAttribute('onclick') || '';
                a.classList.add('s34-pc-btn');
                if (/toggleEditForm/.test(on)) a.textContent = '✎ Edit post';
                else if (/toggleCommentForm/.test(on)) { a.textContent = '💬 Write a comment'; a.classList.add('s34-pc-main'); }
                bar.appendChild(a);
            });
            if (rest) bar.appendChild(newEl('small', '', rest)); // ("Create an account to comment")
            links.classList.add('s34-pc-moved');
        }
        // above rule34's two forms, so they open between the buttons and the comments
        const form = document.querySelector('#edit-form, #comment_form');
        if (form && form.parentElement === wrap.parentElement) form.before(bar); else wrap.before(bar);

        // rule34's own count line (now in the bar); its other texts stay ("Nobody here…")
        direct.forEach(n => { if (/^\s*(\d+\s+comments?)?\s*$/i.test(n.textContent)) n.remove(); });
        list.querySelectorAll(':scope > br').forEach(b => b.remove());

        items.forEach(c => {
            const head = c.querySelector(':scope > .col1'), text = c.querySelector(':scope > .col2'), id = c.id.slice(1);
            const name = head.querySelector('a[href*="s=profile"]') || newEl('span', '', head.textContent.split('>>')[0].trim() || 'Anonymous');
            const when = (head.textContent.match(/\d{4}-\d\d-\d\d( \d\d:\d\d)?/) || [''])[0];
            const score = head.querySelector('#sc' + id), up = head.querySelector('a[onclick*="vote("]');
            const box = newEl('div', 's34-pc'), main = newEl('div', 's34-pc-body'), top = newEl('div', 's34-pc-top');
            name.classList.add('s34-pc-name');
            top.appendChild(name);
            const date = newEl('small', '', when.slice(0, 10));
            if (when) date.title = when;
            top.append(date, newEl('small', 's34-pc-id', '#' + id));
            const acts = newEl('span', 's34-pc-acts');
            head.querySelectorAll('a').forEach(a => {
                if (a === up || a === score) return;
                if (a.id === 'rcl' + id) a.textContent = 'Report';
                acts.appendChild(a); // (Report, its "Reported" note, and whatever else rule34 offers, e.g. on your own)
            });
            top.appendChild(acts);
            text.classList.add('s34-pc-text');
            while (text.lastChild && (text.lastChild.nodeName === 'BR' || (text.lastChild.nodeType === 3 && !text.lastChild.textContent.trim()))) text.lastChild.remove();
            main.append(top, text);
            box.append(letterAvatar(name.textContent, 's34-pc-av'), main);
            if (score) {
                const v = newEl('div', 's34-pc-vote');
                if (up) { up.textContent = '▲'; up.setAttribute('aria-label', 'Vote up'); v.appendChild(up); }
                v.appendChild(score);
                box.appendChild(v);
            }
            head.remove();
            c.querySelectorAll(':scope > hr').forEach(x => x.remove());
            c.prepend(box);
        });
        document.documentElement.classList.add('s34-pcs');
    }
    onReady(() => setTimeout(() => { try { setupPostComments(); } catch (e) { console.warn('[steamy34] Comments under a post:', e); } }, 0));

    const PC_CSS = `
        .s34-lav { flex: none; width: var(--s, 28px); height: var(--s, 28px); border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
            font: 800 calc(var(--s, 28px) * .45)/1 system-ui, sans-serif; color: #fff !important; background-color: hsl(var(--h, 300), 55%, 33%) !important; }
        html.s34-pcs .s34-pc-moved, html.s34-pcs .s34-pc-none { display: none !important; }
        html.s34-pcs .s34-pc-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; max-width: 900px; margin: 14px 0; text-align: left; }
        html.s34-pcs .s34-pc-bar > b { font-size: 18px; font-weight: 800; }
        html.s34-pcs .s34-pc-bar > :is(a:not(.s34-pc-btn), small) { font-size: 13px; color: var(--s34-muted, #9a9aa3) !important; text-decoration: none !important; }
        html.s34-pcs .s34-pc-bar > a:not(.s34-pc-btn):hover { color: var(--s34-fg, #dcdce0) !important; }
        html.s34-pcs .s34-pc-gap { flex: 1; }
        html.s34-pcs .s34-pc-btn { display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; min-height: 36px; padding: 8px 16px; border-radius: 10px; white-space: nowrap;
            font: 700 13px system-ui, sans-serif; text-decoration: none !important; color: var(--s34-fg, #dcdce0) !important;
            background: var(--s34-panel-2, #26262c) !important; border: 1px solid var(--s34-border, #33333b) !important; }
        html.s34-pcs .s34-pc-btn.s34-pc-main { background: linear-gradient(135deg, #ff5f8f, #8b3dff) !important; border-color: transparent !important; color: #fff !important; }
        html.s34-pcs #comment_form { max-width: 900px; margin: 0 0 18px; text-align: left; }
        html.s34-pcs #comment_form table, html.s34-pcs #comment_form tbody, html.s34-pcs #comment_form tr, html.s34-pcs #comment_form td { display: block; width: 100% !important; padding: 0 !important; margin: 0 0 6px; background: none !important; border: 0 !important; box-sizing: border-box; }
        html.s34-pcs #comment_form textarea { width: 100%; box-sizing: border-box; min-height: 110px; padding: 11px 14px !important; border-radius: 12px; font: 14px/1.5 system-ui, sans-serif; }
        html.s34-pcs #comment_form input[type="submit"] { padding: 9px 20px !important; height: auto; border: 0 !important; border-radius: 10px; font: 700 14px system-ui, sans-serif; cursor: pointer;
            background: linear-gradient(135deg, #ff5f8f, #8b3dff) !important; color: #fff !important; }
        html.s34-pcs #post-comments { width: auto !important; max-width: 900px; float: none !important; }
        html.s34-pcs #comment-list { width: auto !important; max-width: 900px; text-align: left; }
        html.s34-pcs .s34-pc { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto; gap: 10px; align-items: start; margin: 0 0 14px; }
        html.s34-pcs .s34-pc-top { display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px 9px; margin-bottom: 4px; }
        html.s34-pcs .s34-pc-name { font-weight: 700; font-size: 13.5px; text-decoration: none !important; overflow-wrap: anywhere; }
        html.s34-pcs .s34-pc-top small { font-size: 12px; color: var(--s34-muted, #9a9aa3) !important; }
        html.s34-pcs .s34-pc-acts { margin-left: auto; display: inline-flex; gap: 10px; font-size: 12px; }
        html.s34-pcs .s34-pc-acts a { color: var(--s34-muted, #9a9aa3) !important; text-decoration: none !important; }
        html.s34-pcs .s34-pc-acts a:hover { color: var(--s34-fg, #dcdce0) !important; }
        html.s34-pcs .s34-pc-acts a:empty { display: none; }
        html.s34-pcs .s34-pc-text { float: none !important; width: auto !important; margin: 0 !important; padding: 10px 14px !important; border-radius: 4px 14px 14px 14px; font-size: 13.5px; line-height: 1.5; overflow-wrap: anywhere;
            background-color: var(--s34-panel-2, #26262c) !important; border: 1px solid var(--s34-border, #33333b) !important; }
        html.s34-pcs .s34-pc-vote { position: relative; min-width: 38px; margin-top: 22px; padding: 6px 4px; box-sizing: border-box; border-radius: 10px; text-align: center; line-height: 1.25;
            background-color: var(--s34-panel, #1c1c20) !important; border: 1px solid var(--s34-border, #33333b) !important; }
        html.s34-pcs .s34-pc-vote > a { display: block; font-size: 13px; font-weight: 700; text-decoration: none !important; color: var(--s34-fg, #dcdce0) !important; }
        html.s34-pcs .s34-pc-vote > a[onclick] { font-size: 11px; color: var(--s34-muted, #9a9aa3) !important; }
        html.s34-pcs .s34-pc-vote > a[onclick]::after { content: ''; position: absolute; inset: 0; } /* (the whole little box votes) */
        html.s34-pcs .s34-pc-vote:hover { border-color: #8b3dff !important; }
        @media (max-width: 760px), (pointer: coarse) and (max-width: 1000px) {
            html.s34-pcs .s34-pc-bar { margin: 14px 8px; }
            html.s34-pcs .s34-pc-gap { flex: 1 1 100%; height: 0; }
            html.s34-pcs .s34-pc-bar > b { flex: 1; }
            html.s34-pcs .s34-pc-btn { flex: 1 1 40%; min-height: 42px; }
            html.s34-pcs :is(#comment-list, #comment_form) { margin-left: 8px; margin-right: 8px; }
            html.s34-pcs .s34-pc-id { display: none; }
            html.s34-pcs .s34-pc-vote { padding: 9px 4px; }
        }
        html.s34-sfw-text :is(.s34-pc-text, .s34-pc-name, .s34-pc-av) { filter: blur(5px) !important; user-select: none; }
    `;
    if (CONFIG.sitePages && (isPostView || /^(account|gmail)$/.test(params.get('page') || ''))) {
        const st = document.createElement('style');
        st.id = 's34-post-comments';
        st.textContent = pageCss(PC_CSS);
        (document.head || document.documentElement).appendChild(st);
    }

