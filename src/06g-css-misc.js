    const MISC_CSS = `
        /* Private notes (3.18) - pins. Colours from variables on the layer (13b-notes - not recoloured); !important where Steamy34's general button / field styles would win */
        .s34-notes { position: fixed !important; z-index: 60 !important; pointer-events: none !important; font-family: system-ui, -apple-system, Segoe UI, sans-serif !important; }
        .s34-pv-overlay .s34-notes { z-index: 5 !important; }
        .s34-pv-overlay.s34-pv-blocked .s34-notes { display: none !important; }
        .s34-notes.s34-notes-draw { pointer-events: auto !important; cursor: crosshair !important; box-shadow: inset 0 0 0 2px var(--s34n-acc) !important; }
        .s34-pin { position: absolute !important; width: 0 !important; height: 0 !important; }
        .s34-pin-num { position: absolute !important; left: -13px !important; top: -13px !important; width: 26px !important; height: 26px !important; box-sizing: border-box !important; display: flex !important; align-items: center !important; justify-content: center !important; background: var(--s34n-acc) !important; color: var(--s34n-on-acc) !important; border: 2px solid var(--s34n-line) !important; border-radius: 0 !important; font: 800 12px/1 system-ui, sans-serif !important; cursor: pointer !important; pointer-events: auto !important; box-shadow: 0 0 0 1px var(--s34n-hair), 0 6px 16px var(--s34n-shadow) !important; transition: transform .12s !important; user-select: none !important; }
        .s34-pin-num:hover, .s34-pin-num:focus-visible, .s34-pin-editing .s34-pin-num { transform: scale(1.15) !important; outline: none !important; }
        .s34-pin-num:focus-visible, .s34-note-btn:focus-visible, .s34-note-editor textarea:focus-visible { outline: 2px solid #ff3df2 !important; outline-offset: 2px !important; }
        .s34-pin-text { position: absolute !important; left: 20px !important; top: -13px !important; z-index: 2 !important; width: max-content !important; min-width: 60px !important; max-width: 280px !important; padding: 6px 11px !important; box-sizing: border-box !important; background: var(--s34n-glass) !important; color: var(--s34n-text) !important; border: 1px solid var(--s34n-edge) !important; border-left: 3px solid var(--s34n-acc) !important; font: 13px/1.45 system-ui, sans-serif !important; white-space: pre-wrap !important; word-break: break-word !important; box-shadow: 0 14px 36px var(--s34n-shadow) !important; -webkit-backdrop-filter: blur(10px) !important; backdrop-filter: blur(10px) !important; pointer-events: none !important; opacity: 0 !important; transform: translateX(-4px) !important; transition: opacity .15s, transform .15s !important; }
        .s34-pin-left .s34-pin-text { left: auto !important; right: 20px !important; border-left: 1px solid var(--s34n-edge) !important; border-right: 3px solid var(--s34n-acc) !important; transform: translateX(4px) !important; }
        .s34-pin-num:hover + .s34-pin-text, .s34-pin-num:focus-visible + .s34-pin-text { opacity: 1 !important; transform: none !important; }
        .s34-pin-editing .s34-pin-text { display: none !important; }
        .s34-notes-hint { position: absolute !important; left: 50% !important; top: 12px !important; transform: translateX(-50%) !important; padding: 7px 12px !important; background: var(--s34n-glass) !important; color: var(--s34n-text) !important; border: 1px solid var(--s34n-edge) !important; font: 12px system-ui, sans-serif !important; white-space: nowrap !important; pointer-events: none !important; box-shadow: 0 10px 30px var(--s34n-shadow) !important; -webkit-backdrop-filter: blur(10px) !important; backdrop-filter: blur(10px) !important; }
        .s34-notes-hint b { color: var(--s34n-acc) !important; font-weight: 700 !important; }
        .s34-note-editor { position: absolute !important; z-index: 3 !important; width: 260px !important; margin: 22px 0 0 -13px !important; padding: 12px !important; box-sizing: border-box !important; background: var(--s34n-glass) !important; border: 1px solid var(--s34n-edge) !important; border-top: 3px solid var(--s34n-acc) !important; box-shadow: 0 24px 70px var(--s34n-shadow) !important; -webkit-backdrop-filter: blur(12px) !important; backdrop-filter: blur(12px) !important; pointer-events: auto !important; cursor: auto !important; }
        .s34-note-editor.s34-ed-left { margin-left: -247px !important; }
        .s34-note-editor.s34-ed-up { margin-top: 0 !important; transform: translateY(calc(-100% - 22px)) !important; }
        .s34-note-ed-head { display: flex !important; align-items: baseline !important; justify-content: space-between !important; gap: 8px !important; margin-bottom: 8px !important; color: var(--s34n-text) !important; font: 700 13px system-ui, sans-serif !important; }
        .s34-note-ed-head span { color: var(--s34n-muted) !important; font: 400 11px system-ui, sans-serif !important; }
        .s34-note-editor textarea { display: block !important; width: 100% !important; box-sizing: border-box !important; resize: vertical !important; min-height: 64px !important; margin: 0 !important; padding: 8px 10px !important; background: var(--s34n-field) !important; color: var(--s34n-text) !important; border: 1px solid var(--s34n-edge) !important; border-radius: 0 !important; box-shadow: none !important; font: 13px/1.5 system-ui, sans-serif !important; outline: none !important; }
        .s34-note-editor textarea:focus { border-color: var(--s34n-acc) !important; }
        .s34-note-editor textarea::placeholder { color: var(--s34n-muted) !important; }
        .s34-note-ed-row { display: flex !important; gap: 6px !important; margin-top: 10px !important; }
        .s34-note-btn { flex: 1 !important; padding: 7px 0 !important; text-align: center !important; border: 1px solid var(--s34n-edge) !important; background: var(--s34n-field) !important; color: var(--s34n-text) !important; font: 600 12px system-ui, sans-serif !important; cursor: pointer !important; user-select: none !important; }
        .s34-note-btn:hover, .s34-note-btn:focus-visible { border-color: var(--s34n-muted) !important; }
        .s34-note-btn.s34-note-save { flex: 1.4 !important; background: var(--s34n-acc) !important; border-color: transparent !important; color: var(--s34n-on-acc) !important; }
        .s34-note-btn.s34-note-del:hover { border-color: var(--s34n-danger) !important; color: var(--s34n-danger) !important; }
        .s34-note-ed-keys { margin-top: 8px !important; color: var(--s34n-muted) !important; font: 11px system-ui, sans-serif !important; }
        /* the mark on thumbnails of posts with your notes */
        .s34-note-mark { position: absolute; left: 6px; bottom: 6px; z-index: 4; display: inline-flex; align-items: center; gap: 3px; height: 20px; min-width: 20px; padding: 0 5px; box-sizing: border-box; justify-content: center; background: var(--s34n-acc, #ff3df2) !important; color: var(--s34n-on-acc, #fff) !important; border: 1.5px solid rgba(255, 255, 255, .9); box-shadow: 0 1px 4px rgba(0, 0, 0, .45); font: 800 10px/1 system-ui, sans-serif; pointer-events: auto; cursor: default; transition: opacity .15s; }
        .s34-note-mark svg { display: block; color: inherit !important; }
        .s34-note-mark b { font-weight: 800; color: inherit !important; }
        span.thumb:hover .s34-note-mark { opacity: 0; pointer-events: none; }
        html.s34-tx-below span.thumb .s34-note-mark { bottom: calc(var(--s34-strip) + 6px); }
        html.s34-tx-below span.thumb:hover .s34-note-mark { opacity: 1; }
        html.s34-selecting .image-list span.thumb .s34-note-mark { display: none !important; }
        .s34-note-pagebtn { display: block; width: 100%; margin: 6px 0; padding: 7px 10px; box-sizing: border-box; border: 1px solid rgba(255, 255, 255, .14); border-radius: 0; background: #241d2b; color: #f2eef7; font: 600 12px system-ui, sans-serif; text-align: left; cursor: pointer; }
        .s34-note-pagebtn:hover { border-color: rgba(255, 61, 242, .6); }
        /* Saved search: "+N new" */
        .s34-sb-new {
            display: inline-block;
            margin-right: 5px;
            padding: 0 5px;
            border-radius: 4px;
            background-color: #e0457b !important;
            color: #fff !important;
            font-size: 10px;
            font-weight: 700;
            line-height: 16px;
        }

        /* Censored mode (X): every picture and video blurred - Steamy34's
           own little icons (data: pictures) stay sharp. clip-path keeps the
           blur inside each picture's box. --s34-blur grows with the size on
           screen (20d-screenshot-mode.js) - 24px until it's measured. */
        html.s34-sfw img:not([src^="data:"]),
        html.s34-sfw video,
        html.s34-sfw canvas {
            filter: blur(var(--s34-blur, 24px)) saturate(.6) !important;
            clip-path: inset(0) !important;
        }
        /* (Beta 3.16.3) ...tag words: only artist / character / series / meta stay
           readable - general tags and ones of unknown type are blurred (20d) */
        html.s34-sfw .s34-chip:not(.s34-chip-artist):not(.s34-chip-character):not(.s34-chip-copyright):not(.s34-chip-metadata) .s34-chip-name,
        html.s34-sfw #tag-sidebar li:not(.tag-type-artist):not(.tag-type-character):not(.tag-type-copyright):not(.tag-type-metadata) > a,
        html.s34-sfw .s34-blm-chip:not(.s34-blm-artist):not(.s34-blm-character):not(.s34-blm-copyright):not(.s34-blm-metadata) .s34-blm-name,
        html.s34-sfw :is(.s34-pill, .s34-ft-chip):not(.s34-pill-artist):not(.s34-pill-character):not(.s34-pill-copyright):not(.s34-pill-metadata) :is(.s34-pill-text, .s34-ft-name),
        html.s34-sfw .s34-sfw-word {
            filter: blur(5px) !important;
            user-select: none;
        }
        /* ...and comments: text and names (setting censorComments) - in the
           popup and on the site's own post pages */
        html.s34-sfw-text :is(.s34-cm-text, .s34-cm-user, .s34-cm-avatar, #comment-list [id^="cbody"], #comment-list .col1 a) {
            filter: blur(5px) !important;
            user-select: none;
        }
        /* (Beta 3.17.2, #16) the feedback note: bottom right, goes after 10 s (the line shows it) */
        .s34-fb-nudge { position: fixed; right: 18px; bottom: 18px; z-index: 100002; width: 300px; max-width: calc(100vw - 36px); box-sizing: border-box;
            display: grid; gap: 4px; padding: 12px 14px 14px; overflow: hidden;
            background-color: #1c1c20 !important; border: 1px solid #33333a !important; box-shadow: 0 12px 32px rgba(0,0,0,.55);
            font: 13px/1.4 system-ui, -apple-system, Segoe UI, sans-serif; color: #dcdce0 !important;
            opacity: 0; transform: translateY(10px); transition: opacity .25s ease, transform .25s ease; }
        .s34-fb-nudge.s34-show { opacity: 1; transform: none; }
        .s34-fb-nudge b { color: #fff !important; font-size: 13.5px; }
        .s34-fb-nudge span { color: #a9a9b3 !important; }
        .s34-fb-row { display: flex; align-items: center; gap: 8px; margin-top: 6px; }
        a.s34-fb-go:is(:link, :visited) { flex: 1; display: inline-flex; justify-content: center; align-items: center; height: 30px; background: linear-gradient(135deg, #ff5f8f, #8b3dff) !important; color: #fff !important; font-weight: 700; text-decoration: none; }
        .s34-fb-nudge .s34-fb-x { width: 30px; height: 30px; padding: 0 !important; border: 1px solid #3a3a44 !important; background: transparent !important; color: #a9a9b3 !important; cursor: pointer; }
        .s34-fb-nudge .s34-fb-x:hover { color: #fff !important; }
        .s34-fb-time { position: absolute; left: 0; bottom: 0; height: 2px; width: 100%; background: linear-gradient(90deg, #ff5f8f, #8b3dff); transform-origin: left; animation: s34-fb-time 10s linear forwards; }
        .s34-fb-nudge:hover .s34-fb-time { animation-play-state: paused; }
        @keyframes s34-fb-time { from { transform: scaleX(1); } to { transform: scaleX(0); } }
        @media (max-width: 760px) { .s34-fb-nudge { right: 12px; bottom: 76px; } }
        /* "Info for a bug report" window */
        .s34-debug-win .s34-win-body { display: flex; flex-direction: column; gap: 12px; }
        .s34-debug-text {
            margin: 0;
            padding: 10px 12px;
            max-height: 44vh;
            overflow: auto;
            white-space: pre-wrap;
            word-break: break-word;
            border-radius: 8px;
            border: 1px solid #2e2e36 !important;
            background-color: #121216 !important;
            color: #dcdce0 !important;
            font: 12px/1.5 ui-monospace, Consolas, monospace;
            user-select: text;
        }
        .s34-debug-how { margin: 0; font-size: 12.5px; line-height: 1.5; opacity: .85; }
        .s34-debug-foot { display: flex; justify-content: flex-end; }
        .s34-debug-foot button {
            height: 32px;
            padding: 0 18px !important;
            border-radius: 8px;
            border: none !important;
            background: linear-gradient(135deg, #ffb347, #ff5f8f) !important;
            color: #fff !important;
            font: 600 13px system-ui, -apple-system, Segoe UI, sans-serif;
            cursor: pointer;
        }
        .s34-sfw-label {
            position: fixed;
            right: 12px;
            bottom: 12px;
            z-index: 100000;
            display: inline-flex;
            align-items: center;
            gap: 7px;
            height: 28px;
            padding: 0 6px 0 11px !important;
            border-radius: 999px;
            border: 1px solid rgba(255,255,255,0.18) !important;
            background-color: rgba(18,18,22,0.9) !important;
            color: #e8e8ee !important;
            font: 600 12px system-ui, -apple-system, Segoe UI, sans-serif;
            cursor: pointer;
            box-shadow: 0 4px 14px rgba(0,0,0,0.35);
        }
        .s34-sfw-label span { color: inherit !important; }
        @media (max-width: 760px) { .s34-sfw-label { bottom: 76px; } } /* above the messages on phones */
        .s34-sfw-label kbd {
            padding: 1px 6px;
            border-radius: 4px;
            background-color: rgba(255,255,255,0.14) !important;
            color: #fff !important;
            font: 700 11px system-ui, sans-serif;
        }

        /* Ad spaces with an ad blocker on (right column, the box above the
           posts) - posts use the space */
        .s34-empty-col { display: none !important; }
        /* Until the check (ad blocker seen last time): out of the layout */
        html.s34-adcol-early .content ~ span:has(.postListSidebarRight),
        html.s34-adcol-early .content ~ .postListSidebarRight,
        html.s34-adcol-early :is(span, div):has(~ .image-list):has(ins):not([class*="s34-"]) {
            position: absolute !important;
            visibility: hidden !important;
            pointer-events: none !important;
        }

        /* Small icon buttons (popup ✕ ? Theater, message ✕, window ✕): real
           buttons for the keyboard, but without the page's button look */
        .s34-pv-top .s34-pv-iconbtn,
        .s34-pv-top .s34-pv-iconbtn:hover {
            background: transparent !important;
            margin: 0 !important;
            font: inherit;
            line-height: 1;
            cursor: pointer;
        }
        .s34-pv-top .s34-pv-close, .s34-pv-top .s34-pv-theaterbtn { border: none !important; padding: 0 6px !important; }
        .s34-pv-top .s34-pv-close { font-size: 18px; }
        .s34-pv-top .s34-pv-help { padding: 0 !important; font-size: 13px; font-weight: 800; }
        .s34-cf-panel .s34-close { border: none !important; }
        /* Keyboard focus: a clear ring (mouse clicks don't show it) */
        .s34-pv-iconbtn:focus-visible, .s34-toast-close:focus-visible, .s34-close:focus-visible,
        .s34-gear:focus-visible, .s34-blbtn:focus-visible, .s34-dl-btn:focus-visible,
        .s34-menu-btn:focus-visible, .s34-menu-list a:focus-visible {
            outline: 2px solid #b48cff !important;
            outline-offset: 2px;
        }

        /* Phones: one Menu button (on the banner) + side panel */
        html.s34-phone-menu label.tlabel { display: none !important; }
        html.s34-phone-menu #header { position: relative; }
        .s34-menu-btn {
            position: absolute;
            top: 15px;
            right: 12px;
            z-index: 60;
            width: 42px;
            height: 42px;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 0 !important;
            border-radius: 13px !important;
            background-color: rgba(16,16,20,0.72) !important;
            border: 1px solid rgba(255,255,255,0.22) !important;
            color: #f4f4f6 !important; /* follows the colour mode (pure #fff wouldn't) */
            backdrop-filter: blur(8px);
            box-shadow: 0 4px 14px rgba(0,0,0,0.35);
            cursor: pointer;
        }
        .s34-menu-btn svg { display: block; color: inherit !important; }
        .s34-menu-btn.s34-menu-btn-fixed { position: fixed; top: 10px; right: 10px; z-index: 9990; }
        /* Steamy34's own tools: hidden, shown inside the menu panel */
        .s34-menu-tools { display: none; }
        .s34-menu .s34-menu-tools { display: flex; flex-direction: column; gap: 8px; }
        .s34-menu .s34-menu-tools > * { margin: 0 !important; }
        .s34-menu .s34-menu-tools .s34-tipslink { justify-content: space-around; }
        /* Icons on dark buttons keep the button's colour (White mode would
           otherwise paint them dark - dark on dark) */
        .s34-fav-btn svg, .s34-dl-mark svg, .s34-pv-tbar svg { color: inherit !important; }
        .s34-vopt-tools { display: grid; grid-template-columns: 1fr 1fr 2fr; gap: 6px; flex: 0 0 100%; margin-top: 0; }
        .s34-vopt-tools button { height: 28px; padding: 0 8px; border-radius: 8px; border: 1px solid rgba(255,255,255,.14) !important; background: rgba(255,255,255,.04) !important; color: inherit !important; font: 600 12px system-ui, sans-serif; cursor: pointer; white-space: nowrap; }
        .s34-vopt-tools button.s34-on { border-color: #8ab4f8 !important; color: #cfe0ff !important; }
        /* ...and the shapes inside them: the colour-mode rule paints every
           element grey, which turned favourited hearts grey instead of red */
        .s34-fav-btn svg *, .s34-pv-fav svg *, .s34-dl-mark svg *, .s34-pv-tbar svg * { color: inherit !important; }
        .s34-menu-overlay {
            position: fixed;
            inset: 0;
            z-index: 100002;
            background-color: rgba(0,0,0,0.5) !important;
            opacity: 0;
            transition: opacity .18s;
        }
        .s34-menu-overlay.s34-show { opacity: 1; }
        .s34-menu {
            position: absolute;
            top: 0;
            right: 0;
            bottom: 0;
            width: min(320px, 86vw);
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
            gap: 6px;
            padding: 14px 14px 28px;
            overflow-y: auto;
            background-color: #17161c !important;
            border-left: 1px solid rgba(255,255,255,0.08) !important;
            box-shadow: -20px 0 50px rgba(0,0,0,0.5);
            transform: translateX(100%);
            transition: transform .2s ease;
            font: 14px/1.3 system-ui, -apple-system, Segoe UI, sans-serif;
            text-align: left;
        }
        .s34-menu-overlay.s34-show .s34-menu { transform: none; }
        .s34-menu-head { display: flex; align-items: center; justify-content: space-between; padding: 2px 4px 6px; }
        .s34-menu-head b { font-size: 19px; font-weight: 800; color: #f2f2f6 !important; }
        .s34-menu .s34-menu-x {
            width: 38px; height: 38px; padding: 0 !important; border-radius: 11px;
            border: none !important; background-color: rgba(255,255,255,0.07) !important;
            color: #e8e8ee !important; font-size: 15px; cursor: pointer;
        }
        .s34-menu-label {
            margin: 12px 4px 4px;
            font-size: 10.5px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #ff8fa3 !important;
        }
        .s34-menu-list { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
        .s34-menu .s34-menu-list a {
            display: flex;
            align-items: center;
            min-height: 44px;
            padding: 0 12px;
            border-radius: 12px;
            text-decoration: none !important;
            font-weight: 600;
            overflow-wrap: anywhere;
            color: #e8e8ee !important;
            background-color: rgba(255,255,255,0.045) !important;
            border: 1px solid rgba(255,255,255,0.08) !important;
        }
        .s34-menu .s34-menu-list a:active { background-color: rgba(255,255,255,0.1) !important; }
        .s34-menu .s34-menu-list a.s34-on {
            background: linear-gradient(135deg, rgba(255,95,143,0.3), rgba(139,61,255,0.3)) !important;
            border-color: rgba(255,143,176,0.55) !important;
            color: #ffd6e6 !important;
        }

    `;

