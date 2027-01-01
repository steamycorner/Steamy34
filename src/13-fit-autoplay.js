    // =====================================================================
    //  2. FIT TO VIEWPORT + 3. AUTOPLAY
    // =====================================================================

    function setupMedia() {
        const img = document.querySelector('#image');
        const video = document.querySelector('#gelcomVideoPlayer, #content video');
        const media = video || img;
        if (!media) return;

        const notice = document.querySelector('#resized_notice');
        if (notice) notice.style.display = 'none';
        // (3.19) a Discord report: a post opened in a new tab landed far down the page.
        // We scroll to the picture while it's still small; when it grows to its fitted
        // size, the browser's scroll anchoring dragged the page down by the difference.
        document.documentElement.style.setProperty('overflow-anchor', 'none');

        function getBox() {
            if (video) {
                return video.closest('.fluid_video_wrapper') ||
                       document.getElementById('fluid_video_wrapper_gelcomVideoPlayer') ||
                       video;
            }
            return img;
        }

        function getNaturalSize() {
            if (video) return { w: video.videoWidth, h: video.videoHeight };
            return { w: img.naturalWidth, h: img.naturalHeight };
        }

        // Left edge of the content column - the sidebar is only read, never changed
        function getLeftEdge() {
            const column = media.closest('.content') || getBox().parentElement;
            return column.getBoundingClientRect().left + window.scrollX; // (page coordinates: the same when the page is scrolled sideways - 3.19)
        }

        function setSize(el, w, h) {
            el.removeAttribute('width');
            el.removeAttribute('height');
            el.style.setProperty('width', w + 'px', 'important');
            el.style.setProperty('height', h + 'px', 'important');
            el.style.setProperty('max-width', 'none', 'important');
            el.style.setProperty('max-height', 'none', 'important');
            el.style.setProperty('object-fit', 'contain', 'important');
        }

        // (Beta 3.7.2) Pictures can also be shown at their real size - a click
        // on the picture switches. Videos are always fitted.
        let realSize = !!img && !video && !CONFIG.fitToScreen;
        let postZoom = 1; // (3.19) Ctrl + scroll: times the fitted size (not kept - each post opens fitted)

        function fit() {
            const { w, h } = getNaturalSize();
            if (!w || !h) return;
            if (realSize) {
                setSize(img, w, h);
                img.style.setProperty('cursor', 'zoom-out', 'important');
                return;
            }
            if (img && !video) img.style.setProperty('cursor', 'zoom-in', 'important');

            // ((4.0, #2) rule34's ad column right of the picture: the picture stops there - the page scrolled sideways)
            let rightEdge = document.documentElement.clientWidth;
            const adCol = document.querySelector('#right-col .postViewSidebarRight');
            if (adCol) { const ar = adCol.getBoundingClientRect(); if (ar.width > 0 && ar.height > 40 && ar.left + window.scrollX > getLeftEdge()) rightEdge = Math.min(rightEdge, ar.left + window.scrollX); }
            const availW = rightEdge - getLeftEdge() - CONFIG.padding;
            const availH = window.innerHeight - CONFIG.padding * 2;

            let scale = Math.min(availW / w, availH / h);
            // long strips (comics): a reading column, the page scrolls (3.19: not
            // the whole screen width any more - Ctrl + scroll makes it wider)
            if (img && !video && isLongStrip(w, h)) scale = stripWidth(availW, availH, w) / w;
            if (!CONFIG.allowUpscale) scale = Math.min(scale, 1);
            if (img && !video && !isLongStrip(w, h)) scale *= postZoom;

            const newW = Math.floor(w * scale);
            const newH = Math.floor(h * scale);

            const box = getBox();
            setSize(box, newW, newH);
            if (video && box !== video) setSize(video, newW, newH);
        }

        function scrollIntoPlace() {
            if (!CONFIG.scrollToMedia || s34EditFromLink) return;
            const top = getBox().getBoundingClientRect().top + window.scrollY - CONFIG.padding;
            window.scrollTo({ top: Math.max(0, top) });
        }

        if (img && !video && CONFIG.useOriginalImage) {
            const original = getOriginalUrl();
            if (original && img.src !== original) img.src = original;
        }

        let scrolled = false;
        function fitAndScroll() {
            fit();
            if (!scrolled && getNaturalSize().w) {
                scrolled = true;
                scrollIntoPlace();
            }
        }
        // (3.19) Until you scroll (or click / press a key) yourself, the picture stays
        // where it should be while the page settles: the picture growing to its size, the
        // tags loading above it. (A tab opened in the background settles once you look.)
        if (CONFIG.scrollToMedia && typeof ResizeObserver === 'function') {
            let yours = false, visibleAt = document.visibilityState === 'visible' ? Date.now() : 0;
            ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(ev => window.addEventListener(ev, () => { yours = true; }, { passive: true, capture: true }));
            document.addEventListener('visibilitychange', () => { if (!visibleAt && document.visibilityState === 'visible') visibleAt = Date.now(); });
            const ro = new ResizeObserver(() => {
                if (yours || (visibleAt && Date.now() - visibleAt > 5000)) { ro.disconnect(); return; }
                if (scrolled) scrollIntoPlace();
            });
            ro.observe(document.body);
            ro.observe(getBox());
            // ((4.0) and the boxes around the picture: a page with a fixed body height
            // grew inside it - steamy34's sidebar tools above the picture went unseen)
            for (let e = getBox().parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) ro.observe(e);
        }

        if (img) img.addEventListener('load', fitAndScroll);
        if (img && !video) {
            img.addEventListener('click', () => {
                const { w, h } = getNaturalSize();
                if (!w || !h) return;
                if (postZoom !== 1) { postZoom = 1; fit(); showPictureZoom(1); return; } // (zoomed with Ctrl + scroll: a click goes back to fitted)
                const before = img.getBoundingClientRect();
                realSize = !realSize;
                fit();
                // keep the top of the picture where it was
                if (realSize && before.top < 0) window.scrollTo({ top: window.scrollY + img.getBoundingClientRect().top - before.top });
            });
        }
        if (video) {
            video.addEventListener('loadedmetadata', fitAndScroll);
            [300, 1000, 2500].forEach(t => setTimeout(fit, t));
        }
        window.addEventListener('resize', fit);
        fitAndScroll();

        // (3.19, #7) Ctrl + scroll on a long strip: wider / narrower, the spot
        // under the mouse stays put. Ctrl + 0 goes back to the normal width.
        function onStrip() { const { w, h } = getNaturalSize(); return img && !video && !realSize && isLongStrip(w, h); }
        function reStrip(clientY, change) {
            const r = img.getBoundingClientRect();
            const fy = (clientY - r.top) / Math.max(1, r.height);
            change();
            fit();
            const n = img.getBoundingClientRect();
            window.scrollBy(0, n.top + fy * n.height - clientY);
        }
        if (img && !video) {
            window.addEventListener('wheel', e => {
                if (!e.ctrlKey || !img.contains(e.target)) return;
                e.preventDefault();
                if (onStrip()) reStrip(e.clientY, () => stepStripZoom(e.deltaY));
                else zoomPost(e.clientX, e.clientY, wheelZoomFactor(e.deltaY));
            }, { passive: false });
            // (3.19) any other picture: zoom, the spot under the mouse stays put
            function zoomPost(cx, cy, f) {
                const { w } = getNaturalSize();
                if (!w) return;
                const r = img.getBoundingClientRect();
                const fx = (cx - r.left) / Math.max(1, r.width), fy = (cy - r.top) / Math.max(1, r.height);
                if (realSize) { realSize = false; postZoom = 1; fit(); postZoom = Math.max(1, r.width / Math.max(1, img.getBoundingClientRect().width)); }
                postZoom = Math.min(8, Math.max(1, postZoom * f));
                if (postZoom < 1.02) postZoom = 1;
                fit();
                const n = img.getBoundingClientRect();
                window.scrollBy(n.left + fx * n.width - cx, n.top + fy * n.height - cy);
                showPictureZoom(postZoom);
            }
            postStripReset = () => {
                if (onStrip()) return stripZoom() !== 1 ? () => reStrip(innerHeight / 2, () => showStripZoom(setStripZoom(1))) : null;
                return postZoom !== 1 ? () => { postZoom = 1; fit(); showPictureZoom(1); } : null;
            };
        }

        // ---- Autoplay ----
        if (video && CONFIG.autoplay) {
            let userPaused = false;
            let started = false;

            video.addEventListener('pause', () => { if (started) userPaused = true; });
            video.addEventListener('playing', () => { started = true; userPaused = false; });

            function tryPlay() {
                if (started || userPaused || !video.paused) return;
                const p = video.play();
                if (p && p.catch) {
                    p.catch(err => {
                        if (err.name === 'NotAllowedError' && CONFIG.muteIfBlocked && !video.muted) {
                            console.log('[steamy34] Autoplay with sound blocked, playing muted.');
                            autoMute(video);
                            video.play().catch(e => console.warn('[steamy34] Autoplay failed:', e));
                        }
                    });
                }
            }

            video.autoplay = true;
            video.preload = 'auto';
            video.addEventListener('loadedmetadata', tryPlay);
            video.addEventListener('canplay', tryPlay);
            [0, 500, 1500, 3000].forEach(t => setTimeout(tryPlay, t));
        }
    }

    // (Beta 3.8.1) Blocked stays blocked: a post page with a blacklisted tag
    // is covered - the picture / video stays invisible from the start
    // (s34-post-pending, set at document-start) until the tags are checked.
    if (isPostView) {
        document.documentElement.classList.add('s34-post-pending');
        setTimeout(() => document.documentElement.classList.remove('s34-post-pending'), 5000); // (never stuck hidden)
    }
    function checkPostBlocked() {
        const root = document.documentElement;
        try {
            const tags = Array.from(document.querySelectorAll('#tag-sidebar li[class*="tag-type-"]')).map(getTagFromRow).filter(Boolean);
            const hit = poolHits(blockedTagsOf(tags), true);
            if (!hit.length) return;
            root.classList.add('s34-post-blocked');
            const media = document.querySelector('#gelcomVideoPlayer, #content video');
            const holdVideo = () => { if (media && root.classList.contains('s34-post-blocked')) { media.pause(); if (!media.muted) autoMute(media); } }; // ((3.33.2) not remembered as your choice)
            if (media) { media.autoplay = false; holdVideo(); media.addEventListener('play', holdVideo); }
            const spot = document.querySelector('.fluid_video_wrapper, #fluid_video_wrapper_gelcomVideoPlayer, #image, #gelcomVideoPlayer');
            const cover = makeBlockCover(hit, () => { root.classList.remove('s34-post-blocked'); cover.remove(); if (media) media.muted = !!getVideoPrefs().muted; });
            cover.classList.add('s34-blcover-post');
            if (spot) spot.before(cover); else (document.querySelector('#content') || document.body).prepend(cover);
        } finally {
            root.classList.remove('s34-post-pending');
        }
    }
    function makeBlockCover(hit, onShow) {
        const cover = document.createElement('div');
        cover.className = 's34-blcover';
        cover.innerHTML = '<b>Hidden</b><span>This post has a tag you blacklisted:</span><span class="s34-blcover-tags"></span><button type="button">Show anyway</button>';
        cover.querySelector('.s34-blcover-tags').textContent = hit.map(t => t.replace(/_/g, ' ')).join(', ');
        cover.querySelector('button').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); onShow(); });
        return cover;
    }
    if (isPostView) onReady(() => setTimeout(checkPostBlocked, 0)); // (after every part of the script is set up)
    if (isPostView) onReady(setupMedia);

