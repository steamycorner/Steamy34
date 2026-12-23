    // ---- (3.32) A profile: name on top, the numbers as tiles, favourites under it ----
    // rule34's table is read and its links are moved into the new places. Works on
    // anyone's profile. Setting sitePages.
    function setupProfilePage() {
        if (!CONFIG.sitePages || params.get('page') !== 'account' || params.get('s') !== 'profile' || document.querySelector('.s34-pf')) return;
        const title = document.querySelector('#content > h2'), table = document.querySelector('#content table.highlightable');
        if (!title || !table) return;
        const rows = Array.from(table.rows).filter(r => r.cells.length > 1).map(r => ({ key: r.cells[0].textContent.trim(), cell: r.cells[1], text: r.cells[1].textContent.replace(/\s+/g, ' ').trim() }));
        if (rows.length < 4) return;
        const row = k => rows.find(r => r.key.toLowerCase() === k);
        const pf = newEl('div', 's34-pf'), head = newEl('div', 's34-pf-head'), who = newEl('div', 's34-pf-who');
        const name = title.textContent.trim(), level = row('level'), since = row('join date');
        who.append(newEl('b', '', name), newEl('small', '', [level && level.text, since && 'since ' + since.text].filter(Boolean).join(' · ')));
        head.append(letterAvatar(name, 's34-pf-av'), who);
        const button = (r, label) => { const a = r && r.cell.querySelector('a[href]'); if (!a) return; a.textContent = label; a.className = 's34-pf-btn'; head.appendChild(a); };
        button(row('contact'), '✉ Send mail');
        const record = row('record'), noted = record && !/^\(?\s*add\s*\)?$/i.test(record.text);
        if (!noted) button(record, '⚑ Leave a record');
        const tiles = newEl('div', 's34-pf-tiles'), extra = newEl('dl', 's34-pf-extra');
        // the numbers people look for first
        const first = ['favorites', 'posts', 'comments'];
        const rank = r => { const i = first.indexOf(r.key.toLowerCase()); return i < 0 ? 9 : i; };
        rows.filter(r => /^\d[\d,.]*$/.test(r.text) && !(r.text === '0' && /deleted/i.test(r.key))).sort((a, b) => rank(a) - rank(b)).forEach(r => {
            const t = newEl('div', 's34-pf-tile' + (r.text === '0' ? ' s34-zero' : '')), b = newEl('b');
            b.append(...r.cell.childNodes);
            t.append(b, newEl('small', '', r.key));
            tiles.appendChild(t);
        });
        // anything else that says something (favourite tags, a record)
        rows.filter(r => !r.cell.closest('.s34-pf') && r.cell.childNodes.length && !/^(contact|level|join date)$/i.test(r.key) && (r !== record || noted) && !/^(none|)$/i.test(r.text) && !/^\d[\d,.]*$/.test(r.text)).forEach(r => {
            const dd = newEl('dd'); dd.append(...r.cell.childNodes);
            extra.append(newEl('dt', '', r.key), dd);
        });
        pf.append(head, tiles);
        if (extra.children.length) pf.appendChild(extra);
        title.before(pf);
        document.documentElement.classList.add('s34-pfp');
        title.classList.add('s34-pf-old');
        table.classList.add('s34-pf-old');
        // "See all" beside the headings of the two picture rows
        const favs = tiles.querySelector('a[href*="page=favorites"]');
        document.querySelectorAll('#content > div:has(> .image-list) > h4').forEach(h => {
            let a = h.querySelector('a');
            if (a) a.textContent = 'See all ›';
            else if (favs && /favou?rites/i.test(h.textContent)) { a = newEl('a', '', 'See all ›'); a.href = favs.href; h.appendChild(a); }
            h.parentElement.classList.add('s34-pf-pics');
        });
    }
    onReady(() => { try { setupProfilePage(); } catch (e) { console.warn('[steamy34] Profile:', e); } });

    // ---- (3.32) My Mail: every message a row with its title first ----
    // Inbox and outbox. Same rule: rule34's own rows and links, only moved around.
    function setupMailPage() {
        const box = document.querySelector('#pminbox, #pmoutbox');
        if (!CONFIG.sitePages || params.get('page') !== 'gmail' || !box || document.querySelector('.s34-ml-bar')) return;
        const sent = box.id === 'pmoutbox', table = box.querySelector('table.highlightable');
        if (!table) return;
        const names = Array.from((table.querySelector('tr.tableheader') || table.rows[0]).cells).map(c => c.textContent.trim().toLowerCase());
        const at = k => names.indexOf(k);
        const iFrom = at('from'), iTo = at('to'), iTitle = names.findIndex(n => /title|subject/.test(n)), iWhen = names.findIndex(n => /when|date|sent/.test(n));
        if (iTitle < 0) return; // (rule34 changed the table - leave it alone)
        const rows = Array.from(table.rows).filter(r => !r.classList.contains('tableheader') && r.cells.length >= names.length);
        document.documentElement.classList.add('s34-mailpg');
        rows.forEach(r => {
            const c = r.cells, who = c[sent ? iTo : iFrom], other = c[sent ? iFrom : iTo];
            r.classList.add('s34-ml-row');
            c[iTitle].classList.add('s34-ml-title');
            if (iWhen >= 0) c[iWhen].classList.add('s34-ml-when');
            if (other) other.classList.add('s34-ml-hide');
            if (who) {
                who.classList.add('s34-ml-who');
                who.dataset.s34Pre = sent ? 'to' : 'from';
                const cell = document.createElement('td');
                cell.className = 's34-ml-av';
                cell.appendChild(letterAvatar(who.textContent));
                r.prepend(cell);
            }
            // (no unread mail was there to look at when this was made: bold or "unread" / "new" in its markup)
            const mark = r.className + ' ' + Array.from(r.querySelectorAll('[class]')).map(e => e.getAttribute('class')).join(' ');
            if (/(^|[\s_-])(unread|new)([\s_-]|$)/i.test(mark) || r.querySelector('td > b, td > strong, a > b, b > a, strong > a') || /bold/.test(r.getAttribute('style') || '')) r.classList.add('s34-ml-new');
        });
        const bar = newEl('div', 's34-ml-bar'), foot = box.querySelector('#footer'), write = foot && foot.querySelector('a[href*="s=send_pm"]');
        bar.appendChild(newEl('b', '', 'My Mail'));
        [['Inbox', 'list', !sent], ['Sent', 'outbox', sent]].forEach(([label, s, on]) => {
            const a = newEl('a', 's34-ml-tab' + (on ? ' s34-on' : ''), label);
            a.href = 'index.php?page=gmail&s=' + s;
            if (on) a.setAttribute('aria-current', 'page');
            bar.appendChild(a);
        });
        if (write) { write.textContent = '✎ Write a message'; write.className = 's34-ml-write'; bar.appendChild(write); }
        box.prepend(bar);
        const h = box.querySelector(':scope > h4');
        if (h) h.classList.add('s34-ml-hide');
        if (foot && !Array.from(foot.querySelectorAll('a')).some(a => !/page=gmail(&|$)/.test(a.getAttribute('href') || ''))) foot.classList.add('s34-ml-hide');
        if (!rows.length) box.appendChild(newEl('p', 's34-ml-empty', sent ? 'You haven\'t sent any messages yet.' : 'No messages. All quiet here.'));
    }
    onReady(() => { try { setupMailPage(); } catch (e) { console.warn('[steamy34] My Mail:', e); } });

    const PFM_CSS = `
        /* (3.32) profile */
        html.s34-pfp .s34-pf-old { display: none !important; }
        html.s34-pfp .s34-pf, html.s34-pfp #content > .s34-pf-pics { max-width: 1000px; }
        .s34-pf { margin: 4px 0 0; }
        .s34-pf-head { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 14px; padding: 18px; border-radius: 16px; background-color: var(--s34-panel, #1c1c20) !important; border: 1px solid var(--s34-border, #33333b) !important; }
        .s34-pf-av { --s: 58px; }
        .s34-pf-who { flex: 1; min-width: 150px; }
        .s34-pf-who b { display: block; font-size: 22px; font-weight: 800; overflow-wrap: anywhere; }
        .s34-pf small { font-size: 12.5px; color: var(--s34-muted, #9a9aa3) !important; }
        .s34-pf .s34-pf-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 8px 16px; box-sizing: border-box; border-radius: 10px; white-space: nowrap; font: 700 13px system-ui, sans-serif; text-decoration: none !important;
            color: var(--s34-fg, #dcdce0) !important; background-color: var(--s34-panel-2, #26262c) !important; border: 1px solid var(--s34-border, #33333b) !important; }
        .s34-pf .s34-pf-btn:hover { border-color: #8b3dff !important; }
        .s34-pf-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 8px; margin-top: 8px; }
        .s34-pf-tile { position: relative; padding: 12px 14px; border-radius: 12px; background-color: var(--s34-panel, #1c1c20) !important; border: 1px solid var(--s34-border, #33333b) !important; }
        .s34-pf-tile b { display: block; font-size: 20px; font-weight: 800; }
        .s34-pf-tile b a { color: inherit !important; text-decoration: none !important; }
        .s34-pf-tile b a::after { content: ''; position: absolute; inset: 0; }
        .s34-pf-tile:has(a):hover { border-color: #8b3dff !important; }
        .s34-pf-tile.s34-zero b { opacity: .45; }
        .s34-pf-extra { display: grid; grid-template-columns: max-content 1fr; gap: 6px 16px; margin: 8px 0 0; padding: 14px 18px; border-radius: 12px; font-size: 13.5px; background-color: var(--s34-panel, #1c1c20) !important; border: 1px solid var(--s34-border, #33333b) !important; }
        .s34-pf-extra dt { color: var(--s34-muted, #9a9aa3) !important; }
        .s34-pf-extra dd { margin: 0; overflow-wrap: anywhere; }
        html.s34-pfp #content > .s34-pf-pics { float: none !important; clear: both; width: 100% !important; margin: 24px 0 0 !important; }
        html.s34-pfp #content > .s34-pf-pics > h4 { display: flex; justify-content: space-between; align-items: baseline; font-size: 16px !important; font-weight: 800; margin: 0 0 10px !important; }
        html.s34-pfp #content > .s34-pf-pics > h4 a { font-size: 13px; text-decoration: none !important; }
        html.s34-pfp .s34-pf-pics > .image-list:has(> .thumb) { display: grid !important; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px !important; width: 100% !important; }
        html.s34-pfp .s34-pf-pics > .image-list::after { display: none !important; }
        html.s34-pfp .s34-pf-pics > .image-list > span.thumb { width: auto !important; min-width: 0 !important; max-width: none !important; height: auto !important; aspect-ratio: 1 / 1; margin: 0 !important; }

        /* (3.32) My Mail */
        html.s34-mailpg .s34-ml-hide, html.s34-mailpg :is(#pminbox, #pmoutbox) > br, html.s34-mailpg :is(#pminbox, #pmoutbox) tr.tableheader { display: none !important; }
        html.s34-mailpg :is(#pminbox, #pmoutbox) { max-width: 860px; }
        .s34-ml-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin: 4px 0 12px; }
        .s34-ml-bar > b { font-size: 22px; font-weight: 800; margin-right: 8px; }
        .s34-ml-bar > a { display: inline-flex; align-items: center; justify-content: center; min-height: 34px; padding: 7px 14px; box-sizing: border-box; border-radius: 10px; font: 600 13px system-ui, sans-serif; text-decoration: none !important;
            color: var(--s34-fg, #dcdce0) !important; background-color: var(--s34-panel, #1c1c20) !important; border: 1px solid var(--s34-border, #33333b) !important; }
        .s34-ml-bar > a.s34-on { background-color: var(--s34-panel-2, #26262c) !important; border-color: currentColor !important; }
        .s34-ml-bar > a.s34-ml-write { margin-left: auto; font-weight: 700; background: linear-gradient(135deg, #ff5f8f, #8b3dff) !important; border-color: transparent !important; color: #fff !important; }
        html.s34-mailpg :is(#pminbox, #pmoutbox) table.highlightable, html.s34-mailpg :is(#pminbox, #pmoutbox) table.highlightable tbody { display: block !important; width: 100% !important; margin: 0; border: 0 !important; background: none !important; }
        html.s34-mailpg :is(#pminbox, #pmoutbox) table.highlightable tr.s34-ml-row { position: relative; display: grid !important; grid-template-columns: 34px minmax(0, 1fr) auto; gap: 1px 12px; align-items: center; margin: 0 0 6px; padding: 11px 16px; border-radius: 12px;
            background: var(--s34-panel, #1c1c20) !important; border: 1px solid var(--s34-border, #33333b) !important; }
        html.s34-mailpg :is(#pminbox, #pmoutbox) table.highlightable tr.s34-ml-row:hover { border-color: #8b3dff !important; }
        html.s34-mailpg :is(#pminbox, #pmoutbox) table.highlightable tr.s34-ml-row td:nth-child(n) { display: block !important; width: auto !important; height: auto !important; min-width: 0; margin: 0 !important; padding: 0 !important; border: 0 !important; background: none !important; }
        html.s34-mailpg :is(#pminbox, #pmoutbox) table.highlightable tr.s34-ml-row td:nth-child(n):is(:empty, .s34-ml-hide) { display: none !important; }
        html.s34-mailpg .s34-ml-row > .s34-ml-av { grid-area: 1 / 1 / 3 / 2; --s: 34px; line-height: 0; }
        html.s34-mailpg .s34-ml-row > .s34-ml-title { grid-area: 1 / 2; font-size: 14.5px; overflow-wrap: anywhere; }
        html.s34-mailpg .s34-ml-row > .s34-ml-title a { color: var(--s34-fg, #dcdce0) !important; text-decoration: none !important; }
        html.s34-mailpg .s34-ml-row > .s34-ml-title a:first-of-type::after { content: ''; position: absolute; inset: 0; } /* (the whole row opens it) */
        html.s34-mailpg .s34-ml-row > .s34-ml-who { grid-area: 2 / 2; font-size: 12.5px; color: var(--s34-muted, #9a9aa3) !important; }
        html.s34-mailpg .s34-ml-row > .s34-ml-who::before { content: attr(data-s34-pre) ' '; }
        html.s34-mailpg .s34-ml-row > .s34-ml-who a { position: relative; z-index: 1; }
        html.s34-mailpg .s34-ml-row > .s34-ml-when { grid-area: 1 / 3 / 3 / 4; font-size: 12.5px; color: var(--s34-muted, #9a9aa3) !important; }
        html.s34-mailpg .s34-ml-row > td:not([class*="s34-ml-"]) { grid-column: 2 / -1; position: relative; z-index: 1; } /* (a tick box, if rule34 has one there) */
        html.s34-mailpg :is(#pminbox, #pmoutbox) table.highlightable tr.s34-ml-row.s34-ml-new { box-shadow: inset 3px 0 0 #ff5f8f; }
        html.s34-mailpg .s34-ml-row.s34-ml-new > .s34-ml-title { font-weight: 800; }
        .s34-ml-empty { padding: 34px 16px !important; margin: 0 !important; text-align: center; border-radius: 12px; color: var(--s34-muted, #9a9aa3) !important; background-color: var(--s34-panel, #1c1c20) !important; border: 1px solid var(--s34-border, #33333b) !important; }
        @media (max-width: 760px), (pointer: coarse) and (max-width: 1000px) {
            .s34-pf { margin: 4px 10px 0; }
            .s34-pf-who { flex: 1 1 calc(100% - 80px); }
            .s34-pf .s34-pf-btn { flex: 1; min-height: 42px; }
            .s34-pf-tiles { grid-template-columns: repeat(3, minmax(0, 1fr)); }
            html.s34-pfp #content > .s34-pf-pics { width: auto !important; margin: 24px 10px 0 !important; }
            html.s34-pfp .s34-pf-pics > .image-list:has(> .thumb) { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px !important; }
            html.s34-mailpg :is(#pminbox, #pmoutbox) { margin: 0 10px; }
            .s34-ml-bar > b { width: 100%; }
            .s34-ml-bar > a { min-height: 42px; }
            html.s34-mailpg :is(#pminbox, #pmoutbox) table.highlightable tr.s34-ml-row { padding: 12px; }
        }
    `;
    if (CONFIG.sitePages && (params.get('page') === 'gmail' || (params.get('page') === 'account' && params.get('s') === 'profile'))) {
        const st = document.createElement('style');
        st.id = 's34-profile-mail';
        st.textContent = pageCss(PFM_CSS);
        (document.head || document.documentElement).appendChild(st);
    }

