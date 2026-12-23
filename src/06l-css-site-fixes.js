    // ---- (3.31) Rule34's own page parts that clashed with steamy34 (page check) ----
    // Mostly phones: rule34 sends those its mobile.css, which hides columns and
    // paints light grey buttons.
    const SITE_FIX_CSS = `
        /* your recent favourites on a profile: side by side, not one long column */
        #content > div[style*="float"]:has(> .image-list) { width: 100%; }

        @media (max-width: 760px), (pointer: coarse) and (max-width: 1000px) {
            /* Find source / Similar / Upscale under a post: rule34's grey gradient hid the words */
            .link-list > * { border-top: 0 !important; }
            .link-list a, .link-list a:hover {
                margin: 6px 0 !important; padding: 0 14px !important; line-height: 44px !important; border-radius: 10px;
                background: var(--s34-panel-2, #26262c) !important; border: 1px solid var(--s34-border, #33333b) !important;
                color: var(--s34-fg, #dcdce0) !important; font-weight: 600; text-decoration: none !important;
            }
            /* previous / tag search / next: one straight line */
            #navlinksContainer { display: flex !important; flex-flow: row nowrap !important; align-items: center !important; justify-content: space-between !important; gap: 10px; }
            #navlinksContainer > div { flex: 0 1 auto !important; width: auto !important; min-width: 0; margin: 0 !important; overflow-wrap: anywhere; }
            #navlinksContainer > div:has(> #prev_search_link, > #next_search_link) { flex: none !important; }
            #navlinksContainer a { white-space: nowrap; padding: 8px 0; display: inline-block; }

            /* My Mail: title and time are back (rule34 hides both) - every message a card */
            html:not(.s34-mailpg) :is(#pminbox, #pmoutbox) table.highlightable, html:not(.s34-mailpg) :is(#pminbox, #pmoutbox) table.highlightable tbody { display: block !important; width: 100% !important; }
            html:not(.s34-mailpg) :is(#pminbox, #pmoutbox) table.highlightable tr.tableheader { display: none !important; }
            html:not(.s34-mailpg) :is(#pminbox, #pmoutbox) table.highlightable tr:not(.tableheader) {
                display: grid !important; grid-template-columns: auto auto 1fr auto; gap: 4px 10px; align-items: baseline; margin: 0 0 8px; padding: 12px 14px;
                background-color: var(--s34-panel, #1c1c20) !important; border: 1px solid var(--s34-border, #33333b) !important; border-radius: 12px;
            }
            html:not(.s34-mailpg) :is(#pminbox, #pmoutbox) table.highlightable tr td:nth-child(n) { display: block !important; width: auto !important; height: auto !important; min-width: 0; margin: 0 !important; padding: 0 !important; border: 0 !important; background: none !important; }
            html:not(.s34-mailpg) :is(#pminbox, #pmoutbox) table.highlightable tr td:nth-child(1) { grid-area: 1 / 1; }
            html:not(.s34-mailpg) :is(#pminbox, #pmoutbox) table.highlightable tr td:nth-child(1):empty { display: none !important; }
            html:not(.s34-mailpg) :is(#pminbox, #pmoutbox) table.highlightable tr td:nth-child(4) { grid-area: 1 / 2 / 2 / 5; font-size: 15px; font-weight: 700; overflow-wrap: anywhere; }
            html:not(.s34-mailpg) :is(#pminbox, #pmoutbox) table.highlightable tr td:nth-child(2) { grid-area: 2 / 2; }
            html:not(.s34-mailpg) :is(#pminbox, #pmoutbox) table.highlightable tr td:nth-child(3) { grid-area: 2 / 3; }
            html:not(.s34-mailpg) :is(#pminbox, #pmoutbox) table.highlightable tr td:nth-child(3)::before { content: '→ '; opacity: .6; }
            html:not(.s34-mailpg) :is(#pminbox, #pmoutbox) table.highlightable tr td:nth-child(5) { grid-area: 2 / 4; font-size: 12px; color: var(--s34-muted, #9a9aa3) !important; }

            /* the Tags list's search: the enlarged round buttons sat on their words */
            html.s34-listpg #content form input[type="radio"] { margin: 10px 10px 10px 14px; }

            /* typing fields: under 16px an iPhone zooms the page in */
            html:root:root:root :is(textarea, select, input:is(:not([type]), [type="text"], [type="search"], [type="password"], [type="email"], [type="url"], [type="number"])) { font-size: 16px !important; }
        }

        /* list pages: rule34's grey bar behind the column names made them unreadable */
        html.s34-listpg #content tr.tableheader, html.s34-listpg #content thead tr { background: none !important; }

        /* Tags, Artists, Wiki, Aliases: the search row in steamy34's look */
        @media (min-width: 761px) {
            html.s34-listpg #content form { margin: 8px 0 14px; }
            html.s34-listpg #content form :is(input[type="text"], input[type="search"], input:not([type]), select) {
                width: min(420px, 100%); box-sizing: border-box; padding: 8px 12px !important; border-radius: 10px; font-size: 14px;
                background-color: var(--s34-panel, #1c1c20) !important; border: 1px solid var(--s34-border, #33333b) !important; color: var(--s34-fg, #dcdce0) !important;
            }
            html.s34-listpg #content form select { width: auto; }
            html.s34-listpg #content form input[type="submit"] {
                padding: 8px 20px !important; border-radius: 10px; border: 0 !important; font: 700 14px system-ui, sans-serif; cursor: pointer;
                background: linear-gradient(135deg, #ff5f8f, #8b3dff) !important; color: #fff !important;
            }
            html.s34-listpg #content form table.form { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; width: auto !important; margin: 0; }
            html.s34-listpg #content form table.form :is(tbody, tfoot, tr) { display: contents; }
            html.s34-listpg #content form table.form tfoot td { order: 2; }
            html.s34-listpg #content form table.form tfoot td:empty { display: none; }
            html.s34-listpg #content form table.form :is(th, td) { width: auto; padding: 0 !important; background: none !important; border: 0 !important; vertical-align: middle; }
        }
    `;

