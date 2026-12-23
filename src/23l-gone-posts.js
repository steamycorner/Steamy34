    // =====================================================================
    //  DELETED POSTS IN COLLECTIONS (3.33) - needs the rule34 API key
    //  Collection → ⋯ → "Check for deleted posts" asks rule34's API about each
    //  post, one at a time. Gone ones get a mark, a filter and a "Take them out".
    //  A post is only called gone when rule34 was asked twice AND answered
    //  normally in between (its newest post) - a hiccup never marks anything.
    //  Nothing is ever taken out by itself.
    // =====================================================================
    const GONE_KEY = 'steamy34_gone'; // { post number: when it was checked - below zero: gone }
    const GONE_LIMIT = 20000;
    const GONE_FRESH_MS = 7 * 864e5;
    const GONE_GAP_MS = 1300;         // (about 45 a minute; API_KEEP_FREE leaves room for the rest)
    const API_KEEP_FREE = 10;

    function getGone() {
        try { const v = GM_getValue(GONE_KEY, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; }
    }
    function saveGone(found) { // (read again first: another tab may have checked too)
        const all = Object.assign(getGone(), found);
        const ids = Object.keys(all);
        if (ids.length > GONE_LIMIT) ids.sort((a, b) => Math.abs(all[a]) - Math.abs(all[b])).slice(0, ids.length - GONE_LIMIT).forEach(k => delete all[k]);
        GM_setValue(GONE_KEY, all);
    }

    // Is this post still there? (throws when rule34 gives no proper answer)
    async function apiPostThere(id) {
        const raw = await apiPostById(id);
        return !!raw && String(raw.status || '').toLowerCase() !== 'deleted';
    }

    // Checks the posts; job.stop ends it. onStep(done, total, waiting)
    // → { checked, gone: [ids], stopped, error }
    async function checkGonePosts(ids, job, onStep) {
        const now = Date.now(), known = getGone();
        ids = Array.from(new Set(ids.map(String))).filter(x => /^\d+$/.test(x));
        const due = ids.filter(id => !known[id] || now - Math.abs(known[id]) > GONE_FRESH_MS);
        const list = due.length ? due : ids; // (all checked lately: you asked, so all of them again)
        const res = { checked: 0, gone: [], stopped: false, error: '' };
        const maybe = [];
        let found = {}, misses = 0;
        const save = () => { if (Object.keys(found).length) { saveGone(found); found = {}; } };
        // One question: waits for room in the minute, tries again after a hiccup
        const ask = async fn => {
            for (;;) {
                if (job.stop) return null;
                if (!hasApiKey()) throw new Error('the API key was removed');
                if (!apiRoom(API_KEEP_FREE)) { onStep(res.checked, list.length, true); await pageSleep(1000); continue; }
                try { const v = await fn(); misses = 0; return { v }; } catch (e) {
                    if (e && e.limit) { await pageSleep(1000); continue; }
                    if (++misses >= 3) throw e;
                    await pageSleep(1500);
                }
            }
        };
        try {
            for (const id of list) {
                if (job.stop) break;
                onStep(res.checked, list.length, false);
                const a = await ask(() => apiPostThere(id));
                if (!a) break;
                if (a.v) found[id] = Date.now(); else maybe.push(id);
                res.checked++;
                if (res.checked % 20 === 0) save();
                await pageSleep(GONE_GAP_MS);
            }
            if (maybe.length && !job.stop) {
                const n = await ask(() => apiPosts('', 1)); // (does rule34 answer normally?)
                const newest = n && n.v[0] ? n.v[0].id : 0;
                if (n && !newest) throw new Error('rule34 is sending empty answers right now');
                for (const id of maybe) {
                    if (job.stop) break;
                    const a = await ask(() => apiPostThere(id));
                    if (!a) break;
                    if (a.v) found[id] = Date.now();
                    else if (+id <= newest) { found[id] = -Date.now(); res.gone.push(id); }
                    await pageSleep(GONE_GAP_MS);
                }
            }
        } catch (e) { res.error = String(e && e.message || e).slice(0, 120); }
        save();
        res.stopped = !!job.stop;
        return res;
    }

    // The line above the posts: "2 posts are gone from rule34 · Show only these · Take them out"
    function goneNote(n, only, onOnly, onOut) {
        const e = document.createElement('div');
        e.className = 's34-win-note s34-gone-note';
        const t = document.createElement('span');
        t.textContent = `${n} post${n === 1 ? ' is' : 's are'} gone from rule34.`;
        const mk = (text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', fn); return b; };
        e.append(t, mk(only ? 'Show all posts' : 'Show only these', onOnly), mk(n === 1 ? 'Take it out' : 'Take them out', onOut));
        return e;
    }
