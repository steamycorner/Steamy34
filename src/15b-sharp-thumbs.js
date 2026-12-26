
    // =====================================================================
    //  Sharp pictures on phones (Beta 3.34.1, a Discord bug report). On a
    //  computer, hovering a thumbnail shows the full picture. Phones have no
    //  hover, and there one post often fills the whole width: rule34's small
    //  thumbnail (250 px) was stretched to four times its size. Now posts that
    //  come on screen get rule34's medium picture (its "sample") on top.
    //  The address comes from the thumbnail - no post page is loaded.
    // =====================================================================
    const SHARP_AT_ONCE = 3;    // pictures loading at the same time
    const SHARP_GIVE_UP = 6;    // posts in a row without one: stop for this page
    let sharpSeen = null, sharpBusy = 0, sharpMissed = 0;
    const sharpQueue = [];

    const sharpOn = () => CONFIG.sharpThumbs && (NO_HOVER || isPhoneLayout()) && !vpSaveData();

    // Same address as the thumbnail, other folder. Small pictures have no
    // sample - there the original is the medium one.
    function sharpCandidates(img) {
        let u;
        try { u = new URL(img.getAttribute('src') || '', location.href); } catch (e) { return []; }
        const m = u.pathname.match(/\/thumbnails\/+(\d+)\/+thumbnail_([0-9a-f]{16,})\.\w+$/i);
        if (!m) return [];
        const out = [`${u.origin}/samples/${m[1]}/sample_${m[2]}.jpg`];
        // (a very tall strip's original can be huge - those keep the thumbnail)
        const tall = img.naturalWidth && img.naturalHeight / img.naturalWidth > 3;
        if (!tall) ['jpeg', 'jpg', 'png'].forEach(ext => out.push(`${u.origin}/images/${m[1]}/${m[2]}.${ext}`));
        return out;
    }

    // Is the thumbnail really stretched on this screen?
    function sharpNeeded(img) {
        const px = img.getBoundingClientRect().width * (window.devicePixelRatio || 1);
        return px > (img.naturalWidth > 20 ? img.naturalWidth : 150) * 1.25;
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
            el.addEventListener('load', () => done(true), { once: true });
            el.addEventListener('error', () => { if (list.length) el.src = list.shift(); else done(false); });
            el.src = list.shift();
        }
    }

    function setupSharpThumbs(thumbs) {
        if (!sharpOn() || typeof IntersectionObserver !== 'function') return;
        if (!sharpSeen) {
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
            // videos and GIFs have no medium picture
            if (!img || isVideoThumb(img) || /\s(animated|gif|animated_gif)\s/.test(thumbTags(img))) return;
            t.dataset.s34Sharp = '1';
            sharpSeen.observe(t);
        });
    }
