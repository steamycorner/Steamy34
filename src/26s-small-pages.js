    // ---- (3.32) Two small pages: Suggest an alias, and Other Sites ----
    // rule34's own form and links in a new order. Setting sitePages.
    function setupAliasForm() {
        const form = document.querySelector('#content > form'), n = form && form.querySelector('[name="tag_alias[name]"]'), a = form && form.querySelector('[name="tag_alias[alias]"]'), why = form && form.querySelector('[name="tag_alias[reason]"]');
        if (!n || !a || !why) return;
        document.documentElement.classList.add('s34-aliaspg');
        const word = (field, text) => { const l = form.querySelector('label[for="' + field.id + '"]'); if (l) l.textContent = text; const tr = field.closest('tr'); if (tr) tr.classList.add('s34-al-' + (field === n ? 'from' : field === a ? 'to' : 'why')); };
        word(n, 'This tag'); word(a, 'becomes'); word(why, 'Why');
        const h = form.querySelector('h4'), send = form.querySelector('input[type="submit"]');
        if (h) h.textContent = 'Suggest an alias';
        if (send) send.value = 'Send suggestion';
    }
    function setupFriendsPage() {
        const sec = Array.from(document.querySelectorAll('div.section')).find(s => /our friends/i.test((s.querySelector('h4') || {}).textContent || ''));
        if (!sec) return;
        const grid = newEl('div', 's34-fr-grid');
        let card = null;
        Array.from(sec.querySelectorAll(':scope > p')).forEach(p => {
            const logo = p.querySelector('a[href] > img');
            if (logo) {
                const link = logo.parentElement;
                let host = '';
                try { host = new URL(link.href).hostname.replace(/^www\./, ''); } catch (e) {}
                card = newEl('div', 's34-fr-card');
                p.classList.add('s34-fr-logo');
                const name = newEl('a', 's34-fr-name', (host || 'Open') + ' ↗');
                name.href = link.href; name.target = '_blank'; name.rel = 'noopener';
                card.append(p, name);
                grid.appendChild(card);
            } else if (card && p.textContent.trim()) card.appendChild(p);
        });
        if (grid.children.length < 2) return;
        sec.querySelectorAll(':scope > br, :scope > p').forEach(b => { if (b.nodeName === 'BR' || !b.textContent.trim()) b.remove(); });
        sec.appendChild(grid);
        sec.classList.add('s34-fr');
        document.documentElement.classList.add('s34-friendspg');
        const st = document.createElement('style');
        st.id = 's34-friends';
        st.textContent = pageCss(FRIENDS_CSS);
        document.head.appendChild(st);
    }
    const FRIENDS_CSS = `
        html.s34-friendspg div[style*="width"]:has(> .s34-fr):not(#_#_#_) { width: auto !important; max-width: 1000px; margin: 10px auto 30px !important; padding: 0 !important; background: none !important; border: 0 !important; text-align: left; }
        .s34-fr:not(#_#_#_) { padding: 0 !important; margin: 0 !important; border: 0 !important; }
        .s34-fr > h4:not(#_#_#_) { font-size: 22px !important; font-weight: 800; margin: 0 0 14px !important; }
        .s34-fr-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 12px; }
        .s34-fr-card { position: relative; padding: 0 0 14px; overflow: hidden; border-radius: 14px; background-color: var(--s34-panel, #1c1c20) !important; border: 1px solid var(--s34-border, #33333b) !important; }
        .s34-fr-card:hover { border-color: #8b3dff !important; }
        .s34-fr-card > p { margin: 0 !important; padding: 0 14px; font-size: 12.5px; line-height: 1.45; color: var(--s34-muted, #9a9aa3) !important; }
        .s34-fr-card > p.s34-fr-logo { height: 110px; padding: 10px; margin: 0 0 12px !important; box-sizing: border-box; background-color: var(--s34-panel-2, #26262c) !important; }
        .s34-fr-card > p.s34-fr-logo > a { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; }
        .s34-fr-card > p.s34-fr-logo img { max-width: 100% !important; max-height: 90px !important; width: auto; height: auto; object-fit: contain; }
        .s34-fr-name { display: block; padding: 0 14px 3px; font-size: 14px; font-weight: 700; text-decoration: none !important; }
        .s34-fr-name::after { content: ''; position: absolute; inset: 0; }
        .s34-fr-card > p:not(.s34-fr-logo) a { position: relative; z-index: 1; }
        @media (max-width: 760px), (pointer: coarse) and (max-width: 1000px) {
            html.s34-friendspg div[style*="width"]:has(> .s34-fr):not(#_#_#_) { margin: 10px 10px 24px !important; }
            .s34-fr-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
            .s34-fr-name { overflow-wrap: anywhere; }
        }
    `;
    const ALIAS_CSS = `
        html.s34-aliaspg #content > form { max-width: 640px !important; margin: 10px 0 30px !important; padding: 24px 28px !important; box-sizing: border-box; border-radius: 18px; background-color: var(--s34-panel, #1c1c20) !important; border: 1px solid var(--s34-border, #33333b) !important; }
        html.s34-aliaspg #content > form > h4 { font-size: 22px !important; font-weight: 800; margin: 0 0 4px !important; }
        html.s34-aliaspg #content > form > p { margin: 0 0 18px !important; font-size: 13.5px; color: var(--s34-muted, #9a9aa3) !important; }
        html.s34-aliaspg #content > form table, html.s34-aliaspg #content > form tr, html.s34-aliaspg #content > form :is(th, td) { display: block; width: 100% !important; padding: 0 !important; margin: 0; background: none !important; border: 0 !important; box-sizing: border-box; }
        html.s34-aliaspg #content > form tbody { display: grid; grid-template-columns: minmax(0, 1fr) 20px minmax(0, 1fr); gap: 14px 12px; }
        html.s34-aliaspg #content > form tr { grid-column: 1 / -1; }
        html.s34-aliaspg #content > form tr.s34-al-from { grid-column: 1; }
        html.s34-aliaspg #content > form tr.s34-al-to { grid-column: 3; position: relative; }
        html.s34-aliaspg #content > form tr.s34-al-to::before { content: '→'; position: absolute; left: -32px; bottom: 7px; width: 20px; text-align: center; font-size: 18px; color: var(--s34-muted, #9a9aa3); }
        html.s34-aliaspg #content > form th { margin: 0 0 5px !important; text-align: left; font: 600 13px system-ui, sans-serif; }
        html.s34-aliaspg #content > form :is(input[type="text"], textarea) { display: block; width: 100%; max-width: none !important; box-sizing: border-box; padding: 9px 12px !important; border-radius: 10px; font-size: 14px; }
        html.s34-aliaspg #content > form textarea { min-height: 84px; }
        html.s34-aliaspg #content > form input[type="submit"] { padding: 9px 22px !important; height: auto; border-radius: 12px; border: 0 !important; font: 700 14px system-ui, sans-serif; cursor: pointer; background: linear-gradient(135deg, #ff5f8f, #8b3dff) !important; color: #fff !important; }
        @media (max-width: 760px), (pointer: coarse) and (max-width: 1000px) {
            html.s34-aliaspg #content > form { margin: 10px !important; padding: 18px !important; }
            html.s34-aliaspg #content > form tbody { grid-template-columns: minmax(0, 1fr); }
            html.s34-aliaspg #content > form :is(tr.s34-al-from, tr.s34-al-to) { grid-column: 1; }
            html.s34-aliaspg #content > form tr.s34-al-to::before { display: none; }
        }
    `;
    if (CONFIG.sitePages && params.get('page') === 'alias' && params.get('s') === 'add') {
        const st = document.createElement('style');
        st.id = 's34-alias-form';
        st.textContent = pageCss(ALIAS_CSS);
        (document.head || document.documentElement).appendChild(st);
        onReady(() => { try { setupAliasForm(); } catch (e) { console.warn('[steamy34] Suggest an alias:', e); } });
    }
    if (CONFIG.sitePages && /link\.php$/i.test(location.pathname)) onReady(() => { try { setupFriendsPage(); } catch (e) { console.warn('[steamy34] Other Sites:', e); } });

