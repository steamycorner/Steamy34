
    // =====================================================================
    //  Sharp pictures on phones (Beta 3.34.1, a Discord bug report). On a
    //  computer, hovering a thumbnail shows the full picture. Phones have no
    //  hover, and there one post often fills the whole width: rule34's small
    //  thumbnail (250 px) was stretched to four times its size. Now posts that
    //  come on screen get rule34's medium picture (its "sample") on top.
    //  The address comes from the thumbnail - no post page is loaded.
    //
    //  Long strips (3.36, T30), on every device: rule34's thumbnail of one is
    //  only a few pixels wide, and the tile showed a stretched piece of its
    //  middle. They get the medium picture too, shown from the top, and a fade
    //  in the accent colour at the bottom says that it goes on (.s34-long).
    // =====================================================================
    const SHARP_AT_ONCE = 3;    // pictures loading at the same time
    const SHARP_GIVE_UP = 6;    // posts in a row without one: stop for this page
    let sharpSeen = null, sharpBusy = 0, sharpMissed = 0;
    const sharpQueue = [];

    const sharpPhone = () => NO_HOVER || isPhoneLayout();
    const sharpOn = () => CONFIG.sharpThumbs && sharpPhone() && !vpSaveData();
    // (long strips: on a computer always, on a phone the setting counts)
    const sharpStripOn = () => (CONFIG.sharpThumbs || !sharpPhone()) && !vpSaveData();

    const THUMB_STRIP = 3;          // this many times taller than wide = a long strip
    const SHARP_MAX_PX = 80e6;      // a bigger picture than this is not put into a tile
    const isStripThumb = img => !!img.naturalWidth && img.naturalHeight / img.naturalWidth >= THUMB_STRIP;
    // Does the tile cut its picture? (not with rule34's own grid or "Whole image")
    const thumbIsCropped = t => !t.closest('.image-list') || (CONFIG.thumbGrid && !(CONFIG.thumbLayout === 'grid' && CONFIG.thumbFit === 'contain'));

    // Same address as the thumbnail, other folder. Small pictures have no
    // sample - there the original is the medium one.
    function sharpCandidates(img) {
        let u;
        try { u = new URL(img.getAttribute('src') || '', location.href); } catch (e) { return []; }
        const m = u.pathname.match(/\/thumbnails\/+(\d+)\/+thumbnail_([0-9a-f]{16,})\.\w+$/i);
        if (!m) return [];
        const out = [`${u.origin}/samples/${m[1]}/sample_${m[2]}.jpg`];
        ['jpeg', 'jpg', 'png'].forEach(ext => out.push(`${u.origin}/images/${m[1]}/${m[2]}.${ext}`));
        return out;
    }

    // Is the thumbnail really stretched on this screen?
    function sharpNeeded(img) {
        const px = img.getBoundingClientRect().width * (window.devicePixelRatio || 1);
        return px > (img.naturalWidth > 20 || isStripThumb(img) ? img.naturalWidth : 150) * 1.25;
    }

    const sharpCovered = t => t.classList.contains('s34-bl-marked') && !t.classList.contains('s34-bl-unblur');

    function sharpNext() {
        while (sharpBusy < SHARP_AT_ONCE && sharpQueue.length && sharpMissed < SHARP_GIVE_UP) {
            const thumb = sharpQueue.shift();
            const img = thumb.querySelector('img');
            if (!img || !thumb.isConnected || sharpCovered(thumb) || !sharpNeeded(img)) continue;
            const list = sharpCandidates(img);
            if (!list.length) continue;
            sharpSeen.unobserve(thumb);
            sharpBusy++;
            const el = new Image();
            el.className = 's34-sharp';
            el.alt = '';
            el.decoding = 'async';
            const done = ok => {
                sharpBusy--;
                sharpMissed = ok ? 0 : sharpMissed + 1;
                if (ok && thumb.isConnected) thumb.appendChild(el);
                sharpNext();
            };
            el.addEventListener('load', () => done(el.naturalWidth * el.naturalHeight <= SHARP_MAX_PX), { once: true });
            el.addEventListener('error', () => { if (list.length) el.src = list.shift(); else done(false); });
            el.src = list.shift();
        }
    }

    function setupSharpThumbs(thumbs) {
        const canWatch = typeof IntersectionObserver === 'function';
        const all = canWatch && sharpOn(), strips = canWatch && sharpStripOn();
        if (!sharpSeen && canWatch) {
            sharpSeen = new IntersectionObserver(es => {
                es.forEach(e => {
                    const at = sharpQueue.indexOf(e.target);
                    if (e.isIntersecting) { if (at < 0) sharpQueue.push(e.target); }
                    else if (at >= 0) sharpQueue.splice(at, 1); // scrolled past before its turn
                });
                sharpNext();
            }, { rootMargin: '300px 0px' });
        }
        (thumbs || document.querySelectorAll('.image-list span.thumb')).forEach(t => {
            if (t.dataset.s34Sharp) return;
            const img = t.querySelector('img');
            if (!img) return;
            // videos and GIFs have no medium picture
            const still = !isVideoThumb(img) && !/\s(animated|gif|animated_gif)\s/.test(thumbTags(img));
            t.dataset.s34Sharp = '1';
            const strip = () => {
                if (!isStripThumb(img) || !thumbIsCropped(t)) return;
                t.classList.add('s34-long');
                if (still && strips && !all) sharpSeen.observe(t);
            };
            if (img.complete && img.naturalWidth) strip();
            else img.addEventListener('load', strip, { once: true });
            if (still && all) sharpSeen.observe(t);
        });
    }
