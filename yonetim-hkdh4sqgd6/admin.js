/* SteelArt önizleme — yönetim paneli (Shopify tarzı, tarayıcıda çalışır) */
(function () {
    'use strict';
    var D = window.STORE, B = D.base, DB_KEY = 'v3', AUTH = 'pbkdf2$600000$uXvtH6XoMffPD8rKE1c1sA==$RObCX81fL53JB2U5JuYODcMNaG1GOIQ8z9TqtD1y8dY=';
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var money = function (n) { return Number(n || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
    var img = function (s) { return !s ? '' : (/^(data:|https?:)/.test(s) ? s : (s.indexOf(B + '/') === 0 ? s : B + s)); };
    var ICON = {
        home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
        tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
        grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
        layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
        menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
        cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
        img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
        back: '<path d="m15 18-6-6 6-6"/>'
    };
    var ic = function (n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICON[n] + '</svg>'; };

    /* ---------- Veri ---------- */
    var dtab = 'all', S = null, cur = null, curNew = false, dirty = false, tab = 'all', PG = -1, PGKEEP = false, q = { s: '', st: '', cat: '', sort: '', sel: {}, src: '' };
    var KEYS = ['products', 'cats', 'topbar', 'menu', 'footerQuick', 'footerService', 'settings', 'cms', 'pages', 'texts', 'imgs', 'discounts', 'reviews', 'blocks', 'layout', 'style', 'themes', 'themeNames', 'live', 'previewTypes', 'optSets', 'contentSets', 'occasions'];
    function idb() {
        return new Promise(function (ok, no) {
            var r = indexedDB.open('steelart-preview-db', 1);
            r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains('state')) { r.result.createObjectStore('state'); } };
            r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); };
        });
    }
    function dbGet() { return idb().then(function (d) { return new Promise(function (ok) { var g = d.transaction('state').objectStore('state').get(DB_KEY); g.onsuccess = function () { ok(g.result || null); }; g.onerror = function () { ok(null); }; }); }).catch(function () { return null; }); }
    function dbPut(v) { return idb().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction('state', 'readwrite'); t.objectStore('state').put(v, DB_KEY); t.oncomplete = ok; t.onerror = function () { no(t.error); }; }); }); }
    function dbDel() { return idb().then(function (d) { return new Promise(function (ok) { var t = d.transaction('state', 'readwrite'); t.objectStore('state').delete(DB_KEY); t.oncomplete = ok; }); }); }
    function migrate(o) {
        (o.products || []).forEach(function (p) {
            var t = p.ty; if (!t || !t.variants) { return; } var vs = t.variants; delete t.variants; p.options = p.options || [];
            if (vs.length === 1) { if (!t.barcode) { t.barcode = vs[0].barcode || ''; } return; }
            var labs = vs.filter(function (v) { return v.label; }); if (labs.length < 2) { return; }
            var op = null; p.options.forEach(function (x) { if (!op && (x.type === 'select' || x.type === 'color') && x.values.some(function (v) { return labs.some(function (l) { return l.label === v.label; }); })) { op = x; } });
            if (!op) { var mp = Math.min.apply(null, labs.map(function (v) { return v.price || Infinity; })); if (!isFinite(mp)) { mp = p.price || 0; } op = { name: p.variantName || 'Seçenek', type: 'select', required: true, placeholder: '', maxLength: 0, help: '', role: 'none', ty: true, values: labs.map(function (v) { return { label: v.label, sub: '', price: Math.round(((v.price || mp) - mp) * 100) / 100, hex: '' }; }) }; p.options.unshift(op); }
            op.values.forEach(function (v) { var m = labs.filter(function (l) { return l.label === v.label; })[0]; if (m) { v.barcode = m.barcode || v.barcode || ''; v.stock = m.stock; } });
        });
    }
    function merge(saved) {
        var o = clone(D); delete o.icons;
        if (saved) {
            KEYS.forEach(function (k) { if (saved[k] !== undefined) { if (k === 'settings' || k === 'cms') { for (var x in saved[k]) { o[k][x] = saved[k][x]; } } else { o[k] = clone(saved[k]); } } });
        }
        if (!o.previewTypes || !o.previewTypes.length) { o.previewTypes = pvDefaults(); } migrate(o); o.layout = o.layout || {}; o.style = o.style || {}; o.themes = o.themes || {}; o.themeNames = o.themeNames || {}; o.live = o.live || 'a'; if (!o.themes[o.live] && o.live !== 'a') { o.live = 'a'; } o.blocks = o.blocks || {}; o.optSets = o.optSets || []; o.contentSets = o.contentSets || []; o.settings.ship = Object.assign({}, window.SAPV.SHIPDEF, o.settings.ship || {}); o.occasions = o.occasions || [{ id: 'sevgili', name: 'Sevgiliye', slug: 'sevgiliye', emoji: '💕' }, { id: 'anne', name: 'Anneye', slug: 'anneye', emoji: '🌷' }, { id: 'baba', name: 'Babaya', slug: 'babaya', emoji: '👔' }, { id: 'dogumgunu', name: 'Doğum günü', slug: 'dogum-gunu', emoji: '🎂' }, { id: 'yildonumu', name: 'Yıldönümü', slug: 'yildonumu', emoji: '💍' }, { id: 'arkadas', name: 'Arkadaşa', slug: 'arkadasa', emoji: '🎁' }]; o.discounts = o.discounts || { coupons: [], auto: [] }; o.discounts.campaigns = o.discounts.campaigns || [];
        return o;
    }
    function syncCard() {
        var g = gh(), m = smeta();
        if (g) { return '<p class="sub">✔ Bağlı: <b>' + esc(g.repo) + '</b> (' + esc(g.branch || 'main') + '). Kaydettiğiniz her değişiklik otomatik olarak GitHub\'a gönderilir; diğer cihazınızda paneli açınca otomatik alınır. Son durum: <b>' + esc(SY.msg || (m.dirty ? 'Gönderilecek' : 'Eşitlendi')) + '</b>.</p><div class="row-btns"><button class="btn pri" data-a="ghsync">Şimdi eşitle</button><button class="btn" data-a="ghoff">Bu cihazdan bağlantıyı kaldır</button></div><p class="sub" style="margin-top:10px">Siparişler eşitlenmez (müşteri bilgisi içerdiği için), yalnızca ürün, şablon, tasarım ve ayarlar eşitlenir. Her cihazda bir kez bağlanmanız yeterli.</p>'; }
        return '<p class="sub">Ürün, şablon, tasarım ve ayarlarınızı telefon ve bilgisayar arasında ortak kullanmak için panel verisini GitHub\'a kaydeder. Yayınlanan site de bu veriyi kullanır.</p><ol class="sub" style="padding-left:18px;line-height:1.7"><li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub\'da yeni erişim anahtarı oluşturun</a> (Fine-grained token).</li><li><b>Repository access</b>: yalnızca <b>SteelArt-Preview</b> deposu.</li><li><b>Permissions → Contents</b>: <b>Read and write</b>. Süre: istediğiniz (örn. 1 yıl).</li><li>Anahtarı aşağıya yapıştırın. Telefonda da aynısını yapın.</li></ol><div class="grid2"><label class="f"><span>Depo</span><input type="text" id="gh-repo" value="sibyu01/SteelArt-Preview"></label><label class="f"><span>Dal</span><input type="text" id="gh-br" value="main"></label></div><label class="f"><span>Erişim anahtarı</span><input type="password" id="gh-tk" autocomplete="off" placeholder="github_pat_…"></label><div class="row-btns"><button class="btn pri" data-a="ghconn">Bağlan</button></div><p class="sub" style="margin-top:8px">Anahtar yalnızca bu cihazın tarayıcısında saklanır. Telefon kaybolursa GitHub\'dan anahtarı iptal edin.</p>';
    }
    function persist(nosync) { var out = { v: 3 }; KEYS.forEach(function (k) { out[k] = S[k]; }); return dbPut(out).then(function () { if (!nosync) { syncDirty(); } }); }

    /* ---------- GitHub eşitleme (telefon ↔ PC) ---------- */
    var SY = { busy: false, again: false, timer: 0, seq: 0, asked: false, msg: '' };
    function gh() { try { var g = JSON.parse(localStorage.getItem('sa-gh') || 'null'); return g && g.token && g.repo ? g : null; } catch (x) { return null; } }
    function ghSave(g) { try { if (g) { localStorage.setItem('sa-gh', JSON.stringify(g)); } else { localStorage.removeItem('sa-gh'); } } catch (x) { } }
    function smeta() { try { return JSON.parse(localStorage.getItem('sa-sync') || '{}'); } catch (x) { return {}; } }
    function smetaSet(o) { try { localStorage.setItem('sa-sync', JSON.stringify(o)); } catch (x) { } }
    function known() { try { return JSON.parse(localStorage.getItem('sa-gh-known') || '[]'); } catch (x) { return []; } }
    function chip(t, cls) { SY.msg = t; var c = document.getElementById('syncst'); if (c) { c.textContent = t; c.className = 'syncst ' + (cls || ''); c.hidden = !t; } }
    function ghFetch(g, path, o) {
        o = o || {};
        return fetch('https://api.github.com/repos/' + g.repo + path, { method: o.method || 'GET', cache: 'no-store', headers: Object.assign({ Authorization: 'Bearer ' + g.token, Accept: o.accept || 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, o.body ? { 'Content-Type': 'application/json' } : {}), body: o.body ? JSON.stringify(o.body) : undefined }).then(function (r) {
            if (!r.ok && !(o.ok404 && r.status === 404)) { var e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
            return r;
        });
    }
    function ghErr(e) { return e && e.status === 401 ? 'Erişim anahtarı geçersiz veya süresi dolmuş.' : e && e.status === 403 ? 'Bu anahtarın yazma izni yok (Contents: Read and write olmalı).' : e && e.status === 404 ? 'Depo bulunamadı ya da anahtar bu depoya izinli değil.' : e && e.status === 422 ? 'Başka bir cihaz aynı anda kaydetti, tekrar denenecek.' : 'Bağlantı kurulamadı (internet?).'; }
    function remoteGet(g) { return ghFetch(g, '/contents/data/store.json?ref=' + encodeURIComponent(g.branch || 'main'), { accept: 'application/vnd.github.raw+json', ok404: true }).then(function (r) { return r.status === 404 ? null : r.text().then(function (t) { var j = JSON.parse(t); return j && j.state ? j : null; }); }); }
    function sha(str) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (b) { var u = new Uint8Array(b), h = ''; for (var i = 0; i < 10; i++) { h += ('0' + u[i].toString(16)).slice(-2); } return h; }); }
    function packState() {
        var st = { v: 3 }; KEYS.forEach(function (k) { st[k] = S[k]; });
        var json = JSON.stringify(st), re = /"data:image\/([a-z0-9.+-]+);base64,([A-Za-z0-9+\/=]+)"/g, m, list = [], files = {}, map = {};
        while ((m = re.exec(json))) { list.push([m[0], m[1], m[2]]); }
        return list.reduce(function (p, it) {
            return p.then(function () { if (map[it[0]]) { return; } return sha(it[2]).then(function (h) { var ext = ({ jpeg: 'jpg', 'svg+xml': 'svg' })[it[1]] || it[1].replace(/[^a-z0-9]/g, ''), path = 'assets/uploads/' + h + '.' + ext; files[path] = it[2]; map[it[0]] = '"/' + path + '"'; }); });
        }, Promise.resolve()).then(function () {
            json = json.replace(re, function (x) { return map[x]; });
            var rev = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
            return { rev: rev, files: files, text: '{"rev":"' + rev + '","savedAt":"' + new Date().toISOString() + '","state":' + json + '}' };
        });
    }
    function dlg(msg, btns) {
        return new Promise(function (ok) {
            var o = document.createElement('div'); o.className = 'sdlg';
            o.innerHTML = '<div class="sbox"><p>' + msg + '</p><div class="sbt">' + btns.map(function (b, i) { return '<button class="btn' + (b[1] ? ' pri' : '') + '" data-i="' + i + '">' + esc(b[0]) + '</button>'; }).join('') + '</div></div>';
            o.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) { o.remove(); ok(+b.dataset.i); } });
            document.body.appendChild(o);
        });
    }
    function syncDirty() {
        if (!gh()) { return; }
        var m = smeta(); m.dirty = true; smetaSet(m); SY.seq++; chip('☁ Gönderilecek…', 'wait');
        clearTimeout(SY.timer); SY.timer = setTimeout(function () { syncPush(false); }, 5000);
    }
    function syncPush(manual) {
        var g = gh(); if (!g) { return Promise.resolve(); }
        if (SY.busy) { SY.again = true; return Promise.resolve(); }
        SY.busy = true; chip('☁ Gönderiliyor…', 'wait'); var seq = SY.seq, br = g.branch || 'main', pk;
        return remoteGet(g).then(function (rm) {
            var m = smeta();
            if (rm && rm.rev !== m.rev) {
                return dlg('Bu veri <b>başka bir cihazda</b> daha yeni değiştirilmiş (' + esc(String(rm.savedAt || '').replace('T', ' ').slice(0, 16)) + '). Ne yapılsın?', [['Buluttakini al (bu cihazdaki değişiklikler silinir)', 0], ['Bu cihazınkini gönder (buluttakinin üzerine yazar)', 1], ['Vazgeç', 0]]).then(function (c) {
                    if (c === 0) { return adopt(rm).then(function () { return 'stop'; }); }
                    if (c === 1) { return 'go'; } return 'stop';
                });
            }
            return 'go';
        }).then(function (r) {
            if (r === 'stop') { throw { stop: true }; }
            return packState();
        }).then(function (p) {
            pk = p;
            return ghFetch(g, '/git/ref/heads/' + encodeURIComponent(br)).then(function (r) { return r.json(); }).then(function (ref) {
                var head = ref.object.sha;
                return ghFetch(g, '/git/commits/' + head).then(function (r) { return r.json(); }).then(function (cm) {
                    var kn = known(), paths = Object.keys(pk.files), tree = [];
                    return paths.reduce(function (pr, path) {
                        return pr.then(function () {
                            if (kn.indexOf(path) > -1) { return; }
                            return ghFetch(g, '/git/blobs', { method: 'POST', body: { content: pk.files[path], encoding: 'base64' } }).then(function (r) { return r.json(); }).then(function (b) { tree.push({ path: path, mode: '100644', type: 'blob', sha: b.sha }); });
                        });
                    }, Promise.resolve()).then(function () {
                        return ghFetch(g, '/git/blobs', { method: 'POST', body: { content: pk.text, encoding: 'utf-8' } }).then(function (r) { return r.json(); });
                    }).then(function (b) {
                        tree.push({ path: 'data/store.json', mode: '100644', type: 'blob', sha: b.sha });
                        return ghFetch(g, '/git/trees', { method: 'POST', body: { base_tree: cm.tree.sha, tree: tree } }).then(function (r) { return r.json(); });
                    }).then(function (t) {
                        return ghFetch(g, '/git/commits', { method: 'POST', body: { message: 'Panel: veri güncellendi (' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ')', tree: t.sha, parents: [head] } }).then(function (r) { return r.json(); });
                    }).then(function (c) {
                        return ghFetch(g, '/git/refs/heads/' + encodeURIComponent(br), { method: 'PATCH', body: { sha: c.sha, force: false } });
                    }).then(function () { try { localStorage.setItem('sa-gh-known', JSON.stringify(kn.concat(paths.filter(function (x) { return kn.indexOf(x) < 0; })))); } catch (x) { } });
                });
            });
        }).then(function () {
            smetaSet({ rev: pk.rev, dirty: seq !== SY.seq }); SY.busy = false;
            chip('☁ Eşitlendi — yayına ~1 dk', 'ok'); if (manual) { toast('GitHub\'a gönderildi. Site yaklaşık 1 dakikada güncellenir.'); }
            if (SY.again || seq !== SY.seq) { SY.again = false; return syncPush(false); }
        }).catch(function (e) {
            SY.busy = false;
            if (e && e.stop) { chip(smeta().dirty ? '☁ Beklemede' : '☁ Eşitlendi', smeta().dirty ? 'wait' : 'ok'); return; }
            chip('⚠ Eşitlenemedi', 'err'); if (manual || !SY.asked) { SY.asked = true; toast(ghErr(e)); }
            clearTimeout(SY.timer); SY.timer = setTimeout(function () { syncPush(false); }, e && e.status === 422 ? 3000 : 60000);
        });
    }
    function adopt(rm) {
        S = merge(rm.state); return persist(true).then(function () { smetaSet({ rev: rm.rev, dirty: false }); unmark(); chip('☁ Eşitlendi', 'ok'); if (curView !== 'preview' && typeof renderMain === 'function') { try { renderMain(); } catch (x) { } } });
    }
    function syncCheck() {
        var g = gh(); if (!g || SY.busy || dirty) { return Promise.resolve(); }
        return remoteGet(g).then(function (rm) {
            var m = smeta(); if (!rm || rm.rev === m.rev) { chip(m.dirty ? '☁ Gönderilecek…' : '☁ Eşitlendi', m.dirty ? 'wait' : 'ok'); if (m.dirty && !SY.timer) { syncDirty(); } return; }
            if (!m.dirty) { return adopt(rm).then(function () { toast('Başka cihazdaki değişiklikler alındı.'); }); }
            if (SY.asked) { return; } SY.asked = true;
            return dlg('Başka bir cihazda yapılmış değişiklikler var, bu cihazda da gönderilmemiş değişiklikleriniz var. Ne yapılsın?', [['Buluttakini al (bu cihazdakiler silinir)', 0], ['Bu cihazınkini gönder', 1], ['Sonra karar vereyim', 0]]).then(function (c) { if (c === 0) { return adopt(rm); } if (c === 1) { return syncPush(true); } });
        }).catch(function () { chip('⚠ Eşitlenemedi', 'err'); });
    }
    function ghConnect() {
        var repo = ($('#gh-repo').value || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, ''), br = ($('#gh-br').value || 'main').trim(), tk = ($('#gh-tk').value || '').trim();
        if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { toast('Depo adı "kullanici/depo" biçiminde olmalı.'); return; }
        var old = gh(); if (!tk && old && old.repo === repo) { tk = old.token; } if (!tk) { toast('Erişim anahtarını yapıştırın.'); return; }
        var g = { repo: repo, branch: br, token: tk }; chip('☁ Bağlanılıyor…', 'wait');
        ghFetch(g, '').then(function (r) { return r.json(); }).then(function (info) {
            if (info.permissions && !info.permissions.push) { throw { status: 403 }; }
            ghSave(g); return remoteGet(g);
        }).then(function (rm) {
            if (!rm) { return dlg('Bağlantı başarılı. Bulutta henüz veri yok. Bu cihazdaki ürün ve ayarlar GitHub\'a yüklensin mi?', [['Yükle', 1], ['Şimdi değil', 0]]).then(function (c) { if (c === 1) { chip('☁ Bağlı — gönderilmedi', 'wait'); renderMain(); return; } smetaSet({ rev: '', dirty: true }); return syncPush(true).then(function () { renderMain(); }); }); }
            return dlg('Bağlantı başarılı. Bulutta <b>kayıtlı veri var</b> (' + esc(String(rm.savedAt || '').replace('T', ' ').slice(0, 16)) + ', ' + rm.state.products.length + ' ürün). Hangisi esas alınsın?', [['Buluttakini al (bu cihazdakiler silinir)', 1], ['Bu cihazınkini yükle (buluttakinin üzerine yazar)', 0], ['İptal', 0]]).then(function (c) {
                if (c === 0) { return adopt(rm).then(function () { toast('Bulut verisi alındı.'); }); }
                if (c === 1) { smetaSet({ rev: rm.rev, dirty: true }); return syncPush(true).then(function () { renderMain(); }); }
                ghSave(old); chip(old ? SY.msg : '', ''); renderMain();
            });
        }).catch(function (e) { chip('⚠ Bağlanamadı', 'err'); toast(ghErr(e)); });
    }

    /* ---------- Yardımcılar ---------- */
    var slugify = function (s) {
        return String(s).toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'urun';
    };
    function toast(m) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2400); }
    function resolve(path) { // "S.cms.x" | "cur.options.0.name" -> [obj, key]
        var p = path.split('.'), o = p[0] === 'S' ? S : cur;
        for (var i = 1; i < p.length - 1; i++) { o = o[p[i]]; }
        return [o, p[p.length - 1]];
    }
    function getp(path) { var r = resolve(path); return r[0][r[1]]; }
    function setp(path, v) { var r = resolve(path); r[0][r[1]] = v; }
    function fileToData(file, max) {
        return new Promise(function (ok) {
            var fr = new FileReader();
            fr.onload = function () {
                var im = new Image();
                im.onload = function () {
                    var s = Math.min(1, (max || 1200) / Math.max(im.width, im.height)), c = document.createElement('canvas');
                    c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
                    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.85));
                };
                im.onerror = function () { ok(''); }; im.src = fr.result;
            };
            fr.readAsDataURL(file);
        });
    }
    function mark() { dirty = true; document.body.classList.add('dirty'); $('#savebar').classList.add('on'); }
    function unmark() { dirty = false; document.body.classList.remove('dirty'); $('#savebar').classList.remove('on'); }
    function pillFor(p) {
        if (!p.active) { return '<span class="pill draft">Taslak</span>'; }
        return '<span class="pill ok">Yayında</span>';
    }
    function stockHtml(n) { return n <= 0 ? '<span class="pill bad">Tükendi</span>' : n <= 5 ? '<span class="pill warn">' + n + ' adet</span>' : n + ' adet'; }
    var catName = function (s) { var c = S.cats.filter(function (x) { return x.slug === s; })[0]; return c ? c.name : '—'; };

    /* ---- İkonlu madde listesi (seçilebilir ikon) ---- */
    var HL_ICONS = [['gem', 'Elmas'], ['shield', 'Kalkan'], ['drop', 'Damla'], ['gift', 'Hediye'], ['truck', 'Kargo'], ['leaf', 'Yaprak'], ['heart', 'Kalp'], ['bolt', 'Şimşek'], ['check', 'Onay'], ['tag', 'Etiket'], ['pencil', 'Kalem'], ['eye', 'Göz'], ['image', 'Görsel']];
    function hlSvg(n) { return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (D.icons[n] || D.icons.gem) + '</svg>'; }
    function hlParse(l) { var i = String(l).indexOf('|'); return i < 0 ? ['gem', String(l)] : [String(l).slice(0, i).trim() || 'gem', String(l).slice(i + 1)]; }
    function hlField(label, path, hint) {
        var arr = getp(path) || [];
        return '<div class="f hl" data-hl="' + path + '"><span class="hll">' + esc(label) + '</span>' + (hint ? '<small class="hlh">' + hint + '</small>' : '') + '<div class="hlrows">' + arr.map(function (l, i) {
            var r = hlParse(l);
            return '<div class="hlrow" data-i="' + i + '"><details class="hlic"><summary title="İkonu değiştir">' + hlSvg(r[0]) + '</summary><div class="hlpop">' + HL_ICONS.map(function (x) { return '<button type="button" class="hlb' + (x[0] === r[0] ? ' on' : '') + '" data-hl-ic="' + x[0] + '" title="' + x[1] + '">' + hlSvg(x[0]) + '</button>'; }).join('') + '</div></details>' +
                '<input type="text" data-hlt="1" value="' + esc(r[1]) + '" placeholder="Örn. Paslanmaz Çelik"><button type="button" class="hlx" data-hl-del="1" title="Sil">✕</button></div>';
        }).join('') + '</div><button type="button" class="btn sm" data-hl-add="1">+ Madde ekle</button></div>';
    }
    function hlHandle(e) {
        var box = e.target.closest && e.target.closest('[data-hl]'); if (!box) { return false; }
        var path = box.dataset.hl, arr = getp(path); if (!arr) { arr = []; setp(path, arr); }
        var row = e.target.closest('.hlrow'), i = row ? +row.dataset.i : -1, t;
        if (e.type === 'input' || e.type === 'change') { if (e.target.dataset.hlt && row) { arr[i] = hlParse(arr[i])[0] + '|' + e.target.value; mark(); } return true; }
        if ((t = e.target.closest('[data-hl-ic]')) && row) { arr[i] = t.dataset.hlIc + '|' + hlParse(arr[i])[1]; mark(); row.querySelector('summary').innerHTML = hlSvg(t.dataset.hlIc); $$('.hlb', row).forEach(function (x) { x.classList.toggle('on', x === t); }); row.querySelector('details').open = false; return true; }
        if (e.target.closest('[data-hl-del]') && row) { arr.splice(i, 1); mark(); renderMain(); return true; }
        if (e.target.closest('[data-hl-add]')) { arr.push('gem|'); mark(); renderMain(); setTimeout(function () { var ins = $$('[data-hl="' + path + '"] [data-hlt]'); if (ins.length) { ins[ins.length - 1].focus(); } }, 30); return true; }
        return false;
    }
    /* ---------- Form bileşenleri ---------- */
    function fld(label, path, o) {
        o = o || {}; var v = getp(path), t = o.type || 'text', h = '<label class="f"><span>' + esc(label) + '</span>';
        var attrs = ' data-b="' + path + '"' + (o.num ? ' data-num="1"' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.re ? ' data-re="1"' : '');
        if (t === 'area') { h += '<textarea rows="' + (o.rows || 4) + '"' + attrs + (o.lines ? ' data-lines="1"' : '') + '>' + esc(o.lines ? (v || []).join('\n') : v) + '</textarea>'; }
        else if (o.pre) { h += '<div class="pre"><i>' + esc(o.pre) + '</i><input type="' + t + '"' + attrs + ' value="' + esc(v) + '"' + (o.step ? ' step="' + o.step + '"' : '') + (o.min != null ? ' min="' + o.min + '"' : '') + '></div>'; }
        else { h += '<input type="' + t + '"' + attrs + ' value="' + esc(v) + '"' + (o.step ? ' step="' + o.step + '"' : '') + (o.min != null ? ' min="' + o.min + '"' : '') + '>'; }
        return h + (o.hint ? '<small>' + o.hint + '</small>' : '') + '</label>';
    }
    function imgField(label, path, hint) {
        var v = getp(path);
        return '<div class="f" style="margin-bottom:12px"><span style="display:block;font-weight:550;margin-bottom:5px;font-size:13px">' + esc(label) + '</span><div class="imgone">' + (v ? '<img src="' + esc(img(v)) + '" alt="">' : '<div class="thumb ph" style="width:96px;height:64px">' + ic('img') + '</div>') +
            '<div><label class="btn sm" style="cursor:pointer">Görsel seç<input type="file" accept="image/*" hidden data-a="upload" data-path="' + path + '"></label> ' + (v ? '<button class="btn sm dng" data-a="clearimg" data-path="' + path + '">Kaldır</button>' : '') + (hint ? '<small class="hint">' + hint + '</small>' : '') + '</div></div></div>';
    }
    function linkOpts() {
        var o = [['/', 'Ana sayfa'], ['/urunler/', 'Tüm ürünler']];
        S.cats.forEach(function (c) { o.push(['/urunler/?kategori=' + c.slug, 'Kategori: ' + c.name]); });
        [['/hakkimizda', 'Hakkımızda'], ['/iletisim', 'İletişim'], ['/bilgi/sss', 'S.S.S.'], ['/bilgi/iade-degisim', 'İade ve değişim'], ['/bilgi/kargo-teslimat', 'Kargo ve teslimat'], ['/bilgi/gizlilik-kvkk', 'Gizlilik ve KVKK']].forEach(function (x) { if (!o.some(function (y) { return y[0] === x[0]; })) { o.push(x); } });
        (S.pages || []).forEach(function (pg) { if (!o.some(function (y) { return y[0] === pg.path; })) { o.push([pg.path, 'Sayfa: ' + (pg.menuTitle || pg.title)]); } });
        return o;
    }
    function linkPick(path, val) {
        var o = linkOpts(), known = o.some(function (x) { return x[0] === val; });
        return '<select data-b="' + path + '" data-lp="1">' + (!known && val ? '<option value="' + esc(val) + '" selected>Özel: ' + esc(val) + '</option>' : '') + (!val ? '<option value="" selected>Bağlantı seçin…</option>' : '') +
            o.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === val ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '<option value="__custom">✎ Özel adres yaz…</option></select>';
    }
    function listEditor(path, lbl) {
        var arr = getp(path);
        return '<div>' + arr.map(function (m, i) {
            return '<div class="le"><input type="text" data-b="' + path + '.' + i + '.label" value="' + esc(m.label) + '" placeholder="' + esc(lbl || 'Başlık') + '">' + linkPick(path + '.' + i + '.url', m.url) +
                '<span style="white-space:nowrap"><button class="btn sm ico" data-a="lmove" data-path="' + path + '" data-i="' + i + '" data-d="-1" ' + (i === 0 ? 'disabled' : '') + '>↑</button> <button class="btn sm ico" data-a="lmove" data-path="' + path + '" data-i="' + i + '" data-d="1" ' + (i === arr.length - 1 ? 'disabled' : '') + '>↓</button> <button class="btn sm ico dng" data-a="ldel" data-path="' + path + '" data-i="' + i + '">✕</button></span></div>';
        }).join('') + '<button class="btn sm" data-a="ladd" data-path="' + path + '">+ Satır ekle</button></div>';
    }
    function linkList() {
        var o = ['/', '/urunler/', '/hakkimizda', '/iletisim', '/bilgi/sss', '/bilgi/iade-degisim', '/bilgi/kargo-teslimat', '/bilgi/gizlilik-kvkk'];
        S.cats.forEach(function (c) { o.push('/urunler/?kategori=' + c.slug); });
        (S.pages || []).forEach(function (p) { if (o.indexOf(p.path) === -1) { o.push(p.path); } });
        return '<datalist id="links">' + o.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>';
    }

    /* ---------- Sayfalar ---------- */
    function bkDays() { try { var t = +localStorage.getItem('sa-bk'); return t ? Math.floor((Date.now() - t) / 86400000) : null; } catch (x) { return null; } }
    var routes = {
        dash: function () {
            ordLoad();
            var act = S.products.filter(function (p) { return p.active; }), st = S.settings, hr = new Date().getHours();
            var out = S.products.filter(function (p) { return p.active && p.stock <= 0; }), low = S.products.filter(function (p) { return p.active && p.stock > 0 && p.stock <= 5; }), drafts = S.products.length - act.length;
            var ck = [
                ['WhatsApp sipariş numarası', !!(st.whatsapp && /\d{10}/.test(String(st.whatsapp).replace(/\D/g, ''))), '#/settings', 'Siparişler bu numaraya WhatsApp ile gelir'],
                ['En az 1 yayında ürün', act.length > 0, '#/products', 'Ürün ekleyin ve "yayında" yapın'],
                ['Ürün görselleri', S.products.length > 0 && S.products.every(function (p) { return p.images.length; }), '#/products', 'Görseli olmayan ürünler var'],
                ['İletişim bilgileri (telefon, e-posta, adres)', !!(st.phone && st.email && st.address), '#/settings', 'İletişim sayfasında ve kargo etiketinde görünür'],
                ['Instagram bağlantısı', !!(st.instagram && st.instagram !== '#'), '#/settings', 'Alt bilgide görünür'],
                ['Kargo ve ödeme bilgileri', !!(st.payMethods && st.payMethods.length), '#/settings', 'Sipariş formunda görünür'],
                ['Ana sayfa banner görseli', !!S.cms.heroImage, '#/pages', 'Ana sayfanın ilk görseli'],
                ['Yedek alındı (son 7 gün)', bkDays() !== null && bkDays() <= 7, '#/settings', 'Veriler bu tarayıcıda saklanır; düzenli yedek alın'],
                ['Her ürüne kategori', S.products.every(function (p) { return p.category; }), '#/products', 'Kategorisiz ürünler filtrede çıkmaz']
            ], done = ck.filter(function (x) { return x[1]; }).length, O = (ORD || []).filter(function (o) { return o.status !== 'cancel'; });
            var cnt = function (f) { return (ORD || []).filter(f).length; };
            var newO = cnt(function (o) { return o.status === 'new'; }), waitO = cnt(function (o) { return o.payStatus === 'wait' && o.status !== 'cancel'; }), prodQ = 0, toShip = cnt(function (o) { return o.status === 'prep'; });
            (ORD || []).forEach(function (o) { if (o.status === 'new' || o.status === 'prep') { o.items.forEach(function (i) { if (!i.done) { prodQ += i.quantity; } }); } });
            var tile = function (href, n, label, hot) { return '<a class="todo ' + (n && hot ? 'hot' : '') + '" href="' + href + '"><b>' + (ORD === null && href.indexOf('orders') + href.indexOf('production') > -2 ? '…' : n) + '</b><span>' + label + '</span></a>'; };
            var days = [], now = Date.now(), dm = {}; for (var k = 6; k >= 0; k--) { var kk = dayKey(now - k * 86400000); days.push(kk); dm[kk] = 0; }
            O.forEach(function (o) { var d = dayKey(o.at); if (d in dm) { dm[d] += +o.total || 0; } });
            var mx = Math.max.apply(null, days.map(function (d) { return dm[d]; }).concat([1])), wk = days.reduce(function (t, d) { return t + dm[d]; }, 0);
            var mo = new Date().getMonth(), moSum = O.filter(function (o) { return o.payStatus === 'paid' && new Date(o.at).getMonth() === mo; }).reduce(function (t, o) { return t + (+o.total || 0); }, 0);
            var recent = (ORD || []).slice(0, 5), STL = { new: 'Yeni', prep: 'Hazırlanıyor', ship: 'Kargoda', done: 'Tamamlandı', cancel: 'İptal' };
            var h = '<div class="wrap"><div class="head dashhead"><div><h1>' + (hr < 6 ? 'İyi geceler' : hr < 12 ? 'Günaydın' : hr < 18 ? 'İyi günler' : 'İyi akşamlar') + ' 👋</h1><p class="sub" style="margin:2px 0 0">' + new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + esc(st.logoTitle || '') + ' ' + esc(st.logoSub || '') + '</p></div><span class="sp"></span><a class="btn" href="' + B + '/" target="_blank">Mağazayı gör ↗</a><a class="btn" href="#/orders">+ Sipariş ekle</a><a class="btn pri" href="#/products/new">+ Ürün ekle</a></div>';
            h += '<div class="todos">' + tile('#/orders', newO, 'Yeni sipariş', 1) + tile('#/orders', waitO, 'Ödeme bekleyen', 1) + tile('#/production', prodQ, 'Üretilecek adet', 1) + tile('#/orders', toShip, 'Kargoya hazırlanan', 0) + tile('#/products', out.length, 'Stoğu biten ürün', 1) + tile('#/products', low.length, 'Stoğu azalan ürün', 0) + '</div>';
            h += '<div class="cols"><div><div class="card"><h2>Son 7 gün ciro <span class="sp"></span><a class="tag" href="#/reports" style="text-decoration:none">Raporlar →</a></h2><div class="dsum"><div><span>Bu hafta</span><b>' + money(wk) + ' TL</b></div><div><span>Bu ay tahsil edilen</span><b>' + money(moSum) + ' TL</b></div></div><div class="dbars">' + days.map(function (d) { return '<div title="' + d + ': ' + money(dm[d]) + ' TL"><i style="height:' + Math.max(3, dm[d] / mx * 100) + '%"></i><small>' + d.slice(8) + '</small></div>'; }).join('') + '</div></div>' +
                '<div class="card"><h2>Son siparişler <span class="sp"></span><a class="tag" href="#/orders" style="text-decoration:none">Tümü →</a></h2>' + (recent.length ? recent.map(function (o) { return '<a class="drow" href="#/orders"><div><b>' + esc(o.id) + '</b><small>' + esc(o.cust.name || '—') + ' · ' + ordDate(o.at) + '</small></div><b>' + money(o.total) + ' TL</b><span class="chipst ' + (o.payStatus === 'paid' ? 'on' : 'plan') + '">' + (o.payStatus === 'paid' ? 'Ödendi' : 'Bekliyor') + '</span><span class="tag">' + STL[o.status] + '</span></a>'; }).join('') : '<div class="empty">' + (ORD === null ? 'Yükleniyor…' : 'Henüz sipariş yok. Müşterinin WhatsApp mesajını Siparişler sayfasından ekleyin.') + '</div>') + '</div></div>' +
                '<div><div class="card"><h2>Stok uyarıları</h2>' + (out.length + low.length ? '<table class="t"><tbody>' + out.concat(low).slice(0, 6).map(function (p) { return '<tr class="row" data-go="#/products/' + esc(p.id) + '"><td><div class="nm">' + thumb(p) + esc(p.name) + '</div></td><td>' + stockHtml(p.stock) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="empty">Stok durumu iyi 👍</div>') + (drafts ? '<p class="hint" style="margin:10px 0 0"><a href="#/products">' + drafts + ' taslak ürün</a> yayını bekliyor.</p>' : '') + '</div>' +
                '<div class="card"><h2>Hızlı erişim</h2><div class="quick">' + [['#/products', 'Ürünler'], ['#/discounts', 'İndirimler'], ['#/pages', 'Sayfalar'], ['#/editor', 'Görsel düzenleyici'], ['#/optsets', 'Şablonlar'], ['#/reports', 'Raporlar']].map(function (x) { return '<a class="btn" href="' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</div></div></div></div>';
            h += '<details class="card ckcard"' + (done < ck.length - 2 ? ' open' : '') + '><summary><b>Yayına hazırlık</b> <span class="tag">' + done + ' / ' + ck.length + '</span><div class="prog" style="flex:1;margin:0 0 0 12px"><i style="width:' + Math.round(done / ck.length * 100) + '%"></i></div></summary>' + ck.map(function (x) { return '<a class="ckrow ' + (x[1] ? 'ok' : '') + '" href="' + x[2] + '"><i>' + (x[1] ? '✓' : '') + '</i><div><b>' + esc(x[0]) + '</b><small>' + esc(x[3]) + '</small></div></a>'; }).join('') + '</details>';
            return h + '<div class="note">Önizleme panelidir: değişiklikler bu tarayıcıda saklanır ve mağazada hemen görünür. <b>Ctrl+K</b> ile her yerde hızlı arama yapabilirsiniz.</div></div>';
        },
        products: function () {
            var cats = '<option value="">Tüm kategoriler</option>' + S.cats.map(function (c) { return '<option value="' + esc(c.slug) + '"' + (q.cat === c.slug ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('');
            function so(v, t) { return '<option value="' + v + '"' + (q.sort === v ? ' selected' : '') + '>' + t + '</option>'; }
            function st(v, t) { return '<option value="' + v + '"' + (q.st === v ? ' selected' : '') + '>' + t + '</option>'; }
            return '<div class="wrap"><div class="head"><h1>Ürünler</h1><span class="sp"></span><a class="btn" href="#/trendyol">Trendyol\'dan aktar</a><a class="btn pri" href="#/products/new">+ Ürün ekle</a></div>' + mgBanner() + dupBanner() + '<div class="card" style="padding:0"><div style="padding:12px 12px 0"><div class="tools"><input type="search" id="psearch" placeholder="Ürün adı veya barkod ara…" value="' + esc(q.s) + '">' +
                '<select id="pstatus">' + st('', 'Tüm durumlar') + st('1', 'Yayında') + st('0', 'Taslak') + st('out', 'Stoğu biten') + st('low', 'Stoğu azalan (≤5)') + st('ok', 'Stokta olan') + '</select>' +
                '<select id="pcat">' + cats + '</select>' +
                '<select id="psrc"><option value="">Tüm kaynaklar</option><option value="ty"' + (q.src === 'ty' ? ' selected' : '') + '>Trendyol\'dan gelenler</option><option value="own"' + (q.src === 'own' ? ' selected' : '') + '>Elle eklenenler</option></select>' +
                '<select id="psort">' + so('', 'Sıralama: Varsayılan') + so('new', 'En yeni önce') + so('name', 'Ad (A→Z)') + so('nameD', 'Ad (Z→A)') + so('priceA', 'Fiyat (düşükten yükseğe)') + so('priceD', 'Fiyat (yüksekten düşüğe)') + so('stockA', 'Stok (azdan çoğa)') + so('stockD', 'Stok (çoktan aza)') + '</select></div></div><div id="plist">' + prodTable() + '</div></div></div>';
        },
        product: function () {
            var p = cur, i = S.products.indexOf(p);
            var pre = curNew ? 'cur' : 'cur';
            var h = '<div class="wrap">' + linkList() + '<div class="head"><button class="back" data-go="#/products" aria-label="Geri">' + ic('back') + '</button><h1>' + (curNew ? 'Yeni ürün' : esc(p.name || 'Ürün')) + '</h1><span class="sp"></span>' + (curNew ? '' : '<a class="btn" href="' + purl(p.id) + '" target="_blank">Mağazada gör ↗</a>') + '</div><div class="cols"><div>';
            h += '<div class="card"><h2>Ürün bilgileri</h2>' + fld('Ürün adı', 'cur.name', { ph: 'Örn. Kişiye Özel İsim Kolye', hint: 'Ürün sayfası başlığı ve arama için. Uzun olabilir.' }) + '<label class="f"><span>Kısa ad <small class="hint">(mağaza kartlarında, sepette)</small></span><div style="display:flex;gap:6px"><input type="text" data-b="cur.shortName" value="' + esc(cur.shortName || '') + '" placeholder="' + esc(suggestShort(cur.name || '')) + '"><button type="button" class="btn sm" data-a="shortsuggest">Öner</button></div></label>' + fld('Kısa açıklama', 'cur.short', { type: 'area', rows: 2, hint: 'Ürün adının altında ve arama sonuçlarında görünür.' }) + fld('Detaylı açıklama', 'cur.description', { type: 'area', rows: 5 }) + '</div>';
            h += '<div class="card"><h2>Görseller <span class="sp"></span><span class="tag">İlk görsel ana görseldir</span></h2><div class="imgs">' + p.images.map(function (s, k) {
                return '<div class="im"><img src="' + esc(img(s)) + '" alt="">' + (k === 0 ? '<span class="main">Ana</span>' : '') + '<div class="bar"><button data-a="imove" data-i="' + k + '" data-d="-1" title="Sola">←</button><button data-a="imove" data-i="' + k + '" data-d="1" title="Sağa">→</button><button data-a="idel" data-i="' + k + '" title="Sil">✕</button></div></div>';
            }).join('') + '<label class="add-im"><div><div style="font-size:22px">+</div>Görsel ekle</div><input type="file" accept="image/*" multiple hidden data-a="addimgs"></label></div></div>';
            h += '<div class="card"><h2>Fiyat ve stok</h2>' + (stockTracked(p) ? '<p class="sub" style="margin-top:0">Stok, aşağıdaki seçeneklerin (renk/model) stoklarının toplamından hesaplanır. Seçeneklerde "Fiyat farkı", ana fiyata eklenir.</p>' : '') + '<div class="grid3">' + fld('Fiyat', 'cur.price', { type: 'number', num: 1, pre: '₺', step: '0.01', min: 0 }) + fld('Karşılaştırma fiyatı', 'cur.compare', { type: 'number', num: 1, pre: '₺', step: '0.01', min: 0, hint: 'İndirim göstermek için (üstü çizili).' }) + fld('Stok adedi', 'cur.stock', { type: 'number', num: 1, min: 0 }) + '</div></div>';
                        if (!p.ty) { p.ty = { barcode: '', modelCode: '', stockCode: '', contentId: '', url: '', variants: [] }; }
            p.optSets = p.optSets || [];
            var osAvail = S.optSets.filter(function (x) { return p.optSets.indexOf(x.id) < 0; });
            h += '<div class="card"><h2>Kişiselleştirme seçenekleri <span class="sp"></span></h2><p class="sub">Müşterinin ürün sayfasında doldurduğu alanlar: isim yazma, fotoğraf yükleme, renk, zincir uzunluğu vb.</p>' +
                '<div class="oset"><b>Şablondan kullan</b><div class="osrow"><select id="os-pick"><option value="">' + (S.optSets.length ? 'Şablon seçin…' : 'Henüz şablon yok') + '</option>' + osAvail.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.name) + ' (' + x.options.length + ' seçenek)</option>'; }).join('') + '</select><button class="btn sm pri" data-a="osadd">Ürüne ekle</button><a class="btn sm" href="#/optsets">Şablonları yönet</a></div>' +
                p.optSets.map(function (id) { var st = S.optSets.filter(function (x) { return x.id === id; })[0]; if (!st) { return ''; } return '<div class="oslink"><div><b>📎 ' + esc(st.name) + '</b><small>' + st.options.map(function (o) { return esc(o.name); }).join(' · ') + '</small><small>Bu şablon değişirse bu ürün de otomatik güncellenir.</small></div><a class="btn sm" href="#/optsets">Şablonu düzenle</a><button class="btn sm" data-a="osdetach" data-id="' + esc(id) + '" title="Bu ürüne özel kopya yap, şablondan bağımsız olsun">Ayır (kopyala)</button><button class="btn sm dng" data-a="osrem" data-id="' + esc(id) + '">Kaldır</button></div>'; }).join('') + '</div>' +
                (p.optSets.length ? '<h3 class="dzh" style="margin-top:14px">Bu ürüne özel seçenekler <small>(şablondan bağımsız, sadece bu üründe)</small></h3>' : '') + p.options.map(optionCard).join('') +
                '<div class="chips" style="margin-top:6px"><span class="tag" style="background:none;padding-left:0">Seçenek ekle:</span><button class="btn sm" data-a="oadd" data-t="text">+ Yazı / İsim</button><button class="btn sm" data-a="oadd" data-t="file">+ Fotoğraf yükleme</button><button class="btn sm" data-a="oadd" data-t="date">+ Tarih</button><button class="btn sm" data-a="oadd" data-t="color">+ Renk</button><button class="btn sm" data-a="oadd" data-t="select">+ Seçim listesi</button><span class="sp"></span><button class="btn sm" data-a="ossave" title="Bu ürünün seçeneklerini ortak şablon olarak kaydet">Bu seçenekleri şablon olarak kaydet</button></div></div>';
            if (!p.preview) { p.preview = { kind: 'none', shape: '' }; }
            var T = S.previewTypes || [], ct = tplOf(p);
            h += '<div class="card"><h2>Canlı önizleme <span class="sp"></span><a class="tag" href="#/previews" style="text-decoration:none">Şablonları düzenle →</a></h2><p class="sub">Ürün sayfasında müşterinin seçimlerini anında gösteren çizim. Şablonları "Önizleme şablonları" sayfasından düzenleyebilir, yeni şablon oluşturabilirsiniz.</p><label class="f"><span>Önizleme türü</span><select data-pv="1">' + T.filter(function (t) { return !t.hidden || (ct && ct.id === t.id); }).map(function (t) { return '<option value="' + esc(t.id) + '"' + (ct && ct.id === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>'; }).join('') + '</select></label>' + (p.preview.kind === 'photo' && p.preview.shape === 'locket' ? sideUI(p) : '') + (ct && ct.kind === 'design' ? '<p class="sub" style="margin:12px 0 0">Bu şablonun müşteriden alacağı alanlar: <b>' + (slotLayers(ct).map(function (L) { return esc(L.label || SAPV.TYPES[L.type]); }).join(', ') || 'yok') + '</b>. Bu alanlar aşağıdaki Kişiselleştirme seçeneklerine otomatik eklenir; adını, zorunluluğunu ve ek ücretini buradan ürüne göre değiştirebilirsiniz. Metal rengi ve yazı tipi gibi seçimleri de oradan ekleyin (görevini "Metal rengi" / "Yazı tipi" yapın).</p>' : '') + '</div>';
            if (!p.seo) { p.seo = {}; }
            if (!p.ty) { p.ty = { barcode: '', modelCode: '', stockCode: '', contentId: '', url: '', variants: [] }; }
            h += '<div class="card"><h2>Barkod ve entegrasyon kodları</h2><p class="sub">Finsate / Trendyol ile fiyat-stok eşleştirmesi ve yorumların bu ürüne bağlanması için kullanılır. Renk/model gibi seçeneklerin kendi barkodları, aşağıdaki Kişiselleştirme seçeneklerinde her seçeneğin yanındadır.</p><div class="grid2">' + fld('Barkod', 'cur.ty.barcode') + fld('Model kodu', 'cur.ty.modelCode') + fld('İçerik ID', 'cur.ty.contentId') + fld('Stok kodu', 'cur.ty.stockCode') + '</div>' + fld('Trendyol ürün linki', 'cur.ty.url', { ph: 'https://www.trendyol.com/...' }) + '</div>';
            h += '<div class="card"><h2>Ürün sayfası içeriği</h2><div class="oset"><b>Şablondan kullan</b><div class="osrow"><select data-b="cur.contentSet" data-re="1"><option value="">Şablon kullanma (bu ürüne özel yaz)</option>' + S.contentSets.map(function (x) { return '<option value="' + esc(x.id) + '"' + (p.contentSet === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select><a class="btn sm" href="#/optsets">Şablonları yönet</a></div></div>' + (csOf(p) ? '<div class="oslink"><div><b>📎 ' + esc(csOf(p).name) + '</b><small>Özellikler, ikonlar, sekmeler ve stok notu bu şablondan gelir; şablon değişince bu ürün de güncellenir.</small></div><button class="btn sm" data-a="csdetach">Ayır (kopyala)</button></div>' : fld('Özellik maddeleri', 'cur.features', { type: 'area', lines: 1, rows: 5, hint: 'Her satır bir madde. Açıklama sekmesinde ✓ işaretli liste olarak görünür.' }) +
                hlField('Öne çıkan ikonlar', 'cur.highlights', 'Ürün görselinin yanında küçük ikonlu maddeler olarak görünür. İkona tıklayıp değiştirin.') +
                fld('"Özellikler" sekmesi', 'cur.tabFeatures', { type: 'area', lines: 1, rows: 3, hint: 'Boş bırakılırsa sekme gizlenir.' }) + '<div class="grid2">' + fld('"Kargo & Teslimat" sekmesi', 'cur.tabShipping', { type: 'area', lines: 1, rows: 3 }) + fld('"İade & Değişim" sekmesi', 'cur.tabReturn', { type: 'area', lines: 1, rows: 3 }) + '</div>' + fld('Stok notu', 'cur.stockNote', { ph: 'Aynı gün kargoya verilir.' }) + '<div style="margin-top:10px"><button class="btn sm" data-a="cssave">Bu içeriği şablon olarak kaydet</button></div>') + '</div>';
            var rel = (p.related || []).map(function (id) { return S.products.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
            h += '<div class="card"><h2>Kargo ve hediye kategorisi</h2>' + fld('Hazırlanma süresi (iş günü)', 'cur.prepDays', { ph: 'Boş = genel ayar (' + (S.settings.ship.prep || 0) + ')', hint: 'Kişiye özel ürünlerde örn. 2. Genel kargo saati Ayarlar > Kargo saati ve süresi\'nden belirlenir.' }) + '<div class="f"><span style="display:block;font-weight:550;margin-bottom:5px;font-size:13px">Kime hediye?</span><div class="days">' + S.occasions.map(function (o) { return '<label class="chk"><input type="checkbox" data-occ="' + esc(o.id) + '"' + ((p.occasions || []).indexOf(o.id) > -1 ? ' checked' : '') + '> ' + esc(o.emoji || '') + ' ' + esc(o.name) + '</label>'; }).join('') + '</div></div></div>';
            if (!p.gift) { p.gift = { on: false, fee: S.settings.giftFee || 0, note: true }; }
            h += '<div class="card"><h2>Hediye paketi ve notu</h2><label class="chk"><input type="checkbox" data-b="cur.gift.on" data-bool="1"' + (p.gift.on ? ' checked' : '') + '> Bu üründe hediye paketi seçeneği sunulsun</label><div class="grid2">' + fld('Paket ücreti (TL)', 'cur.gift.fee', { type: 'number', num: 1, min: 0, hint: '0 = ücretsiz. Sepet toplamına eklenir.' }) + '<label class="chk" style="align-self:end"><input type="checkbox" data-b="cur.gift.note" data-bool="1"' + (p.gift.note !== false ? ' checked' : '') + '> Hediye notu yazılabilsin</label></div></div>';
            h += '<div class="card"><h2>Çapraz satış: "Bununla iyi gider"</h2><p class="sub">Bu ürünün sayfasında, "Benzer ürünler"in üstünde gösterilir (en fazla 4).</p>' + (rel.length ? '<div class="relchips">' + rel.map(function (x) { return '<span class="chipb on">' + esc(x.name) + ' <button class="x" data-a="reldel" data-id="' + esc(x.id) + '" aria-label="Kaldır">×</button></span>'; }).join('') + '</div>' : '') +
                '<div class="osrow"><select id="rel-pick"><option value="">Ürün seçin…</option>' + S.products.filter(function (x) { return x.id !== p.id && (p.related || []).indexOf(x.id) < 0; }).map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.name) + '</option>'; }).join('') + '</select><button class="btn sm pri" data-a="reladd">Ekle</button></div></div>';
            h += '<div class="card"><h2>Arama motoru (SEO) ve paylaşım</h2><p class="sub">Boş bırakırsanız ürün adı ve ilk görsel kullanılır.</p>' + fld('Sayfa başlığı', 'cur.seo.title', { ph: p.name + ' | SteelArt Kuyumculuk', hint: 'Google\'da ve tarayıcı sekmesinde görünür. En fazla ~60 karakter.' }) + fld('Açıklama', 'cur.seo.desc', { type: 'area', rows: 2, hint: 'Google sonuçlarındaki kısa metin. ~155 karakter.' }) + imgField('Paylaşım görseli (isteğe bağlı)', 'cur.seo.image', 'WhatsApp / Instagram bağlantı önizlemesinde görünür.') + '</div>';
            h += '</div><div>';
            h += '<div class="card"><h2>Durum</h2><label class="f"><select data-b="cur.active" data-bool="1"><option value="1"' + (p.active ? ' selected' : '') + '>Yayında</option><option value="0"' + (!p.active ? ' selected' : '') + '>Taslak (mağazada gizli)</option></select></label></div>';
            h += '<div class="card"><h2>Düzenleme</h2><label class="f"><span>Kategori</span><select data-b="cur.category"><option value="">Kategorisiz</option>' + S.cats.map(function (c) { return '<option value="' + esc(c.slug) + '"' + (p.category === c.slug ? ' selected' : '') + '>' + (c.parent ? '— ' : '') + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
                fld('Kart etiketi', 'cur.cardBadge', { ph: 'Popüler, Çok Satan, Yeni…', hint: 'Ürün kartının köşesinde görünür.' }) + fld('Ürün sayfası etiketi', 'cur.badge', { ph: 'Kişiye Özel Tasarım' }) +
                '<label class="chk"><input type="checkbox" data-b="cur.featured" data-bool="1"' + (p.featured ? ' checked' : '') + '> Ana sayfada öne çıkar</label></div>';
            if (!curNew) { h += '<div class="card"><h2>Ürünü yönet</h2><div style="display:grid;gap:8px"><button class="btn" data-a="dup">Ürünü çoğalt</button><button class="btn dng" data-a="delprod">Ürünü sil</button></div></div>'; }
            return h + '</div></div></div>';
        },
        cats: function () {
            return '<div class="wrap narrow"><div class="head"><h1>Kategoriler</h1></div><div class="card"><p class="sub">Kategoriler mağazadaki filtre menüsünde ve ana sayfada görünür.</p>' + S.cats.map(function (c, i) {
                var n = S.products.filter(function (p) { return p.category === c.slug; }).length;
                return '<div class="catrow"><div class="le" style="grid-template-columns:1.3fr 1fr auto"><input type="text" data-b="S.cats.' + i + '.name" value="' + esc(c.name) + '"><select data-b="S.cats.' + i + '.parent"><option value="">Ana kategori</option>' + S.cats.filter(function (x) { return x !== c && !x.parent; }).map(function (x) { return '<option value="' + esc(x.slug) + '"' + (c.parent === x.slug ? ' selected' : '') + '>' + esc(x.name) + ' altında</option>'; }).join('') + '</select><span><span class="tag">' + n + ' ürün</span> <button class="btn sm ico dng" data-a="catdel" data-i="' + i + '">✕</button></span></div><details class="catimg"><summary>' + (c.image ? 'Kategori görseli ✓' : 'Kategori görseli ekle') + '</summary>' + imgField('Ana sayfadaki kategori kartı görseli', 'S.cats.' + i + '.image') + '</details><details class="catimg"><summary>' + ((c.optSets || []).length || c.contentSet ? 'Kategori şablonları ✓' : 'Kategori şablonları') + '</summary><p class="sub">Bu kategorideki ürünlere otomatik uygulanır (ürünün kendi şablonu varsa o korunur).</p><div class="chips">' + S.optSets.map(function (x) { return '<label class="chk"><input type="checkbox" data-a="catos" data-i="' + i + '" data-id="' + esc(x.id) + '"' + ((c.optSets || []).indexOf(x.id) > -1 ? ' checked' : '') + '> ' + esc(x.name) + '</label>'; }).join('') + (S.optSets.length ? '' : '<small>Henüz kişiselleştirme şablonu yok.</small>') + '</div><label class="f"><span>Ürün sayfası içeriği şablonu</span><select data-b="S.cats.' + i + '.contentSet"><option value="">Yok</option>' + S.contentSets.map(function (x) { return '<option value="' + esc(x.id) + '"' + (c.contentSet === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></label></details></div>';
            }).join('') + '<button class="btn" data-a="catadd">+ Kategori ekle</button></div>' + occCard() + '</div>';
        },
        pages: function () {
            var c = S.cms, T = function (id, l) { return '<a class="' + (tab === id ? 'on' : '') + '" data-tab="' + id + '">' + l + '</a>'; };
            var TT = { home: 'Ana sayfa içeriği', list: 'Ürünler sayfası', footer: 'Alt bilgi' };
            var h = '<div class="wrap mid"><div class="head"><button class="back" data-a="pgtab" data-t="all" aria-label="Tüm sayfalar">' + ic('back') + '</button><h1>' + esc(TT[tab] || 'Sayfalar') + '</h1><span class="sp"></span><a class="btn" href="' + B + (tab === 'list' ? '/urunler/' : '/') + '" target="_blank">Sayfayı gör ↗</a><button class="btn pri" data-a="pgvisp" data-p="' + (tab === 'list' ? '/urunler/' : '/') + '">Görsel düzenleyicide aç</button></div><div class="tabs mini">' + T('home', 'Ana sayfa') + T('list', 'Ürünler sayfası') + T('footer', 'Alt bilgi') + '</div>';
            if (tab === 'page') { tab = 'all'; }
            if (tab === 'all' && PG >= 0 && S.pages[PG]) { return pageEditCard(PG); }
            if (tab === 'all') { return pagesAll(); }
            if (tab === 'home') {
                h += '<div class="card"><h2>Ana banner (hero)</h2>' + fld('Üst etiket', 'S.cms.heroBadge') + fld('Başlık', 'S.cms.heroTitle', { type: 'area', rows: 2, hint: 'Satır sonu yeni satır olarak görünür.' }) + fld('Açıklama', 'S.cms.heroDesc', { type: 'area', rows: 3 }) + '<div class="grid2">' + fld('Buton yazısı', 'S.cms.heroBtn') + fld('Buton bağlantısı', 'S.cms.heroLink', { ph: '/urunler/' }) + '</div>' + imgField('Banner görseli', 'S.cms.heroImage', 'Önerilen: yatay, en az 1000 px genişlik.') + '</div>';
                h += '<div class="card"><h2>Güven şeridi</h2>' + c.trust.map(function (t, i) { return '<div class="grid2">' + fld('Başlık ' + (i + 1), 'S.cms.trust.' + i + '.title') + fld('Açıklama ' + (i + 1), 'S.cms.trust.' + i + '.desc') + '</div>'; }).join('') + '</div>';
                h += '<div class="card"><h2>Hazır vitrin bölümleri</h2><p class="sub">Tek tıkla ana sayfaya eklenir; yerini ve ayrıntısını Görsel düzenleyici\'den değiştirebilirsiniz.</p><div class="quick"><button class="btn" data-a="addsec" data-k="new">+ Yeni gelenler</button><button class="btn" data-a="addsec" data-k="sale">+ İndirimdekiler</button><button class="btn" data-a="addsec" data-k="occ">+ Hediye rehberi (kime hediye?)</button><button class="btn" data-a="addsec" data-k="insta">+ Instagram akışı</button></div></div>';
                h += '<div class="card"><h2>Ana sayfa bölümleri</h2><p class="sub">Kapatılan bölüm ana sayfada görünmez.</p>' + [['hero', 'Ana banner'], ['cats', 'Kategoriler'], ['trust', 'Güven şeridi'], ['best', 'Öne çıkan ürünler'], ['banners', 'Kampanya bannerları'], ['reviews', 'Müşteri yorumları']].map(function (x) { return '<label class="chk"><input type="checkbox" data-b="S.cms.hide.' + x[0] + '" data-bool="1"' + (c.hide[x[0]] ? ' checked' : '') + '> ' + x[1] + ' bölümünü <b>gizle</b></label>'; }).join('') + '</div>';
                h += '<div class="card"><h2>Müşteri yorumları</h2>' + fld('Bölüm başlığı', 'S.cms.reviewsTitle') + '<p class="sub">Bu bölümde, Yorumlar sayfasında "Ana sayfada" işaretli gerçek yorumlar (en yüksek puanlı 3 tanesi) gösterilir. Yorum yoksa bölüm gizlenir. <a href="#/reviews">Yorumları yönet</a></p></div>';
                h += '<div class="card"><h2>Ürün bölümü</h2>' + fld('Bölüm başlığı', 'S.cms.bestTitle', { hint: 'Ürünler "Ana sayfada öne çıkar" işaretli olanlardan seçilir.' }) + '</div>';
                [1, 2].forEach(function (n) { h += '<div class="card"><h2>Kampanya banner ' + n + '</h2>' + fld('Başlık', 'S.cms.banner' + n + 'Title') + fld('Açıklama', 'S.cms.banner' + n + 'Text', { type: 'area', rows: 2 }) + '<div class="grid2">' + fld('Buton yazısı', 'S.cms.banner' + n + 'Btn') + fld('Buton bağlantısı', 'S.cms.banner' + n + 'Link') + '</div>' + imgField('Arka plan görseli (isteğe bağlı)', 'S.cms.banner' + n + 'Image') + '</div>'; });
            } else if (tab === 'list') {
                h += '<div class="card"><h2>Ürünler sayfası başlığı</h2>' + fld('Başlık', 'S.cms.listTitle', { hint: 'Kategori seçilmediğinde gösterilir.' }) + fld('Alt yazı', 'S.cms.listDesc', { type: 'area', rows: 2 }) + imgField('Banner görseli (isteğe bağlı)', 'S.cms.listImage') + '</div>';
            } else if (tab === 'static') {
                var TY = { about: 'Hakkımızda sayfası', contact: 'İletişim sayfası', info: 'Bilgi sayfası' };
                h += '<p class="sub" style="margin:0 0 12px">Bu sayfalar sitede yeni tasarımla görünür. İletişim sayfasındaki telefon, e-posta ve adres <a href="#/settings">Ayarlar</a> bölümünden gelir.</p>';
                S.pages.forEach(function (pg, i) {
                    var P = 'S.pages.' + i;
                    h += '<div class="card"><h2>' + esc(pg.menuTitle || pg.title) + ' <small style="font-weight:400;color:#8a8a8a">— ' + TY[pg.type] + '</small></h2><div class="grid2">' + fld('Menü / bağlantı adı', P + '.menuTitle') + fld('Üst etiket', P + '.eyebrow') + '</div>' + fld('Sayfa başlığı', P + '.title') + fld('Giriş yazısı', P + '.intro', { type: 'area', rows: 2 });
                    if (pg.type === 'about') { h += fld('Hikâye başlığı', P + '.storyTitle') + fld('Hikâye metni', P + '.story', { type: 'area', rows: 5, hint: 'Her satır ayrı paragraf olur.' }); }
                    if (pg.type !== 'contact') {
                        h += '<h3 style="margin:14px 0 8px;font-size:14px">' + (pg.type === 'about' ? 'Değerler kartları' : 'Bölümler') + '</h3>' + pg.sections.map(function (sc, j) { return '<div class="opt" style="padding:12px;margin-bottom:8px">' + fld('Başlık', P + '.sections.' + j + '.t') + fld('Metin', P + '.sections.' + j + '.p', { type: 'area', rows: 3 }) + '<button class="btn sm dng" data-a="secdel" data-i="' + i + '" data-j="' + j + '">Bölümü sil</button></div>'; }).join('') + '<button class="btn sm" data-a="secadd" data-i="' + i + '">+ Bölüm ekle</button>';
                    }
                    if (pg.type === 'info') { h += ' <button class="btn sm dng" data-a="pgdel" data-i="' + i + '" style="float:right">Sayfayı sil</button>'; }
                    h += '<p class="sub" style="margin:12px 0 0">Adres: <code>' + esc(pg.path) + '</code></p></div>';
                });
                h += '<button class="btn pri" data-a="pgadd">+ Yeni bilgi sayfası</button>';
            } else {
                h += '<div class="card"><h2>Alt bilgi</h2>' + fld('Açıklama metni', 'S.settings.footerText', { type: 'area', rows: 2 }) + fld('Telif yazısı', 'S.settings.copyright', { hint: 'Başına yıl otomatik eklenir.' }) + '</div>';
            }
            return h + '</div>';
        },
        discounts: function () { return discPage(); },
        optsets: function () { return osPage(); },
        orders: function () { return ordPage(); },
        reports: function () { return repPage(); },
        production: function () { return prodPage(); },
        previews: function () { return DZ.id && tplById(DZ.id) ? pvEditor(tplById(DZ.id)) : pvList(); },
        integration: function () {
            return '<div class="wrap narrow"><div class="head"><h1>Entegrasyon (API)</h1></div>' +
            '<div class="note"><b>Bu sayfa önizlemede sadece bilgilendirme içindir.</b> API bilgileri, site hostinge (PHP/MySQL) kurulunca sitenin kendi yönetim panelinde, <b>Entegrasyon (API)</b> sayfasında üretilir. Önizleme sitesi internetten erişilebilir bir sunucu olmadığı için Finsate ona bağlanamaz.</div>' +
            '<div class="card"><h2>Nasıl çalışacak?</h2><ol class="sub" style="line-height:1.9"><li>Canlı sitede <b>Entegrasyon (API) → API bilgisi oluştur</b> dersiniz. Site size <b>Mağaza ID, API Key ve API Secret</b> verir (Trendyol\'daki gibi).</li><li>Bu bilgileri ve sitenin API adresini <b>Finsate</b>\'e girersiniz.</li><li>Finsate\'te ürünleri bu sitedeki ürünlerle <b>stok kodu (SKU) veya barkod</b> üzerinden eşleştirirsiniz.</li><li>Finsate\'te stok/fiyat güncelleyince değişiklik otomatik siteye gelir.</li></ol></div>' +
            '<div class="card"><h2>Şimdiden yapabileceğiniz hazırlık</h2><p class="sub">Ürün düzenleme sayfasında <b>Trendyol bağlantısı</b> bölümündeki barkod ve stok kodu alanlarını Finsate\'teki kodlarla aynı yapın. Trendyol\'dan aktardığınız ürünlerde barkodlar zaten dolu gelir. Aktarım için <a href="#/trendyol">Trendyol aktarımı</a> sayfasını kullanın.</p></div></div>';
        },
        trendyol: function () { return '<div class="wrap narrow"><div class="head"><h1>Trendyol aktarımı</h1></div><div id="ty-body"></div></div>'; },
        reviews: function () { return '<div class="wrap"><div class="head"><h1>Yorumlar</h1><span class="sp"></span><a class="btn pri" href="#/trendyol">Trendyol\'dan aktar</a></div><div class="note">Sitede yalnızca burada listelenen gerçek yorumlar gösterilir. Ürünün puanı ve yorum sayısı bu yorumlardan hesaplanır.</div><div class="card" style="padding:0"><div id="rv-body" style="padding:12px"></div></div></div>'; },
        editor: function () {
            var opt = function (v, l) { return '<option value="' + esc(v) + '"' + (EDT.page === v ? ' selected' : '') + '>' + esc(l) + '</option>'; };
            var pg = '<optgroup label="Sayfalar">' + opt('/', 'Ana sayfa') + opt('/urunler/', 'Ürünler (liste)') + opt('/sepet/', 'Sepet ve sipariş formu') + '</optgroup><optgroup label="Hakkımızda, İletişim, Bilgi">' + S.pages.map(function (x) { var v = x.path.indexOf('?') > -1 ? x.path : x.path + '/'; return opt(v, x.menuTitle || x.title); }).join('') + '</optgroup><optgroup label="Ürün detay sayfası">' + opt('/urun/', 'Ürün detay sayfası — TÜM ürünler (ortak)') + '</optgroup><optgroup label="Tek bir ürüne özel düzenle (isteğe bağlı)">' + S.products.map(function (x) { return opt(window.STORE.products.some(function (d) { return d.id === x.id; }) ? '/urun/' + x.id + '/' : '/urun/?s=' + x.id, x.name); }).join('') + '</optgroup>';
            return '<div class="edroot">' + linkList() + '<div class="edtop"><div class="edtl"><b>Görsel düzenleyici</b><select id="ed-page">' + pg + '</select></div>' +
                '<span id="ed-thw">' + thSelHtml() + '</span><button type="button" class="btn sm" id="ed-thnew" title="Yeni tema oluştur">＋ Yeni tema</button><span id="ed-live"></span><span id="ed-own"></span>' +
                '<span class="sp"></span><span id="ed-st" class="sub" style="margin:0"></span>' +
                '<div class="seg" id="ed-dv"><button type="button" data-dv="d">Bilgisayar</button><button type="button" data-dv="t">Tablet</button><button type="button" data-dv="m">Telefon</button></div>' +
                '<div class="seg"><button type="button" id="ed-undo" title="Geri al (Ctrl+Z)">↶</button><button type="button" id="ed-redo" title="Yinele (Ctrl+Y)">↷</button></div>' +
                '<span class="edsave"><button class="btn" data-a="discard" id="ed-dis">Vazgeç</button><button class="btn pri" data-a="save" id="ed-save">Kaydet</button></span></div>' +
                '<div class="edfab"><button type="button" class="btn" id="ed-fabup">↑ Önizleme</button><button type="button" class="btn pri" id="ed-fab">Kaydet</button></div>' +
                '<div class="edgrid"><div class="edframe" id="ed-wrap"><iframe id="ed-fr" title="Site önizlemesi"></iframe></div><aside class="edside"><div class="card"><div class="tabs mini" id="ed-tabs"></div><div id="ed-panel"></div></div></aside></div></div>';
        },
        menu: function () {
            return '<div class="wrap narrow">' + linkList() + '<div class="head"><h1>Menü</h1></div>' +
                '<div class="card"><h2>Üst bilgi çubuğu</h2><p class="sub">Sayfanın en üstündeki koyu şerit.</p>' + S.topbar.map(function (t, i) { return fld(i === 0 ? 'Sol metin (WhatsApp bağlantılı)' : 'Sağ metin ' + i, 'S.topbar.' + i); }).join('') + '</div>' +
                '<div class="card"><h2>Ana menü</h2><p class="sub">Logonun yanındaki gezinme çubuğu. Bağlantıyı listeden seçin; listede yoksa "Özel adres yaz" seçin.</p>' + listEditor('S.menu') + '</div>' +
                '<div class="card"><h2>Alt bilgi — Hızlı bağlantılar</h2>' + listEditor('S.footerQuick') + '</div>' +
                '<div class="card"><h2>Alt bilgi — Müşteri hizmetleri</h2>' + listEditor('S.footerService') + '</div></div>';
        },
        settings: function () {
            return '<div class="wrap narrow"><div class="head"><h1>Ayarlar</h1></div>' +
                '<div class="card"><h2>Mağaza</h2><div class="grid2">' + fld('Logo yazısı', 'S.settings.logoTitle') + fld('Logo alt yazısı', 'S.settings.logoSub') + '</div>' + fld('WhatsApp numarası', 'S.settings.whatsapp', { hint: 'Ülke koduyla, boşluksuz. Örn. 905551234567. Sipariş mesajları bu numaraya gider.' }) + fld('Instagram bağlantısı', 'S.settings.instagram', { ph: 'https://instagram.com/…' }) + '</div>' +
                '<div class="card"><h2>Logo</h2>' + imgField('Logo görseli (isteğe bağlı)', 'S.settings.logoImage', 'Yüklenirse yıldız simgesinin yerine geçer. Şeffaf PNG önerilir.') + '</div>' +
                '<div class="card"><h2>İletişim bilgileri</h2><p class="sub">İletişim sayfasında ve sipariş sürecinde görünür.</p><div class="grid2">' + fld('Telefon (görünen)', 'S.settings.phone', { ph: '0553 546 81 33' }) + fld('E-posta', 'S.settings.email') + '</div>' + fld('Adres', 'S.settings.address', { type: 'area', rows: 2 }) + fld('Yanıt saatleri', 'S.settings.hours') + '</div>' +
                shipCard() +
                '<div class="card"><h2>Sipariş ve kargo</h2><p class="sub">Müşteri WhatsApp ile sipariş verirken bu ayarlar kullanılır.</p><div class="grid2">' + fld('Sipariş no öneki', 'S.settings.orderPrefix', { ph: 'SA', hint: 'Örn. SA-261212-4821' }) + fld('Kargo ücreti (TL)', 'S.settings.shipFee', { type: 'number', num: 1, min: 0, hint: '0 = ücretsiz kargo' }) + '</div>' + fld('Ücretsiz kargo limiti (TL)', 'S.settings.freeOver', { type: 'number', num: 1, min: 0, hint: 'Sepet bu tutara ulaşınca kargo ücretsiz olur. 0 = limit yok.' }) +
                fld('Ödeme yöntemleri', 'S.settings.payMethods', { type: 'area', rows: 3, lines: 1, hint: 'Her satıra bir yöntem. Müşteri sipariş formunda seçer.' }) + fld('Ödeme bilgilendirme metni', 'S.settings.payNote', { type: 'area', rows: 2 }) + fld('Sipariş özeti notu', 'S.settings.orderNote', { type: 'area', rows: 2, hint: 'Sepet özetinin altında görünür.' }) + fld('WhatsApp mesajı — açılış satırı (isteğe bağlı)', 'S.settings.orderGreeting', { ph: 'Merhaba, web sitenizden sipariş vermek istiyorum.' }) + fld('WhatsApp mesajı — kapanış satırı', 'S.settings.orderClosing') + '</div>' +
                '<div class="card"><h2>Satış ayarları</h2><div class="grid2">' + '<label class="chk"><input type="checkbox" data-b="S.settings.cartReminder" data-bool="1"' + (S.settings.cartReminder === false ? '' : ' checked') + '> Sepeti dolu bırakıp dönen müşteriye "Sepetinizde ürün sizi bekliyor" hatırlatması göster</label>' + fld('Hediye paketi varsayılan ücreti (TL)', 'S.settings.giftFee', { type: 'number', num: 1, min: 0, hint: 'Yeni ürünlerde başlangıç değeri. Her üründe ayrıca değiştirilebilir.' }) + fld('Hediye notu en fazla karakter', 'S.settings.giftNoteMax', { type: 'number', num: 1, min: 20, ph: '200' }) + '<label class="chk"><input type="checkbox" data-b="S.settings.orderLookup" data-bool="1"' + (S.settings.orderLookup ? ' checked' : '') + '> Sipariş sorgulama sayfasını aç (/siparis-sorgula/)</label>' + fld('Sipariş sorgulama adresi (sunucu API)', 'S.settings.orderApi', { ph: 'https://…/api/order-status', hint: 'Sunucu hazır olunca yazın. Boşsa yalnızca bu tarayıcıdaki siparişler sorgulanır (deneme).' }) + fld('"Son N adet" uyarı eşiği', 'S.settings.lowStock', { type: 'number', num: 1, min: 0, hint: 'Stok bu sayıya veya altına inince ürün sayfasında "Son N adet!" görünür. 0 = kapalı.' }) + '</div></div>' +
                '<div class="card"><h2>Yönetici şifresi</h2><p class="sub">Şifre sitede açık saklanmaz, yalnızca tek yönlü bir karma (hash) saklanır. Yeni şifre için: yeni şifreyi yazın, üretilen kodu Claude\'a iletin; koda işlenince geçerli olur. Şifre kendisi kimseyle paylaşılmamalıdır.</p><div class="grid2"><label class="f"><span>Yeni şifre (en az 14 karakter)</span><input type="password" id="npw" autocomplete="new-password"></label><div><button class="btn" data-a="mkhash">Karma kodu üret</button></div></div><textarea id="nph" rows="3" readonly hidden style="width:100%;margin-top:8px;font-size:12px"></textarea></div>' +
                '<div class="card"><h2>Telefona uygulama olarak ekle</h2><p class="sub">Paneli Ana ekrana ekleyin: tam ekran, kendi ikonuyla açılır, adres çubuğu görünmez.</p><div class="row-btns"><button class="btn pri" id="pwab" data-a="pwainstall"' + (PWA ? '' : ' hidden') + '>Uygulamayı yükle</button></div><ul class="sub" style="padding-left:18px;line-height:1.7"><li><b>Android (Chrome):</b> sağ üst ⋮ menü → <b>Uygulamayı yükle</b> (ya da <b>Ana ekrana ekle</b>).</li><li><b>iPhone (Safari):</b> alttaki Paylaş düğmesi → <b>Ana Ekrana Ekle</b>.</li><li>Bu adresi PC\'de de aynı şekilde yükleyebilirsiniz (adres çubuğundaki yükle simgesi).</li></ul></div>' +
                '<div class="card"><h2>Telefon ve bilgisayar eşitleme</h2>' + syncCard() + '</div>' +
                '<div class="card"><h2>Görseller ve depolama</h2><p class="sub" id="stor">Depolama hesaplanıyor…</p><p class="sub">Büyük görseller alanı doldurur. Bu düğme 160 KB üzeri görselleri 1200 px ve iyi kalitede yeniden sıkıştırır; mağaza görünümü değişmez.</p><button class="btn" data-a="optimg">Görselleri küçült</button></div><div class="card"><h2>Yedekleme</h2><p class="sub">Önizleme verileri bu tarayıcıda saklanır. Başka bir cihaza taşımak veya yedek almak için dışa aktarın. <b>' + (bkDays() === null ? 'Henüz yedek almadınız.' : bkDays() === 0 ? 'Son yedek: bugün.' : 'Son yedek: ' + bkDays() + ' gün önce.') + '</b></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-a="export">Yedeği indir</button><label class="btn" style="cursor:pointer">Yedekten yükle<input type="file" accept=".json" hidden data-a="import"></label><button class="btn dng" data-a="reset">Varsayılana sıfırla</button></div></div></div>';
        }
    };
    function purl(id) { var b = D.products.some(function (x) { return x.id === id; }); return b ? B + '/urun/' + id + '/' : B + '/urun/?s=' + encodeURIComponent(id); }
    function thumb(p) { return p.images[0] ? '<img class="thumb" src="' + esc(img(p.images[0])) + '" alt="">' : '<div class="thumb ph">' + ic('img') + '</div>'; }
    function prodFiltered() {
        var list = S.products.filter(function (p) {
            if (q.s) { var t = q.s.toLocaleLowerCase('tr'), hay = (p.name + ' ' + catName(p.category) + ' ' + allBarcodes(p).join(' ') + ' ' + ((p.ty && p.ty.stockCode) || '')).toLocaleLowerCase('tr'); if (hay.indexOf(t) === -1) { return false; } }
            if (q.st === '1' && !p.active) { return false; } if (q.st === '0' && p.active) { return false; }
            if (q.st === 'out' && !(p.stock <= 0)) { return false; } if (q.st === 'low' && !(p.stock <= 5)) { return false; } if (q.st === 'ok' && !(p.stock > 0)) { return false; }
            if (q.cat && p.category !== q.cat) { return false; }
            if (q.src === 'ty' && !(p.ty && (p.ty.barcode || p.ty.contentId || p.ty.modelCode || allBarcodes(p).length))) { return false; }
            if (q.src === 'own' && p.ty && (p.ty.barcode || p.ty.contentId || p.ty.modelCode)) { return false; }
            return true;
        });
        var cmp = { name: function (a, b) { return String(a.name).localeCompare(b.name, 'tr'); }, nameD: function (a, b) { return String(b.name).localeCompare(a.name, 'tr'); }, priceA: function (a, b) { return a.price - b.price; }, priceD: function (a, b) { return b.price - a.price; }, stockA: function (a, b) { return a.stock - b.stock; }, stockD: function (a, b) { return b.stock - a.stock; } }[q.sort];
        if (q.sort === 'new') { list = list.slice().reverse(); } else if (cmp) { list = list.slice().sort(cmp); }
        return list;
    }
    function prodTable() {
        var list = prodFiltered(), ids = {}; S.products.forEach(function (p) { ids[p.id] = 1; }); Object.keys(q.sel).forEach(function (k) { if (!ids[k]) { delete q.sel[k]; } });
        var nsel = Object.keys(q.sel).length, vis = list.filter(function (p) { return q.sel[p.id]; }).length;
        var filt = q.s || q.st || q.cat || q.src;
        var bar = nsel ? '<div class="bulk"><b>' + nsel + ' ürün seçili</b><button class="btn sm" data-a="bpub">Yayına al</button><button class="btn sm" data-a="bdraft">Taslağa al</button><button class="btn sm" data-a="bpanel" data-k="p">Fiyat…</button><button class="btn sm" data-a="bpanel" data-k="s">Stok…</button> <button class="btn sm" data-a="bshort" title="Boş kısa adları başlıktan türet">Kısa ad öner</button><button class="btn sm" data-a="bpanel" data-k="h">Hazırlık süresi…</button><button class="btn sm" data-a="bmerge" title="Seçili ilanları tek ilanda renk/model seçeneği yap">Birleştir</button><button class="btn sm" data-a="bpanel" data-k="g">Hediye paketi…</button><button class="btn sm" data-a="bdupl">Çoğalt</button><select id="bset">' + bsetOpts() + '</select><select id="bcat"><option value="">Kategori değiştir…</option><option value="__none">Kategorisiz</option>' + S.cats.map(function (c) { return '<option value="' + esc(c.slug) + '">' + esc(c.name) + '</option>'; }).join('') + '</select><button class="btn sm dng" data-a="bdel">Sil</button><span class="sp"></span><button class="btn sm" data-a="bclear">Seçimi kaldır</button></div>' + (BP ? bulkPanel() : '') : '';
        var info = '<div class="plinfo">' + list.length + ' ürün' + (filt ? ' (toplam ' + S.products.length + ')' : '') + (filt ? ' <button class="btn sm" data-a="pclear">Filtreleri temizle</button>' : '') + '</div>';
        if (!list.length) { return info + '<div class="empty">Ürün bulunamadı.</div>'; }
        return info + bar + '<table class="t ptab"><thead><tr><th style="width:34px"><input type="checkbox" data-a="psall"' + (vis === list.length && vis ? ' checked' : '') + ' aria-label="Tümünü seç"></th><th>Ürün</th><th>Durum</th><th style="text-align:right">Fiyat</th><th>Stok</th><th class="hm">Kategori</th></tr></thead><tbody>' + list.map(function (p) {
            return '<tr class="row' + (q.sel[p.id] ? ' sel' : '') + '" data-go="#/products/' + esc(p.id) + '"><td data-nogo="1"><input type="checkbox" data-psel="' + esc(p.id) + '"' + (q.sel[p.id] ? ' checked' : '') + ' aria-label="Seç"></td><td><div class="nm">' + thumb(p) + '<span>' + esc(p.name) + '<span class="hint" style="font-weight:400">' + p.options.length + ' seçenek' + (allBarcodes(p).length ? ' · ' + allBarcodes(p).length + ' barkod' : '') + '</span></span></div></td><td>' + pillFor(p) + '</td><td style="text-align:right;font-weight:600;white-space:nowrap">' + (p.compare > p.price ? '<s class="hint" style="font-weight:400">' + money(p.compare) + '</s> ' : '') + money(p.price) + ' TL</td><td>' + stockHtml(p.stock) + '</td><td class="hm">' + esc(catName(p.category)) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }
    var SIDEM = [['choice', 'Müşteri seçsin (fotoğraf / yazı / düz)'], ['photo', 'Müşterinin fotoğrafı'], ['text', 'Müşterinin yazısı (isim, tarih…)'], ['glyph', 'Süs / desen (hazır kapak)']];
    function sideUI(p) {
        var sd = p.preview.sides || ['glyph', 'photo'];
        return '<div class="sides"><p class="sub" style="margin:12px 0 8px">Kapaklı kolyenin iki yüzü: her tarafa ne konacağını seçin. Müşteri ürün sayfasında seçtiğiniz alanları görür ve önizleme buna göre çizilir.</p><div class="grid2">' +
            [['Sol taraf', 0], ['Sağ taraf', 1]].map(function (x) { return '<label class="f"><span>' + x[0] + '</span><select data-sd="' + x[1] + '">' + SIDEM.map(function (m) { return '<option value="' + m[0] + '"' + (sd[x[1]] === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select></label>'; }).join('') +
            '</div>' + (sd.indexOf('choice') > -1 ? '<div class="grid2" style="margin-top:10px">' + fld('Fotoğraf ek ücreti (₺, her fotoğraf için)', 'cur.preview.photoFee', { type: 'number', num: 1, hint: 'Müşteri bir tarafa fotoğraf seçerse fiyata eklenir; iki taraf = iki katı.' }) + fld('Yazı ek ücreti (₺, her yazı için)', 'cur.preview.textFee', { type: 'number', num: 1 }) + '</div>' : '') + '<small class="hint">Seçimden sonra "Kişiselleştirme seçenekleri" bölümünde Sol/Sağ fotoğraf veya yazı alanları otomatik oluşur.</small></div>';
    }
    function syncSides(p) {
        var had = p.options.some(function (o) { return o.auto === 'side'; });
        p.options = p.options.filter(function (o) { return o.auto !== 'side'; });
        if (!(p.preview && p.preview.shape === 'locket' && p.preview.sides)) { return; }
        var add = [], sd = p.preview.sides;
        var pf = +p.preview.photoFee || 0, tf = +p.preview.textFee || 0;
        sd.forEach(function (m, n) {
            var L = n === 0, nm = L ? 'Sol' : 'Sağ', sc = L ? 'L' : 'R';
            var ph = { name: nm + ' taraf fotoğrafı', type: 'file', required: m === 'photo', placeholder: 'Fotoğrafınızı seçin', maxLength: 0, help: '', role: '', values: [], side: sc, auto: 'side' };
            var tx = { name: nm + ' taraf yazısı', type: 'text', required: m === 'text', placeholder: 'Örn. Elif', maxLength: 12, help: 'Türkçe karakter kullanabilirsiniz.', role: '', values: [], side: sc, auto: 'side' };
            if (m === 'photo') { add.push(ph); }
            else if (m === 'text') { add.push(tx); }
            else if (m === 'choice') {
                add.push({ name: nm + ' taraf', type: 'select', required: false, placeholder: '', maxLength: 0, help: 'İsteğe bağlı: bu yüze fotoğraf veya yazı ekletebilirsiniz.', role: 'none', side: sc, auto: 'side', values: [{ label: 'Düz (boş)', sub: '', price: 0, hex: '' }, { label: 'Fotoğraf', sub: '', price: pf, hex: '' }, { label: 'Yazı', sub: '', price: tf, hex: '' }] });
                ph.required = false; ph.showWhen = sc + ':photo'; tx.required = false; tx.showWhen = sc + ':text'; add.push(ph); add.push(tx);
            }
        });
        if (!had && add.some(function (o) { return o.type === 'file'; })) { p.options = p.options.filter(function (o) { return o.type !== 'file'; }); }
        p.options = add.concat(p.options);
    }
    function optionCardX(o, i, root, arr, tp) {
        var T = { text: 'Yazı alanı', file: 'Fotoğraf yükleme', date: 'Tarih', number: 'Sayı', color: 'Renk seçimi', select: 'Seçim listesi' };
        var P = root + '.' + i, op0 = !!OOPEN[P], sm = (o.type === 'color' || o.type === 'select') ? (o.values || []).slice(0, 4).map(function (v) { return v.label; }).filter(Boolean).join(', ') + ((o.values || []).length > 4 ? '…' : '') : '';
        var h = '<div class="opt' + (op0 ? '' : ' shut') + '"><div class="opt-h"><button class="btn sm ico otg" data-a="otog" data-k="' + P + '" title="Aç / kapat">' + (op0 ? '▾' : '▸') + '</button><input type="text" data-b="' + P + '.name" value="' + esc(o.name) + '" placeholder="Seçenek adı">' + (o.auto === 'slot' ? '<span class="tag" title="Bu alan ürünün önizleme şablonundan gelir">Şablon alanı · ' + T[o.type] + '</span>' : '<select data-b="' + P + '.type" data-re="1">' + Object.keys(T).map(function (k) { return '<option value="' + k + '"' + (o.type === k ? ' selected' : '') + '>' + T[k] + '</option>'; }).join('') + '</select>') +
            '<label class="chk" style="margin:0"><input type="checkbox" data-b="' + P + '.required" data-bool="1"' + (o.required ? ' checked' : '') + '> Zorunlu</label>' +
            '<button class="btn sm ico" data-a="omove" data-i="' + i + '"' + tp + ' data-d="-1" ' + (i === 0 ? 'disabled' : '') + '>↑</button><button class="btn sm ico" data-a="omove" data-i="' + i + '"' + tp + ' data-d="1" ' + (i === arr.length - 1 ? 'disabled' : '') + '>↓</button>' + (o.auto === 'slot' ? '' : '<button class="btn sm ico dng" data-a="odel" data-i="' + i + '"' + tp + '>✕</button>') + (op0 || !sm ? '' : '<span class="osum">' + esc(sm) + '</span>') + '</div><div class="opt-b">';
        if (o.type === 'color' || o.type === 'select') {
            var col = o.type === 'color';
            var RL = col ? [['', 'Otomatik'], ['metal', 'Metal rengi'], ['stone', 'Taş / boncuk rengi'], ['none', 'Önizlemeyi etkilemez']] : [['', 'Otomatik (adına göre)'], ['font', 'Yazı tipi seçimi'], ['chain', 'Zincir uzunluğu'], ['size', 'Ölçü / çap'], ['none', 'Önizlemeyi etkilemez']];
            h += '<label class="f" style="margin-bottom:10px"><span>Önizlemedeki görevi</span><select data-b="' + P + '.role" data-re="1">' + RL.map(function (r) { return '<option value="' + r[0] + '"' + ((o.role || '') === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></label>';
            h += '<div class="vals ' + (col ? '' : 'sel') + '"><div class="vh">' + (col ? '<span style="width:38px">Renk</span>' : '') + '<span>Ad</span><span>Açıklama</span><span>Fiyat farkı</span><span></span></div>' + o.values.map(function (v, j) {
                var VP = P + '.values.' + j;
                var vim = v.image ? '<img src="' + esc(img(v.image)) + '" alt="">' : '<span class="ph">' + ic('img') + '</span>';
                var vxh = '<div class="vx"><span class="vthumb">' + vim + '</span><label class="btn sm" style="cursor:pointer">' + (v.image ? 'Görseli değiştir' : (col ? 'Bu renk için ana görsel' : 'Ana görsel')) + '<input type="file" accept="image/*" hidden data-a="upload" data-path="' + VP + '.image"></label>' + (v.image ? '<button class="btn sm dng" data-a="clearimg" data-path="' + VP + '.image">Kaldır</button>' : '') + '' + (root === 'cur.options' && cur && cur.images && cur.images.length ? '<details class="vpick"><summary class="btn sm">İlan görsellerinden seç</summary><div class="pickg">' + cur.images.map(function (im, n) { return '<button type="button" class="pk' + (v.image === im ? ' on' : '') + '" data-a="vpick" data-path="' + VP + '.image" data-n="' + n + '"><img src="' + esc(img(im)) + '" alt=""></button>'; }).join('') + '</div></details>' : '') + '<label class="vf">Stok <input type="number" min="0" data-stk="1" data-b="' + VP + '.stock" value="' + (v.stock === undefined ? '' : v.stock) + '" placeholder="sınırsız"></label><label class="vf">Barkod / SKU <input type="text" data-b="' + VP + '.barcode" value="' + esc(v.barcode || '') + '"></label></div>', noX = !col && (o.role === 'font' || o.role === 'chain' || o.role === 'size');
                return '<div class="vb">' + '<div class="v">' + (col ? '<input type="color" data-b="' + VP + '.hex" value="' + esc(/^#[0-9a-f]{6}$/i.test(v.hex) ? v.hex : '#cccccc') + '">' : '') + '<input type="text" data-b="' + VP + '.label" value="' + esc(v.label) + '" placeholder="' + (col ? 'Altın' : '45 cm') + '"><input type="text" data-b="' + VP + '.sub" value="' + esc(v.sub) + '" placeholder="isteğe bağlı">' + (!col && o.role === 'font' ? '<select data-b="' + VP + '.font">' + [['', 'Otomatik']].concat((window.STORE.fonts || []).map(function (f) { return [f.id, f.label]; })).map(function (f) { return '<option value="' + f[0] + '"' + ((v.font || '') === f[0] ? ' selected' : '') + '>' + f[1] + '</option>'; }).join('') + '</select>' : '') +  '<div class="pre"><i>+₺</i><input type="number" data-num="1" step="1" data-b="' + VP + '.price" value="' + (v.price || 0) + '"></div><button class="btn sm ico" data-a="vmove" data-d="-1" data-i="' + i + '"' + tp + ' data-j="' + j + '"' + (j === 0 ? ' disabled' : '') + ' title="Yukarı">↑</button><button class="btn sm ico" data-a="vmove" data-d="1" data-i="' + i + '"' + tp + ' data-j="' + j + '"' + (j === o.values.length - 1 ? ' disabled' : '') + ' title="Aşağı">↓</button><button class="btn sm ico dng" data-a="vdel" data-i="' + i + '"' + tp + ' data-j="' + j + '">✕</button></div>' + (noX ? '' : (col ? vxh : '<details class="vxd"' + (v.image || v.barcode || (v.stock !== undefined && v.stock !== '') ? ' open' : '') + '><summary>Görsel, stok, barkod</summary>' + vxh + '</details>')) + '</div>';
            }).join('') + '<button class="btn sm" data-a="vadd" data-i="' + i + '"' + tp + '>+ ' + (col ? 'Renk' : 'Seçenek') + ' ekle</button></div>';
        } else {
            h += '<div class="grid2">' + fld(o.type === 'file' ? 'Yükleme alanı yazısı' : 'Örnek metin (placeholder)', P + '.placeholder') + (o.type === 'text' ? fld('Maksimum karakter', P + '.maxLength', { type: 'number', num: 1, min: 0, hint: '0 = sınırsız' }) : '') + (o.type !== 'number' ? fld('Ek ücret (₺)', P + '.fee', { type: 'number', num: 1, min: 0, hint: 'Müşteri bu alanı doldurursa fiyata eklenir. 0 = ücretsiz.' }) : '') + '</div>' + fld('Yardım metni', P + '.help', { hint: 'Alanın altında küçük yazı olarak görünür.' });
        }
        return h + '</div></div>';
    }

    function optionCard(o, i) { return optionCardX(o, i, 'cur.options', cur.options, ''); }
    function OA(el) { return el.dataset.os !== undefined ? S.optSets[+el.dataset.os].options : (el.dataset.tp !== undefined ? S.previewTypes[+el.dataset.tp].opts : cur.options); }
    function OROOT(el) { return el.dataset.os !== undefined ? 'S.optSets.' + el.dataset.os + '.options' : (el.dataset.tp !== undefined ? 'S.previewTypes.' + el.dataset.tp + '.opts' : 'cur.options'); }

    /* ---------- Çizim ---------- */
    var NAV = [['#/', 'Genel bakış', 'home'], ['#/orders', 'Siparişler', 'menu', 'SATIŞ'], ['#/production', 'Üretim listesi', 'grid'], ['#/reports', 'Raporlar', 'grid'], ['#/products', 'Ürünler', 'tag', 'KATALOG'], ['#/cats', 'Kategoriler', 'grid'], ['#/optsets', 'Şablonlar', 'layout'], ['#/discounts', 'İndirimler ve kuponlar', 'tag'], ['#/reviews', 'Yorumlar', 'menu'], ['#/pages', 'Sayfalar', 'grid', 'MAĞAZA'], ['#/editor', 'Görsel düzenleyici', 'layout'], ['#/menu', 'Menü', 'menu'], ['#/settings', 'Ayarlar', 'cog', 'AYARLAR'], ['#/trendyol', 'Trendyol aktarımı', 'grid', '', 'sub'], ['#/integration', 'Entegrasyon (API)', 'cog', '', 'sub']];
    function shell() {
        $('#app').innerHTML = '<div class="top"><button class="burger" id="burger" aria-label="Menü">☰</button><div class="brand"><i>S</i>STEELART <span style="font-weight:400;opacity:.6">Yönetim</span></div><span class="sp"></span><a class="syncst" id="syncst" href="#/settings" hidden></a><a class="view" href="' + B + '/" target="_blank">Mağazayı görüntüle ↗</a><button class="out" data-a="logout">Çıkış</button></div>' +
            '<nav class="side" id="side">' + '<button class="qsearch" data-a="cmdk">' + ic('search') + 'Ara…<kbd>Ctrl K</kbd></button>' + NAV.map(function (n) { return (n[3] ? '<div class="navg">' + n[3] + '</div>' : '') + '<a href="' + n[0] + '" data-nav="' + n[0] + '"' + (n[4] ? ' class="sub"' : '') + '>' + ic(n[2]) + n[1] + '</a>'; }).join('') + '</nav>' +
            '<div class="savebar" id="savebar"><b>Kaydedilmemiş değişiklikler</b><button class="btn" data-a="discard">Vazgeç</button><button class="btn pri" data-a="save">Kaydet</button></div><main id="main"></main>';
    }
    function route() {
        var h = location.hash || '#/', m;
        $$('[data-nav]').forEach(function (a) { var t = a.dataset.nav; a.classList.toggle('on', t === '#/' ? h === '#/' || h === '#' : (h.indexOf(t) === 0 || (t === '#/optsets' && h.indexOf('#/previews') === 0))); });
        $('#side').classList.remove('open');
        var view = 'dash';
        cur = null; curNew = false;
        if (h === '#/products/new') { view = 'product'; curNew = true; cur = blank(); }
        else if ((m = h.match(/^#\/products\/(.+)$/))) { cur = S.products.filter(function (p) { return p.id === decodeURIComponent(m[1]); })[0]; view = cur ? 'product' : 'products'; }
        else if (h.indexOf('#/products') === 0) { view = 'products'; }
        else if (h.indexOf('#/orders') === 0) { view = 'orders'; } else if (h.indexOf('#/reports') === 0) { view = 'reports'; } else if (h.indexOf('#/production') === 0) { view = 'production'; }
        else if (h.indexOf('#/cats') === 0) { view = 'cats'; } else if (h.indexOf('#/pages') === 0) { view = 'pages'; if (PGKEEP) { PGKEEP = false; } else { PG = -1; tab = 'all'; } }
        else if (h.indexOf('#/optsets') === 0) { view = 'optsets'; if (curView !== 'optsets') { OSEL = ''; } }
        else if (h.indexOf('#/previews') === 0) { view = 'previews'; DZ.id = (h.match(/^#\/previews\/(.+)$/) || [])[1] || ''; DZ.id = decodeURIComponent(DZ.id); DZ.l = 0; } else if (h.indexOf('#/integration') === 0) { view = 'integration'; } else if (h.indexOf('#/trendyol') === 0) { view = 'trendyol'; } else if (h.indexOf('#/reviews') === 0) { view = 'reviews'; } else if (h.indexOf('#/editor') === 0) { view = 'editor'; } else if (h.indexOf('#/discounts') === 0) { view = 'discounts'; } else if (h.indexOf('#/menu') === 0) { view = 'menu'; } else if (h.indexOf('#/settings') === 0) { view = 'settings'; }
        renderMain(view); window.scrollTo(0, 0);
    }
    var curView = 'dash';
    var openCards = {};
    function fold() {
        var cs = document.querySelectorAll('#main .wrap > .card:not(.pgtip)');
        cs.forEach(function (c, i) {
            var h = c.querySelector('h2'); if (!h) { return; }
            var key = tab + ':' + (h.textContent || '').slice(0, 30), op = key in openCards ? openCards[key] : (i === 0 || /^Hazır vitrin/.test(h.textContent));
            c.classList.add('fold'); if (!op) { c.classList.add('closed'); }
            h.addEventListener('click', function () { c.classList.toggle('closed'); openCards[key] = !c.classList.contains('closed'); });
        });
    }
    var PDEF = /^(Ürün bilgileri|Görseller|Fiyat ve stok|Kişiselleştirme|Canlı|Durum|Düzenleme)/;
    function foldProduct() {
        document.querySelectorAll('#main .cols > div > .card').forEach(function (c) {
            var h = c.querySelector(':scope > h2'); if (!h) { return; }
            var t = (h.textContent || '').trim(), key = 'p:' + t.slice(0, 24), op = key in openCards ? openCards[key] : PDEF.test(t);
            c.classList.add('fold'); if (!op) { c.classList.add('closed'); }
            h.addEventListener('click', function (ev) { if (ev.target.closest('a,button,input,select')) { return; } c.classList.toggle('closed'); openCards[key] = !c.classList.contains('closed'); });
        });
    }
    function renderMain(view) { curView = view || curView; var y = window.scrollY; $('#main').innerHTML = routes[curView](); document.body.classList.toggle('ed-view', curView === 'editor'); if (curView === 'pages' && tab !== 'all') { fold(); } if (curView === 'product') { foldProduct(); } window.scrollTo(0, y); if (curView === 'settings') { storEst(); } if (curView === 'editor') { initEditor(); } else if (curView === 'trendyol') { initTy(); } else if (curView === 'reviews') { initReviews(); } else if (curView === 'previews') { dzDraw(); } }
    function blank() {
        return { id: '', name: '', category: '', price: 0, compare: 0, stock: 10, active: true, featured: false, rc: 0, rating: 0, badge: 'Kişiye Özel Tasarım', cardBadge: '', short: '', description: '', images: [], stockNote: '', features: [], highlights: ['gem|Kişiye Özel', 'shield|Paslanmaz Çelik', 'gift|Hediye Kutusu', 'truck|Hızlı Kargo'], tabFeatures: [], tabShipping: [], tabReturn: [], options: [] };
    }

    /* ---------- Siparişler ---------- */
    var OSL = {}, ORD = null, OF = { st: 'all', s: '' }, OOPENID = '', OADD = false;
    var OST_L = { new: 'Yeni', prep: 'Hazırlanıyor', ship: 'Kargoda', done: 'Tamamlandı', cancel: 'İptal' };
    function ordGet() { return idb().then(function (d) { return new Promise(function (ok) { var g = d.transaction('state').objectStore('state').get('orders'); g.onsuccess = function () { ok(g.result || []); }; g.onerror = function () { ok([]); }; }); }).catch(function () { return []; }); }
    function ordPut() { return idb().then(function (d) { return new Promise(function (ok) { var t = d.transaction('state', 'readwrite'); t.objectStore('state').put(ORD, 'orders'); t.oncomplete = ok; t.onerror = ok; }); }); }
    function waNum(p) { var d = String(p || '').replace(/\D/g, ''); if (d.indexOf('90') === 0 && d.length >= 12) { return d; } if (d.charAt(0) === '0') { d = d.slice(1); } return d.length === 10 ? '90' + d : d; }
    function waLink(o, text) { var n = waNum(o.cust && o.cust.phone); return n ? 'https://wa.me/' + n + (text ? '?text=' + encodeURIComponent(text) : '') : ''; }
    function ordDate(t) { var d = new Date(t); return d.toLocaleDateString('tr-TR') + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); }
    function ordTpl(o, k) {
        var n = (o.cust.name || '').split(' ')[0], no = o.id;
        if (k === 'ok') { return 'Merhaba ' + n + ', ' + no + ' numaralı siparişinizi aldık, teşekkür ederiz. Hazırlığına başlıyoruz.'; }
        if (k === 'pay') { return 'Merhaba ' + n + ', ' + no + ' numaralı siparişiniz için toplam tutar ' + money(o.total) + ' TL. Ödemeyi yapıp dekontu paylaşırsanız siparişinizi hemen hazırlayalım.'; }
        if (k === 'ship') { return 'Merhaba ' + n + ', ' + no + ' numaralı siparişiniz kargoya verildi.' + (o.cargo && o.cargo.code ? ' Kargo: ' + (o.cargo.firm || '') + ' — takip no: ' + o.cargo.code : '') + ' İyi günlerde kullanın!'; }
        return '';
    }
    function ordLoad() { if (ORD === null) { ORD = []; ordGet().then(function (a) { ORD = a; if (['orders', 'dash', 'reports', 'production'].indexOf(curView) > -1) { renderMain(); } }); } }
    function pMoney(t) { t = String(t || '').replace(/[^\d.,]/g, ''); if (!t) { return 0; } if (t.indexOf(',') > -1) { t = t.replace(/\./g, '').replace(',', '.'); } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) { t = t.replace(/\./g, ''); } return parseFloat(t) || 0; }
    function parseOrder(txt) {
        var L = String(txt).replace(/\r/g, '').split('\n').map(function (x) { return x.replace(/\*/g, '').replace(/\s+$/, ''); }), o = { id: '', at: Date.now(), src: 'whatsapp', cust: { name: '', phone: '', email: '', city: '', district: '', hood: '', zip: '', address: '', note: '' }, items: [], sub: 0, lines: [], ship: 0, total: 0, pay: '', payStatus: 'wait', status: 'new', msg: txt }, m, cur2 = null, sec = '';
        L.forEach(function (raw, idx) {
            var l = raw.trim(); if (!l) { return; }
            if ((m = l.match(/S[İI]PAR[İI]Ş\s*[—–-]\s*([A-Za-z0-9-]+)/i)) && !o.id) { o.id = m[1]; return; }
            if ((m = l.match(/(\d{2})\.(\d{2})\.(\d{4})\s*·\s*(\d{2}):(\d{2})/))) { o.at = new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]).getTime(); return; }
            if (/^MÜŞTERİ BİLGİLERİ/i.test(l)) { sec = 'c'; return; } if (/^TESLİMAT ADRESİ/i.test(l)) { sec = 'a'; return; } if (/^SİPARİŞ DETAYI/i.test(l)) { sec = 'i'; return; }
            if (sec === 'c') { if ((m = l.match(/^Ad Soyad:\s*(.*)$/))) { o.cust.name = m[1]; } else if ((m = l.match(/^Telefon:\s*(.*)$/))) { o.cust.phone = m[1]; } else if ((m = l.match(/^E-posta:\s*(.*)$/))) { o.cust.email = m[1]; } return; }
            if (sec === 'a') {
                if (!o.cust.address) { o.cust.address = l; return; }
                if ((m = l.match(/^(.*?)\s*Mah\.\s*·\s*(.*?)\s*\/\s*(.*?)(?:\s*·\s*(\d+))?$/))) { o.cust.hood = m[1]; o.cust.district = m[2]; o.cust.city = m[3]; o.cust.zip = m[4] || ''; sec = ''; } return;
            }
            if (sec === 'i') {
                if ((m = l.match(/^(\d+)\)\s*(.+?)(\s*✎\s*KİŞİYE ÖZEL)?$/))) { cur2 = { name: m[2], quantity: 1, price: 0, customization: [], slug: '' }; o.items.push(cur2); return; }
                if (!cur2) { return; }
                if (/^https?:\/\//.test(l)) { var sm = l.match(/\/urun\/([^\/?]+)/) || l.match(/[?&]s=([^&]+)/); if (sm) { cur2.slug = decodeURIComponent(sm[1]); } return; }
                if (/^Kişiselleştirme:/.test(l)) { return; }
                if ((m = l.match(/^•\s*(.+?):\s*(.*)$/))) { cur2.customization.push({ label: m[1], value: m[2], type: /^https?:|^data:/.test(m[2]) ? 'file' : 'text' }); return; }
                if ((m = l.match(/^Adet:\s*(\d+)\s*×\s*([\d.,]+)\s*TL/))) { cur2.quantity = +m[1]; cur2.price = pMoney(m[2]); return; }
            }
            if ((m = l.match(/^Ara toplam:\s*([\d.,]+)/))) { o.sub = pMoney(m[1]); sec = 't'; return; }
            if (sec === 't') {
                if ((m = l.match(/^Kargo:\s*(.*)$/))) { o.ship = /ücretsiz/i.test(m[1]) ? 0 : pMoney(m[1]); return; }
                if ((m = l.match(/^GENEL TOPLAM:\s*([\d.,]+)/))) { o.total = pMoney(m[1]); return; }
                if ((m = l.match(/^(.+?):\s*-([\d.,]+)\s*TL/))) { o.lines.push({ label: m[1], amount: pMoney(m[2]) }); return; }
                if ((m = l.match(/^Ödeme yöntemi:\s*(.*)$/))) { o.pay = m[1]; return; }
                if ((m = l.match(/^Sipariş notu:\s*(.*)$/))) { o.cust.note = m[1]; return; }
            }
        });
        if (!o.id) { o.id = 'SA-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000); }
        if (!o.total) { o.total = o.items.reduce(function (t, i) { return t + i.price * i.quantity; }, 0); }
        return o;
    }
    function ordPage() {
        ordLoad();
        var all = ORD || [], today = new Date().toDateString();
        var cnt = function (f) { return all.filter(f).length; };
        var paid = all.filter(function (o) { return o.payStatus === 'paid' && o.status !== 'cancel'; }).reduce(function (t, o) { return t + (+o.total || 0); }, 0);
        var list = all.filter(function (o) {
            if (OF.st === 'wait') { if (!(o.payStatus === 'wait' && o.status !== 'cancel')) { return false; } } else if (OF.st !== 'all' && o.status !== OF.st) { return false; }
            if (OF.s) { var t = OF.s.toLocaleLowerCase('tr'), hay = (o.id + ' ' + o.cust.name + ' ' + o.cust.phone + ' ' + o.cust.city + ' ' + o.items.map(function (i) { return i.name; }).join(' ')).toLocaleLowerCase('tr'); if (hay.indexOf(t) < 0) { return false; } }
            return true;
        });
        var T = [['all', 'Tümü', all.length], ['new', 'Yeni', cnt(function (o) { return o.status === 'new'; })], ['wait', 'Ödeme bekliyor', cnt(function (o) { return o.payStatus === 'wait' && o.status !== 'cancel'; })], ['prep', 'Hazırlanıyor', cnt(function (o) { return o.status === 'prep'; })], ['ship', 'Kargoda', cnt(function (o) { return o.status === 'ship'; })], ['done', 'Tamamlandı', cnt(function (o) { return o.status === 'done'; })], ['cancel', 'İptal', cnt(function (o) { return o.status === 'cancel'; })]];
        var h = '<div class="wrap"><div class="head"><h1>Siparişler</h1><span class="sp"></span><button class="btn" data-a="ordlabels">Etiket yazdır' + (Object.keys(OSL).filter(function (k) { return OSL[k]; }).length ? ' (' + Object.keys(OSL).filter(function (k) { return OSL[k]; }).length + ')' : '') + '</button><button class="btn" data-a="ordcsv">Excel (CSV)</button><button class="btn" data-a="ordmanual">+ Elle ekle</button><button class="btn pri" data-a="ordaddtog">+ Mesajdan ekle</button></div>';
        h += '<div class="stats"><div class="stat"><span>Yeni sipariş</span><b>' + T[1][2] + '</b></div><div class="stat"><span>Ödeme bekleyen</span><b>' + T[2][2] + '</b></div><div class="stat"><span>Kargoda</span><b>' + T[4][2] + '</b></div><div class="stat"><span>Tahsil edilen</span><b>' + money(paid) + ' TL</b></div></div>';
        h += '<div class="card pgtip"><span><b>Siparişler nasıl gelir?</b> Müşteri siteden sipariş verip WhatsApp mesajını gönderir. Mesajı kopyalayıp <b>"+ Mesajdan ekle"</b> ile yapıştırın; müşteri, adres, ürünler ve kişiselleştirme otomatik ayrışır. Bu tarayıcıdan verilen (deneme) siparişler kendiliğinden düşer. Gerçek sunucuya geçince tüm siparişler otomatik gelecek.</span></div>';
        if (OADD) { h += '<div class="card"><h2>WhatsApp sipariş mesajını yapıştırın</h2><textarea id="ord-paste" rows="9" placeholder="*YENİ SİPARİŞ — SA-261219-1234* …"></textarea><div style="display:flex;gap:8px;margin-top:8px"><button class="btn pri" data-a="ordparse">Siparişi oluştur</button><button class="btn" data-a="ordaddtog">Vazgeç</button></div></div>'; }
        h += '<div class="tabs">' + T.map(function (t) { return '<a class="' + (OF.st === t[0] ? 'on' : '') + '" data-a="ordtab" data-t="' + t[0] + '">' + t[1] + (t[2] ? ' <small>(' + t[2] + ')</small>' : '') + '</a>'; }).join('') + '</div>';
        h += '<div class="card" style="padding:10px 12px"><input type="search" id="ord-q" placeholder="Sipariş no, müşteri, telefon, şehir veya ürün ara…" value="' + esc(OF.s) + '"></div>';
        if (ORD === null || (ORD.length === 0 && false)) { return h + '<div class="empty">Yükleniyor…</div></div>'; }
        if (!list.length) { h += '<div class="card"><div class="empty">' + (all.length ? 'Bu filtrede sipariş yok.' : 'Henüz sipariş yok. Müşteri siparişi WhatsApp\'tan gönderince "+ Mesajdan ekle" ile buraya alın.') + '</div></div>'; }
        list.forEach(function (o) {
            var i = all.indexOf(o), op = OOPENID === o.id, wl = waLink(o), qn = o.items.reduce(function (t, x) { return t + x.quantity; }, 0);
            h += '<div class="card ord' + (op ? ' open' : '') + '"><div class="ordh"><div class="ordn"><label class="ordsel"><input type="checkbox" data-osel="' + esc(o.id) + '"' + (OSL[o.id] ? ' checked' : '') + '><b>' + esc(o.id) + '</b></label><small>' + ordDate(o.at) + (o.src === 'site' ? ' · Site' : o.src === 'whatsapp' ? ' · WhatsApp' : ' · Elle') + '</small></div><div class="ordc"><b>' + esc(o.cust.name || '—') + '</b><small>' + esc([o.cust.district, o.cust.city].filter(Boolean).join(' / ') || o.cust.phone || '') + '</small></div><div class="ordi"><small>' + qn + ' ürün</small><span>' + esc((o.items[0] && o.items[0].name) || '') + (o.items.length > 1 ? ' +' + (o.items.length - 1) : '') + '</span></div><div class="ordt"><b>' + money(o.total) + ' TL</b><small>' + esc(o.pay || '') + '</small></div>' +
                '<button class="chipst ' + (o.payStatus === 'paid' ? 'on' : 'plan') + ' ordpay" data-a="ordpay" data-i="' + i + '" title="Tıklayarak değiştir">' + (o.payStatus === 'paid' ? '✓ Ödeme alındı' : '⏳ Ödeme bekleniyor') + '</button>' +
                '<select class="ordst" data-ord="' + i + ':status">' + Object.keys(OST_L).map(function (k) { return '<option value="' + k + '"' + (o.status === k ? ' selected' : '') + '>' + OST_L[k] + '</option>'; }).join('') + '</select>' +
                (wl ? '<a class="btn sm wa" href="' + wl + '" target="_blank" rel="noopener">WhatsApp\'ta gör</a>' : '<span class="btn sm" style="opacity:.5">Telefon yok</span>') + '<button class="btn sm' + (op ? ' pri' : '') + '" data-a="ordopen" data-id="' + esc(o.id) + '">' + (op ? 'Kapat' : 'Detay') + '</button></div>';
            if (op) {
                var F = function (lab, k, ex) { return '<label class="f"><span>' + lab + '</span><input type="text" data-ord="' + i + ':' + k + '" value="' + esc(k.indexOf('cust.') === 0 ? o.cust[k.slice(5)] : (o[k.split('.')[0]] || {})[k.split('.')[1]] || '') + '"' + (ex || '') + '></label>'; };
                h += '<div class="ordb"><div class="cols"><div><h3>Müşteri</h3><div class="grid2">' + F('Ad soyad', 'cust.name') + F('Telefon', 'cust.phone') + '</div>' + F('E-posta', 'cust.email') + '<h3>Teslimat adresi</h3><label class="f"><span>Açık adres</span><textarea rows="2" data-ord="' + i + ':cust.address">' + esc(o.cust.address) + '</textarea></label><div class="grid2">' + F('Mahalle', 'cust.hood') + F('İlçe', 'cust.district') + '</div><div class="grid2">' + F('İl', 'cust.city') + F('Posta kodu', 'cust.zip') + '</div><button class="btn sm" data-a="ordcopy" data-i="' + i + '">Adresi kopyala</button>' +
                    '<h3>Kargo</h3><div class="grid2">' + F('Kargo firması', 'cargo.firm', ' placeholder="Yurtiçi, PTT, Aras…"') + F('Takip numarası', 'cargo.code') + '</div></div>' +
                    '<div><h3>Ürünler</h3>' + o.items.map(function (x) { return '<div class="ordit">' + (x.image ? '<img src="' + esc(x.image) + '" alt="">' : '<span class="oditph"></span>') + '<div><b>' + esc(x.name) + '</b>' + (x.customization || []).map(function (c) { return '<small>' + esc(c.label) + ': ' + (c.type === 'file' && /^(data:|https?:)/.test(c.value) ? '<a href="' + esc(c.value) + '" target="_blank">fotoğraf</a>' : esc(c.value)) + '</small>'; }).join('') + '</div><span>' + x.quantity + ' × ' + money(x.price) + '</span><b>' + money(x.quantity * x.price) + ' TL</b></div>'; }).join('') +
                    '<div class="ordsum"><div><span>Ara toplam</span><b>' + money(o.sub) + ' TL</b></div>' + (o.lines || []).map(function (l) { return '<div><span>' + esc(l.label) + '</span><b>−' + money(l.amount) + ' TL</b></div>'; }).join('') + '<div><span>Kargo</span><b>' + (o.ship ? money(o.ship) + ' TL' : 'Ücretsiz') + '</b></div><div class="tot"><span>Genel toplam</span><b>' + money(o.total) + ' TL</b></div></div>' +
                    (o.cust.note ? '<p class="note">Müşteri notu: ' + esc(o.cust.note) + '</p>' : '') + '<label class="f"><span>Sizin notunuz (müşteri görmez)</span><textarea rows="2" data-ord="' + i + ':adminNote" placeholder="Örn. dekont geldi, gravür onaylandı…">' + esc(o.adminNote || '') + '</textarea></label>' +
                    (wl ? '<h3>Hızlı WhatsApp mesajı</h3><div style="display:flex;gap:6px;flex-wrap:wrap"><a class="btn sm" target="_blank" href="' + waLink(o, ordTpl(o, 'ok')) + '">Sipariş alındı</a><a class="btn sm" target="_blank" href="' + waLink(o, ordTpl(o, 'pay')) + '">Ödeme hatırlat</a><a class="btn sm" target="_blank" href="' + waLink(o, ordTpl(o, 'ship')) + '">Kargo bilgisi</a></div>' : '') + '</div></div>' +
                    '<div style="display:flex;gap:8px;margin-top:12px"><span class="sp"></span>' + '<button class="btn sm" data-a="ordlabel" data-i="' + i + '">Kargo etiketi yazdır</button>' + (o.msg ? '<button class="btn sm" data-a="ordmsg" data-i="' + i + '">Orijinal mesajı kopyala</button>' : '') + '<button class="btn sm dng" data-a="orddel" data-i="' + i + '">Siparişi sil</button></div></div>';
            }
            h += '</div>';
        });
        return h + '</div>';
    }
    function ordFlush() { clearTimeout(ordFlush.t); ordFlush.t = setTimeout(ordPut, 200); }
    function ordField(el) {
        var m = el.dataset.ord.split(':'), o = ORD[+m[0]]; if (!o) { return; }
        var k = m[1], v = el.value;
        if (k.indexOf('cust.') === 0) { o.cust[k.slice(5)] = v; } else if (k.indexOf('cargo.') === 0) { o.cargo = o.cargo || {}; o.cargo[k.slice(6)] = v; } else { o[k] = v; }
        ordFlush(); if (k === 'status') { renderMain(); }
    }
    function ordActions(a, el) {
        var i = parseInt(el.dataset.i, 10), t;
        if (a === 'ordtab') { OF.st = el.dataset.t; renderMain(); return true; }
        if (a === 'ordopen') { OOPENID = OOPENID === el.dataset.id ? '' : el.dataset.id; renderMain(); return true; }
        if (a === 'ordaddtog') { OADD = !OADD; renderMain(); return true; }
        if (a === 'ordpay') { var o = ORD[i]; o.payStatus = o.payStatus === 'paid' ? 'wait' : 'paid'; ordPut(); renderMain(); toast(o.payStatus === 'paid' ? 'Ödeme alındı olarak işaretlendi.' : 'Ödeme bekleniyor olarak işaretlendi.'); return true; }
        if (a === 'ordparse') {
            t = ($('#ord-paste') || {}).value || ''; if (t.trim().length < 20) { toast('Önce sipariş mesajını yapıştırın.'); return true; }
            var n = parseOrder(t); if (!n.items.length && !n.cust.name) { toast('Mesaj okunamadı. Sitenin ürettiği WhatsApp mesajını yapıştırın.'); return true; }
            if (ORD.some(function (x) { return x.id === n.id; })) { toast('Bu sipariş zaten kayıtlı.'); return true; }
            ORD.unshift(n); OADD = false; OF.st = 'all'; OOPENID = n.id; ordPut(); renderMain(); toast('Sipariş eklendi: ' + n.id); return true;
        }
        if (a === 'ordmanual') { var d = new Date(), id = 'SA-' + String(d.getFullYear()).slice(2) + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' + Math.floor(1000 + Math.random() * 9000); ORD.unshift({ id: id, at: Date.now(), src: 'manual', cust: { name: '', phone: '', email: '', city: '', district: '', hood: '', zip: '', address: '', note: '' }, items: [{ name: 'Ürün (düzenlemek için siparişi silip mesajdan ekleyin)', quantity: 1, price: 0, customization: [] }], sub: 0, lines: [], ship: 0, total: 0, pay: '', payStatus: 'wait', status: 'new' }); OF.st = 'all'; OOPENID = id; ordPut(); renderMain(); return true; }
        if (a === 'orddel') { if (!confirm('Sipariş kalıcı olarak silinsin mi?')) { return true; } ORD.splice(i, 1); OOPENID = ''; ordPut(); renderMain(); return true; }
        if (a === 'ordcopy') { var c = ORD[i].cust, tx = [c.name, c.phone, c.address, (c.hood ? c.hood + ' Mah. ' : '') + c.district + ' / ' + c.city + (c.zip ? ' ' + c.zip : '')].filter(Boolean).join('\n'); try { navigator.clipboard.writeText(tx); } catch (x) { } toast('Adres kopyalandı.'); return true; }
        if (a === 'ordmsg') { try { navigator.clipboard.writeText(ORD[i].msg); } catch (x) { } toast('Mesaj kopyalandı.'); return true; }
        if (a === 'ordlabel') { labelPrint([ORD[i]]); return true; }
        if (a === 'ordlabels') { var sl = ORD.filter(function (o) { return OSL[o.id]; }); if (!sl.length) { toast('Önce listeden sipariş kutularını işaretleyin.'); return true; } labelPrint(sl); return true; }
        if (a === 'prodprint') { prodPrint(); return true; }
        if (a === 'ordcsv') {
            var rows = [['Sipariş no', 'Tarih', 'Müşteri', 'Telefon', 'E-posta', 'İl', 'İlçe', 'Adres', 'Ürünler', 'Toplam (TL)', 'Ödeme yöntemi', 'Ödeme durumu', 'Sipariş durumu', 'Kargo', 'Takip no', 'Not']];
            ORD.forEach(function (o) { var c = o.cust; rows.push([o.id, ordDate(o.at), c.name, c.phone, c.email, c.city, c.district, (c.hood ? c.hood + ' Mah. ' : '') + c.address, o.items.map(function (x) { return x.quantity + 'x ' + x.name + ((x.customization || []).length ? ' [' + x.customization.map(function (z) { return z.label + ': ' + (z.type === 'file' ? 'fotoğraf' : z.value); }).join('; ') + ']' : ''); }).join(' | '), (+o.total || 0).toFixed(2).replace('.', ','), o.pay, o.payStatus === 'paid' ? 'Ödeme alındı' : 'Ödeme bekleniyor', OST_L[o.status], (o.cargo || {}).firm, (o.cargo || {}).code, o.adminNote || '']); });
            download('siparisler.csv', rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n')); return true;
        }
        return false;
    }

    /* ---------- Raporlar ---------- */
    var RR = '30';
    function dayKey(t) { var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function repPage() {
        ordLoad();
        var all = (ORD || []).filter(function (o) { return o.status !== 'cancel'; }), now = Date.now(), days = RR === 'all' ? 0 : +RR;
        var os = days ? all.filter(function (o) { return o.at >= now - days * 86400000; }) : all;
        var sum = function (a, f) { return a.reduce(function (t, o) { return t + (f ? f(o) : (+o.total || 0)); }, 0); };
        var paid = os.filter(function (o) { return o.payStatus === 'paid'; }), wait = os.filter(function (o) { return o.payStatus !== 'paid'; });
        var h = '<div class="wrap"><div class="head"><h1>Raporlar</h1><span class="sp"></span><select id="rep-r" style="width:auto">' + [['7', 'Son 7 gün'], ['30', 'Son 30 gün'], ['90', 'Son 90 gün'], ['all', 'Tüm zamanlar']].map(function (x) { return '<option value="' + x[0] + '"' + (RR === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div>';
        h += '<div class="stats"><div class="stat"><span>Tahsil edilen ciro</span><b>' + money(sum(paid)) + ' TL</b></div><div class="stat"><span>Tahsilat bekleyen</span><b>' + money(sum(wait)) + ' TL</b></div><div class="stat"><span>Sipariş</span><b>' + os.length + '</b></div><div class="stat"><span>Ortalama sepet</span><b>' + money(os.length ? sum(os) / os.length : 0) + ' TL</b></div></div>';
        if (ORD === null) { return h + '<div class="empty">Yükleniyor…</div></div>'; }
        if (!all.length) { return h + '<div class="card"><div class="empty">Henüz sipariş yok. Siparişler eklendikçe burada ciro, en çok satan ürünler ve şehir dağılımı görünür.</div></div></div>'; }
        // günlük/aylık grafik
        var m = {}, keys = [], monthly = days === 0 || days > 90;
        if (!monthly) { for (var k = days - 1; k >= 0; k--) { var kk = dayKey(now - k * 86400000); keys.push(kk); m[kk] = [0, 0]; } }
        os.forEach(function (o) { var d = dayKey(o.at), kk = monthly ? d.slice(0, 7) : d; if (!m[kk]) { m[kk] = [0, 0]; keys.push(kk); } m[kk][o.payStatus === 'paid' ? 0 : 1] += (+o.total || 0); });
        if (monthly) { keys.sort(); }
        var mx = Math.max.apply(null, keys.map(function (k) { return m[k][0] + m[k][1]; }).concat([1])), W = 760, H2 = 200, bw = W / Math.max(keys.length, 1);
        var svg = '<svg viewBox="0 0 ' + W + ' ' + (H2 + 26) + '" class="repsvg" role="img" aria-label="Ciro grafiği">' + keys.map(function (k, i) { var a = m[k][0] / mx * H2, b = m[k][1] / mx * H2, x = i * bw + bw * .15, w = bw * .7; return '<g><title>' + k + ': ' + money(m[k][0] + m[k][1]) + ' TL</title><rect x="' + x + '" y="' + (H2 - a) + '" width="' + w + '" height="' + a + '" fill="#a8801a" rx="2"/><rect x="' + x + '" y="' + (H2 - a - b) + '" width="' + w + '" height="' + b + '" fill="#e8d9a8" rx="2"/>' + ((keys.length <= 12 || i % Math.ceil(keys.length / 10) === 0) ? '<text x="' + (x + w / 2) + '" y="' + (H2 + 16) + '" font-size="10" text-anchor="middle" fill="#777">' + (monthly ? k : k.slice(8) + '.' + k.slice(5, 7)) + '</text>' : '') + '</g>'; }).join('') + '</svg>';
        h += '<div class="card"><h2>' + (monthly ? 'Aylık ciro' : 'Günlük ciro') + ' <span class="sp"></span><small class="leg"><i style="background:#a8801a"></i> Tahsil edilen <i style="background:#e8d9a8"></i> Bekleyen</small></h2>' + svg + '</div>';
        // ürünler
        var pr = {}, ci = {}, py = {};
        os.forEach(function (o) { o.items.forEach(function (i) { var r = pr[i.name] = pr[i.name] || [0, 0]; r[0] += i.quantity; r[1] += i.quantity * i.price; }); var c = o.cust.city || 'Belirtilmemiş'; ci[c] = (ci[c] || 0) + 1; var y = o.pay || 'Belirtilmemiş'; py[y] = (py[y] || 0) + (+o.total || 0); });
        var bar = function (rows, fmt) { var mxv = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1])); return rows.map(function (r) { return '<div class="rbar"><span>' + esc(r[0]) + '</span><div><i style="width:' + Math.max(3, r[1] / mxv * 100) + '%"></i></div><b>' + fmt(r) + '</b></div>'; }).join('') || '<div class="empty">Veri yok</div>'; };
        var top = Object.keys(pr).map(function (k) { return [k, pr[k][1], pr[k][0]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8);
        h += '<div class="cols"><div class="card"><h2>En çok satan ürünler</h2>' + bar(top, function (r) { return r[2] + ' adet · ' + money(r[1]) + ' TL'; }) + '</div><div><div class="card"><h2>Şehirlere göre sipariş</h2>' + bar(Object.keys(ci).map(function (k) { return [k, ci[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6), function (r) { return r[1]; }) + '</div><div class="card"><h2>Ödeme yöntemi (ciro)</h2>' + bar(Object.keys(py).map(function (k) { return [k, py[k]]; }).sort(function (a, b) { return b[1] - a[1]; }), function (r) { return money(r[1]) + ' TL'; }) + '</div></div></div>';
        return h + '</div>';
    }
    /* ---------- Üretim listesi ---------- */
    var PF = 'open';
    function prodPage() {
        ordLoad();
        var h = '<div class="wrap"><div class="head"><h1>Üretim listesi</h1><span class="sp"></span><select id="prod-f" style="width:auto"><option value="open"' + (PF === 'open' ? ' selected' : '') + '>Yeni + Hazırlanıyor</option><option value="new"' + (PF === 'new' ? ' selected' : '') + '>Sadece yeni</option><option value="all"' + (PF === 'all' ? ' selected' : '') + '>İptal hariç tümü</option></select><button class="btn" data-a="prodprint">Yazdır</button></div>';
        h += '<div class="card pgtip"><span>Hazırlanması gereken ürünler, ürün bazında toplanır: kime, hangi yazı/renk/ölçüyle? Üretince kutuyu işaretleyin. Bir siparişin tüm ürünleri hazır olunca <b>"Hazır"</b> etiketi çıkar.</span></div>';
        if (ORD === null) { return h + '<div class="empty">Yükleniyor…</div></div>'; }
        var os = ORD.filter(function (o) { return PF === 'new' ? o.status === 'new' : PF === 'open' ? (o.status === 'new' || o.status === 'prep') : o.status !== 'cancel'; }), g = {}, order = [];
        os.forEach(function (o) { o.items.forEach(function (it, k) { if (!g[it.name]) { g[it.name] = []; order.push(it.name); } g[it.name].push({ o: o, it: it, k: k }); }); });
        if (!order.length) { return h + '<div class="card"><div class="empty">Üretilecek ürün yok.</div></div></div>'; }
        var left = 0; order.forEach(function (n) { g[n].forEach(function (r) { if (!r.it.done) { left += r.it.quantity; } }); });
        h += '<div class="stats"><div class="stat"><span>Üretilecek adet</span><b>' + left + '</b></div><div class="stat"><span>Ürün çeşidi</span><b>' + order.length + '</b></div><div class="stat"><span>Sipariş</span><b>' + os.length + '</b></div></div>';
        order.forEach(function (n) {
            var rows = g[n], q = rows.reduce(function (t, r) { return t + r.it.quantity; }, 0);
            h += '<div class="card prodg"><h2>' + esc(n) + ' <span class="sp"></span><span class="tag">' + q + ' adet</span></h2>' + rows.map(function (r) {
                var oi = ORD.indexOf(r.o), ready = r.o.items.every(function (x) { return x.done; });
                return '<label class="prodr' + (r.it.done ? ' done' : '') + '"><input type="checkbox" data-pdone="' + oi + ':' + r.k + '"' + (r.it.done ? ' checked' : '') + '><div class="prodd"><b>' + r.it.quantity + ' ×</b> ' + ((r.it.customization || []).map(function (c) { return '<span class="chipb on">' + esc(c.label) + ': ' + (c.type === 'file' && /^(data:|https?:)/.test(c.value) ? 'fotoğraf' : esc(c.value)) + '</span>'; }).join('') || '<span class="hint">Kişiselleştirme yok</span>') + '</div><div class="prodo"><b>' + esc(r.o.id) + '</b><small>' + esc(r.o.cust.name || '') + '</small></div>' + (ready ? '<span class="chipst on">Hazır</span>' : '') + '</label>';
            }).join('') + '</div>';
        });
        return h + '</div>';
    }
    function prodPrint() {
        var os = ORD.filter(function (o) { return PF === 'new' ? o.status === 'new' : PF === 'open' ? (o.status === 'new' || o.status === 'prep') : o.status !== 'cancel'; }), g = {}, order = [];
        os.forEach(function (o) { o.items.forEach(function (it) { if (it.done) { return; } if (!g[it.name]) { g[it.name] = []; order.push(it.name); } g[it.name].push({ o: o, it: it }); }); });
        var b = order.map(function (n) { return '<h2>' + esc(n) + ' — ' + g[n].reduce(function (t, r) { return t + r.it.quantity; }, 0) + ' adet</h2><table>' + g[n].map(function (r) { return '<tr><td class="c">☐</td><td>' + r.it.quantity + ' ×</td><td>' + ((r.it.customization || []).map(function (c) { return esc(c.label) + ': <b>' + (c.type === 'file' ? 'fotoğraf' : esc(c.value)) + '</b>'; }).join('<br>') || '—') + '</td><td>' + esc(r.o.id) + '<br><small>' + esc(r.o.cust.name || '') + '</small></td></tr>'; }).join('') + '</table>'; }).join('');
        printWin('Üretim listesi', '<h1>Üretim listesi <small>' + new Date().toLocaleDateString('tr-TR') + '</small></h1>' + (b || '<p>Üretilecek ürün yok.</p>'), 'body{font:14px Arial;padding:20px}h1{font-size:20px}h1 small{font-weight:400;color:#777}h2{font-size:15px;margin:18px 0 4px;border-bottom:2px solid #000}table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #ccc;padding:6px;vertical-align:top}td.c{width:24px;font-size:18px}small{color:#555}');
    }
    /* ---------- Kargo etiketi ---------- */
    var C39 = { '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn', '4': 'nnnwwnnnw', '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw', '8': 'wnnwnnwnn', '9': 'nnwwnnwnn', A: 'wnnnnwnnw', B: 'nnwnnwnnw', C: 'wnwnnwnnn', D: 'nnnnwwnnw', E: 'wnnnwwnnn', F: 'nnwnwwnnn', G: 'nnnnnwwnw', H: 'wnnnnwwnn', I: 'nnwnnwwnn', J: 'nnnnwwwnn', K: 'wnnnnnnww', L: 'nnwnnnnww', M: 'wnwnnnnwn', N: 'nnnnwnnww', O: 'wnnnwnnwn', P: 'nnwnwnnwn', Q: 'nnnnnnwww', R: 'wnnnnnwwn', S: 'nnwnnnwwn', T: 'nnnnwnwwn', U: 'wwnnnnnnw', V: 'nwwnnnnnw', W: 'wwwnnnnnn', X: 'nwnnwnnnw', Y: 'wwnnwnnnn', Z: 'nwwnwnnnn', '-': 'nwnnnnwnw', '*': 'nwnnwnwnn' };
    function code39(t) {
        var x = 0, r = '', s = ('*' + String(t).toUpperCase().replace(/[^0-9A-Z-]/g, '') + '*');
        for (var i = 0; i < s.length; i++) { var p = C39[s.charAt(i)]; for (var j = 0; j < 9; j++) { var w = p.charAt(j) === 'w' ? 3 : 1; if (j % 2 === 0) { r += '<rect x="' + x + '" y="0" width="' + w + '" height="40"/>'; } x += w; } x += 1; }
        return '<svg viewBox="0 0 ' + x + ' 40" preserveAspectRatio="none" style="width:100%;height:46px" fill="#000">' + r + '</svg>';
    }
    function printWin(title, body, css) {
        var w = window.open('', '_blank'); if (!w) { toast('Açılır pencere engellendi. Tarayıcıda bu site için izin verin.'); return; }
        w.document.write('<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>' + css + '</style></head><body>' + body + '</body></html>'); w.document.close(); setTimeout(function () { w.focus(); w.print(); }, 350);
    }
    function labelPrint(list) {
        var st = S.settings, snd = [st.logoTitle + ' ' + st.logoSub, st.address, st.phone].filter(Boolean).join('<br>');
        var b = list.map(function (o) {
            var c = o.cust, ad = [c.address, (c.hood ? c.hood + ' Mah.' : ''), [c.district, c.city].filter(Boolean).join(' / ') + (c.zip ? ' ' + c.zip : '')].filter(Boolean).join('<br>');
            return '<section class="lb"><div class="from"><b>GÖNDEREN</b><br>' + snd + '</div><div class="to"><b>ALICI</b><div class="nm">' + esc(c.name || '') + '</div><div class="tel">' + esc(c.phone || '') + '</div><div class="ad">' + ad + '</div></div><div class="inf">' + o.items.map(function (i) { return i.quantity + '× ' + esc(i.name); }).join(' · ') + '</div><div class="bc">' + code39(o.id) + '<div class="no">' + esc(o.id) + '</div></div></section>';
        }).join('');
        printWin('Kargo etiketleri', b, '@page{size:100mm 150mm;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif}.lb{width:100mm;height:150mm;padding:7mm;page-break-after:always;display:flex;flex-direction:column;gap:5mm;border:0}.from{font-size:10px;border-bottom:1px dashed #000;padding-bottom:4mm;line-height:1.35}.to{flex:1}.to b{font-size:10px}.nm{font-size:22px;font-weight:700;margin:3mm 0 1mm}.tel{font-size:16px;margin-bottom:3mm}.ad{font-size:16px;line-height:1.35}.inf{font-size:11px;border-top:1px solid #000;padding-top:3mm}.bc{text-align:center}.no{font:12px monospace;letter-spacing:2px;margin-top:1mm}');
    }

    /* ---------- Olaylar ---------- */
    var ENG = [['text|necklace', 'Zincir üzerinde yazı (kolye)'], ['text|bar', 'Dikey plaka — tarih / isim'], ['photo|round', 'Yuvarlak fotoğraf kolye'], ['photo|heart', 'Kalp fotoğraf kolye'], ['photo|locket', 'Kapaklı kolye (iki yüz: fotoğraf / yazı)'], ['text|plate', 'Bileklik isim plakası'], ['text|chainplate', 'Zincirli bileklik plakası'], ['photo|strap', 'Deri kayış + fotoğraf bileklik'], ['text|beads', 'Tesbih — harfli'], ['stones|beads', 'Tesbih — taş rengi'], ['none|', 'Önizleme yok']];
    var PVDEF = [['necklace', 'Kolye — isim (zincir üzerinde)', 'text|necklace'], ['bar', 'Kolye — tarih plakası (dikey)', 'text|bar'], ['round', 'Kolye — yuvarlak fotoğraf', 'photo|round'], ['heart', 'Kolye — kalp fotoğraf', 'photo|heart'], ['locket', 'Kolye — kapaklı fotoğraf', 'photo|locket'], ['plate', 'Bileklik — isim plakası', 'text|plate'], ['chainplate', 'Zincir bileklik — isim plakası', 'text|chainplate'], ['strap', 'Bileklik — deri kayış + fotoğraf', 'photo|strap'], ['beads-text', 'Tesbih — isimli', 'text|beads'], ['beads-stones', 'Tesbih — taş rengi', 'stones|beads'], ['none', 'Önizleme yok', 'none|']];
    function pvDefaults() { return PVDEF.map(function (d) { var q = d[2].split('|'); return { id: d[0], name: d[1], kind: q[0], shape: q[1], hidden: false, opts: [] }; }); }
    function tplOf(p) { var pv = p.preview || {}, T = S.previewTypes || []; return T.filter(function (t) { return t.id === pv.tpl; })[0] || T.filter(function (t) { return t.kind === pv.kind && (t.shape || '') === (pv.shape || ''); })[0] || null; }
    function pvSides(t) { var sd = t.sides || ['photo', 'photo']; return '<div class="grid2" style="margin-top:10px">' + [['Sol taraf', 0], ['Sağ taraf', 1]].map(function (x) { return '<label class="f"><span>Varsayılan: ' + x[0] + '</span><select data-tsd="' + x[1] + '">' + SIDEM.map(function (m) { return '<option value="' + m[0] + '"' + (sd[x[1]] === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select></label>'; }).join('') + '</div>'; }


    function pageEditCard(i) {
        var pg = S.pages[i], P = 'S.pages.' + i, TY = { about: 'Hakkımızda sayfası', contact: 'İletişim sayfası', info: 'Bilgi sayfası', custom: 'Özel sayfa' };
        var h = '<div class="wrap mid"><div class="head"><button class="back" data-a="pgback" aria-label="Geri">' + ic('back') + '</button><h1>' + esc(pg.menuTitle || pg.title) + '</h1><span class="sp"></span><a class="btn" href="' + B + pg.path + '" target="_blank">Sayfayı gör ↗</a><button class="btn pri" data-a="pgvis" data-i="' + i + '">Görsel düzenleyicide aç</button></div>';
        h += '<div class="card"><h2>Sayfa bilgileri <small style="font-weight:400;color:#8a8a8a">— ' + TY[pg.type] + '</small></h2><div class="grid2">' + fld('Menü / bağlantı adı', P + '.menuTitle') + fld('Üst etiket', P + '.eyebrow') + '</div>' + fld('Sayfa başlığı', P + '.title') + fld('Giriş yazısı', P + '.intro', { type: 'area', rows: 2 }) + '<p class="sub" style="margin:8px 0 0">Adres: <code>' + esc(pg.path) + '</code></p></div>';
        if (pg.type === 'about') { h += '<div class="card"><h2>Hikâye</h2>' + fld('Hikâye başlığı', P + '.storyTitle') + fld('Hikâye metni', P + '.story', { type: 'area', rows: 6, hint: 'Her satır ayrı paragraf olur.' }) + '</div>'; }
        if (pg.type === 'contact') { h += '<div class="card"><p class="sub">İletişim sayfasındaki telefon, e-posta ve adres <a href="#/settings">Ayarlar</a> bölümünden gelir.</p></div>'; }
        if (pg.type === 'custom') { h += '<div class="card"><h2>İçerik</h2><p class="sub">Bu sayfa boş bir tuvaldir. <b>Görsel düzenleyicide</b> banner, görsel, video, metin, ürün kartları, SSS gibi bölümleri ekleyip sürükleyerek istediğiniz sıraya koyabilirsiniz.</p><label class="chk"><input type="checkbox" data-b="' + P + '.noHero" data-bool="1"' + (pg.noHero ? ' checked' : '') + '> Üstteki başlık bandını gizle (tam boş sayfa)</label><button class="btn pri" data-a="pgvis" data-i="' + i + '">Görsel düzenleyicide tasarla</button></div>'; }
        if (pg.type === 'about' || pg.type === 'info') {
            h += '<div class="card"><h2>' + (pg.type === 'about' ? 'Değerler kartları' : 'Bölümler') + '</h2>' + pg.sections.map(function (sc, j) { return '<div class="opt" style="padding:12px;margin-bottom:8px">' + fld('Başlık', P + '.sections.' + j + '.t') + fld('Metin', P + '.sections.' + j + '.p', { type: 'area', rows: 3 }) + '<button class="btn sm dng" data-a="secdel" data-i="' + i + '" data-j="' + j + '">Bölümü sil</button></div>'; }).join('') + '<button class="btn sm" data-a="secadd" data-i="' + i + '">+ Bölüm ekle</button></div>';
        }
        if (pg.type === 'info' || pg.type === 'custom') { h += '<div class="card"><h2>Sayfayı yönet</h2><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-a="pgmenu" data-i="' + i + '" data-t="menu">Ana menüye ekle</button><button class="btn" data-a="pgmenu" data-i="' + i + '" data-t="footerQuick">Alt bilgiye ekle</button><button class="btn" data-a="pgdup" data-i="' + i + '">Sayfayı çoğalt</button><button class="btn dng" data-a="pgdel" data-i="' + i + '">Sayfayı sil</button></div></div>'; }
        return h + '</div>';
    }
    function pagesAll() {
        var SYS = [['Ana sayfa', '/', 'Banner, kategoriler, öne çıkan ürünler, yorumlar', 'home'], ['Ürünler (liste)', '/urunler/', 'Tüm ürünler, filtreler, başlık', 'list'], ['Alt bilgi', '/', 'Alt bilgi yazısı, bağlantılar, telif', 'footer'], ['Ürün sayfası', '/urun/', 'Tüm ürün sayfalarının ortak bölümleri', ''], ['Sepet ve sipariş', '/sepet/', 'Sepet ve WhatsApp sipariş formu', ''], ['Favoriler', '/favoriler/', 'Müşterinin beğendiği ürünler', ''], ['Sipariş sorgulama', '/siparis-sorgula/', 'Sipariş no ile durum sorgulama (Ayarlar\'dan açılır)', '']];
        var TY = { about: 'Hakkımızda', contact: 'İletişim', info: 'Bilgi sayfası', custom: 'Özel sayfa' };
        var row = function (t, sub, badge, path, c1, c2, c3) { return '<div class="pgr2"><div class="pgn"><b>' + esc(t) + '</b><small>' + esc(sub) + '</small></div><span class="tag">' + esc(badge) + '</span><code class="pgp">' + esc(path) + '</code><div class="pgb">' + c1 + '</div><div class="pgb">' + c2 + '</div><div class="pgx">' + c3 + '</div></div>'; };
        var h = '<div class="wrap mid"><div class="head"><h1>Sayfalar</h1><span class="sp"></span><button class="btn pri" data-a="pgnew">+ Yeni sayfa oluştur</button></div>';
        h += '<div class="card pgtip"><span><b>İçerik</b> yazı ve görselleri forma yazarak düzenler; <b>Tasarla</b> ise Görsel düzenleyicide bloklarla (banner, video, ürün kartları, SSS…) sayfayı istediğiniz gibi kurar.</span></div>';
        h += '<div class="card pgl"><h2>Mağaza sayfaları</h2>' + SYS.map(function (x) { return row(x[0], x[2], 'Sistem', x[1], x[3] ? '<button class="btn sm" data-a="pgtab" data-t="' + x[3] + '">İçerik</button>' : '', x[3] === 'footer' ? '' : '<button class="btn sm pri" data-a="pgvisp" data-p="' + esc(x[1]) + '">Tasarla</button>', '<a class="btn sm ico" href="' + B + x[1] + '" target="_blank" title="Sayfayı gör">↗</a>'); }).join('') + '</div>';
        h += '<div class="card pgl"><h2>Diğer sayfalar <small>(' + S.pages.length + ')</small></h2>' + S.pages.map(function (pg, i) {
            var own = pg.type === 'info' || pg.type === 'custom';
            return row(pg.menuTitle || pg.title, pg.title, TY[pg.type] || 'Sayfa', pg.path, '<button class="btn sm" data-a="pgedit" data-i="' + i + '">İçerik</button>', '<button class="btn sm pri" data-a="pgvis" data-i="' + i + '">Tasarla</button>', '<a class="btn sm ico" href="' + B + pg.path + '" target="_blank" title="Sayfayı gör">↗</a>' + (own ? '<button class="btn sm ico" data-a="pgdup" data-i="' + i + '" title="Çoğalt">⧉</button><button class="btn sm ico dng" data-a="pgdel" data-i="' + i + '" title="Sil">✕</button>' : ''));
        }).join('') + '</div></div>';
        return h;
    }
    function pgNew() {
        var tt = prompt('Yeni sayfanın başlığı:'); if (!tt || !tt.trim()) { return; } tt = tt.trim();
        var custom = confirm('"' + tt + '" sayfası boş bir tuval olarak mı oluşturulsun?\n\nTamam = Boş sayfa (Görsel düzenleyicide bloklarla tasarlarsınız)\nİptal = Bilgi sayfası (başlık + metin bölümleri, yardım menüsüne eklenir)');
        var ps = slugify(tt) || 'sayfa'; while (S.pages.some(function (x) { return x.slug === ps; })) { ps += '-2'; }
        S.pages.push(custom ? { slug: ps, path: '/sayfa/?s=' + ps, type: 'custom', menuTitle: tt, eyebrow: '', title: tt, intro: '', sections: [] } : { slug: ps, path: '/sayfa/?s=' + ps, type: 'info', menuTitle: tt, eyebrow: 'BİLGİ', title: tt, intro: '', sections: [{ t: 'Başlık', p: '' }] });
        tab = 'all'; PG = S.pages.length - 1; mark(); renderMain();
    }
    var CMDK = null;
    function cmdkItems() {
        var o = NAV.map(function (n) { return { t: n[1], s: 'Sayfa', h: n[0] }; });
        o.push({ t: 'Yeni ürün ekle', s: 'İşlem', h: '#/products/new' });
        S.optSets.forEach(function (x) { o.push({ t: x.name, s: 'Seçenek şablonu', h: '#/optsets' }); });
        S.products.forEach(function (p) { o.push({ t: p.name, s: 'Ürün', h: '#/products/' + p.id }); });
        (S.previewTypes || []).forEach(function (t) { o.push({ t: t.name, s: 'Önizleme şablonu', h: '#/previews/' + t.id }); });
        S.pages.forEach(function (pg, i) { o.push({ t: pg.menuTitle || pg.title, s: 'Mağaza sayfası', a: 'pgedit', i: i }); });
        S.cats.forEach(function (c) { o.push({ t: c.name, s: 'Kategori', h: '#/cats' }); });
        return o;
    }
    function cmdkOpen() {
        if (CMDK) { return; }
        var el = document.createElement('div'); el.className = 'cmdk'; el.innerHTML = '<div class="cmdb"><input type="search" placeholder="Ürün, sayfa, şablon veya ayar ara…" autofocus><div class="cmdl"></div></div>'; document.body.appendChild(el); CMDK = el;
        var inp = el.querySelector('input'), list = el.querySelector('.cmdl'), items = cmdkItems(), sel = 0, shown = [];
        function draw() {
            var t = inp.value.trim().toLocaleLowerCase('tr'); shown = items.filter(function (x) { return !t || x.t.toLocaleLowerCase('tr').indexOf(t) > -1 || x.s.toLocaleLowerCase('tr').indexOf(t) > -1; }).slice(0, 40); sel = Math.min(sel, Math.max(0, shown.length - 1));
            list.innerHTML = shown.length ? shown.map(function (x, k) { return '<div class="cmdi' + (k === sel ? ' on' : '') + '" data-k="' + k + '"><span>' + esc(x.t) + '</span><small>' + esc(x.s) + '</small></div>'; }).join('') : '<div class="empty" style="padding:16px">Sonuç yok.</div>';
        }
        function go(k) { var x = shown[k]; if (!x) { return; } close(); if (x.a === 'pgedit') { tab = 'all'; PG = x.i; if (location.hash === '#/pages') { renderMain('pages'); } else { PGKEEP = true; location.hash = '#/pages'; } } else { location.hash = x.h; } }
        function close() { el.remove(); CMDK = null; }
        inp.addEventListener('input', function () { sel = 0; draw(); });
        inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') { close(); } else if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, shown.length - 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); } else if (e.key === 'Enter') { go(sel); } });
        el.addEventListener('click', function (e) { var it = e.target.closest('.cmdi'); if (it) { go(+it.dataset.k); } else if (e.target === el) { close(); } });
        draw(); inp.focus();
    }



    /* ---------- İndirimler ---------- */
    var DOPEN = {}, DNEW = false, DTYPES = {
        camp: ['Ürün kampanyası', 'Seçtiğiniz ürün / kategorilerin fiyatı belirli tarihler arasında düşer; eski fiyat üstü çizili görünür.', '🏷️'],
        code: ['İndirim kodu', 'Müşteri sepette kodu yazınca indirim kazanır.', '🎟️'],
        cartp: ['Sepet indirimi', 'Sepet tutarı veya ürün adedi şartını sağlayanlara % ya da TL indirim (kodsuz).', '🛒'],
        ship: ['Ücretsiz kargo', 'Belirli tutarın üzerindeki siparişlerde kargo bedava.', '🚚'],
        bxy: ['X al Y öde', 'Örn. 3 al 2 öde: en ucuz ürün bedava olur.', '🎁'],
        nth: ['N. ürüne indirim', 'Örn. 2. ürüne %50: sepetteki her 2. ürüne indirim.', '✌️']
    };
    function dToday() { return new Date().toISOString().slice(0, 10); }
    function dStatus(d) { var t = dToday(); if (!d.active) { return ['Kapalı', 'off']; } if (d.from && d.from > t) { return ['Planlandı', 'plan']; } if (d.to && d.to < t) { return ['Süresi doldu', 'off']; } return ['Aktif', 'on']; }
    function dScope(d) { var x = []; if (d.cats && d.cats.length) { x.push(d.cats.length + ' kategori'); } if (d.prods && d.prods.length) { x.push(d.prods.length + ' ürün'); } return x.length ? x.join(' + ') : 'Tüm ürünler'; }
    function dDates(d) { return d.from || d.to ? (d.from ? d.from.split('-').reverse().join('.') : '…') + ' → ' + (d.to ? d.to.split('-').reverse().join('.') : 'süresiz') : 'Süresiz'; }
    function dAll() {
        var D2 = S.discounts, o = [];
        (D2.campaigns || []).forEach(function (d, i) { o.push({ k: 'campaigns', i: i, d: d, g: 'camp', title: d.name || 'Kampanya', sum: (d.type === 'fixed' ? d.value + ' TL' : '%' + d.value) + ' indirim · ' + dScope(d) + ' · ' + dDates(d) }); });
        (D2.coupons || []).forEach(function (d, i) { o.push({ k: 'coupons', i: i, d: d, g: 'code', title: d.code || 'Kod yok', sum: 'Kod · ' + (d.type === 'ship' ? 'ücretsiz kargo' : d.type === 'percent' ? '%' + d.value : d.value + ' TL') + (+d.min > 0 ? ' · min ' + d.min + ' TL' : '') + ' · ' + dScope(d) + ' · ' + dDates(d) }); });
        (D2.auto || []).forEach(function (d, i) {
            var t = d.type, w = t === 'ship' ? 'Ücretsiz kargo' : t === 'buyxpayy' ? (d.buy || 3) + ' al ' + (d.pay || 2) + ' öde' : t === 'nth' ? (d.n || 2) + '. ürüne %' + d.value : t === 'percent' ? 'Sepette %' + d.value : 'Sepette ' + d.value + ' TL';
            var cnd = [+d.minTotal > 0 ? 'min ' + d.minTotal + ' TL' : '', +d.minQty > 0 ? 'min ' + d.minQty + ' adet' : ''].filter(Boolean).join(', ');
            o.push({ k: 'auto', i: i, d: d, g: t === 'ship' ? 'ship' : t === 'buyxpayy' ? 'bxy' : t === 'nth' ? 'nth' : 'cartp', title: d.name || 'İndirim', sum: w + (cnd ? ' · ' + cnd : '') + ' · ' + dScope(d) + ' · ' + dDates(d) });
        });
        return o;
    }
    function dProdPick(k, i, d) {
        d.prods = d.prods || [];
        var avail = S.products.filter(function (p) { return d.prods.indexOf(p.id) < 0; });
        return '<div class="f"><span style="display:block;font-weight:550;margin-bottom:6px;font-size:13px">Belirli ürünler</span><div class="chips">' + (d.prods.map(function (id) { var p = S.products.filter(function (x) { return x.id === id; })[0]; return p ? '<span class="chipb on">' + esc(p.name.slice(0, 34)) + ' <b data-a="dpdel" data-k="' + k + '" data-i="' + i + '" data-id="' + esc(id) + '" style="cursor:pointer">✕</b></span>' : ''; }).join('') || '<small class="hint">Seçili ürün yok.</small>') + '</div><div class="osrow"><select id="dpp-' + k + '-' + i + '"><option value="">Ürün seçin…</option>' + avail.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>'; }).join('') + '</select><button class="btn sm" data-a="dpadd" data-k="' + k + '" data-i="' + i + '">+ Ekle</button></div></div>';
    }
    function dCats(k, i, d) { return '<div class="f"><span style="display:block;font-weight:550;margin-bottom:6px;font-size:13px">Kategoriler</span><div class="chips">' + S.cats.map(function (c) { return '<button type="button" class="chipb' + ((d.cats || []).indexOf(c.slug) > -1 ? ' on' : '') + '" data-a="dcat" data-k="' + k + '" data-i="' + i + '" data-slug="' + esc(c.slug) + '">' + esc(c.name) + '</button>'; }).join('') + '</div></div>'; }
    function dScopeUI(k, i, d) { return '<h3 class="dzh">Hangi ürünlerde geçerli? <small>' + (d.cats && d.cats.length || d.prods && d.prods.length ? '(seçtikleriniz)' : '(hiçbiri seçili değilse tüm ürünler)') + '</small></h3>' + dCats(k, i, d) + dProdPick(k, i, d); }
    function dEditor(x) {
        var d = x.d, P = 'S.discounts.' + x.k + '.' + x.i, h = '', dates = '<div class="grid2">' + fld('Başlangıç tarihi', P + '.from', { type: 'date', hint: 'Boş = hemen' }) + fld('Bitiş tarihi', P + '.to', { type: 'date', hint: 'Boş = süresiz' }) + '</div>';
        var tsel = function (list) { return '<label class="f"><span>İndirim türü</span><select data-b="' + P + '.type" data-re="1">' + list.map(function (o) { return '<option value="' + o[0] + '"' + (d.type === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; };
        if (x.k === 'campaigns') {
            h += fld('Kampanya adı', P + '.name', { hint: 'Sadece sizin için, örn. "Yılbaşı %20".' }) + '<div class="grid2">' + tsel([['percent', 'Yüzde (%)'], ['fixed', 'Sabit tutar (TL)']]) + fld(d.type === 'fixed' ? 'İndirim tutarı (TL)' : 'İndirim oranı (%)', P + '.value', { type: 'number', num: 1, min: 0 }) + '</div>' + fld('Etiket (isteğe bağlı)', P + '.badge', { hint: 'Ürün kartında görünür, örn. "Yılbaşı fırsatı".' }) + dates +
                '<label class="f"><span>Kapsam</span><select data-b="' + P + '.scope" data-re="1"><option value="all"' + (d.scope === 'all' ? ' selected' : '') + '>Tüm ürünler</option><option value="cats"' + (d.scope === 'cats' ? ' selected' : '') + '>Seçili kategoriler</option><option value="prods"' + (d.scope === 'prods' ? ' selected' : '') + '>Seçili ürünler</option></select></label>' + (d.scope === 'cats' ? dCats(x.k, x.i, d) : d.scope === 'prods' ? dProdPick(x.k, x.i, d) : '') + '<p class="sub" style="margin:10px 0 0">Kampanya süresince ürünlerin fiyatı düşük gösterilir, eski fiyat üstü çizilir. Bitiş tarihinde fiyatlar otomatik eski haline döner (ürünün kendi fiyatı değişmez).</p>';
        } else if (x.k === 'coupons') {
            var dup = S.discounts.coupons.some(function (y, j) { return j !== x.i && String(y.code).toLocaleUpperCase('tr') === String(d.code).toLocaleUpperCase('tr'); });
            h += '<div class="grid2">' + fld('İndirim kodu', P + '.code', { hint: dup ? '<b style="color:#b3261e">Aynı kod başka kuponda da var.</b>' : 'Büyük/küçük harf fark etmez.' }) + tsel([['percent', 'Yüzde (%)'], ['fixed', 'Sabit tutar (TL)'], ['ship', 'Ücretsiz kargo']]) + '</div><div class="grid2">' + (d.type === 'ship' ? '<div></div>' : fld(d.type === 'percent' ? 'İndirim oranı (%)' : 'İndirim tutarı (TL)', P + '.value', { type: 'number', num: 1, min: 0 })) + fld('Minimum sepet tutarı (TL)', P + '.min', { type: 'number', num: 1, min: 0, hint: '0 = sınır yok' }) + '</div>' + dates + (d.type === 'ship' ? '' : dScopeUI(x.k, x.i, d));
        } else {
            var t = d.type, isShip = t === 'ship', isBxy = t === 'buyxpayy', isNth = t === 'nth';
            h += fld('İndirim adı (müşteri sepette görür)', P + '.name') + (isBxy ? '<div class="grid2">' + fld('Kaç ürün alınca (X)', P + '.buy', { type: 'number', num: 1, min: 2 }) + fld('Kaç ürün ödensin (Y)', P + '.pay', { type: 'number', num: 1, min: 1 }) + '</div>' : isNth ? '<div class="grid2">' + fld('Kaçıncı ürüne (N)', P + '.n', { type: 'number', num: 1, min: 2 }) + fld('İndirim oranı (%)', P + '.value', { type: 'number', num: 1, min: 0 }) + '</div>' : isShip ? '' : '<div class="grid2">' + tsel([['percent', 'Yüzde (%)'], ['fixed', 'Sabit tutar (TL)']]) + fld(t === 'percent' ? 'Oran (%)' : 'Tutar (TL)', P + '.value', { type: 'number', num: 1, min: 0 }) + '</div>') +
                '<div class="grid2">' + fld('Minimum sepet tutarı (TL)', P + '.minTotal', { type: 'number', num: 1, min: 0, hint: '0 = şart yok' }) + fld('Minimum ürün adedi', P + '.minQty', { type: 'number', num: 1, min: 0, hint: '0 = şart yok' }) + '</div>' + dates + (isShip ? '' : dScopeUI(x.k, x.i, d));
            if (isBxy) { h += '<p class="sub" style="margin:10px 0 0">Sepetteki en pahalı ürünler ödenir, her X ürünün en ucuzları bedava olur.</p>'; }
        }
        return h;
    }
    function discPage() {
        var all = dAll(), act = all.filter(function (x) { return dStatus(x.d)[1] === 'on'; }).length, flt = dtab === 'coupons' ? 'code' : dtab === 'campaigns' ? 'camp' : dtab === 'auto' ? 'cart' : '';
        var F = [['all', 'Tümü', all.length], ['campaigns', 'Kampanyalar', all.filter(function (x) { return x.g === 'camp'; }).length], ['coupons', 'İndirim kodları', all.filter(function (x) { return x.g === 'code'; }).length], ['auto', 'Sepet kuralları', all.filter(function (x) { return x.k === 'auto'; }).length]];
        if (['all', 'campaigns', 'coupons', 'auto'].indexOf(dtab) < 0) { dtab = 'all'; }
        var list = all.filter(function (x) { return dtab === 'all' || (dtab === 'campaigns' && x.k === 'campaigns') || (dtab === 'coupons' && x.k === 'coupons') || (dtab === 'auto' && x.k === 'auto'); });
        var h = '<div class="wrap"><div class="head"><h1>İndirimler</h1><span class="sp"></span><button class="btn pri" data-a="dnewtoggle">+ Yeni indirim</button></div>';
        h += '<div class="stats"><div class="stat"><span>Aktif indirim</span><b>' + act + '</b></div><div class="stat"><span>Toplam</span><b>' + all.length + '</b></div><div class="stat"><span>Kampanyadaki ürün</span><b>' + S.products.filter(function (p) { return (S.discounts.campaigns || []).some(function (c) { return dStatus(c)[1] === 'on' && (c.scope === 'prods' ? (c.prods || []).indexOf(p.id) > -1 : c.scope === 'cats' ? (c.cats || []).indexOf(p.category) > -1 : true); }); }).length + '</b></div></div>';
        if (DNEW) { h += '<div class="card"><h2>Ne tür bir indirim?</h2><div class="dtiles">' + Object.keys(DTYPES).map(function (k) { return '<button class="stc" data-a="dnew" data-t="' + k + '"><span style="font-size:26px">' + DTYPES[k][2] + '</span><b>' + DTYPES[k][0] + '</b><small>' + DTYPES[k][1] + '</small></button>'; }).join('') + '</div></div>'; }
        h += '<div class="tabs">' + F.map(function (f) { return '<a class="' + (dtab === f[0] ? 'on' : '') + '" data-dtab="' + f[0] + '">' + f[1] + ' (' + f[2] + ')</a>'; }).join('') + '</div>';
        h += '<div class="note">Kampanyalar ürün fiyatını düşürür. Kodlar ve sepet kuralları sepette uygulanır; birden fazla sepet kuralı sağlanırsa müşteri için en yüksek olan seçilir. <b>Önizleme notu:</b> kullanım adedi sınırlanamaz ve takip edilemez; gerçek siteye geçişte eklenecek.</div>';
        if (!list.length) { h += '<div class="card"><div class="empty">Burada henüz indirim yok. "+ Yeni indirim" ile başlayın.</div></div>'; }
        h += list.map(function (x) {
            var key = x.k + x.i, st = dStatus(x.d), P = 'S.discounts.' + x.k + '.' + x.i, open = !!DOPEN[key];
            return '<div class="card dc' + (open ? ' open' : '') + '"><div class="dch"><span class="dci">' + DTYPES[x.g === 'cart' ? 'cartp' : x.g][2] + '</span><div class="dcn"><b>' + esc(x.title) + '</b><small>' + esc(x.sum) + '</small></div><span class="chipst ' + st[1] + '">' + st[0] + '</span><label class="sw" title="Aktif / kapalı"><input type="checkbox" data-b="' + P + '.active" data-bool="1" data-re="1"' + (x.d.active ? ' checked' : '') + '><i></i></label><button class="btn sm' + (open ? ' pri' : '') + '" data-a="dtog" data-key="' + key + '">' + (open ? 'Kapat' : 'Düzenle') + '</button><button class="btn sm ico" data-a="ddup" data-k="' + x.k + '" data-i="' + x.i + '" title="Çoğalt">⧉</button><button class="btn sm ico dng" data-a="ddel" data-k="' + x.k + '" data-i="' + x.i + '" title="Sil">✕</button></div>' + (open ? '<div class="dcb">' + dEditor(x) + '</div>' : '') + '</div>';
        }).join('') + '</div>';
        return h;
    }
    function dActions(a, el) {
        var k = el.dataset.k, i = parseInt(el.dataset.i, 10), D2 = S.discounts, nid = function (x) { return x + Date.now().toString(36) + Math.floor(Math.random() * 99); };
        if (a === 'dnewtoggle') { DNEW = !DNEW; renderMain(); return true; }
        if (a === 'dtog') { DOPEN[el.dataset.key] = !DOPEN[el.dataset.key]; renderMain(); return true; }
        if (a === 'dnew') {
            var t = el.dataset.t, base = { id: nid('d'), name: '', active: true, from: '', to: '', cats: [], prods: [] }, key;
            if (t === 'camp') { D2.campaigns = D2.campaigns || []; D2.campaigns.unshift(Object.assign(base, { name: 'Yeni kampanya', type: 'percent', value: 10, scope: 'all', badge: '' })); key = 'campaigns0'; dtab = 'campaigns'; }
            else if (t === 'code') { D2.coupons.unshift(Object.assign(base, { code: 'KOD' + Math.floor(100 + Math.random() * 900), type: 'percent', value: 10, min: 0 })); key = 'coupons0'; dtab = 'coupons'; }
            else { var m = { cartp: { name: '500 TL üzeri %10 indirim', type: 'percent', value: 10, minTotal: 500, minQty: 0 }, ship: { name: '750 TL üzeri ücretsiz kargo', type: 'ship', minTotal: 750, minQty: 0 }, bxy: { name: '3 al 2 öde', type: 'buyxpayy', buy: 3, pay: 2, minTotal: 0, minQty: 0 }, nth: { name: '2. ürüne %50 indirim', type: 'nth', n: 2, value: 50, minTotal: 0, minQty: 0 } }[t]; D2.auto.unshift(Object.assign(base, m)); key = 'auto0'; dtab = 'auto'; }
            DOPEN = {}; DOPEN[key] = true; DNEW = false; mark(); renderMain(); return true;
        }
        if (a === 'ddup') { var c = JSON.parse(JSON.stringify(D2[k][i])); c.id = nid('d'); if (c.code) { c.code += '2'; } else { c.name = (c.name || '') + ' (kopya)'; } c.active = false; D2[k].splice(i + 1, 0, c); DOPEN = {}; mark(); renderMain(); return true; }
        if (a === 'ddel') { if (!confirm('Bu indirim silinsin mi?')) { return true; } D2[k].splice(i, 1); DOPEN = {}; mark(); renderMain(); return true; }
        if (a === 'dpadd') { var sel = $('#dpp-' + k + '-' + i); if (sel && sel.value) { D2[k][i].prods = (D2[k][i].prods || []).concat([sel.value]); mark(); renderMain(); } return true; }
        if (a === 'dpdel') { D2[k][i].prods = D2[k][i].prods.filter(function (x) { return x !== el.dataset.id; }); mark(); renderMain(); return true; }
        return false;
    }

    /* ---------- Ürün şablonları: kişiselleştirme ve içerik ---------- */
    var OSEL = '', OST = 'opt', CK = ['features', 'highlights', 'tabFeatures', 'tabShipping', 'tabReturn', 'stockNote'];
    function csOf(p) { return p.contentSet ? S.contentSets.filter(function (x) { return x.id === p.contentSet; })[0] : null; }
    function osUsed(id) { return S.products.filter(function (p) { return (p.optSets || []).indexOf(id) > -1; }).length; }
    function csUsed(id) { return S.products.filter(function (p) { return p.contentSet === id; }).length; }
    function cleanOpts(arr) { return JSON.parse(JSON.stringify(arr.filter(function (o) { return o.auto !== 'slot' && !o.ty; }))).map(function (o) { delete o.fromSet; (o.values || []).forEach(function (v) { delete v.image; delete v.stock; delete v.barcode; }); return o; }); }
    function osList(arr, sum, used, pre) {
        if (!arr.length) { return ''; }
        return '<div class="card pgl">' + arr.map(function (st, i) { var u = used(st.id); return '<div class="pgr"><div class="pgn"><b>' + esc(st.name) + '</b><small>' + esc(sum(st)) + '</small></div><span class="chipst ' + (u ? 'on' : 'off') + '">' + u + ' üründe</span><div class="pga"><button class="btn sm pri" data-a="osedit" data-i="' + i + '">Düzenle</button><button class="btn sm ico" data-a="' + pre + 'dup" data-i="' + i + '" title="Çoğalt">⧉</button><button class="btn sm ico dng" data-a="' + pre + 'del" data-i="' + i + '" title="Sil">✕</button></div></div>'; }).join('') + '</div>';
    }
    function tplTabs(on) { return '<div class="tabs">' + [['opt', 'Kişiselleştirme seçenekleri'], ['content', 'Ürün sayfası içeriği'], ['preview', 'Canlı önizleme tasarımları']].map(function (t) { return '<a class="' + (on === t[0] ? 'on' : '') + '" data-a="tptab" data-t="' + t[0] + '">' + t[1] + '</a>'; }).join('') + '</div>'; }
    function osPage() {
        var h = '<div class="wrap"><div class="head"><h1>Şablonlar</h1><span class="sp"></span><button class="btn pri" data-a="' + (OST === 'opt' ? 'osnew' : 'csnew') + '">+ Yeni şablon</button></div>';
        h += tplTabs(OST);
        if (OST === 'opt') {
            h += '<div class="card pgtip"><span>Örneğin "Kol düğmesi" şablonu: isim, yazı tipi, metal rengi… bir kez kurun, ürün düzenlerken <b>Şablondan kullan</b> deyin. Şablonu değiştirdiğinizde onu kullanan <b>tüm ürünler</b> güncellenir. Şablondan kullanmayan ürünlerdeki seçenekler olduğu gibi kalır.</span></div>';
            if (!S.optSets.length) { h += '<div class="card"><div class="empty">Henüz şablon yok. "+ Yeni şablon" ile oluşturun ya da bir ürünün seçeneklerini ürün sayfasından şablon olarak kaydedin.</div></div>'; }
            if (OSEL === '') { h += osList(S.optSets, function (st) { return st.options.map(function (o) { return o.name; }).join(' · ') || 'Boş şablon'; }, osUsed, 'os'); }
            else { h += '<div class="osback"><button class="btn sm" data-a="osback">← Tüm şablonlar</button></div>'; }
            S.optSets.forEach(function (st, i) {
                if (OSEL !== String(i)) { return; }
                h += '<div class="card"><div class="osh"><input type="text" class="osn" data-b="S.optSets.' + i + '.name" value="' + esc(st.name) + '" placeholder="Şablon adı (örn. Kol düğmesi)"><small>' + osUsed(st.id) + ' üründe kullanılıyor</small><span class="sp"></span><button class="btn sm ico" data-a="osdup" data-i="' + i + '" title="Çoğalt">⧉</button><button class="btn sm ico dng" data-a="osdel" data-i="' + i + '" title="Sil">✕</button></div>' +
                    st.options.map(function (o, j) { return optionCardX(o, j, 'S.optSets.' + i + '.options', st.options, ' data-os="' + i + '"'); }).join('') +
                    '<div class="chips" style="margin-top:6px"><span class="tag" style="background:none;padding-left:0">Seçenek ekle:</span>' + [['text', 'Yazı / İsim'], ['file', 'Fotoğraf yükleme'], ['date', 'Tarih'], ['color', 'Renk'], ['select', 'Seçim listesi']].map(function (x) { return '<button class="btn sm" data-a="oadd" data-os="' + i + '" data-t="' + x[0] + '">+ ' + x[1] + '</button>'; }).join('') + '</div></div>';
            });
        } else {
            h += '<div class="card pgtip"><span>Ürün sayfasındaki özellik maddeleri, ikonlar, Kargo/İade sekmeleri ve stok notunu şablon yapın. Ürün sayfasında <b>Şablondan kullan</b> seçilince şablon değişirse tüm ürünler güncellenir.</span></div>';
            if (!S.contentSets.length) { h += '<div class="card"><div class="empty">Henüz içerik şablonu yok.</div></div>'; }
            if (OSEL === '') { h += osList(S.contentSets, function (st) { var c = st.content || {}; return ((c.features || []).length + ' madde · ' + (c.tabShipping || []).length + ' kargo satırı'); }, csUsed, 'cs'); }
            else { h += '<div class="osback"><button class="btn sm" data-a="osback">← Tüm şablonlar</button></div>'; }
            S.contentSets.forEach(function (st, i) {
                if (OSEL !== String(i)) { return; }
                var P = 'S.contentSets.' + i + '.content.';
                h += '<div class="card"><div class="osh"><input type="text" class="osn" data-b="S.contentSets.' + i + '.name" value="' + esc(st.name) + '" placeholder="Şablon adı"><small>' + csUsed(st.id) + ' üründe kullanılıyor</small><span class="sp"></span><button class="btn sm ico" data-a="csdup" data-i="' + i + '" title="Çoğalt">⧉</button><button class="btn sm ico dng" data-a="csdel" data-i="' + i + '" title="Sil">✕</button></div>' +
                    fld('Özellik maddeleri', P + 'features', { type: 'area', lines: 1, rows: 4, hint: 'Her satır bir madde.' }) + hlField('Öne çıkan ikonlar', P + 'highlights', 'İkona tıklayıp değiştirin.') + fld('"Özellikler" sekmesi', P + 'tabFeatures', { type: 'area', lines: 1, rows: 3 }) + '<div class="grid2">' + fld('"Kargo & Teslimat" sekmesi', P + 'tabShipping', { type: 'area', lines: 1, rows: 3 }) + fld('"İade & Değişim" sekmesi', P + 'tabReturn', { type: 'area', lines: 1, rows: 3 }) + '</div>' + fld('Stok notu', P + 'stockNote') + '</div>';
            });
        }
        return h + '</div>';
    }
    function setActions(a, el) {
        var i = parseInt(el.dataset.i, 10), nid = function (x) { return x + Date.now().toString(36) + Math.floor(Math.random() * 99); };
        if (a === 'tptab') { var tt = el.dataset.t; if (tt === 'preview') { location.hash = '#/previews'; return true; } OST = tt; OSEL = ''; if (location.hash.indexOf('#/optsets') === 0) { renderMain(); } else { location.hash = '#/optsets'; } return true; }
        if (a === 'ostab') { OST = el.dataset.t; OSEL = ''; renderMain(); return true; }
        if (a === 'osedit') { OSEL = String(i); renderMain(); window.scrollTo(0, 0); return true; }
        if (a === 'osback') { OSEL = ''; renderMain(); return true; }
        if (a === 'osnew') { var n = prompt('Şablon adı (örn. Kol düğmesi):'); if (!n) { return true; } S.optSets.push({ id: nid('os'), name: n.trim(), options: [] }); OSEL = String(S.optSets.length - 1); mark(); renderMain(); return true; }
        if (a === 'osdup') { var c = JSON.parse(JSON.stringify(S.optSets[i])); c.id = nid('os'); c.name += ' (kopya)'; S.optSets.splice(i + 1, 0, c); mark(); renderMain(); return true; }
        if (a === 'osdel') { var st = S.optSets[i], u = osUsed(st.id); if (!confirm('"' + st.name + '" silinsin mi?' + (u ? '\n' + u + ' üründe kullanılıyor; bu ürünlerde seçenekler kopya olarak kalacak.' : ''))) { return true; } S.products.forEach(function (p) { if ((p.optSets || []).indexOf(st.id) > -1) { p.options = cleanOpts(st.options).concat(p.options); p.optSets = p.optSets.filter(function (x) { return x !== st.id; }); } }); S.optSets.splice(i, 1); OSEL = ''; mark(); renderMain(); return true; }
        if (a === 'osadd') { var v = $('#os-pick').value; if (!v) { toast('Önce bir şablon seçin.'); return true; } cur.optSets = (cur.optSets || []).concat([v]); mark(); renderMain(); return true; }
        if (a === 'osrem') { cur.optSets = cur.optSets.filter(function (x) { return x !== el.dataset.id; }); mark(); renderMain(); return true; }
        if (a === 'osdetach') { var s2 = S.optSets.filter(function (x) { return x.id === el.dataset.id; })[0]; if (s2) { cur.options = cleanOpts(s2.options).concat(cur.options); } cur.optSets = cur.optSets.filter(function (x) { return x !== el.dataset.id; }); mark(); renderMain(); return true; }
        if (a === 'ossave') { var own = cleanOpts(cur.options); if (!own.length) { toast('Kaydedilecek seçenek yok.'); return true; } var n2 = prompt('Şablon adı (örn. Kol düğmesi):', cur.name); if (!n2) { return true; } S.optSets.push({ id: nid('os'), name: n2.trim(), options: own }); mark(); toast('Şablon kaydedildi. Ürünü şablona bağlamak için "Şablondan kullan"ı seçin.'); renderMain(); return true; }
        if (a === 'csnew') { var n3 = prompt('Şablon adı (örn. Kol düğmesi içeriği):'); if (!n3) { return true; } S.contentSets.push({ id: nid('cs'), name: n3.trim(), content: { features: [], highlights: [], tabFeatures: [], tabShipping: [], tabReturn: [], stockNote: '' } }); OSEL = String(S.contentSets.length - 1); mark(); renderMain(); return true; }
        if (a === 'csdup') { var c3 = JSON.parse(JSON.stringify(S.contentSets[i])); c3.id = nid('cs'); c3.name += ' (kopya)'; S.contentSets.splice(i + 1, 0, c3); mark(); renderMain(); return true; }
        if (a === 'csdel') { var cs = S.contentSets[i], u2 = csUsed(cs.id); if (!confirm('"' + cs.name + '" silinsin mi?' + (u2 ? '\n' + u2 + ' üründe kullanılıyor; içerik bu ürünlere kopyalanacak.' : ''))) { return true; } S.products.forEach(function (p) { if (p.contentSet === cs.id) { CK.forEach(function (k) { p[k] = JSON.parse(JSON.stringify(cs.content[k] === undefined ? '' : cs.content[k])); }); delete p.contentSet; } }); S.contentSets.splice(i, 1); OSEL = ''; mark(); renderMain(); return true; }
        if (a === 'csdetach') { var c4 = csOf(cur); if (c4) { CK.forEach(function (k) { cur[k] = JSON.parse(JSON.stringify(c4.content[k] === undefined ? '' : c4.content[k])); }); } delete cur.contentSet; mark(); renderMain(); return true; }
        if (a === 'cssave') { var n4 = prompt('İçerik şablonu adı:', cur.name); if (!n4) { return true; } var ct2 = {}; CK.forEach(function (k) { ct2[k] = JSON.parse(JSON.stringify(cur[k] === undefined ? '' : cur[k])); }); S.contentSets.push({ id: nid('cs'), name: n4.trim(), content: ct2 }); mark(); toast('İçerik şablonu kaydedildi.'); renderMain(); return true; }
        return false;
    }

    /* ---------- Önizleme şablonları: liste ve tasarım editörü ---------- */
    var OOPEN = {};
    var DZ = { id: '', l: 0, hex: '#d4af37', add: false, drag: null };
    function tplById(id) { return (S.previewTypes || []).filter(function (t) { return t.id === id; })[0] || null; }
    function tplIdx(id) { return (S.previewTypes || []).map(function (t) { return t.id; }).indexOf(id); }
    function usedBy(t) { return S.products.filter(function (pp) { var c = tplOf(pp); return c && c.id === t.id; }).length; }
    function miniSvg(t) {
        if (t.kind === 'design' && window.SAPV) { return SAPV.draw(t.design, { hex: '#d4af37', sample: true }).svg; }
        return '<div class="pvbi">' + esc((ENG.filter(function (x) { return x[0] === t.kind + '|' + (t.shape || ''); })[0] || ['', 'Hazır çizim'])[1]) + '</div>';
    }
    function pvList() {
        var T = S.previewTypes, h = '<div class="wrap"><div class="head"><h1>Şablonlar</h1><span class="sp"></span><button class="btn pri" data-a="pvtaddtoggle">+ Yeni önizleme tasarımı</button></div>' + tplTabs('preview') + '<div class="card pgtip"><span>Müşterinin ürün sayfasında gördüğü <b>canlı önizleme</b> çizimlerini burada oluşturur ve düzenlersiniz: yazı, fotoğraf, şekil, zincir ve kendi görsellerinizi istediğiniz yere koyun. Müşteriden hangi bilgilerin alınacağı (yazı, fotoğraf, seçenekler) her ürünün kendi sayfasında belirlenir.</span></div>';
        if (DZ.add) {
            h += '<div class="card"><h2>Hangi başlangıçla oluşturalım?</h2><p class="sub">Başlangıç sadece yardımcıdır; sonrasında her şeyi değiştirebilirsiniz.</p><div class="stgrid">' + SAPV.starters.map(function (x) { return '<button class="stc" data-a="pvtnew" data-st="' + x.id + '"><span class="stp">' + SAPV.draw(SAPV.starter(x.id), { hex: '#d4af37', sample: true }).svg + '</span><b>' + esc(x.name) + '</b><small>' + esc(x.desc) + '</small></button>'; }).join('') + '</div></div>';
        }
        h += '<div class="pvgrid">' + T.map(function (t, i) {
            return '<div class="pvc' + (t.hidden ? ' off' : '') + '"><a class="pvthumb" href="#/previews/' + esc(t.id) + '">' + miniSvg(t) + '</a><div class="pvb"><a class="pvn" href="#/previews/' + esc(t.id) + '">' + esc(t.name) + '</a><small>' + (t.kind === 'design' ? 'Özel tasarım · ' + (t.design.layers || []).length + ' katman' : 'Hazır çizim') + ' · ' + usedBy(t) + ' üründe' + (t.hidden ? ' · gizli' : '') + '</small></div>' +
                '<div class="pva"><a class="btn sm pri" href="#/previews/' + esc(t.id) + '">Düzenle</a><button class="btn sm ico" data-a="pvtmove" data-i="' + i + '" data-d="-1"' + (i === 0 ? ' disabled' : '') + ' title="Öne al">←</button><button class="btn sm ico" data-a="pvtmove" data-i="' + i + '" data-d="1"' + (i === T.length - 1 ? ' disabled' : '') + ' title="Geriye al">→</button><button class="btn sm ico" data-a="pvtdup" data-i="' + i + '" title="Çoğalt">⧉</button><button class="btn sm ico" data-a="pvthide" data-i="' + i + '" title="Ürün listesinde ' + (t.hidden ? 'göster' : 'gizle') + '">' + (t.hidden ? '◌' : '●') + '</button><button class="btn sm ico dng" data-a="pvtdel" data-i="' + i + '" title="Sil">✕</button></div></div>';
        }).join('') + '</div><div class="row-btns" style="margin-top:12px"><button class="btn" data-a="pvtreset">Eksik hazır şablonları geri getir</button></div></div>';
        return h;
    }
    function dzBase() { return 'S.previewTypes.' + tplIdx(DZ.id) + '.design.layers.' + DZ.l; }
    function curLayer(t) { return t.design && t.design.layers[DZ.l]; }
    function pfld(L, label, prop, o) { o = o || {}; return fld(label, dzBase() + '.' + prop, o); }
    function psel(label, prop, list, v, re) { return '<label class="f"><span>' + esc(label) + '</span><select data-b="' + dzBase() + '.' + prop + '"' + (re ? ' data-re="1"' : '') + '>' + list.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(v) === String(x[0]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>'; }
    function pchk(label, prop, v) { return '<label class="chk"><input type="checkbox" data-b="' + dzBase() + '.' + prop + '" data-bool="1"' + (v ? ' checked' : '') + '> ' + esc(label) + '</label>'; }
    function pcol(label, prop, v, none) {
        var pre = SAPV.COLORS.filter(function (c) { return none || c[0] !== 'none'; }), isP = pre.some(function (c) { return c[0] === (v || 'metal'); });
        return '<div class="f"><span>' + esc(label) + '</span><div class="colrow"><select data-b="' + dzBase() + '.' + prop + '" data-re="1">' + pre.map(function (c) { return '<option value="' + c[0] + '"' + ((v || 'metal') === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '<option value="__hex"' + (!isP ? ' selected' : '') + '>Özel renk…</option></select>' + (!isP ? '<input type="color" data-b="' + dzBase() + '.' + prop + '" value="' + esc(/^#[0-9a-f]{6}$/i.test(v) ? v : '#b08d57') + '">' : '') + '</div></div>';
    }
    var LICON = { text: 'Aa', photo: '▣', date: '31', shape: '◆', chain: '∿', image: '▤' };
    function layerPanel(t) {
        var L = curLayer(t); if (!L) { return '<div class="card"><h2>Katman özellikleri</h2><p class="sub">Düzenlemek için soldaki çizimde ya da katman listesinde bir öğeye tıklayın. Katman yoksa yukarıdan ekleyin.</p></div>'; }
        var ty = L.type, h = '<div class="card dzp"><h2>' + LICON[ty] + ' ' + esc(L.label || SAPV.TYPES[ty]) + ' <small style="font-weight:400;color:#8a8a8a">— ' + SAPV.TYPES[ty] + '</small></h2>';
        h += '<div class="grid2">' + pfld(L, 'Katman adı', 'label') + (ty === 'text' || ty === 'photo' || ty === 'date' ? psel('Katman türü', 'type', [['text', 'Yazı'], ['photo', 'Fotoğraf'], ['date', 'Tarih']], ty, true) : '') + '</div>';
        if (ty !== 'chain') { h += '<div class="grid3">' + pfld(L, 'Yatay konum (x)', 'x', { type: 'number', num: 1 }) + pfld(L, 'Dikey konum (y)', 'y', { type: 'number', num: 1 }) + pfld(L, 'Döndür (°)', 'rot', { type: 'number', num: 1 }) + '</div>'; }
        if (ty === 'text' || ty === 'date') {
            h += (ty === 'text' ? pfld(L, 'Sabit yazı', 'fixed', { hint: 'Doluysa müşteri değiştiremez (örn. marka yazısı). Boş bırakılırsa müşteri yazar.' }) : '') + '<div class="grid2">' + psel('Yazı tipi', 'font', SAPV.FONTS.map(function (f) { return f; }), L.font || 'option') + pcol('Yazı rengi', 'color', L.color, false) + '</div>' +
                '<div class="grid3">' + pfld(L, 'Yazı boyu', 'size', { type: 'number', num: 1, min: 6 }) + pfld(L, 'Azami genişlik', 'w', { type: 'number', num: 1, min: 20, hint: 'Uzun yazı buna sığacak şekilde küçülür.' }) + pfld(L, 'Eğrilik', 'curve', { type: 'number', num: 1, hint: '+ aşağı, − yukarı kıvrılır' }) + '</div>' +
                '<div class="grid2">' + pfld(L, 'Harf aralığı', 'spacing', { type: 'number', num: 1 }) + pfld(L, 'Editörde örnek yazı', 'sample', { hint: 'Sadece bu ekranda gösterilir.' }) + '</div><div class="chkrow">' + pchk('BÜYÜK HARF', 'upper', L.upper) + pchk('Kalın', 'bold', L.bold) + pchk('Kabartma efekti', 'emboss', L.emboss) + pchk('Gölge', 'shadow', L.shadow) + '</div>';
        } else if (ty === 'photo') {
            h += '<div class="grid2">' + psel('Şekil', 'shape', SAPV.SHAPES, L.shape || 'circle') + pfld(L, 'Metal çerçeve kalınlığı', 'ring', { type: 'number', num: 1, min: 0 }) + '</div><div class="grid2">' + pfld(L, 'Genişlik', 'w', { type: 'number', num: 1, min: 10 }) + pfld(L, 'Yükseklik', 'h', { type: 'number', num: 1, min: 10 }) + '</div><div class="chkrow">' + pchk('Siyah-beyaz bas', 'gray', L.gray) + pchk('Ölçü seçimine göre büyüsün/küçülsün', 'sizeLink', L.sizeLink) + pchk('Gölge', 'shadow', L.shadow) + '</div>';
        } else if (ty === 'shape') {
            h += '<div class="grid2">' + psel('Şekil', 'shape', SAPV.SHAPES, L.shape || 'circle') + pcol('Dolgu', 'fill', L.fill || 'metal', true) + '</div><div class="grid2">' + pfld(L, 'Genişlik', 'w', { type: 'number', num: 1, min: 1 }) + pfld(L, 'Yükseklik', 'h', { type: 'number', num: 1, min: 1 }) + '</div><div class="grid2">' + pcol('Kenar çizgisi rengi', 'stroke', L.stroke || 'metalDark', true) + pfld(L, 'Kenar çizgisi kalınlığı', 'sw', { type: 'number', num: 1, min: 0 }) + '</div><div class="chkrow">' + pchk('Ölçü seçimine göre büyüsün/küçülsün', 'sizeLink', L.sizeLink) + pchk('Gölge', 'shadow', L.shadow) + '</div>';
        } else if (ty === 'chain') {
            h += '<div class="grid2">' + pfld(L, 'Başlangıç x', 'x1', { type: 'number', num: 1 }) + pfld(L, 'Başlangıç y', 'y1', { type: 'number', num: 1 }) + pfld(L, 'Bitiş x', 'x2', { type: 'number', num: 1 }) + pfld(L, 'Bitiş y', 'y2', { type: 'number', num: 1 }) + '</div><div class="grid3">' + pfld(L, 'Sarkma', 'sag', { type: 'number', num: 1, hint: '0 = düz' }) + pfld(L, 'Kalınlık', 'width', { type: 'number', num: 1, min: 1 }) + psel('Zincir tarzı', 'style', [['link', 'Halka halka'], ['solid', 'Düz tel'], ['bead', 'Boncuk dizisi']], L.style || 'link') + '</div>' + pcol('Renk', 'color', L.color || 'metal', false) + '<div class="chkrow">' + pchk('Zincir uzunluğu seçimine göre sarksın', 'link', L.link) + pchk('Gölge', 'shadow', L.shadow) + '</div>';
        } else if (ty === 'image') {
            h += imgField('Görsel', dzBase() + '.src', 'Örn. kendi ürün fotoğrafınız, çerçeve veya zemin. Şeffaf PNG önerilir.') + '<div class="grid2">' + pfld(L, 'Genişlik', 'w', { type: 'number', num: 1, min: 10 }) + pfld(L, 'Yükseklik', 'h', { type: 'number', num: 1, min: 10 }) + '</div>' + psel('Yerleşim', 'fit', [['slice', 'Alanı doldur (kırp)'], ['meet', 'Tamamı görünsün']], L.fit || 'slice') + '<div class="chkrow">' + pchk('Gölge', 'shadow', L.shadow) + '</div>';
        }
        if (ty !== 'chain') { h += pfld(L, 'Saydamlık (0–1)', 'opacity', { type: 'number', num: 1, step: '0.1', min: 0 }); }
        if (ty === 'photo' || ((ty === 'text' || ty === 'date') && !L.fixed)) {
            h += '<h3 class="dzh">Müşteriden alınan bilgi <small>(ürüne eklenirken varsayılan olur, ürün sayfasında değiştirilebilir)</small></h3><div class="grid2">' + pfld(L, ty === 'photo' ? 'Yükleme alanı yazısı' : 'Örnek yazı (placeholder)', 'placeholder') + (ty === 'text' ? pfld(L, 'Maksimum karakter', 'maxLength', { type: 'number', num: 1, min: 0 }) : '') + '</div><div class="grid2">' + pfld(L, 'Ek ücret (₺)', 'fee', { type: 'number', num: 1, min: 0, hint: 'Müşteri bu alanı doldurursa fiyata eklenir.' }) + pfld(L, 'Yardım metni', 'help') + '</div>' + pchk('Zorunlu alan', 'required', L.required);
        }
        return h + '</div>';
    }
    function pvEditor(t) {
        var i = tplIdx(t.id), h = '<div class="wrap"><div class="head"><button class="back" data-go="#/previews" aria-label="Geri">' + ic('back') + '</button><h1>' + esc(t.name || 'Şablon') + '</h1><span class="sp"></span>' + (t.kind === 'design' ? '<button class="btn sm" data-a="dzundo" title="Geri al (Ctrl+Z)"' + (DH.id === DZ.id && DH.u.length ? '' : ' disabled') + '>↶ Geri al</button><button class="btn sm" data-a="dzredo" title="İleri al (Ctrl+Shift+Z)"' + (DH.id === DZ.id && DH.r.length ? '' : ' disabled') + '>↷ İleri al</button>' : '') + '<label class="chk" style="margin:0"><input type="checkbox" data-b="S.previewTypes.' + i + '.hidden" data-bool="1"' + (t.hidden ? ' checked' : '') + '> Ürün listesinde gizle</label></div>';
        h += '<div class="card"><div class="grid2">' + fld('Şablon adı', 'S.previewTypes.' + i + '.name', { hint: 'Ürün düzenlerken "Canlı önizleme" listesinde bu ad görünür.' }) + '<div class="f"><span>Kullanan ürün</span><div style="padding-top:8px"><b>' + usedBy(t) + '</b> ürün</div></div></div></div>';
        if (t.kind !== 'design') {
            var ek = t.kind + '|' + (t.shape || ''), loc = t.kind === 'photo' && t.shape === 'locket';
            h += '<div class="card"><h2>Hazır çizim</h2><p class="sub">Bu şablon sistemin hazır çizimlerinden birini kullanıyor. İstediğiniz gibi değiştirmek için kendi tasarımınıza dönüştürebilirsiniz.</p><label class="f"><span>Kullanılan hazır çizim</span><select data-pvt="' + i + '">' + ENG.map(function (x) { return '<option value="' + x[0] + '"' + (ek === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
                (loc ? pvSides(t).replace(/data-tsd=/g, 'data-tpi="' + i + '" data-tsd=') + '<div class="grid2">' + fld('Fotoğraf ek ücreti (₺)', 'S.previewTypes.' + i + '.photoFee', { type: 'number', num: 1 }) + fld('Yazı ek ücreti (₺)', 'S.previewTypes.' + i + '.textFee', { type: 'number', num: 1 }) + '</div>' : '') + '</div>' +
                '<div class="card"><h2>Kendi tasarımınıza dönüştürün</h2><p class="sub">Aşağıdaki başlangıçlardan birini seçin; çizim sizin düzenleyebileceğiniz katmanlara dönüşür (bu şablon güncellenir).</p><div class="stgrid">' + SAPV.starters.map(function (x) { return '<button class="stc" data-a="pvtconv" data-st="' + x.id + '"><span class="stp">' + SAPV.draw(SAPV.starter(x.id), { hex: '#d4af37', sample: true }).svg + '</span><b>' + esc(x.name) + '</b></button>'; }).join('') + '</div></div></div>';
            return h;
        }
        var d = t.design; if (DZ.l >= d.layers.length) { DZ.l = Math.max(0, d.layers.length - 1); }
        h += '<div class="dzgrid" id="dz"><div class="dzleft"><div class="card dzcv"><div id="dz-canvas" class="dzc"></div><div class="dzbar"><span class="sub" style="margin:0">Önizleme rengi:</span>' + [['#d4af37', 'Altın'], ['#c0c0c0', 'Gümüş'], ['#e0a899', 'Rose']].map(function (c) { return '<button class="dzsw' + (DZ.hex === c[0] ? ' on' : '') + '" style="background:' + c[0] + '" data-a="dzhex" data-c="' + c[0] + '" title="' + c[1] + '"></button>'; }).join('') + '<span class="sp"></span><small class="hint">Çizimdeki öğeyi sürükleyin; köşedeki noktadan boyutlandırın.</small></div></div>' +
            '<div class="card"><h2>Zemin</h2><div class="grid2"><div class="f"><span>Arka plan rengi</span><div class="colrow"><input type="color" data-b="S.previewTypes.' + i + '.design.bgc" value="' + esc(/^#[0-9a-f]{6}$/i.test(d.bg) ? d.bg : '#ffffff') + '" data-dzbg="1"><button class="btn sm" data-a="dzbgclear">Şeffaf yap</button></div></div></div></div></div>' +
            '<div class="dzright"><div class="card"><h2>Katmanlar <span class="sp"></span><small style="font-weight:400;color:#8a8a8a">Üstteki öndedir</small></h2><div class="dzlist">' +
            (d.layers.length ? d.layers.map(function (L, k) { return { L: L, k: k }; }).reverse().map(function (x) {
                var L = x.L, k = x.k;
                return '<div class="dzl' + (k === DZ.l ? ' on' : '') + (L.hidden ? ' off' : '') + '" data-a="dzsel" data-i="' + k + '"><span class="dzi">' + LICON[L.type] + '</span><span class="dzn">' + esc(L.label || SAPV.TYPES[L.type]) + '<small>' + SAPV.TYPES[L.type] + ((L.type === 'photo' || ((L.type === 'text' || L.type === 'date') && !L.fixed)) ? ' · müşteri doldurur' : '') + '</small></span>' +
                    '<button class="btn sm ico" data-a="dzvis" data-i="' + k + '" title="Göster/gizle">' + (L.hidden ? '◌' : '●') + '</button><button class="btn sm ico" data-a="dzmove" data-i="' + k + '" data-d="1" ' + (k === d.layers.length - 1 ? 'disabled' : '') + ' title="Öne al">↑</button><button class="btn sm ico" data-a="dzmove" data-i="' + k + '" data-d="-1" ' + (k === 0 ? 'disabled' : '') + ' title="Arkaya al">↓</button><button class="btn sm ico" data-a="dzdup" data-i="' + k + '" title="Çoğalt">⧉</button><button class="btn sm ico dng" data-a="dzdel" data-i="' + k + '" title="Sil">✕</button></div>';
            }).join('') : '<div class="empty" style="padding:14px">Henüz katman yok. Aşağıdan ekleyin.</div>') +
            '</div><div class="chips" style="margin-top:10px"><span class="tag" style="background:none;padding-left:0">Katman ekle:</span>' + ['text', 'photo', 'date', 'shape', 'chain', 'image'].map(function (k) { return '<button class="btn sm" data-a="dzadd" data-t="' + k + '">+ ' + SAPV.TYPES[k] + '</button>'; }).join('') + '</div></div>' +
            layerPanel(t) +
            '<div class="card"><h2>Başka bir başlangıca geç</h2><p class="sub">Dikkat: mevcut katmanların yerine seçtiğiniz başlangıç gelir.</p><div class="stgrid sm">' + SAPV.starters.map(function (x) { return '<button class="stc" data-a="pvtconv" data-st="' + x.id + '"><span class="stp">' + SAPV.draw(SAPV.starter(x.id), { hex: '#d4af37', sample: true }).svg + '</span><b>' + esc(x.name) + '</b></button>'; }).join('') + '</div></div></div></div></div>';
        return h;
    }
    var DH = { id: '', u: [], r: [], k: '', t: 0 };
    function dzSnap(key) {
        var t = tplById(DZ.id); if (!t) { return; }
        if (DH.id !== DZ.id) { DH = { id: DZ.id, u: [], r: [], k: '', t: 0 }; }
        var now = Date.now(); if (key && key === DH.k && now - DH.t < 1200) { DH.t = now; return; }
        DH.k = key || ''; DH.t = now; DH.u.push(JSON.stringify(t)); if (DH.u.length > 80) { DH.u.shift(); } DH.r = [];
    }
    function dzHist(dir) {
        var t = tplById(DZ.id); if (!t || DH.id !== DZ.id) { return; }
        var from = dir < 0 ? DH.u : DH.r, to = dir < 0 ? DH.r : DH.u; if (!from.length) { toast(dir < 0 ? 'Geri alınacak değişiklik yok.' : 'İleri alınacak değişiklik yok.'); return; }
        to.push(JSON.stringify(t)); S.previewTypes[tplIdx(DZ.id)] = JSON.parse(from.pop()); DH.k = ''; var n2 = S.previewTypes[tplIdx(DZ.id)].design; if (n2 && DZ.l >= n2.layers.length) { DZ.l = Math.max(0, n2.layers.length - 1); }
        mark(); renderMain();
    }
    function dzDraw() {
        var host = $('#dz-canvas'); if (!host) { return; }
        var t = tplById(DZ.id); if (!t || t.kind !== 'design') { return; }
        var o = SAPV.draw(t.design, { hex: DZ.hex, sample: true }), L = curLayer(t), ov = '';
        host.innerHTML = o.svg; SAPV.fit(host);
        t.design.layers.forEach(function (Ly, k) {
            if (Ly.hidden) { return; }
            var x = +Ly.x || 0, y = +Ly.y || 0, sel = k === DZ.l, rt = Ly.rot ? ' transform="rotate(' + (+Ly.rot) + ' ' + x + ' ' + y + ')"' : '';
            if (Ly.type === 'chain') {
                var x1 = +Ly.x1 || 0, y1 = +Ly.y1 || 0, x2 = +Ly.x2 || 0, y2 = +Ly.y2 || 0, sg = +Ly.sag || 0, d = 'M' + x1 + ' ' + y1 + ' Q' + (x1 + x2) / 2 + ' ' + ((y1 + y2) / 2 + 2 * sg) + ' ' + x2 + ' ' + y2;
                ov += '<path data-li="' + k + '" d="' + d + '" fill="none" stroke="transparent" stroke-width="16" style="cursor:move"/>' + (sel ? '<path d="' + d + '" fill="none" stroke="#2f6fed" stroke-width="1.2" stroke-dasharray="4 3" pointer-events="none"/><circle data-hd="p1" cx="' + x1 + '" cy="' + y1 + '" r="5" class="hd"/><circle data-hd="p2" cx="' + x2 + '" cy="' + y2 + '" r="5" class="hd"/><circle data-hd="sag" cx="' + (x1 + x2) / 2 + '" cy="' + ((y1 + y2) / 2 + sg) + '" r="5" class="hd"/>' : '');
            } else {
                var tw = Ly.type === 'text' || Ly.type === 'date', W = tw ? (+Ly.w || 260) : (+Ly.w || 60), H = tw ? (+Ly.size || 40) * 1.25 : (+Ly.h || 60);
                if (Ly.type === 'shape' && (Ly.shape === 'circle')) { W = H = Math.min(W, H); }
                ov += '<g' + rt + '><rect data-li="' + k + '" x="' + (x - W / 2) + '" y="' + (y - H / 2) + '" width="' + W + '" height="' + H + '" fill="transparent" stroke="' + (sel ? '#2f6fed' : 'none') + '" stroke-width="1.2" stroke-dasharray="4 3" style="cursor:move"/>' +
                    (sel ? (tw ? '<circle data-hd="w" cx="' + (x + W / 2) + '" cy="' + y + '" r="5" class="hd"/>' : '<circle data-hd="size" cx="' + (x + W / 2) + '" cy="' + (y + H / 2) + '" r="5" class="hd"/>') : '') + '</g>';
            }
        });
        host.querySelector('svg').insertAdjacentHTML('beforeend', '<g class="dzov">' + ov + '</g>');
    }
    function dzPt(ev) { var svg = $('#dz-canvas svg'), pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
    function dzDown(e) {
        var host = $('#dz-canvas'); if (!host || !host.contains(e.target)) { return; }
        var t = tplById(DZ.id), hd = e.target.closest('[data-hd]'), li = e.target.closest('[data-li]'); if (!t || (!hd && !li)) { return; }
        if (li) { DZ.l = +li.dataset.li; }
        var L = curLayer(t), p = dzPt(e); e.preventDefault();
        DZ.drag = { mode: hd ? hd.dataset.hd : 'move', p0: p, o: JSON.parse(JSON.stringify(L)), moved: false };
        if (!hd) { dzDraw(); }
    }
    function dzMove(e) {
        var D2 = DZ.drag; if (!D2) { return; }
        var t = tplById(DZ.id), L = curLayer(t), p = dzPt(e), o = D2.o, dx = p.x - D2.p0.x, dy = p.y - D2.p0.y, r = function (v) { return Math.round(v); };
        if (Math.abs(dx) + Math.abs(dy) < 1 && !D2.moved) { return; } if (!D2.moved) { dzSnap('drag' + Date.now()); } D2.moved = true;
        if (D2.mode === 'move') {
            if (L.type === 'chain') { L.x1 = r(o.x1 + dx); L.y1 = r(o.y1 + dy); L.x2 = r(o.x2 + dx); L.y2 = r(o.y2 + dy); } else { L.x = r(o.x + dx); L.y = r(o.y + dy); }
        } else if (D2.mode === 'p1') { L.x1 = r(p.x); L.y1 = r(p.y); } else if (D2.mode === 'p2') { L.x2 = r(p.x); L.y2 = r(p.y); }
        else if (D2.mode === 'sag') { L.sag = r(p.y - ((+L.y1 || 0) + (+L.y2 || 0)) / 2); }
        else if (D2.mode === 'w') { L.w = Math.max(30, r(Math.abs(p.x - (+L.x || 0)) * 2)); }
        else if (D2.mode === 'size') { var nw = Math.max(10, r(Math.abs(p.x - (+L.x || 0)) * 2)), nh = Math.max(10, r(Math.abs(p.y - (+L.y || 0)) * 2)); if (L.shape === 'circle') { nh = nw; } L.w = nw; L.h = nh; }
        mark(); dzDraw();
    }
    function dzUp() { if (!DZ.drag) { return; } var m = DZ.drag.moved; DZ.drag = null; renderMain(); }
    function newLayer(ty) {
        var id = 'l' + Date.now().toString(36) + Math.floor(Math.random() * 999), B0 = { id: id, type: ty, label: SAPV.TYPES[ty], x: 200, y: 125 };
        if (ty === 'text') { return Object.assign(B0, { label: 'Yazı', w: 260, size: 44, font: 'option', color: 'metal', shadow: true, placeholder: 'Örn. Elif', required: true, maxLength: 12, help: 'Türkçe karakter kullanabilirsiniz.' }); }
        if (ty === 'date') { return Object.assign(B0, { w: 200, size: 32, font: "'Playfair Display',serif", color: 'metal', shadow: true, placeholder: '', required: false }); }
        if (ty === 'photo') { return Object.assign(B0, { label: 'Fotoğraf', w: 120, h: 120, shape: 'circle', ring: 8, required: true, placeholder: 'Fotoğrafınızı seçin', shadow: true }); }
        if (ty === 'shape') { return Object.assign(B0, { label: 'Şekil', shape: 'rounded', w: 120, h: 60, fill: 'metal', stroke: 'metalDark', sw: 1, shadow: true }); }
        if (ty === 'chain') { return Object.assign(B0, { x: undefined, y: undefined, x1: 20, y1: -5, x2: 380, y2: -5, sag: 70, width: 3.4, style: 'link', shadow: true, link: true }); }
        return Object.assign(B0, { label: 'Görsel', w: 160, h: 100, src: '', fit: 'slice' });
    }
    function slotLayers(t) { return t && t.kind === 'design' ? SAPV.slots(t.design) : []; }
    function syncSlots(p) {
        var tp = tplOf(p), ls = slotLayers(tp), ex = {}, had = p.options.some(function (o) { return o.auto === 'slot'; });
        if (!ls.length && !had) { return; }
        p.options.forEach(function (o) { if (o.auto === 'slot') { ex[o.slot] = o; } });
        var keep = ls.map(function (L) {
            var ty = L.type === 'photo' ? 'file' : L.type === 'date' ? 'date' : 'text', o = ex[L.id];
            if (!o) { o = { name: L.label || (ty === 'file' ? 'Fotoğraf' : 'Yazı'), type: ty, required: !!L.required, placeholder: L.placeholder || '', maxLength: ty === 'text' ? (+L.maxLength || 0) : 0, help: L.help || '', fee: +L.fee || 0, role: '', values: [], slot: L.id, auto: 'slot' }; }
            else if (o.type !== ty) { o.type = ty; }
            return o;
        });
        p.options = keep.concat(p.options.filter(function (o) { return o.auto !== 'slot'; }));
    }
    function pvAction(a, el) {
        var i = parseInt(el.dataset.i, 10), d = parseInt(el.dataset.d, 10), T = S.previewTypes, t = tplById(DZ.id), fin = function () { return persist().then(function () { renderMain(); }); };
        if (a === 'pvtaddtoggle') { DZ.add = !DZ.add; renderMain(); return true; }
        if (a === 'pvtnew') { var id = 't' + Date.now().toString(36), st = SAPV.starters.filter(function (x) { return x.id === el.dataset.st; })[0]; T.push({ id: id, name: st && st.id !== 'blank' ? st.name : 'Yeni şablon', kind: 'design', shape: '', hidden: false, design: SAPV.starter(el.dataset.st) }); DZ.add = false; persist().then(function () { location.hash = '#/previews/' + id; }); return true; }
        if (a === 'pvtmove') { move(T, i, d); fin(); return true; }
        if (a === 'pvthide') { T[i].hidden = !T[i].hidden; fin(); return true; }
        if (a === 'pvtdup') { var c0 = JSON.parse(JSON.stringify(T[i])); c0.id = 't' + Date.now().toString(36); c0.name += ' (kopya)'; if (c0.design) { c0.design.layers.forEach(function (L, k) { L.id = 'l' + Date.now().toString(36) + k; }); } T.splice(i + 1, 0, c0); fin(); return true; }
        if (a === 'pvtdel') { var tt0 = T[i]; if (!confirm('"' + tt0.name + '" silinsin mi? Bu şablonu kullanan ürünlerin önizlemesi otomatik seçilir.')) { return true; } S.products.forEach(function (pp) { if (pp.preview && pp.preview.tpl === tt0.id) { delete pp.preview.tpl; syncSlots(pp); } }); T.splice(i, 1); fin(); return true; }
        if (a === 'pvtreset') { pvDefaults().forEach(function (x) { if (!T.some(function (y) { return y.id === x.id; })) { T.push(x); } }); fin(); return true; }
        if (!t) { return false; }
        if (a === 'pvtconv') { dzSnap(); if (t.kind === 'design' && t.design.layers.length && !confirm('Mevcut katmanların yerine seçtiğiniz başlangıç gelecek. Devam edilsin mi?')) { return true; } t.kind = 'design'; t.shape = ''; delete t.sides; t.design = SAPV.starter(el.dataset.st); DZ.l = 0; mark(); renderMain(); return true; }
        if (!t.design) { return false; }
        if (a === 'dzundo') { dzHist(-1); return true; } if (a === 'dzredo') { dzHist(1); return true; }
        if (a !== 'dzsel' && a !== 'dzhex') { dzSnap(); }
        var ls = t.design.layers;
        if (a === 'dzsel') { if (e0 && e0.target.closest('button')) { return false; } DZ.l = i; renderMain(); return true; }
        if (a === 'dzhex') { DZ.hex = el.dataset.c; renderMain(); return true; }
        if (a === 'dzbgclear') { t.design.bg = ''; mark(); renderMain(); return true; }
        if (a === 'dzadd') { ls.push(newLayer(el.dataset.t)); DZ.l = ls.length - 1; mark(); renderMain(); return true; }
        if (a === 'dzvis') { ls[i].hidden = !ls[i].hidden; mark(); renderMain(); return true; }
        if (a === 'dzmove') { move(ls, i, d); if (DZ.l === i) { DZ.l = i + d; } mark(); renderMain(); return true; }
        if (a === 'dzdup') { var c1 = JSON.parse(JSON.stringify(ls[i])); c1.id = 'l' + Date.now().toString(36); c1.label = (c1.label || '') + ' (kopya)'; if (c1.type !== 'chain') { c1.x = (+c1.x || 0) + 14; c1.y = (+c1.y || 0) + 14; } ls.splice(i + 1, 0, c1); DZ.l = i + 1; mark(); renderMain(); return true; }
        if (a === 'dzdel') { if (!confirm('Bu katman silinsin mi?')) { return true; } ls.splice(i, 1); DZ.l = Math.max(0, Math.min(DZ.l, ls.length - 1)); mark(); renderMain(); return true; }
        return false;
    }
    var e0 = null;
    var OPT = {
        text: function () { return { name: 'Yazılacak İsim', type: 'text', required: true, placeholder: 'Örn. Elif', maxLength: 12, help: 'Türkçe karakter kullanabilirsiniz.', values: [] }; },
        file: function () { return { name: 'Fotoğraf', type: 'file', required: true, placeholder: 'Fotoğrafınızı seçin', maxLength: 0, help: '', values: [] }; },
        date: function () { return { name: 'Tarih', type: 'date', required: false, placeholder: '', maxLength: 0, help: '', values: [] }; },
        color: function () { return { name: 'Renk', type: 'color', required: true, placeholder: '', maxLength: 0, help: '', values: [{ label: 'Altın', sub: 'Sarı', price: 0, hex: '#D4AF37' }, { label: 'Gümüş', sub: '', price: 0, hex: '#C0C0C0' }, { label: 'Rose', sub: '', price: 0, hex: '#E6B0A0' }] }; },
        select: function () { return { name: 'Zincir Uzunluğu', type: 'select', required: true, placeholder: '', maxLength: 0, help: '', values: [{ label: '40 cm', sub: '', price: 0, hex: '' }, { label: '45 cm', sub: '', price: 0, hex: '' }, { label: '50 cm', sub: '', price: 0, hex: '' }] }; }
    };
    function move(arr, i, d) { var j = i + d; if (j < 0 || j >= arr.length) { return; } var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    function save() {
        if (curNew) {
            if (!cur.name.trim()) { toast('Ürün adı gerekli.'); return Promise.resolve(); }
            var base = slugify(cur.name), id = base, n = 2;
            while (S.products.some(function (p) { return p.id === id; })) { id = base + '-' + n++; }
            cur.id = id; S.products.unshift(cur);
        }
        if (S.products.some(function (p) { return !p.name.trim(); })) { toast('Boş ürün adı var.'); return Promise.resolve(); }
        S.products.forEach(syncSlots); if (curNew) { syncSlots(cur); }
        return persist().then(function () {
            unmark(); toast('Kaydedildi — mağazada görünür.');
            if (curView === 'editor') { if (window.__edSaved) { window.__edSaved(); } } else if (curNew) { curNew = false; location.hash = '#/products/' + cur.id; } else { renderMain(); }
        }).catch(function () { toast('Kaydedilemedi: depolama alanı dolu olabilir. Görselleri küçültün.'); });
    }
    function trackedOpt(p) { var r = null; (p.options || []).forEach(function (o) { if (!r && (o.type === 'select' || o.type === 'color') && (o.values || []).some(function (v) { return v.stock !== undefined && v.stock !== ''; })) { r = o; } }); return r; }
    function stockTracked(p) { return !!trackedOpt(p); }
    function syncStock(p) { var o = trackedOpt(p); if (!o) { return; } p.stock = o.values.reduce(function (a, v) { return a + (v.stock === undefined || v.stock === '' ? 0 : (+v.stock || 0)); }, 0); }
    function onInput(e) {
        if (hlHandle(e)) { return; }
        var el = e.target, b = el.dataset && el.dataset.b;
        if (el.dataset && el.dataset.a === 'catos') {         var cc = S.cats[+el.dataset.i]; cc.optSets = cc.optSets || []; var ix = cc.optSets.indexOf(el.dataset.id); if (el.checked && ix < 0) { cc.optSets.push(el.dataset.id); } else if (!el.checked && ix > -1) { cc.optSets.splice(ix, 1); } mark(); return; }
        if (el.dataset && el.dataset.a === 'mgmain' && MG) { MG.main = el.dataset.id; return; }
        if (el.dataset && el.dataset.shipday !== undefined) { var sd = S.settings.ship.days.map(Number), di = +el.dataset.shipday, ix2 = sd.indexOf(di); if (el.checked && ix2 < 0) { sd.push(di); } else if (!el.checked && ix2 > -1) { sd.splice(ix2, 1); } S.settings.ship.days = sd; mark(); var sp = $('#ship-prev'); if (sp) { sp.innerHTML = shipPrev(); } return; }
        if (el.dataset && el.dataset.occ !== undefined) { cur.occasions = cur.occasions || []; var oi = cur.occasions.indexOf(el.dataset.occ); if (el.checked && oi < 0) { cur.occasions.push(el.dataset.occ); } else if (!el.checked && oi > -1) { cur.occasions.splice(oi, 1); } mark(); return; }
        if (el.dataset && el.dataset.mg && MG) { var mm = el.dataset.mg.split(':'), mv = MG.vals[mm[1]]; mv[mm[0]] = el.value; if (mm[0] === 'hex') { mv.hx = 1; } else if (!mv.hx) { var gh = guessHex(el.value); if (gh) { mv.hex = gh; var ci = $('[data-mg="hex:' + mm[1] + '"]'); if (ci) { ci.value = gh; } } } return; }
        if (el.id === 'mg-name' && MG) { var wasC = /renk|color/i.test(MG.name); MG.name = el.value; if (wasC !== /renk|color/i.test(MG.name) && e.type === 'change') { renderMain(); } return; }
        if (el.id === 'mg-after' && MG) { MG.after = el.value; return; }
        if (el.dataset && el.dataset.osel) { OSL[el.dataset.osel] = el.checked; var ob = $('[data-a=ordlabels]'); if (ob) { var n9 = Object.keys(OSL).filter(function (k) { return OSL[k]; }).length; ob.textContent = 'Etiket yazdır' + (n9 ? ' (' + n9 + ')' : ''); } return; }
        if (el.dataset && el.dataset.pdone) { var pm = el.dataset.pdone.split(':'), po = ORD[+pm[0]]; po.items[+pm[1]].done = el.checked; if (po.items.every(function (x) { return x.done; }) && po.status === 'new') { po.status = 'prep'; } ordPut(); renderMain(); return; }
        if (el.id === 'rep-r') { RR = el.value; renderMain(); return; }
        if (el.id === 'prod-f') { PF = el.value; renderMain(); return; }
        if (el.dataset && el.dataset.ord) { if (e.type === 'change' || el.tagName !== 'SELECT') { ordField(el); } return; }
        if (el.id === 'ord-q') { OF.s = el.value; var pos = el.selectionStart; renderMain(); var q2 = $('#ord-q'); q2.focus(); q2.setSelectionRange(pos, pos); return; }
        if (el.id === 'bset') { if (el.value) { var pk = S.products.filter(function (p) { return q.sel[p.id]; }); if (pk.length) { bulkTpl(pk, el.value); } } return; }
        if (DZ.id && curView === 'previews' && ((b && b.indexOf('S.previewTypes.') === 0) || (el.dataset && el.dataset.dzbg))) { dzSnap(b || 'bg'); }
        if (el.dataset && el.dataset.pv) {
            var tp = (S.previewTypes || []).filter(function (x) { return x.id === el.value; })[0]; if (!tp) { return; }
            cur.preview = { kind: tp.kind, shape: tp.shape, tpl: tp.id }; if (tp.shape === 'locket' && tp.kind === 'photo') { cur.preview.sides = (tp.sides || ['photo', 'photo']).slice(); if (tp.photoFee) { cur.preview.photoFee = tp.photoFee; } if (tp.textFee) { cur.preview.textFee = tp.textFee; } }
            syncSides(cur);
            if (tp.kind === 'design') {
                var old2 = cur.options.filter(function (o) { return o.auto !== 'slot' && (o.type === 'text' || o.type === 'file' || o.type === 'date'); });
                if (old2.length && confirm('Bu şablonun kendi alanları var. Üründeki eski yazı/fotoğraf/tarih alanları (' + old2.map(function (o) { return o.name; }).join(', ') + ') kaldırılsın mı?')) { cur.options = cur.options.filter(function (o) { return old2.indexOf(o) < 0; }); }
            }
            syncSlots(cur);
            mark(); renderMain(); return;
        }
        if (el.dataset && el.dataset.pvt !== undefined) { var t0 = S.previewTypes[+el.dataset.pvt], qq = el.value.split('|'); t0.kind = qq[0]; t0.shape = qq[1] || ''; mark(); renderMain(); return; }
        if (el.dataset && el.dataset.tsd !== undefined) { var t1 = S.previewTypes[+el.dataset.tpi]; if (!t1.sides) { t1.sides = ['photo', 'photo']; } t1.sides[+el.dataset.tsd] = el.value; mark(); renderMain(); return; }
        if (el.dataset && el.dataset.sd !== undefined) { if (!cur.preview.sides) { cur.preview.sides = ['glyph', 'photo']; } cur.preview.sides[+el.dataset.sd] = el.value; syncSides(cur); mark(); renderMain(); return; }
        if (!b || (b.indexOf('cur.') === 0 && !cur)) { return; }
        var v = el.value;
        if (v === '__hex') { setp(b, '#b08d57'); mark(); renderMain(); return; }
        if (el.dataset.dzbg) { var tb2 = tplById(DZ.id); tb2.design.bg = v; mark(); dzDraw(); return; }
        if (v === '__custom' && el.dataset.lp) { var u = prompt('Bağlantı adresi (örn. /urunler/?kategori=kolye veya https://…):', ''); if (!u) { renderMain(); return; } v = u.trim(); setp(b, v); mark(); renderMain(); return; }
        if (el.dataset.bool) { v = el.type === 'checkbox' ? el.checked : v === '1'; }
        else if (el.dataset.stk) { v = el.value === '' ? '' : Math.max(0, parseInt(el.value, 10) || 0); }
        else if (el.dataset.num) { v = parseFloat(v); if (isNaN(v)) { v = 0; } }
        else if (el.dataset.lines) { v = v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
        setp(b, v); mark(); if (el.dataset.stk) { syncStock(cur); }
        if (/^cur\.preview\.(photo|text)Fee$/.test(b)) { syncSides(cur); }
        var tm = b.match(/^(cur\.options|S\.previewTypes\.\d+\.opts)\.\d+\.type$/);
        if (tm) { var oo = getp(b.replace(/\.type$/, '')); if (oo && (v === 'color' || v === 'select') && !(oo.values || []).length) { oo.values = OPT[v]().values; } }
        if (el.dataset.re && e.type === 'change') { renderMain(); }
    }
    var BP = '', MG = null, MGUNDO = null;
    function suggestShort(n) { var stop = ['sevgiliye', 'hediye', 'hediyelik', 'paslanmaz', 'çelik', 'anneye', 'babaya', 'baskılı', 've']; var w = String(n).split(/\s+/).filter(function (x) { return stop.indexOf(x.toLocaleLowerCase('tr')) < 0; }); return w.slice(0, 6).join(' '); }
    function dupGroups() { var m = {}; S.products.forEach(function (p) { var k = norm(p.name); (m[k] = m[k] || []).push(p); }); return Object.keys(m).map(function (k) { return m[k]; }).filter(function (l) { return l.length > 1; }); }
    function dupBanner() {
        if (MG) { return ''; } var g = dupGroups(); if (!g.length) { return ''; }
        return '<div class="note dupnote"><b>' + g.length + ' grup ilan birbirinin aynı başlığına sahip.</b> Bunlar renk/model olarak tek ilanda birleşebilir: ' + g.slice(0, 4).map(function (l, i) { return '<button class="btn sm" data-a="mgsug" data-k="' + i + '">' + esc(l[0].name.slice(0, 28)) + (l[0].name.length > 28 ? '…' : '') + ' (' + l.length + ')</button>'; }).join(' ') + '</div>';
    }
    function shipPrev() { var si = SAPV.ship(S.settings.ship, null); return si ? '<b>' + esc(si.main) + '</b>' + (si.sub ? ' <small>' + esc(si.sub) + '</small>' : '') : 'Kapalı: ürün sayfasında sabit metin görünür.'; }
    function shipCard() {
      var sh = S.settings.ship, DN = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
      return '<div class="card"><h2>Kargo saati ve süresi</h2><p class="sub">Ürün sayfalarındaki "Bugün kargoda" yazısı bu ayara göre kendiliğinden değişir (Türkiye saatiyle). Tek tek ürünlerde değişiklik yapmanıza gerek yok.</p>' +
        '<label class="chk"><input type="checkbox" data-b="S.settings.ship.on" data-bool="1"' + (sh.on !== false ? ' checked' : '') + '> Saate göre kargo yazısı gösterilsin</label>' +
        '<div class="grid2"><label class="f"><span>Kargo kesim saati</span><input type="time" data-b="S.settings.ship.cutoff" value="' + esc(sh.cutoff) + '"><small class="hint">Bu saate kadar verilen siparişler aynı gün kargolanır.</small></label>' + fld('Varsayılan hazırlanma süresi (iş günü)', 'S.settings.ship.prep', { type: 'number', num: 1, min: 0, hint: '0 = aynı gün. Kişiye özel ürünlerde ürün sayfasından ayrıca ayarlanır.' }) + '</div>' +
        '<div class="f"><span style="display:block;font-weight:550;margin-bottom:5px;font-size:13px">Kargo çıkış günleri</span><div class="days">' + DN.map(function (d, i) { return '<label class="chk"><input type="checkbox" data-shipday="' + i + '"' + ((sh.days || []).map(Number).indexOf(i) > -1 ? ' checked' : '') + '> ' + d + '</label>'; }).join('') + '</div></div>' +
        fld('Tatil / kargo çıkmayan günler', 'S.settings.ship.holidays', { type: 'area', rows: 2, hint: 'Tarihleri YYYY-AA-GG biçiminde boşlukla veya satır satır yazın. Örn. 2027-01-01' }) +
        '<div class="grid2">' + fld('Saatten önce yazısı', 'S.settings.ship.textToday') + fld('Saatten sonra yazısı', 'S.settings.ship.textTomorrow') + '</div>' + fld('Daha ileri günlerde yazısı', 'S.settings.ship.textDay', { hint: '{gün} yerine gün adı gelir. Örn. "{gün} kargoda"' }) +
        '<label class="chk"><input type="checkbox" data-b="S.settings.ship.countdown" data-bool="1"' + (sh.countdown !== false ? ' checked' : '') + '> "Siparişi X saat Y dk içinde verirseniz" geri sayımını göster</label>' +
        '<div class="shipprev"><span>Şu an müşteri şunu görür:</span><div id="ship-prev">' + shipPrev() + '</div></div></div>';
    }
    function occCard() {
        return '<div class="card"><h2>Hediye kategorileri</h2><p class="sub">"Kime hediye?" seçimi. Ürünlere işaretlenir; ana sayfada "Hediye rehberi" bölümü ve <code>/urunler/?hediye=…</code> bağlantılarıyla müşteriye gösterilir.</p>' + S.occasions.map(function (o, i) { return '<div class="occrow"><input class="occe" data-b="S.occasions.' + i + '.emoji" value="' + esc(o.emoji || '') + '" maxlength="4"><input data-b="S.occasions.' + i + '.name" value="' + esc(o.name) + '"><span class="hint">' + S.products.filter(function (p) { return (p.occasions || []).indexOf(o.id) > -1; }).length + ' ürün</span><button class="btn sm ico dng" data-a="occdel" data-i="' + i + '" title="Sil">✕</button></div>'; }).join('') + '<button class="btn" data-a="occadd">+ Hediye kategorisi ekle</button></div>';
    }
    function optimizeImages() {
        var list = [];
        S.products.forEach(function (p) { p.images.forEach(function (im, i) { if (/^data:image/.test(im) && im.length > 160000) { list.push({ a: p.images, i: i }); } }); (p.options || []).forEach(function (o) { (o.values || []).forEach(function (v) { if (v.image && /^data:image/.test(v.image) && v.image.length > 160000) { list.push({ a: v, i: 'image' }); } }); }); });
        if (!list.length) { toast('Küçültülecek büyük görsel yok. 👍'); return; }
        toast(list.length + ' görsel küçültülüyor…'); var before = 0, after = 0;
        var one = function (k) {
            if (k >= list.length) { return persist().then(function () { toast('Tamamlandı: ' + (before / 1048576).toFixed(1) + ' MB → ' + (after / 1048576).toFixed(1) + ' MB'); renderMain(); }); }
            var it = list[k], src = it.a[it.i];
            return new Promise(function (ok) { var im = new Image(); im.onload = function () { var sc = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); var out = c.toDataURL('image/jpeg', 0.8); before += src.length; if (out.length < src.length) { it.a[it.i] = out; after += out.length; } else { after += src.length; } ok(); }; im.onerror = ok; im.src = src; }).then(function () { return one(k + 1); });
        };
        return one(0);
    }
    function storEst() { if (navigator.storage && navigator.storage.estimate) { navigator.storage.estimate().then(function (e) { var el = $('#stor'); if (el && e.quota) { el.textContent = 'Depolama: ' + (e.usage / 1048576).toFixed(1) + ' MB kullanılıyor (tarayıcı sınırı ~' + Math.round(e.quota / 1048576) + ' MB).'; } }); } }
    function mgGuess(list) {
        var toks = list.map(function (p) { return p.name.split(/\s+/); }), common = toks[0].filter(function (t) { return toks.every(function (a) { return a.indexOf(t) > -1; }); });
        return toks.map(function (a, i) { var d = a.filter(function (t) { return common.indexOf(t) < 0; }).join(' ').trim(); return d || ''; });
    }
    function mgOpen(pick) {
        var g = mgGuess(pick), vals = {};
        pick.forEach(function (p, i) { vals[p.id] = { label: g[i] || ('Seçenek ' + (i + 1)), hex: guessHex(g[i] || '') || '#c9a227' }; });
        MG = { ids: pick.map(function (p) { return p.id; }), main: pick[0].id, name: 'Renk', after: 'del', vals: vals };
    }
    function mgPanel() {
        var list = MG.ids.map(function (id) { return S.products.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean), isC = /renk|color/i.test(MG.name);
        return '<div class="bulkp mgp"><b>İlanları birleştir</b><p class="sub" style="margin:0;flex:1 1 100%">Seçili ilanlar tek ilan olur; her biri bir seçenek değeri (örn. renk) olarak eklenir. Her ilanın görseli o seçenek seçilince gösterilir, fiyat farkı ve stok korunur. <b>Ana ilan</b> sayfa başlığını, açıklamayı ve diğer ayarları taşır.</p>' +
            '<label class="f" style="flex:1 1 200px"><span>Seçenek adı</span><input id="mg-name" list="mg-dl" value="' + esc(MG.name) + '"><datalist id="mg-dl"><option value="Renk"><option value="Model"><option value="Beden"><option value="Boyut"><option value="Uzunluk"><option value="Kaplama"></datalist></label>' +
            '<div class="mgl" style="flex:1 1 100%">' + list.map(function (p) { var v = MG.vals[p.id]; return '<div class="mgr"><label class="mgm" title="Ana ilan"><input type="radio" name="mgmain" data-a="mgmain" data-id="' + esc(p.id) + '"' + (MG.main === p.id ? ' checked' : '') + '><small>Ana</small></label>' + thumb(p) + '<div class="mgn"><b>' + esc(p.name) + '</b><small>' + money(p.price) + ' TL · ' + (p.stock || 0) + ' adet' + (p.ty && p.ty.barcode ? ' · ' + esc(p.ty.barcode) : '') + '</small></div><input class="mgv" data-mg="label:' + esc(p.id) + '" value="' + esc(v.label) + '" placeholder="' + esc(MG.name) + ' adı (örn. Siyah)">' + (isC ? '<input type="color" class="mgc" data-mg="hex:' + esc(p.id) + '" value="' + esc(v.hex) + '">' : '') + '</div>'; }).join('') + '</div>' +
            '<label class="f" style="flex:1 1 220px"><span>Birleşince diğer ilanlar</span><select id="mg-after"><option value="del"' + (MG.after === 'del' ? ' selected' : '') + '>Silinsin (geri alınabilir)</option><option value="draft"' + (MG.after === 'draft' ? ' selected' : '') + '>Taslağa alınsın</option></select></label>' +
            '<small style="flex:1 1 100%;color:#7b7466">Not: Ana ilan dışındaki ilanların kendi kişiselleştirme seçenekleri aktarılmaz. İlan görselleri ana ilana eklenir.</small>' +
            '<button class="btn sm pri" data-a="mgapply">Birleştir (' + list.length + ' ilan → 1)</button><button class="btn sm" data-a="mgcancel">Vazgeç</button></div>';
    }
    function mgApply() {
        var list = MG.ids.map(function (id) { return S.products.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean), main = list.filter(function (x) { return x.id === MG.main; })[0], rest = list.filter(function (x) { return x !== main; });
        var name = (MG.name || '').trim(); if (!name) { toast('Seçenek adı yazın.'); return; }
        var labs = list.map(function (x) { return (MG.vals[x.id].label || '').trim(); }); if (labs.some(function (l) { return !l; }) || labs.some(function (l, i) { return labs.indexOf(l) !== i; })) { toast('Her ilan için farklı bir seçenek adı yazın.'); return; }
        MGUNDO = { main: JSON.parse(JSON.stringify(main)), removed: rest.map(function (x) { return JSON.parse(JSON.stringify(x)); }), idx: S.products.indexOf(main) };
        var isC = /renk|color/i.test(name), minP = Math.min.apply(null, list.map(function (x) { return +x.price || 0; }));
        var mk = function (x) { var v = MG.vals[x.id], t = x.ty || {}; var o = { label: v.label.trim(), sub: '', price: Math.round(((+x.price || 0) - minP) * 100) / 100, hex: isC ? v.hex : '', stock: +x.stock || 0, barcode: t.barcode || (allBarcodes(x)[0] || '') }; if (x.images[0]) { o.image = x.images[0]; } return o; };
        var opt = (main.options || []).filter(function (o) { return (o.type === 'select' || o.type === 'color') && o.name.toLowerCase() === name.toLowerCase(); })[0], oldMain = +main.price || 0;
        if (opt) {
            opt.values.forEach(function (v) { v.price = Math.round((oldMain + (+v.price || 0) - minP) * 100) / 100; });
            rest.forEach(function (x) { opt.values.push(mk(x)); });
        } else {
            var vals = list.map(mk); main.options = [{ name: name, type: isC ? 'color' : 'select', required: true, placeholder: '', maxLength: 0, help: '', role: 'none', values: vals }].concat(main.options || []);
        }
        rest.forEach(function (x) { x.images.forEach(function (im) { if (main.images.indexOf(im) < 0) { main.images.push(im); } }); main.compare = Math.max(+main.compare || 0, +x.compare || 0); });
        main.price = minP; if (main.compare && main.compare <= minP) { main.compare = 0; } syncStock(main);
        var rid = rest.map(function (x) { return x.id; });
        if (MG.after === 'del') { S.products = S.products.filter(function (x) { return rid.indexOf(x.id) < 0; }); } else { rest.forEach(function (x) { x.active = false; }); }
        S.products.forEach(function (x) { if (x.related) { x.related = x.related.filter(function (r) { return rid.indexOf(r) < 0; }); } });
        var D = S.discounts || {}; ['coupons', 'auto', 'campaigns'].forEach(function (k) { (D[k] || []).forEach(function (d) { if (d.prods) { d.prods = d.prods.map(function (r) { return rid.indexOf(r) > -1 ? main.id : r; }).filter(function (r, i, a) { return a.indexOf(r) === i; }); } }); });
        MGUNDO.after = MG.after; MG = null; BP = ''; q.sel = {};
        return persist().then(function () { toast(list.length + ' ilan tek ilanda birleştirildi.'); renderMain(); });
    }
    function mgUndo() {
        if (!MGUNDO) { return; } var u = MGUNDO, i = S.products.map(function (x) { return x.id; }).indexOf(u.main.id);
        if (i > -1) { S.products[i] = u.main; }
        u.removed.forEach(function (r) { var j = S.products.map(function (x) { return x.id; }).indexOf(r.id); if (j > -1) { S.products[j] = r; } else { S.products.splice(Math.min(u.idx + 1, S.products.length), 0, r); } });
        MGUNDO = null; return persist().then(function () { toast('Birleştirme geri alındı.'); renderMain(); });
    }
    function mgBanner() { return MGUNDO ? '<div class="note" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 12px"><span><b>' + esc(MGUNDO.main.name) + '</b> ilanı birleştirildi.</span><button class="btn sm" data-a="mgundo">Geri al</button></div>' : ''; }
    function bsetOpts() {
        var o = '<option value="">Şablon uygula…</option>';
        if (S.optSets.length) { o += '<optgroup label="Kişiselleştirme şablonu ekle">' + S.optSets.map(function (x) { return '<option value="os:' + esc(x.id) + '">' + esc(x.name) + '</option>'; }).join('') + '<option value="os-clear">Şablon bağlantılarını kaldır</option></optgroup>'; }
        if (S.contentSets.length) { o += '<optgroup label="İçerik şablonu">' + S.contentSets.map(function (x) { return '<option value="cs:' + esc(x.id) + '">' + esc(x.name) + '</option>'; }).join('') + '<option value="cs-clear">İçerik şablonunu kaldır</option></optgroup>'; }
        var pv = (S.previewTypes || []).filter(function (x) { return !x.hidden; });
        if (pv.length) { o += '<optgroup label="Önizleme türü">' + pv.map(function (x) { return '<option value="pv:' + esc(x.id) + '">' + esc(x.name) + '</option>'; }).join('') + '</optgroup>'; }
        return o;
    }
    function bulkPanel() {
        if (BP === 'p') {
            return '<div class="bulkp"><b>Toplu fiyat güncelleme</b><select id="bp-op"><option value="pup">% zam</option><option value="pdn">% indirim</option><option value="add">+ TL ekle</option><option value="sub">− TL düş</option><option value="set">Sabit fiyat yap</option></select><input type="number" id="bp-val" min="0" step="0.01" placeholder="Değer"><select id="bp-rd"><option value="">Yuvarlama yok</option><option value="90">Sonu ,90</option><option value="99">Sonu ,99</option><option value="int">Tam TL</option></select><label class="chk"><input type="checkbox" id="bp-cmp"> İndirimde eski fiyatı üstü çizili göster</label><button class="btn sm pri" data-a="bpapply">Uygula</button><button class="btn sm" data-a="bpanel" data-k="">Kapat</button></div>';
        }
        if (BP === 'g') { return '<div class="bulkp"><b>Toplu hediye paketi</b><select id="bg-op"><option value="on">Seçili ürünlerde aç</option><option value="off">Seçili ürünlerde kapat</option><option value="fee">Sadece ücreti güncelle</option></select><input type="number" id="bg-fee" min="0" step="1" placeholder="Ücret (TL)" value="' + (+S.settings.giftFee || '') + '"><label class="chk"><input type="checkbox" id="bg-note" checked> Hediye notu da açık olsun</label><button class="btn sm pri" data-a="bgapply">Uygula</button><button class="btn sm" data-a="bpanel" data-k="">Kapat</button></div>'; }
        if (BP === 'h') { return '<div class="bulkp"><b>Toplu hazırlanma süresi</b><input type="text" id="bh-val" placeholder="İş günü (boş = genel ayar)" style="max-width:220px"><small>0 = aynı gün, 2 = 2 iş günü</small><button class="btn sm pri" data-a="bhapply">Uygula</button><button class="btn sm" data-a="bpanel" data-k="">Kapat</button></div>'; }
        if (BP === 'm' && MG) { return mgPanel(); }
        return '<div class="bulkp"><b>Toplu stok güncelleme</b><select id="bs-op"><option value="set">Stoğu şu yap</option><option value="add">Stoğa ekle</option><option value="sub">Stoktan düş</option></select><input type="number" id="bs-val" min="0" step="1" placeholder="Adet"><small>Beden/renk bazlı stok takibi olan ürünler atlanır.</small><button class="btn sm pri" data-a="bsapply">Uygula</button><button class="btn sm" data-a="bpanel" data-k="">Kapat</button></div>';
    }
    function bulkPrice(pick) {
        var op = $('#bp-op').value, val = parseFloat($('#bp-val').value), rd = $('#bp-rd').value, cmp = $('#bp-cmp').checked;
        if (isNaN(val) || val < 0) { toast('Geçerli bir değer girin.'); return; }
        var n = 0;
        pick.forEach(function (p) {
            var old = +p.price || 0, v = old;
            if (op === 'pup') { v = old * (1 + val / 100); } else if (op === 'pdn') { v = old * (1 - val / 100); } else if (op === 'add') { v = old + val; } else if (op === 'sub') { v = old - val; } else { v = val; }
            if (rd === 'int') { v = Math.round(v); } else if (rd) { v = Math.floor(v) + parseInt(rd, 10) / 100; } else { v = Math.round(v * 100) / 100; }
            v = Math.max(0, v); if (v === old) { return; }
            if (cmp && v < old) { p.compare = old; } else if (v >= (+p.compare || 0)) { p.compare = 0; }
            p.price = v; n++;
        });
        BP = ''; return persist().then(function () { toast(n + ' ürünün fiyatı güncellendi.'); renderMain(); });
    }
    function bulkStock(pick) {
        var op = $('#bs-op').value, val = parseInt($('#bs-val').value, 10), n = 0, sk = 0;
        if (isNaN(val) || val < 0) { toast('Geçerli bir adet girin.'); return; }
        pick.forEach(function (p) { if (p.stockTracked) { sk++; return; } var o = +p.stock || 0; p.stock = Math.max(0, op === 'set' ? val : op === 'add' ? o + val : o - val); n++; });
        BP = ''; return persist().then(function () { toast(n + ' ürünün stoğu güncellendi.' + (sk ? ' ' + sk + ' ürün atlandı.' : '')); renderMain(); });
    }
    function bulkGift(pick) {
        var op = $('#bg-op').value, fee = parseFloat($('#bg-fee').value), nt = $('#bg-note').checked;
        if (op !== 'off' && (isNaN(fee) || fee < 0)) { if (op === 'fee') { toast('Geçerli bir ücret girin.'); return; } fee = 0; }
        pick.forEach(function (p) { p.gift = p.gift || { on: false, fee: 0, note: true }; if (op === 'on') { p.gift.on = true; p.gift.fee = fee; p.gift.note = nt; } else if (op === 'off') { p.gift.on = false; } else { p.gift.fee = fee; } });
        BP = ''; return persist().then(function () { toast(pick.length + ' üründe hediye paketi güncellendi.'); renderMain(); });
    }
    function bulkDup(pick) {
        pick.forEach(function (p) {
            var c = JSON.parse(JSON.stringify(p)); c.id = 'p' + Date.now().toString(36) + Math.floor(Math.random() * 999); c.name = p.name + ' (kopya)'; c.active = false; delete c.ty; delete c.slug;
            (c.options || []).forEach(function (o) { (o.values || []).forEach(function (v) { delete v.barcode; }); });
            S.products.push(c); q.sel[c.id] = 0; delete q.sel[c.id];
        });
        q.sel = {}; return persist().then(function () { toast(pick.length + ' ürün taslak olarak çoğaltıldı.'); renderMain(); });
    }
    function bulkTpl(pick, v) {
        var k = v.split(':')[0], id = v.slice(k.length + 1), t = '';
        pick.forEach(function (p) {
            if (k === 'os') { p.optSets = p.optSets || []; if (p.optSets.indexOf(id) < 0) { p.optSets.push(id); } }
            else if (v === 'os-clear') { p.optSets = []; }
            else if (k === 'cs') { p.contentSet = id; }
            else if (v === 'cs-clear') { delete p.contentSet; }
            else if (k === 'pv') { var tp = S.previewTypes.filter(function (x) { return x.id === id; })[0]; if (tp) { p.preview = { kind: tp.kind, shape: tp.shape, tpl: tp.id }; if (tp.shape === 'locket' && tp.kind === 'photo') { p.preview.sides = (tp.sides || ['photo', 'photo']).slice(); } syncSides(p); syncSlots(p); } }
        });
        return persist().then(function () { toast(pick.length + ' ürüne şablon uygulandı.'); renderMain(); });
    }
    function bulk(el) {
        var a = el.dataset.a, ids = Object.keys(q.sel), done = function (m) { return persist().then(function () { toast(m); $('#plist').innerHTML = prodTable(); }); };
        if (a === 'psall') { var l = prodFiltered(); if (el.checked) { l.forEach(function (p) { q.sel[p.id] = 1; }); } else { l.forEach(function (p) { delete q.sel[p.id]; }); } $('#plist').innerHTML = prodTable(); return; }
        if (a === 'bclear') { q.sel = {}; BP = ''; $('#plist').innerHTML = prodTable(); return; }
        if (a === 'bpanel') { BP = el.dataset.k; renderMain(); return; }
        if (a === 'mgundo') { mgUndo(); return; }
        if (a === 'mgsug') { var gr = dupGroups()[+el.dataset.k]; if (!gr) { return; } q.sel = {}; gr.forEach(function (x) { q.sel[x.id] = 1; }); mgOpen(gr); BP = 'm'; renderMain(); window.scrollTo(0, 0); return; }
        if (a === 'mgcancel') { MG = null; BP = ''; renderMain(); return; }
        if (a === 'mgmain') { MG.main = el.dataset.id; return; }
        if (a === 'mgapply') { mgApply(); return; }
        if (a === 'bmerge') { var mp = S.products.filter(function (x) { return q.sel[x.id]; }); if (mp.length < 2) { toast('Birleştirmek için en az 2 ilan seçin.'); return; } mgOpen(mp); BP = 'm'; renderMain(); return; }
        if (a === 'pclear') { q.s = q.st = q.cat = q.src = ''; renderMain(); return; }
        if (!ids.length) { return; }
        var pick = S.products.filter(function (p) { return q.sel[p.id]; });
        if (a === 'bpapply') { bulkPrice(pick); return; }
        if (a === 'bsapply') { bulkStock(pick); return; }
        if (a === 'bdupl') { bulkDup(pick); return; }
        if (a === 'bgapply') { bulkGift(pick); return; }
        if (a === 'bshort') { var sn = 0; pick.forEach(function (p) { if (!p.shortName) { p.shortName = suggestShort(p.name); sn++; } }); BP = ''; persist().then(function () { toast(sn + ' ürüne kısa ad önerildi (düzenleyebilirsiniz).'); renderMain(); }); return; }
        if (a === 'bhapply') { var hv = $('#bh-val').value.trim(); pick.forEach(function (p) { if (hv === '') { delete p.prepDays; } else { p.prepDays = hv; } }); BP = ''; persist().then(function () { toast(pick.length + ' ürünün hazırlanma süresi güncellendi.'); renderMain(); }); return; }
        if (a === 'bpub') { pick.forEach(function (p) { p.active = true; }); done(pick.length + ' ürün yayına alındı.'); }
        else if (a === 'bdraft') { pick.forEach(function (p) { p.active = false; }); done(pick.length + ' ürün taslağa alındı.'); }
        else if (a === 'bdel') { if (!confirm(pick.length + ' ürün kalıcı olarak silinsin mi? Bu işlem geri alınamaz.')) { return; } S.products = S.products.filter(function (p) { return !q.sel[p.id]; }); q.sel = {}; done(pick.length + ' ürün silindi.'); }
    }
    function onClick(e) {
        if (hlHandle(e)) { return; }
        if (e.target.closest('[data-nogo]')) { var ck = e.target.closest('[data-psel]'); if (ck) { if (ck.checked) { q.sel[ck.dataset.psel] = 1; } else { delete q.sel[ck.dataset.psel]; } $('#plist').innerHTML = prodTable(); } return; }
        var go = e.target.closest('[data-go]'); if (go) { location.hash = go.dataset.go; return; }
        var ba = e.target.closest('[data-a]'); if (ba && /^(psall|bpub|bdraft|bdel|bclear|pclear|bpanel|bpapply|bsapply|bdupl|bgapply|bshort|bhapply|mgsug|mgundo|mgcancel|mgmain|mgapply|bmerge)$/.test(ba.dataset.a)) { bulk(ba); return; }
        var tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; renderMain(); return; }
        var dt = e.target.closest('[data-dtab]'); if (dt) { dtab = dt.dataset.dtab; renderMain(); return; }
        var el = e.target.closest('[data-a]'); if (!el || el.tagName === 'INPUT') { return; }
        var a = el.dataset.a, i = parseInt(el.dataset.i, 10), d = parseInt(el.dataset.d, 10), path = el.dataset.path;
        e0 = e; if (/^(pvt|dz)/.test(a) && pvAction(a, el)) { return; }
        if (/^ord/.test(a) && ordActions(a, el)) { return; }
        if (a === 'cmdk') { cmdkOpen(); return; }
        if (/^(os|cs|tptab)/.test(a) && setActions(a, el)) { return; }
        if (a === 'shortsuggest') { cur.shortName = suggestShort(cur.name || ''); mark(); renderMain(); return; }
        if (a === 'optimg') { optimizeImages(); return; }
        if (a === 'occadd') { var on = prompt('Kategori adı (örn. Öğretmene):'); if (!on) { return; } var os2 = slugify(on); S.occasions.push({ id: 'o' + Date.now().toString(36), name: on.trim(), slug: os2, emoji: '🎁' }); mark(); renderMain(); return; }
        if (a === 'occdel') { var od = S.occasions.splice(i, 1)[0]; S.products.forEach(function (p) { if (p.occasions) { p.occasions = p.occasions.filter(function (x) { return x !== od.id; }); } }); mark(); renderMain(); return; }
        if (a === 'addsec') {
            var hb = (S.blocks.home = S.blocks.home || []), k = el.dataset.k, id = 'b' + Date.now().toString(36), nb;
            if (k === 'occ') { nb = { id: id, type: 'occasions', slot: 'after-best', title: 'Kime hediye arıyorsunuz?' }; } else if (k === 'insta') { nb = { id: id, type: 'insta', slot: 'after-reviews', title: 'Instagram\'da biz', handle: '', images: [] }; } else { nb = { id: id, type: 'products', slot: 'after-best', title: k === 'sale' ? 'İndirimdeki Ürünler' : 'Yeni Gelenler', source: k, ids: [], count: 4, cols: 4, linkText: 'Tümünü Gör →', link: '/urunler/' }; }
            hb.push(nb); mark(); toast('Bölüm ana sayfaya eklendi. Kaydedince yayında.'); return;
        }
        if (a === 'reladd') { var rv = $('#rel-pick').value; if (rv) { cur.related = (cur.related || []).concat([rv]); mark(); renderMain(); } return; }
        if (a === 'reldel') { cur.related = (cur.related || []).filter(function (x) { return x !== el.dataset.id; }); mark(); renderMain(); return; }
        if (/^(d(new|tog|dup|del|pad|pde))/.test(a) && dActions(a, el)) { return; }
        if (a === 'pgback') { PG = -1; renderMain(); return; }
        if (a === 'pgedit') { PG = i; tab = 'all'; renderMain(); return; }
        if (a === 'pgtab') { tab = el.dataset.t; PG = -1; renderMain(); return; }
        if (a === 'pgvis' || a === 'pgvisp') { var pth = a === 'pgvis' ? S.pages[i].path : el.dataset.p; var go2 = function () { EDT.page = pth; location.hash = '#/editor'; }; if (dirty) { persist().then(function () { unmark(); go2(); }); } else { go2(); } return; }
        if (a === 'pgnew') { pgNew(); return; }
        if (a === 'pgdup') { var c2 = JSON.parse(JSON.stringify(S.pages[i])), nb = S.pages[i].slug + '-kopya'; while (S.pages.some(function (x) { return x.slug === nb; })) { nb += '-2'; } c2.slug = nb; c2.path = '/sayfa/?s=' + nb; c2.menuTitle = (c2.menuTitle || c2.title) + ' (kopya)'; c2.title = c2.menuTitle; c2.type = c2.type === 'custom' ? 'custom' : 'info'; if (S.blocks && S.blocks['sayfa/' + S.pages[i].slug]) { S.blocks['sayfa/' + nb] = JSON.parse(JSON.stringify(S.blocks['sayfa/' + S.pages[i].slug])); } S.pages.splice(i + 1, 0, c2); mark(); renderMain(); return; }
        if (a === 'pgmenu') { var pg2 = S.pages[i], arr2 = S[el.dataset.t]; if (arr2.some(function (m) { return m.url === pg2.path; })) { toast('Zaten menüde var.'); return; } arr2.push({ label: pg2.menuTitle || pg2.title, url: pg2.path }); mark(); toast('Eklendi. Kaydet\'e basmayı unutmayın.'); return; }
        if (a === 'pwainstall') { if (PWA) { PWA.prompt(); PWA = null; } return; }
        if (a === 'ghconn') { ghConnect(); return; }
        if (a === 'ghsync') { syncPush(true); return; }
        if (a === 'ghoff') { if (confirm('Bu cihazın GitHub bağlantısı kaldırılsın mı? (Veriler silinmez.)')) { ghSave(null); smetaSet({}); chip('', ''); renderMain(); } return; }
        if (a === 'mkhash') { var pw = $('#npw').value; if (pw.length < 14) { toast('Şifre en az 14 karakter olmalı.'); return; } mkHash(pw).then(function (h) { var t = $('#nph'); t.value = h; t.hidden = false; t.select(); $('#npw').value = ''; }); return; }
        if (a === 'save') { save(); return; }
        if (a === 'discard') { dbGet().then(function (s) { S = merge(s); unmark(); if (curNew) { location.hash = '#/products'; } else { route(); } }); return; }
        if (a === 'logout') { try { sessionStorage.removeItem('sa-admin'); } catch (x) { } location.reload(); return; }
        var changed = true;
        if (a === 'imove') { move(cur.images, i, d); } else if (a === 'idel') { cur.images.splice(i, 1); }
        else if (a === 'oadd') { var oa = OA(el); oa.push(OPT[el.dataset.t]()); OOPEN[OROOT(el) + '.' + (oa.length - 1)] = true; }
        else if (a === 'otog') { OOPEN[el.dataset.k] = !OOPEN[el.dataset.k]; renderMain(); return; }
        else if (a === 'odel') { if (!confirm('Bu seçenek silinsin mi?')) { return; } OA(el).splice(i, 1); }
        else if (a === 'omove') { move(OA(el), i, d); }
        else if (a === 'vadd') { var o = OA(el)[i]; o.values.push({ label: '', sub: '', price: 0, hex: o.type === 'color' ? '#cccccc' : '' }); }
        else if (a === 'vmove') { move(OA(el)[i].values, parseInt(el.dataset.j, 10), d); }
        else if (a === 'vpick') { setp(el.dataset.path, cur.images[+el.dataset.n]); }
        else if (a === 'vdel') { OA(el)[i].values.splice(parseInt(el.dataset.j, 10), 1); }
        else if (a === 'lmove') { move(getp(path), i, d); } else if (a === 'ldel') { getp(path).splice(i, 1); } else if (a === 'ladd') { getp(path).push({ label: '', url: '/' }); }
        else if (a === 'clearimg') { setp(path, ''); }
        else if (a === 'radd') { S.cms.reviews.push({ name: 'Müşteri', text: '', stars: 5 }); }
        else if (a === 'rdel') { S.cms.reviews.splice(i, 1); }
        else if (a === 'dcat') { var arr = S.discounts[el.dataset.k][i].cats, ix = arr.indexOf(el.dataset.slug); if (ix > -1) { arr.splice(ix, 1); } else { arr.push(el.dataset.slug); } }
        else if (a === 'secadd') { S.pages[i].sections.push({ t: 'Yeni bölüm', p: '' }); }
        else if (a === 'secdel') { S.pages[i].sections.splice(parseInt(el.dataset.j, 10), 1); }
        else if (a === 'pgdel') { if (!confirm('"' + S.pages[i].title + '" sayfası silinsin mi? Menülerdeki bağlantıyı da kaldırmayı unutmayın.')) { return; } S.pages.splice(i, 1); PG = -1; }
        else if (a === 'catadd') { var nm = prompt('Kategori adı:'); if (!nm) { return; } var sl = slugify(nm); while (S.cats.some(function (c) { return c.slug === sl; })) { sl += '-2'; } S.cats.push({ slug: sl, name: nm, parent: '' }); }
        else if (a === 'catdel') { var c = S.cats[i]; if (!confirm('"' + c.name + '" silinsin mi? Bu kategorideki ürünler kategorisiz kalır.')) { return; } S.products.forEach(function (p) { if (p.category === c.slug) { p.category = ''; } }); S.cats.forEach(function (x) { if (x.parent === c.slug) { x.parent = ''; } }); S.cats.splice(i, 1); }
        else if (a === 'dup') { var cp = clone(cur); cp.name += ' (kopya)'; var base = cp.id + '-kopya', id = base, n = 2; while (S.products.some(function (p) { return p.id === id; })) { id = base + n++; } cp.id = id; cp.active = false; S.products.unshift(cp); persist().then(function () { toast('Ürün çoğaltıldı (taslak olarak).'); location.hash = '#/products/' + id; }); return; }
        else if (a === 'delprod') { if (!confirm('"' + cur.name + '" kalıcı olarak silinsin mi?')) { return; } S.products.splice(S.products.indexOf(cur), 1); persist().then(function () { unmark(); toast('Ürün silindi.'); location.hash = '#/products'; }); return; }
        else if (a === 'export') { try { localStorage.setItem('sa-bk', String(Date.now())); } catch (x) { } var out = { v: 3 }; KEYS.forEach(function (k) { out[k] = S[k]; }); ordGet().then(function (od) { out.orders = od; var pw = prompt('Yedek şifresi (önerilir — müşteri bilgileri içerir). Şifresiz kaydetmek için boş bırakın:') || ''; if (!pw) { saveFile(JSON.stringify(out), 'steelart-yedek.json'); return; } if (pw.length < 8) { toast('Şifre en az 8 karakter olmalı.'); return; } encBackup(out, pw).then(function (e) { saveFile(JSON.stringify(e), 'steelart-yedek-sifreli.json'); }); }); return; }
        else if (a === 'reset') { if (!confirm('Tüm değişiklikler silinip varsayılan içeriğe dönülsün mü?')) { return; } dbDel().then(function () { S = merge(null); unmark(); toast('Varsayılana dönüldü.'); route(); }); return; }
        else { changed = false; }
        if (changed) { mark(); renderMain(); }
    }
    function onFile(e) {
        var el = e.target, a = el.dataset && el.dataset.a; if (!a || el.type !== 'file' || !el.files.length) { return; }
        if (a === 'addimgs') {
            Promise.all(Array.prototype.map.call(el.files, function (f) { return fileToData(f, 1200); })).then(function (list) { list.filter(Boolean).forEach(function (u) { cur.images.push(u); }); mark(); renderMain(); });
        } else if (a === 'upload') {
            fileToData(el.files[0], 1600).then(function (u) { if (u) { setp(el.dataset.path, u); mark(); renderMain(); } });
        } else if (a === 'import') {
            var fr = new FileReader(); fr.onload = function () { function ap(j) { try { if (j.v !== 3) { throw 0; } if (j.orders && j.orders.length) { ORD = j.orders; ordPut(); } S = merge(j); mark(); toast('Yedek yüklendi. Kaydet\'e basarak onaylayın.'); renderMain(); } catch (x) { toast('Geçersiz yedek dosyası.'); } } var j0; try { j0 = JSON.parse(fr.result); } catch (x) { toast('Geçersiz yedek dosyası.'); return; } if (j0.enc) { var pw = prompt('Yedek şifresi:'); if (!pw) { return; } decBackup(j0, pw).then(ap, function () { toast('Şifre hatalı veya dosya bozuk.'); }); } else { ap(j0); } }; fr.readAsText(el.files[0]);
        }
    }


    /* ---------- Görsel düzenleyici ---------- */
    /* ---------- Görsel düzenleyici: yazı, görsel ve bloklar ---------- */
    var YN = [[true, 'Evet'], [false, 'Hayır']];
    var SLOT_TR = { top: 'Sayfanın en üstü', 'after-hero': 'Ana banner\'dan sonra', 'after-cats': 'Kategorilerden sonra', 'after-trust': 'Güven şeridinden sonra', 'after-best': 'Öne çıkan ürünlerden sonra', 'after-banners': 'Kampanya bannerlarından sonra', 'after-reviews': 'Müşteri yorumlarından sonra', bottom: 'Sayfanın en altı' };
    var BKS = {
        banner: { n: 'Banner', d: 'Görselli, yazılı büyük alan', f: [['image', 'Görsel / GIF', 'image'], ['title', 'Başlık', 'area', 2], ['text', 'Açıklama', 'area', 2], ['btn', 'Buton yazısı', 'text'], ['link', 'Buton bağlantısı', 'link'], ['height', 'Yükseklik', 'sel', [['s', 'Küçük'], ['m', 'Orta'], ['l', 'Büyük']]], ['align', 'Yazı hizası', 'sel', [['left', 'Sol'], ['center', 'Orta'], ['right', 'Sağ']]], ['overlay', 'Görselin üstüne koyuluk (%)', 'num', 0, 85], ['full', 'Ekranın tamamına yay', 'chk']] },
        image: { n: 'Görsel / GIF', d: 'Tek resim veya hareketli GIF', f: [['image', 'Görsel / GIF', 'image'], ['alt', 'Alt yazı (erişilebilirlik)', 'text'], ['caption', 'Görsel altı yazı', 'text'], ['link', 'Tıklayınca gidilecek bağlantı', 'link'], ['full', 'Ekranın tamamına yay', 'chk']] },
        video: { n: 'Video', d: 'YouTube, Vimeo veya .mp4', f: [['src', 'Video bağlantısı', 'video'], ['poster', 'Kapak görseli (yalnızca .mp4)', 'image'], ['caption', 'Video altı yazı', 'text'], ['autoplay', 'Otomatik oynat (sessiz, döngü — GIF gibi)', 'chk']] },
        text: { n: 'Yazı', d: 'Başlık ve paragraf', f: [['title', 'Başlık', 'text'], ['text', 'Metin', 'area', 6], ['align', 'Hiza', 'sel', [['left', 'Sol'], ['center', 'Orta'], ['right', 'Sağ']]], ['bg', 'Arka plan', 'sel', [['none', 'Yok'], ['cream', 'Krem'], ['dark', 'Koyu']]], ['btn', 'Buton yazısı (isteğe bağlı)', 'text'], ['link', 'Buton bağlantısı', 'link']] },
        products: { n: 'Ürün kartları', d: 'Ürünleri kartlarla göster', f: [['title', 'Başlık', 'text'], ['source', 'Hangi ürünler?', 'src'], ['ids', 'Ürünleri seçin', 'ids'], ['count', 'Kaç ürün', 'num', 1, 12], ['cols', 'Yan yana', 'sel', [[2, '2 sütun'], [3, '3 sütun'], [4, '4 sütun'], [5, '5 sütun']]], ['linkText', '"Tümünü gör" yazısı (boşsa gizli)', 'text'], ['link', '"Tümünü gör" bağlantısı', 'link']] },
        reviews: { n: 'Müşteri yorumları', d: 'Gerçek Trendyol/müşteri yorumları', f: [['title', 'Başlık', 'text'], ['count', 'Kaç yorum', 'num', 1, 9], ['pid', 'Hangi ürünün yorumları?', 'pid']] },
        imagetext: { n: 'Görsel + yazı', d: 'Yan yana görsel ve metin', f: [['image', 'Görsel / GIF', 'image'], ['title', 'Başlık', 'text'], ['text', 'Metin', 'area', 4], ['btn', 'Buton yazısı', 'text'], ['link', 'Buton bağlantısı', 'link'], ['side', 'Görsel hangi tarafta', 'sel', [['left', 'Solda'], ['right', 'Sağda']]]] },
        gallery: { n: 'Galeri', d: 'Birden çok görsel', f: [['title', 'Başlık (isteğe bağlı)', 'text'], ['images', 'Görseller', 'images'], ['cols', 'Yan yana', 'sel', [[2, '2'], [3, '3'], [4, '4']]]] },
        faq: { n: 'Sık sorulan sorular', d: 'Açılır kapanır sorular', f: [['title', 'Başlık', 'text'], ['items', 'Sorular', 'area', 7, 'Her satır: soru|cevap']] },
        spacer: { n: 'Boşluk', d: 'Bölümler arası boşluk', f: [['height', 'Yükseklik (px)', 'num', 8, 240]] },
        occasions: { n: 'Hediye rehberi', d: 'Kime hediye? kutucukları', f: [['title', 'Başlık', 'text']] },
        insta: { n: 'Instagram akışı', d: 'Görsel ızgarası + takip düğmesi', f: [['title', 'Başlık', 'text'], ['handle', 'Kullanıcı adı (isteğe bağlı)', 'text'], ['images', 'Görseller (en fazla 8)', 'images']] },
        html: { n: 'Özel kod', d: 'Instagram, harita vb. HTML', f: [['code', 'HTML kodu', 'area', 7]] }
    };
    function bkDefault(type) {
        var id = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        var d = {
            banner: { title: 'Yeni kampanya', text: 'Kısa bir açıklama yazın.', btn: 'Keşfet', link: '/urunler/', height: 'm', align: 'left', overlay: 35, image: '', full: false }, image: { image: '', alt: '', link: '', caption: '', full: false },
            video: { src: '', poster: '', caption: '', autoplay: false }, text: { title: 'Başlık', text: 'Metninizi buraya yazın.', align: 'left', bg: 'none', btn: '', link: '' },
            products: { title: 'Ürünlerimiz', source: 'featured', ids: [], count: 4, cols: 4, linkText: 'Tümünü Gör →', link: '/urunler/' }, reviews: { title: 'Müşteri Yorumları', count: 3, pid: '' },
            imagetext: { image: '', title: 'Başlık', text: 'Açıklama yazın.', btn: '', link: '', side: 'left' }, gallery: { title: '', images: [], cols: 3 }, occasions: { title: 'Kime hediye arıyorsunuz?' }, insta: { title: 'Instagram\'da biz', handle: '', images: [] },
            faq: { title: 'Sık Sorulan Sorular', items: 'Kargo ne kadar sürer?|1-3 iş günü içinde kargoya verilir.\nİade yapabilir miyim?|14 gün içinde iade edebilirsiniz.' }, spacer: { height: 40 }, html: { code: '' }
        }[type];
        return Object.assign({ id: id, type: type, slot: 'bottom' }, JSON.parse(JSON.stringify(d)));
    }
    function readData(file, max) {
        return new Promise(function (ok) { if (file.size > max) { toast('Dosya çok büyük (en fazla ' + Math.round(max / 1048576) + ' MB). Bağlantı (URL) kullanmayı deneyin.'); ok(''); return; } var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = function () { ok(''); }; fr.readAsDataURL(file); });
    }
    var SEC_TR = { hero: 'Ana banner', cats: 'Kategoriler', trust: 'Güven şeridi', best: 'Öne çıkan ürünler', banners: 'Kampanya bannerları', reviews: 'Müşteri yorumları', page: 'Sayfanın kendi içeriği' };
    var EDT = { theme: 'a', page: '/', dev: 'd', tab: 'secs' };
    var BIC = { banner: '🖼', image: '📷', video: '🎬', text: '📝', products: '🛍', reviews: '⭐', imagetext: '◧', gallery: '▦', insta: '◎', occasions: '🎁', faq: '❓', spacer: '↕', html: '</>' };
    function layer() {
        S.texts = S.texts || {}; S.imgs = S.imgs || {}; S.blocks = S.blocks || {}; S.layout = S.layout || {}; S.style = S.style || {}; S.themes = S.themes || {};
        var L = (EDT.theme !== 'a' && S.themes[EDT.theme]) ? S.themes[EDT.theme] : S;
        L.texts = L.texts || {}; L.imgs = L.imgs || {}; L.blocks = L.blocks || {}; L.layout = L.layout || {}; L.style = L.style || {}; L.cms = L.cms || {}; L.cms.hide = L.cms.hide || {}; L.catImg = L.catImg || {};
        return L;
    }
    function slotLabel(path) {
        if (path.indexOf('cat:') === 0) { var c = S.cats.filter(function (x) { return x.slug === path.slice(4); })[0]; return 'Kategori görseli' + (c ? ': ' + c.name : ''); }
        return { 'cms.heroImage': 'Ana banner görseli', 'cms.banner1Image': 'Kampanya banner 1 arka planı', 'cms.banner2Image': 'Kampanya banner 2 arka planı', 'cms.listImage': 'Ürünler sayfası banner görseli' }[path] || 'Görsel';
    }
    function slotGet(path) {
        var L = layer();
        if (path.indexOf('cat:') === 0) { var sl = path.slice(4), c = S.cats.filter(function (x) { return x.slug === sl; })[0]; if (EDT.theme !== 'a' && S.themes[EDT.theme] && sl in L.catImg) { return L.catImg[sl]; } return (c && c.image) || ''; }
        return L.cms[path.slice(4)] || '';
    }
    function slotSet(path, v) {
        var L = layer();
        if (path.indexOf('cat:') === 0) { var sl = path.slice(4), c = S.cats.filter(function (x) { return x.slug === sl; })[0]; if (EDT.theme !== 'a' && S.themes[EDT.theme]) { L.catImg[sl] = v; } else if (c) { c.image = v; } }
        else { L.cms[path.slice(4)] = v; }
    }
    function baseOrder(key, blocks) {
        var out = [], home = key === 'home';
        function bs(slot) { blocks.forEach(function (b) { if ((b.slot || 'bottom') === slot) { out.push('bk:' + b.id); } }); }
        if (home) { bs('top'); ['hero', 'cats', 'trust', 'best', 'banners', 'reviews'].forEach(function (k) { out.push('sec:' + k); bs('after-' + k); }); bs('bottom'); }
        else { bs('top'); out.push('sec:page'); bs('bottom'); }
        blocks.forEach(function (b) { if (out.indexOf('bk:' + b.id) < 0) { out.push('bk:' + b.id); } });
        return out;
    }
    function orderOf(key) {
        var L = layer(), blocks = L.blocks[key] || [], base = baseOrder(key, blocks), seen = {}, lay = (L.layout[key] || []).filter(function (k) { if (base.indexOf(k) < 0 || seen[k]) { return false; } seen[k] = 1; return true; });
        if (lay.length < 2) { return base; }
        var out = base.slice(), i = 0; base.forEach(function (k, p) { if (seen[k]) { out[p] = lay[i++]; } });
        return out;
    }
    function snapCodec() {
        var blobs = [], map = {};
        return {
            enc: function (o) { return JSON.stringify(o, function (k, v) { if (typeof v === 'string' && v.length > 1500 && v.slice(0, 5) === 'data:') { if (!(v in map)) { map[v] = blobs.push(v) - 1; } return '\u0001' + map[v]; } return v; }); },
            dec: function (t) { return JSON.parse(t, function (k, v) { return typeof v === 'string' && v.charAt(0) === '\u0001' ? blobs[+v.slice(1)] : v; }); }
        };
    }
    var SNAPK = ['texts', 'imgs', 'blocks', 'layout', 'cms', 'style', 'themes', 'themeNames', 'live', 'cats'];
    function themeIds() { return ['a'].concat(Object.keys(S.themes || {}).filter(function (k) { return S.themes[k]; })); }
    function tName(id) { S.themeNames = S.themeNames || {}; return S.themeNames[id] || (id === 'a' ? 'Ana tema' : id === 'b' ? 'Tema 2' : 'Yeni tema'); }
    function thSelHtml() { return '<select id="ed-thsel" title="Tema">' + themeIds().map(function (id) { return '<option value="' + esc(id) + '"' + (EDT.theme === id ? ' selected' : '') + '>' + esc(tName(id)) + (S.live === id || (id === 'a' && !S.live) ? ' (yayında)' : '') + '</option>'; }).join('') + '</select>'; }

    function initEditor() {
        var fr = $('#ed-fr'), sel = $('#ed-page'), panel = $('#ed-panel'), wrap = $('#ed-wrap'), doc = null, ov = null, bar = null, sBox = null, selB = '', selK = '', cur2 = null, keepY = 0, goTo = '', key = 'home', tmr = 0, hist = [], hi = -1, codec = snapCodec(), dragK = '';
        layer(); sel.value = EDT.page; if (sel.value !== EDT.page) { sel.selectedIndex = 0; EDT.page = sel.value; }
        function L() { return layer(); }
        function list() { return (L().blocks[key] = L().blocks[key] || []); }
        function blk(id) { return list().filter(function (b) { return b.id === id; })[0]; }
        function uid() { return 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
        function say(m) { var s = $('#ed-st'); if (s) { s.textContent = m; } }
        function prodUrl(id) { return window.STORE.products.some(function (d) { return d.id === id; }) ? '/urun/' + id + '/' : '/urun/?s=' + id; }
        function ownKey(id) { return 'urun/' + id; }
        function curProdId() { var m = sel.value.match(/^\/urun\/\?s=(.+)$/) || sel.value.match(/^\/urun\/([^\/?]+)\/?$/); return m ? m[1] : ''; }
        function sampleId() { var ok = S.products.filter(function (x) { return x.active && !L().blocks[ownKey(x.id)]; })[0] || S.products.filter(function (x) { return !L().blocks[ownKey(x.id)]; })[0] || S.products[0]; return ok ? ok.id : ''; }
        function pageUrl() { var p = sel.value === '/urun/' ? prodUrl(sampleId()) : sel.value, u = B + p; return u + (u.indexOf('?') > -1 ? '&' : '?') + 'theme=' + EDT.theme; }

        /* --- Geçmiş (geri al / yinele) --- */
        function snap() { var o = {}; SNAPK.forEach(function (k) { o[k] = S[k]; }); return codec.enc(o); }
        function btns() { var u = $('#ed-undo'), r = $('#ed-redo'); if (u) { u.disabled = hi <= 0; } if (r) { r.disabled = hi >= hist.length - 1; } }
        function commit() { clearTimeout(tmr); mark(); hist = hist.slice(0, hi + 1); hist.push(snap()); if (hist.length > 30) { hist.shift(); } hi = hist.length - 1; btns(); }
        function commitSoon() { mark(); clearTimeout(tmr); tmr = setTimeout(commit, 450); }
        function restore(i) { var o = codec.dec(hist[i]); SNAPK.forEach(function (k) { if (o[k] !== undefined) { S[k] = o[k]; } }); hi = i; mark(); btns(); selB = ''; cur2 = null; reload(); show(); }
        function undo() { if (hi > 0) { restore(hi - 1); } }
        function redo() { if (hi < hist.length - 1) { restore(hi + 1); } }

        function reload(scrollTo) { keepY = doc && doc.defaultView ? doc.defaultView.scrollY : 0; goTo = scrollTo || ''; try { fr.contentWindow.location.reload(); } catch (e) { fr.src = fr.src; } }
        function tabs() {
            var n = list().length, ch = Object.keys(L().texts).length + Object.keys(L().imgs).length;
            $('#ed-tabs').innerHTML = [['secs', 'Bölümler'], ['edit', 'Düzenle'], ['theme', 'Tema'], ['log', 'Değişiklikler' + (ch ? ' (' + ch + ')' : '')]].map(function (t) { return '<a data-et="' + t[0] + '" class="' + (EDT.tab === t[0] ? 'on' : '') + '">' + t[1] + '</a>'; }).join('');
        }
        function show() { tabs(); ({ secs: drawSecs, edit: drawEdit, theme: drawTheme, log: drawLog })[EDT.tab](); topbar(); }
        function topbar() {
            var live = S.live || 'a';
            var tw = $('#ed-thw'); if (tw) { tw.innerHTML = thSelHtml(); }
            var ow = $('#ed-own'); if (ow) {
                var pid = curProdId(), pn = pid && S.products.filter(function (x) { return x.id === pid; })[0];
                if (sel.value === '/urun/') { ow.innerHTML = '<span class="chipst on" title="Burada yaptığınız değişiklikler tüm ürün sayfalarına uygulanır">Tüm ürünlerde ortak</span>'; }
                else if (pid) { ow.innerHTML = L().blocks[ownKey(pid)] ? '<span class="chipst plan">Bu ürüne özel düzen</span><button type="button" class="btn sm" data-own="off">Ortak şablona dön</button>' : '<span class="chipst on">Ortak şablon (tüm ürünler)</span><button type="button" class="btn sm" data-own="on">Sadece bu ürüne özel yap</button>'; }
                else { ow.innerHTML = ''; }
            }
            var tb = $('#ed-live'); if (tb) { tb.innerHTML = '<span class="chipst ' + (live === EDT.theme ? 'on' : 'plan') + '">' + (live === EDT.theme ? 'Yayında' : 'Taslak — sitede görünmüyor') + '</span>'; }
            $$('[data-dv]').forEach(function (b) { b.classList.toggle('on', b.dataset.dv === EDT.dev); });
        }

        /* --- Bölümler: sıralama, ekleme --- */
        function labelOf(k) {
            if (k.indexOf('sec:') === 0) { return { n: SEC_TR[k.slice(4)], s: k === 'sec:page' ? 'Bu sayfanın hazır içeriği' : 'Hazır bölüm' }; }
            var b = blk(k.slice(3)); if (!b) { return { n: k, s: '' }; }
            var d = BKS[b.type] || { n: b.type }; return { n: (BIC[b.type] || '') + ' ' + d.n, s: String(b.title || b.caption || (b.text || '').slice(0, 30) || '').slice(0, 40) };
        }
        function setOrder(ord) {
            var Ly = L(); Ly.layout[key] = ord.slice(); var home = key === 'home', pi = ord.indexOf('sec:page'), last = '';
            ord.forEach(function (k, i) {
                if (k.indexOf('sec:') === 0) { last = k.slice(4); return; }
                var b = blk(k.slice(3)); if (!b) { return; }
                if (home) { b.slot = last ? 'after-' + last : 'top'; } else { b.slot = i < pi ? 'top' : 'bottom'; }
            });
        }
        function moveTo(k, to) {
            var ord = orderOf(key), i = ord.indexOf(k); if (i < 0) { return; } to = Math.max(0, Math.min(ord.length - 1, to)); if (to === i) { return; }
            ord.splice(i, 1); ord.splice(to, 0, k); setOrder(ord); commit(); reload(k.indexOf('bk:') === 0 ? k.slice(3) : ''); show();
        }
        function drawSecs() {
            var ord = orderOf(key), hide = L().cms.hide, h = '<p class="sub" style="margin:0 0 10px">Satırları <b>sürükleyerek</b> ya da ↑ ↓ ile sayfadaki sıralarını değiştirin. Satıra tıklayınca sayfada o bölüme gidilir.</p><div class="sl" id="ed-sl">';
            ord.forEach(function (k, i) {
                var lb = labelOf(k), isSec = k.indexOf('sec:') === 0, fixed = k === 'sec:page', b = isSec ? null : blk(k.slice(3)), off = isSec ? (!fixed && hide[k.slice(4)]) : (b && b.hidden);
                h += '<div class="sr' + (selK === k ? ' on' : '') + (off ? ' off' : '') + (fixed ? ' fixed' : '') + '" data-k="' + esc(k) + '"' + (fixed ? '' : ' draggable="true"') + '><span class="grip">' + (fixed ? '▬' : '⋮⋮') + '</span><div class="srn"><b>' + esc(lb.n) + '</b><small>' + esc(lb.s) + (off ? (lb.s ? ' · ' : '') + 'gizli' : '') + '</small></div>' +
                    (fixed ? '' : '<span class="sra"><button data-sa="up" title="Yukarı taşı"' + (i === 0 ? ' disabled' : '') + '>↑</button><button data-sa="down" title="Aşağı taşı"' + (i === ord.length - 1 ? ' disabled' : '') + '>↓</button><button data-sa="eye" title="' + (off ? 'Göster' : 'Gizle') + '">' + (off ? '◌' : '●') + '</button>' + (isSec ? '' : '<button data-sa="dup" title="Çoğalt">⧉</button><button data-sa="del" title="Sil">✕</button>') + '</span>') + '</div>';
            });
            h += '</div><h3 class="sh">+ Bölüm ekle</h3><p class="sub" style="margin:0 0 8px">' + (selK && selK !== 'sec:page' ? 'Seçili bölümün <b>altına</b> eklenir.' : 'Sayfanın sonuna eklenir.') + '</p><div class="bkt">' + Object.keys(BKS).map(function (t) { return '<button data-add="' + t + '"><b>' + (BIC[t] || '') + ' ' + BKS[t].n + '</b><small>' + BKS[t].d + '</small></button>'; }).join('') + '</div>';
            panel.innerHTML = h;
        }
        function addBlock(type) {
            var nb = bkDefault(type); nb.id = uid(); var ord = orderOf(key), at = selK && ord.indexOf(selK) > -1 ? ord.indexOf(selK) + 1 : ord.length;
            list().push(nb); ord = orderOf(key); ord = ord.filter(function (k) { return k !== 'bk:' + nb.id; }); at = Math.min(at, ord.length); ord.splice(at, 0, 'bk:' + nb.id); setOrder(ord); selB = nb.id; selK = 'bk:' + nb.id; cur2 = null; commit(); EDT.tab = 'edit'; reload(nb.id); show();
        }
        function doAct(k, a) {
            var isSec = k.indexOf('sec:') === 0, ord = orderOf(key), i = ord.indexOf(k);
            if (a === 'up') { moveTo(k, i - 1); return; } if (a === 'down') { moveTo(k, i + 1); return; }
            if (isSec) { var s = k.slice(4); if (a === 'eye') { L().cms.hide[s] = !L().cms.hide[s]; commit(); reload(); show(); } return; }
            var b = blk(k.slice(3)), arr = list(); if (!b) { return; }
            if (a === 'eye') { b.hidden = !b.hidden; commit(); reload(b.hidden ? '' : b.id); show(); }
            else if (a === 'dup') { var c = JSON.parse(JSON.stringify(b)); c.id = uid(); arr.push(c); var o2 = orderOf(key).filter(function (x) { return x !== 'bk:' + c.id; }); o2.splice(o2.indexOf(k) + 1, 0, 'bk:' + c.id); setOrder(o2); commit(); reload(c.id); show(); }
            else if (a === 'del') { if (!confirm('Bu bölüm silinsin mi? (Geri al düğmesiyle geri getirebilirsiniz.)')) { return; } arr.splice(arr.indexOf(b), 1); L().layout[key] = (L().layout[key] || []).filter(function (x) { return x !== k; }); if (selB === b.id) { selB = ''; selK = ''; } commit(); reload(); show(); }
        }
        function scrollToKey(k) {
            if (!doc) { return; } var el = k.indexOf('bk:') === 0 ? doc.querySelector('[data-bk="' + k.slice(3) + '"]') : doc.querySelector('[data-sec="' + k.slice(4) + '"]');
            if (el) { el.scrollIntoView({ block: 'center' }); box({ type: 'block', el: el }, true); }
        }

        /* --- Değişiklikler sekmesi --- */
        function drawLog() {
            var T = L().texts, I = L().imgs, kt = Object.keys(T), ki = Object.keys(I);
            panel.innerHTML = (kt.length + ki.length ? '<ul class="edl">' + kt.map(function (k) { return '<li><div><small>' + esc(k.slice(0, 60)) + '</small><b>' + esc(T[k].slice(0, 60)) + '</b></div><button class="btn sm" data-ti="' + esc(k) + '">Geri al</button></li>'; }).join('') + ki.map(function (k) { return '<li><div><small>Görsel</small><b>' + esc(k.slice(-34)) + '</b></div><button class="btn sm" data-ii="' + esc(k) + '">Geri al</button></li>'; }).join('') + '</ul>' : '<div class="empty" style="padding:16px">Henüz yazı veya görsel değişikliği yok.</div>') +
                '<p class="sub" style="margin-top:12px">Yazı ve görsel değişiklikleri burada listelenir. Yeni bölümler ve sıralama için <b>Bölümler</b> sekmesine bakın.</p>';
        }

        /* --- Tema sekmesi --- */
        function mkTheme(from) {
            var Fm = (from !== 'a' && S.themes[from]) ? S.themes[from] : S, A = { texts: Fm.texts || {}, imgs: Fm.imgs || {}, blocks: Fm.blocks || {}, layout: Fm.layout || {}, cms: Fm.cms || {}, style: Fm.style || {} };
            var c = JSON.parse(JSON.stringify(A)); c.catImg = {}; var id = 't' + Date.now().toString(36); S.themes[id] = c; return id;
        }
        function newTheme(from) {
            var nm = prompt('Yeni temanın adı (örn. Bayram teması):', 'Yeni tema'); if (!nm || !nm.trim()) { return; }
            var id = mkTheme(from); S.themeNames[id] = nm.trim().slice(0, 40); EDT.theme = id; commit(); load(); show(); toast('"' + S.themeNames[id] + '" oluşturuldu. ' + tName(from) + ' temasının kopyasıdır.');
        }
        function drawTheme() {
            var live = S.live || 'a', st = L().style, D = { accent: '#C9A227', cream: '#F9F6F1', dark: '#1A1A1A', radius: 12 }, ids = themeIds(), cu = EDT.theme;
            var h = '<p class="sub" style="margin:0 0 10px">İstediğiniz kadar tema oluşturabilir, adlandırabilir ve silebilirsiniz. Yeni tema, seçili temanın kopyasıdır. Hazır olunca <b>yayına alın</b>. Ürünler, fiyatlar ve siparişler tüm temalarda aynıdır.</p>' +
                ids.map(function (id) { return '<div class="thr' + (cu === id ? ' on' : '') + '" data-thpick="' + esc(id) + '" style="cursor:pointer"><div><b>' + esc(tName(id)) + '</b><small>' + (id === 'a' ? 'Ana tema' : 'Ek tema') + '</small></div><div class="thb"><span class="chipst ' + (live === id ? 'on' : 'plan') + '">' + (live === id ? 'Yayında' : 'Taslak') + '</span></div></div>'; }).join('') +
                '<div class="row-btns" style="margin:10px 0"><button class="btn sm pri" data-th-do="create">＋ Yeni tema (' + esc(tName(cu)) + ' kopyası)</button></div>' +
                '<h3 class="sh">Seçili tema: ' + esc(tName(cu)) + '</h3><label class="f"><span>Tema adı</span><input type="text" id="thname" maxlength="40" value="' + esc(tName(cu)) + '"></label>' +
                '<div class="row-btns" style="margin:10px 0 16px">' + (live === cu ? (cu !== 'a' ? '<button class="btn sm" data-th-do="unlive">Ana temaya geri dön</button>' : '') : '<button class="btn sm pri" data-th-do="live">Bu temayı yayına al</button>') +
                '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(B + '/?theme=' + cu) + '">Önizleme ↗</a>' + (cu !== 'a' ? '<button class="btn sm" data-th-do="reset">Ana temadan yeniden kopyala</button><button class="btn sm dng" data-th-do="del">Temayı sil</button>' : '') + '</div>';
            h += '<h3 class="sh">Renkler ve köşeler <small style="font-weight:400;color:#888">(' + esc(tName(EDT.theme)) + ')</small></h3>' +
                [['accent', 'Vurgu rengi (altın)'], ['cream', 'Sayfa arka planı'], ['dark', 'Koyu alanlar (menü üstü, alt bilgi)']].map(function (x) { return '<div class="clr"><label>' + x[1] + '</label><input type="color" data-sty="' + x[0] + '" value="' + esc(st[x[0]] || D[x[0]]) + '">' + (st[x[0]] ? '<button class="btn sm" data-sty-r="' + x[0] + '">Varsayılan</button>' : '<span class="sub" style="margin:0">varsayılan</span>') + '</div>'; }).join('') +
                '<div class="clr"><label>Köşe yuvarlaklığı</label><input type="range" min="0" max="24" step="2" data-sty="radius" value="' + (st.radius == null || st.radius === '' ? D.radius : st.radius) + '"><span class="sub" style="margin:0">' + (st.radius == null || st.radius === '' ? 'varsayılan' : st.radius + ' px') + '</span></div>';
            panel.innerHTML = h;
        }

        /* --- Düzenle sekmesi --- */
        function blockHeader(b) {
            var d = BKS[b.type], k = 'bk:' + b.id, ord = orderOf(key), i = ord.indexOf(k);
            return '<div class="bkh"><b>' + (BIC[b.type] || '') + ' ' + d.n + '</b><span class="sra" data-k="' + esc(k) + '"><button data-sa="up"' + (i === 0 ? ' disabled' : '') + ' title="Yukarı">↑</button><button data-sa="down"' + (i === ord.length - 1 ? ' disabled' : '') + ' title="Aşağı">↓</button><button data-sa="eye" title="' + (b.hidden ? 'Göster' : 'Gizle') + '">' + (b.hidden ? '◌' : '●') + '</button><button data-sa="dup" title="Çoğalt">⧉</button><button data-sa="del" title="Sil">✕</button></span></div>';
        }
        function drawEdit() {
            var b = selB && blk(selB);
            if (b) { panel.innerHTML = blockHeader(b) + '<div class="bkform">' + BKS[b.type].f.map(function (f) { return bfield(b, f); }).join('') + '</div>'; return; }
            var x = cur2;
            if (!x) { panel.innerHTML = '<div class="hint2"><b>Ne düzenlemek istiyorsunuz?</b><ul><li><b>Yazı:</b> sayfada yazıya tıklayın.</li><li><b>Görsel:</b> görselin köşesindeki <span class="chipdemo">🖼 Görseli değiştir</span> düğmesine tıklayın (ana banner, kampanya bannerları, kategori kartları).</li><li><b>Eklediğiniz bölüm:</b> sayfada üstüne tıklayın.</li><li><b>Yer değiştirmek:</b> bölümün üzerine gelince çıkan ↑ ↓ düğmeleri veya <b>Bölümler</b> sekmesi.</li></ul></div>'; return; }
            if (x.type === 'text') {
                var n = x.node, shown = n.nodeValue.trim(), orig = n.__o || shown;
                panel.innerHTML = '<label class="f"><span>Bu yazı</span><textarea id="ed-t" rows="' + Math.min(8, Math.max(3, Math.ceil(shown.length / 28))) + '">' + esc(shown) + '</textarea></label>' + (orig !== shown ? '<p class="sub">Varsayılan: <i>' + esc(orig) + '</i></p>' : '') + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" id="ed-ap">Uygula</button>' + (orig !== shown ? '<button class="btn" id="ed-rs">Varsayılana dön</button>' : '') + '</div><p class="sub" style="margin-top:10px">Aynı yazı sitede birden çok yerde geçiyorsa hepsi değişir.</p>';
                $('#ed-t').focus();
                $('#ed-ap').onclick = function () {
                    var v = $('#ed-t').value.trim(); if (!v) { toast('Yazı boş olamaz.'); return; }
                    if (v === orig) { delete L().texts[orig]; } else { L().texts[orig] = v; }
                    n.__o = orig; n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), v); box(x, true); commit(); drawEdit(); tabs();
                };
                var rs = $('#ed-rs'); if (rs) { rs.onclick = function () { delete L().texts[orig]; n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), orig); commit(); drawEdit(); tabs(); }; }
            } else if (x.type === 'img') {
                var im = x.el, k = im.__s || im.getAttribute('src');
                panel.innerHTML = '<img src="' + esc(im.src) + '" alt="" class="edprev"><label class="btn pri" style="cursor:pointer">Görsel seç<input type="file" accept="image/*" hidden id="ed-f"></label> ' + (L().imgs[k] ? '<button class="btn" id="ed-ri">Varsayılana dön</button>' : '');
                $('#ed-f').onchange = function (ev) { fileToData(ev.target.files[0], 1600).then(function (u) { if (!u) { return; } im.__s = k; L().imgs[k] = u; im.setAttribute('src', u); if (im.srcset) { im.removeAttribute('srcset'); } commit(); drawEdit(); tabs(); }); };
                var ri = $('#ed-ri'); if (ri) { ri.onclick = function () { delete L().imgs[k]; im.setAttribute('src', k); commit(); drawEdit(); tabs(); }; }
            } else if (x.type === 'slot') {
                var p = x.path, v = slotGet(p);
                panel.innerHTML = '<h3 class="sh" style="margin-top:0">' + esc(slotLabel(p)) + '</h3>' + (v ? '<img src="' + esc(img(v)) + '" alt="" class="edprev">' : '<div class="edprev ph">Henüz görsel yok</div>') +
                    '<label class="btn pri" style="cursor:pointer">Görsel / GIF seç<input type="file" accept="image/*" hidden id="ed-sf"></label> ' + (v ? '<button class="btn dng" id="ed-sr">Kaldır</button>' : '') +
                    '<label class="f" style="margin-top:10px"><span>veya görsel bağlantısı</span><input type="text" id="ed-su" placeholder="https://…" value="' + (/^data:/.test(v) ? '' : esc(v)) + '"></label><p class="sub">Önerilen: banner için yatay (örn. 1600×700), kategori kartı için 600×450.</p>';
                var apply = function (u) { slotSet(p, u); commit(); reload(); drawEdit(); };
                $('#ed-sf').onchange = function (ev) { var f = ev.target.files[0]; if (!f) { return; } (f.type === 'image/gif' ? readData(f, 3 * 1048576) : fileToData(f, 1800)).then(function (u) { if (u) { apply(u); } }); };
                $('#ed-su').onchange = function (ev) { var u = ev.target.value.trim(); if (/^https?:\/\//.test(u) || u === '') { apply(u); } else { toast('Bağlantı https:// ile başlamalı.'); } };
                var sr = $('#ed-sr'); if (sr) { sr.onclick = function () { apply(''); }; }
            }
        }
        function bfield(b, f) {
            var k = f[0], lab = f[1], t = f[2], v = b[k], L = '<label class="f"><span>' + esc(lab) + '</span>';
            if (t === 'text' || t === 'link') { return L + '<input type="text" data-bf="' + k + '" value="' + esc(v || '') + '"' + (t === 'link' ? ' list="links" placeholder="/urunler/ veya https://…"' : '') + '></label>'; }
            if (t === 'area') { return L + '<textarea rows="' + (f[3] || 3) + '" data-bf="' + k + '"' + (f[4] ? ' placeholder="' + esc(f[4]) + '"' : '') + '>' + esc(v || '') + '</textarea></label>'; }
            if (t === 'num') { return L + '<input type="number" data-bf="' + k + '" data-num="1" value="' + esc(v) + '" min="' + (f[3] || 0) + '" max="' + (f[4] || 9999) + '"></label>'; }
            if (t === 'sel') { return L + '<select data-bf="' + k + '" data-sn="' + (typeof f[3][0][0] === 'number' ? 1 : 0) + '">' + f[3].map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>'; }
            if (t === 'chk') { return '<label class="chk"><input type="checkbox" data-bf="' + k + '"' + (v ? ' checked' : '') + '> ' + esc(lab) + '</label>'; }
            if (t === 'image') { return '<div class="f"><span style="display:block;font-weight:550;margin-bottom:5px;font-size:13px">' + esc(lab) + '</span><div class="imgone">' + (v ? '<img src="' + esc(img(v)) + '" alt="">' : '<div class="thumb ph" style="width:96px;height:64px">' + ic('img') + '</div>') + '<div><label class="btn sm" style="cursor:pointer">Dosyadan seç<input type="file" accept="image/*" hidden data-bfile="' + k + '"></label> ' + (v ? '<button class="btn sm dng" data-bclr="' + k + '">Kaldır</button>' : '') + '</div></div><input type="text" data-bimg="' + k + '" placeholder="veya görsel / GIF bağlantısı yapıştırın" value="' + (/^data:/.test(v || '') ? '' : esc(v || '')) + '"></div>'; }
            if (t === 'video') { return L + '<input type="text" data-bf="' + k + '" value="' + (/^data:/.test(v || '') ? '' : esc(v || '')) + '" placeholder="https://youtube.com/watch?v=…"></label><div style="margin:-4px 0 12px"><label class="btn sm" style="cursor:pointer">veya .mp4 yükle (en fazla 6 MB)<input type="file" accept="video/mp4,video/webm" hidden data-bvid="' + k + '"></label>' + (/^data:/.test(v || '') ? ' <span class="sub">Yüklü video var</span>' : '') + '</div>'; }
            if (t === 'images') { var arr = v || []; return '<div class="f"><span style="display:block;font-weight:550;margin-bottom:5px;font-size:13px">' + esc(lab) + '</span><div class="gthumbs">' + arr.map(function (u, i) { return '<div class="gt"><img src="' + esc(img(u)) + '" alt=""><button data-bgdel="' + i + '" title="Sil">✕</button></div>'; }).join('') + '<label class="gt add">+<input type="file" accept="image/*" multiple hidden data-bgadd="1"></label></div></div>'; }
            if (t === 'src') { return L + '<select data-bf="' + k + '"><option value="featured"' + (v === 'featured' ? ' selected' : '') + '>Ana sayfada öne çıkarılanlar</option><option value="new"' + (v === 'new' ? ' selected' : '') + '>Son eklenen ürünler</option><option value="sale"' + (v === 'sale' ? ' selected' : '') + '>İndirimdeki ürünler</option><option value="manual"' + (v === 'manual' ? ' selected' : '') + '>Elle seçeceğim</option>' + S.occasions.map(function (o) { return '<option value="occ:' + esc(o.id) + '"' + (v === 'occ:' + o.id ? ' selected' : '') + '>Hediye: ' + esc(o.name) + '</option>'; }).join('') + S.cats.map(function (c) { return '<option value="cat:' + esc(c.slug) + '"' + (v === 'cat:' + c.slug ? ' selected' : '') + '>Kategori: ' + esc(c.name) + '</option>'; }).join('') + '</select></label>'; }
            if (t === 'ids') { if (b.source !== 'manual') { return ''; } return '<div class="f"><span style="display:block;font-weight:550;margin-bottom:5px;font-size:13px">' + esc(lab) + '</span><input type="search" data-pksearch="1" placeholder="Ürün ara…" style="width:100%;margin-bottom:6px"><div class="pklist">' + S.products.map(function (p) { return '<label class="chk" data-n="' + esc(p.name.toLowerCase()) + '"><input type="checkbox" data-bids="' + esc(p.id) + '"' + ((v || []).indexOf(p.id) > -1 ? ' checked' : '') + '> ' + esc(p.name) + (p.active ? '' : ' <small style="color:#b26a00">(taslak — sitede görünmez)</small>') + '</label>'; }).join('') + '</div><small style="color:#777">' + (v || []).length + ' ürün seçili. Seçtiğiniz tüm ürünler gösterilir.</small></div>'; }
            if (t === 'pid') { return L + '<select data-bf="' + k + '"><option value="">Tüm ürünler</option>' + S.products.map(function (p) { return '<option value="' + esc(p.id) + '"' + (v === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select></label>'; }
            return '';
        }
        function live(b) {
            var w = fr.contentWindow; if (!doc || !w || !w.__stBlock) { return; }
            var el = doc.querySelector('[data-bk="' + b.id + '"]'), html = ''; try { html = b.hidden ? '' : w.__stBlock(b); } catch (e) { html = ''; }
            var t = doc.createElement('div'); t.innerHTML = html;
            if (el && t.firstChild) { el.replaceWith(t.firstChild); chips(); box(null); } else { reload(b.id); }
        }
        panel.addEventListener('click', function (e) {
            var t = e.target.closest('[data-ti]'), g = e.target.closest('[data-ii]');
            if (t) { delete L().texts[t.dataset.ti]; commit(); drawLog(); tabs(); reload(); return; }
            if (g) { delete L().imgs[g.dataset.ii]; commit(); drawLog(); tabs(); reload(); return; }
            var ad = e.target.closest('[data-add]'); if (ad) { addBlock(ad.dataset.add); return; }
            var sa = e.target.closest('[data-sa]');
            if (sa) { e.stopPropagation(); var kk = (sa.closest('[data-k]') || {}).dataset.k; if (kk) { doAct(kk, sa.dataset.sa); } return; }
            var sr = e.target.closest('.sr[data-k]');
            if (sr) { selK = sr.dataset.k; if (selK.indexOf('bk:') === 0) { selB = selK.slice(3); } else { selB = ''; } cur2 = null; drawSecs(); scrollToKey(selK); if (selB) { EDT.tab = 'edit'; show(); } return; }
            var tpk = e.target.closest('[data-thpick]'); if (tpk && !e.target.closest('[data-th-do]')) { if (tpk.dataset.thpick !== EDT.theme) { EDT.theme = tpk.dataset.thpick; load(); show(); } return; }
            var td = e.target.closest('[data-th-do]');
            if (td) {
                var a = td.dataset.thDo;
                if (a === 'create') { newTheme(EDT.theme); return; }
                else if (a === 'live') { S.live = EDT.theme; commit(); show(); toast('"' + tName(EDT.theme) + '" yayına alınacak — Kaydet\'e basın.'); }
                else if (a === 'unlive') { S.live = 'a'; commit(); show(); }
                else if (a === 'reset') { if (!confirm('"' + tName(EDT.theme) + '" temasındaki tüm değişiklikler silinip ana temanın kopyası alınsın mı?')) { return; } var oid = EDT.theme, nm0 = S.themeNames[oid]; delete S.themes[oid]; var nid2 = mkTheme('a'); S.themes[oid] = S.themes[nid2]; delete S.themes[nid2]; S.themeNames[oid] = nm0; commit(); load(); show(); }
                else if (a === 'del') { if (!confirm('"' + tName(EDT.theme) + '" teması kalıcı olarak silinsin mi?' + (S.live === EDT.theme ? ' (Şu an yayında; site ana temaya dönecek.)' : ''))) { return; } var did = EDT.theme; if (S.live === did) { S.live = 'a'; } delete S.themes[did]; delete S.themeNames[did]; EDT.theme = 'a'; commit(); load(); show(); toast('Tema silindi.'); }
                return;
            }
            var sr2 = e.target.closest('[data-sty-r]'); if (sr2) { delete L().style[sr2.dataset.styR]; commit(); reload(); drawTheme(); return; }
            var b2 = blk(selB); if (!b2) { return; }
            var cl = e.target.closest('[data-bclr]'); if (cl) { b2[cl.dataset.bclr] = ''; commit(); drawEdit(); live(b2); return; }
            var gd = e.target.closest('[data-bgdel]'); if (gd) { b2.images.splice(+gd.dataset.bgdel, 1); commit(); drawEdit(); live(b2); }
        });
        panel.addEventListener('input', function (e) {
            var el = e.target;
            if (el.dataset.sty) { var v = el.type === 'range' ? +el.value : el.value; L().style[el.dataset.sty] = v; commitSoon(); clearTimeout(restyle.t); restyle.t = setTimeout(function () { reload(); if (el.type === 'range') { drawTheme(); } }, 250); return; }
            if (el.dataset.bf && /^(text|textarea|number)$/.test(el.type)) { onField(e); }
        });
        function restyle() { }
        panel.addEventListener('input', function (e) { var q = e.target.dataset && e.target.dataset.pksearch !== undefined ? e.target.value.toLowerCase().trim() : null; if (q === null) { return; } $$('.pklist .chk', panel).forEach(function (l) { l.style.display = !q || l.dataset.n.indexOf(q) > -1 ? '' : 'none'; }); });
        panel.addEventListener('change', function (e) { if (e.target.id === 'thname') { var nm = e.target.value.trim().slice(0, 40); if (nm) { S.themeNames[EDT.theme] = nm; commit(); topbar(); drawTheme(); } } });
        panel.addEventListener('change', onField);
        function onField(e) {
            var el = e.target, b = blk(selB); if (!b) { return; }
            if (el.dataset.bf) {
                var k = el.dataset.bf, v = el.type === 'checkbox' ? el.checked : el.value;
                if (el.dataset.num || el.dataset.sn === '1') { v = parseFloat(v) || 0; }
                b[k] = v;
                if (k === 'source') { commit(); drawEdit(); live(b); return; }
                live(b); commitSoon();
            } else if (el.dataset.bimg && e.type === 'change') { b[el.dataset.bimg] = el.value.trim(); live(b); commit(); drawEdit(); }
            else if (el.dataset.bids !== undefined) { var ids = b.ids = b.ids || [], i = ids.indexOf(el.dataset.bids); if (el.checked && i < 0) { ids.push(el.dataset.bids); } if (!el.checked && i > -1) { ids.splice(i, 1); } live(b); commitSoon(); }
            else if (el.dataset.bfile && e.type === 'change') { var f = el.files[0]; if (f) { (f.type === 'image/gif' ? readData(f, 3 * 1048576) : fileToData(f, 1800)).then(function (u) { if (u) { b[el.dataset.bfile] = u; live(b); commit(); drawEdit(); } }); } }
            else if (el.dataset.bvid && e.type === 'change') { var vf = el.files[0]; if (vf) { readData(vf, 6 * 1048576).then(function (u) { if (u) { b[el.dataset.bvid] = u; live(b); commit(); drawEdit(); } }); } }
            else if (el.dataset.bgadd && e.type === 'change') { var fs = Array.prototype.slice.call(el.files); Promise.all(fs.map(function (q) { return q.type === 'image/gif' ? readData(q, 3 * 1048576) : fileToData(q, 1400); })).then(function (us) { b.images = (b.images || []).concat(us.filter(Boolean)); live(b); commit(); drawEdit(); }); }
        }
        $('#ed-tabs').onclick = function (e) { var a = e.target.closest('[data-et]'); if (a) { EDT.tab = a.dataset.et; show(); } };

        /* --- Sürükle-bırak (Bölümler listesi) --- */
        panel.addEventListener('dragstart', function (e) { var r = e.target.closest && e.target.closest('.sr[data-k]'); if (!r || r.classList.contains('fixed')) { return; } dragK = r.dataset.k; r.classList.add('drag'); try { e.dataTransfer.setData('text/plain', dragK); e.dataTransfer.effectAllowed = 'move'; } catch (x) { } });
        panel.addEventListener('dragend', function () { dragK = ''; $$('.sr', panel).forEach(function (r) { r.classList.remove('drag', 'ov-t', 'ov-b'); }); });
        panel.addEventListener('dragover', function (e) {
            var r = e.target.closest && e.target.closest('.sr[data-k]'); if (!r || !dragK) { return; } e.preventDefault();
            var rc = r.getBoundingClientRect(), top = e.clientY < rc.top + rc.height / 2; $$('.sr', panel).forEach(function (x) { x.classList.remove('ov-t', 'ov-b'); }); r.classList.add(top ? 'ov-t' : 'ov-b');
        });
        panel.addEventListener('drop', function (e) {
            var r = e.target.closest && e.target.closest('.sr[data-k]'); if (!r || !dragK) { return; } e.preventDefault();
            var rc = r.getBoundingClientRect(), after = e.clientY >= rc.top + rc.height / 2, ord = orderOf(key), from = ord.indexOf(dragK), k = dragK; ord.splice(from, 1);
            var to = ord.indexOf(r.dataset.k) + (after ? 1 : 0); dragK = ''; ord.splice(to, 0, k); setOrder(ord); commit(); reload(k.indexOf('bk:') === 0 ? k.slice(3) : ''); show();
        });

        /* --- Sayfa üzerinde seçim --- */
        function rectOf(x) { if (x.type === 'text') { var rg = doc.createRange(); rg.selectNodeContents(x.node); return rg.getBoundingClientRect(); } return x.el.getBoundingClientRect(); }
        function box(x, strong) {
            if (!ov || !ov.isConnected) { ov = doc.createElement('div'); ov.setAttribute('data-ed-ov', '1'); ov.style.cssText = 'position:absolute;z-index:2147483000;pointer-events:none;border-radius:4px;transition:all .06s'; doc.body.appendChild(ov); }
            if (!x) { ov.style.display = 'none'; return; }
            var r = rectOf(x), w = doc.defaultView; ov.style.display = 'block'; ov.style.left = (r.left + w.scrollX - 3) + 'px'; ov.style.top = (r.top + w.scrollY - 3) + 'px'; ov.style.width = (r.width + 6) + 'px'; ov.style.height = (r.height + 6) + 'px';
            ov.style.border = '2px solid ' + (x.type === 'block' ? '#b8860b' : '#2c6ecb'); ov.style.background = strong ? 'rgba(44,110,203,.14)' : 'rgba(44,110,203,.06)';
        }
        function secOf(t) { var m = t && t.closest && t.closest('main > [data-bk], main > [data-sec]'); return m || null; }
        function keyOfEl(el) { return el.hasAttribute('data-bk') ? 'bk:' + el.getAttribute('data-bk') : 'sec:' + el.getAttribute('data-sec'); }
        function showBar(el) {
            if (!bar || !bar.isConnected) {
                bar = doc.createElement('div'); bar.setAttribute('data-ed-ov', '1'); bar.className = 'ed-sbar';
                bar.addEventListener('mousedown', function (e) { e.stopPropagation(); }, true);
                bar.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); var b = e.target.closest('button'); if (!b) { return; } var k = bar.getAttribute('data-k'); if (b.dataset.a === 'sel') { selK = k; selB = k.indexOf('bk:') === 0 ? k.slice(3) : ''; cur2 = null; EDT.tab = selB ? 'edit' : 'secs'; show(); } else { doAct(k, b.dataset.a); } }, true);
                doc.body.appendChild(bar);
            }
            if (!el) { bar.style.display = 'none'; return; }
            var k = keyOfEl(el), ord = orderOf(key), i = ord.indexOf(k), lb = labelOf(k), r = el.getBoundingClientRect(), w = doc.defaultView, isB = k.indexOf('bk:') === 0;
            bar.setAttribute('data-k', k); bar.style.display = 'flex'; bar.style.left = Math.max(6, r.left + w.scrollX + 8) + 'px'; bar.style.top = Math.max(w.scrollY + 70, r.top + w.scrollY + 8) + 'px';
            bar.innerHTML = '<button data-a="sel" class="nm">' + esc(lb.n) + '</button><button data-a="up"' + (i <= 0 ? ' disabled' : '') + ' title="Yukarı">↑</button><button data-a="down"' + (i >= ord.length - 1 ? ' disabled' : '') + ' title="Aşağı">↓</button>' + (isB ? '<button data-a="dup" title="Çoğalt">⧉</button><button data-a="del" title="Sil">✕</button>' : '<button data-a="eye" title="Gizle">●</button>');
        }
        function okText(n) { var pn = n.parentNode; return n && n.nodeType === 3 && n.nodeValue.trim() && !(pn.closest && pn.closest('svg,script,style,textarea,[data-ed-ov],.ed-chip')); }
        function pick(e) {
            var t = e.target; if (!t || t === doc.documentElement) { return null; }
            var bk = t.closest && t.closest('[data-bk]'); if (bk) { return { type: 'block', el: bk, id: bk.dataset.bk }; }
            if (t.tagName === 'IMG') { return { type: 'img', el: t }; }
            var node = null, x = e.clientX, y = e.clientY;
            if (doc.caretRangeFromPoint) { var r = doc.caretRangeFromPoint(x, y); node = r && r.startContainer; } else if (doc.caretPositionFromPoint) { var cp = doc.caretPositionFromPoint(x, y); node = cp && cp.offsetNode; }
            if (node && okText(node)) { var rg = doc.createRange(); rg.selectNodeContents(node); var rc = Array.prototype.slice.call(rg.getClientRects()).some(function (q) { return x >= q.left - 6 && x <= q.right + 6 && y >= q.top - 6 && y <= q.bottom + 6; }); if (rc) { return { type: 'text', node: node }; } }
            for (var i = 0; i < t.childNodes.length; i++) { if (okText(t.childNodes[i])) { return { type: 'text', node: t.childNodes[i] }; } }
            return null;
        }
        function toPanel() { if (window.innerWidth <= 1100) { setTimeout(function () { var p = $('#ed-panel'); if (p) { p.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 120); } }
        function choose(x) {
            if (x.type === 'block') { cur2 = null; selB = x.id; selK = 'bk:' + x.id; EDT.tab = 'edit'; show(); box(x, true); toPanel(); return; }
            selB = ''; cur2 = x; box(x, true); EDT.tab = 'edit'; show(); toPanel();
        }
        function chips() {
            if (!doc) { return; }
            Array.prototype.slice.call(doc.querySelectorAll('.ed-chip')).forEach(function (c) { c.remove(); });
            Array.prototype.slice.call(doc.querySelectorAll('[data-st-img]')).forEach(function (el) {
                var path = el.getAttribute('data-st-img');
                var c = doc.createElement('button'); c.type = 'button'; c.className = 'ed-chip'; c.textContent = '🖼 Görseli değiştir'; c.setAttribute('data-path', path);
                if (getComputedStyle(el).position === 'static') { el.style.position = 'relative'; }
                el.appendChild(c);
            });
        }
        function setup() {
            doc = fr.contentDocument; ov = null; bar = null; cur2 = null; if (!doc || !doc.body) { return; }
            key = (fr.contentWindow.__stPage && fr.contentWindow.__stPage()) || 'home';
            var st = doc.createElement('style'); st.textContent = '*{cursor:pointer!important}html{scroll-behavior:auto!important}.ed-chip{position:absolute!important;top:10px;right:10px;z-index:50;background:#1f1a14;color:#fff;border:0;border-radius:8px;padding:7px 12px;font:600 12px Inter,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.35);opacity:.92}.ed-chip:hover{background:#b8860b;opacity:1}.ed-sbar{position:absolute;z-index:2147483001;display:none;gap:2px;background:#1f1a14;border-radius:8px;padding:3px;box-shadow:0 4px 16px rgba(0,0,0,.35);font:600 12px Inter,sans-serif}.ed-sbar button{border:0;background:transparent;color:#fff;border-radius:6px;padding:5px 9px;font:inherit;cursor:pointer}.ed-sbar button:hover:not([disabled]){background:#b8860b}.ed-sbar button[disabled]{opacity:.35}.ed-sbar .nm{background:#b8860b;margin-right:4px}';
            doc.head.appendChild(st);
            chips(); show();
            doc.addEventListener('mousemove', function (e) {
                if (bar && bar.contains(e.target)) { return; }
                var x = pick(e); if (!cur2 || !x || x.node !== cur2.node) { box(x && x, false); } if (!x && cur2) { box(cur2, true); }
                var sc = secOf(e.target); if (sc !== (bar && bar.__el)) { showBar(sc); if (bar) { bar.__el = sc; } }
            });
            doc.addEventListener('click', function (e) {
                if (bar && bar.contains(e.target)) { return; }
                e.preventDefault(); e.stopPropagation();
                var c = e.target.closest && e.target.closest('.ed-chip'); if (c) { var p = c.getAttribute('data-path'); if (p.indexOf('blk:') === 0) { choose({ type: 'block', el: c.closest('[data-bk]'), id: p.slice(4).split('.')[0] }); } else { selB = ''; cur2 = { type: 'slot', el: c.parentNode, path: p }; box(cur2, true); EDT.tab = 'edit'; show(); } return; }
                var x = pick(e); if (x) { choose(x); }
            }, true);
            doc.addEventListener('submit', function (e) { e.preventDefault(); }, true);
            doc.addEventListener('keydown', function (e) { kd(e); });
            if (keepY) { doc.defaultView.scrollTo(0, keepY); keepY = 0; }
            if (goTo) { var el = doc.querySelector('[data-bk="' + goTo + '"]'); if (el) { el.scrollIntoView({ block: 'center' }); box({ type: 'block', el: el }, true); } goTo = ''; }
        }
        function load() {
            cur2 = null; selB = ''; selK = ''; EDT.page = sel.value;
            fr.onload = function () { var tries = 0; (function w() { var d = fr.contentDocument; if (d && d.documentElement && !d.documentElement.classList.contains('st-wait') && d.body && d.body.children.length > 3) { setTimeout(setup, 250); } else if (tries++ < 40) { setTimeout(w, 150); } else { setup(); } })(); };
            fr.src = pageUrl() + '&edit=1';
        }
        function fit() {
            var d = EDT.dev; wrap.classList.toggle('mob', d === 'm'); wrap.classList.toggle('tab', d === 't');
            if (d !== 'd') { fr.style.cssText = ''; return; }
            var k = Math.min(1, wrap.clientWidth / 1280); fr.style.cssText = 'width:1280px;flex:none;height:' + (wrap.clientHeight / k) + 'px;transform:scale(' + k + ');transform-origin:top left;margin-right:' + (-(1280 - 1280 * k)) + 'px';
        }
        function kd(e) {
            if (!(e.ctrlKey || e.metaKey)) { return; } var tg = e.target && e.target.tagName; if (/INPUT|TEXTAREA|SELECT/.test(tg || '')) { return; }
            var k = e.key.toLowerCase(); if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
        }
        window.__edKeys = kd;
        window.__edSaved = function () { say('Kaydedildi ✓'); topbar(); };
        window.removeEventListener('resize', window.__edFit); window.__edFit = fit; window.addEventListener('resize', fit);
        sel.onchange = function () { load(); show(); };
        $('#ed-fab').onclick = function () { $('#ed-save').click(); };
        $('#ed-fabup').onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };
        $('#ed-thw').onchange = function (e) { if (e.target.id !== 'ed-thsel') { return; } EDT.theme = e.target.value; load(); show(); };
        $('#ed-thnew').onclick = function () { newTheme(EDT.theme); };
        $('#ed-own').onclick = function (e) {
            var b = e.target.closest('[data-own]'), id = curProdId(); if (!b || !id) { return; }
            var Ly = L(), k = ownKey(id);
            if (b.dataset.own === 'on') {
                var map = {}, src = (Ly.blocks.urun || []).map(function (x) { var c = JSON.parse(JSON.stringify(x)), n = uid(); map['bk:' + x.id] = 'bk:' + n; c.id = n; return c; });
                Ly.blocks[k] = src; if (Ly.layout.urun) { Ly.layout[k] = Ly.layout.urun.map(function (x) { return map[x] || x; }); }
                toast('Bu ürün artık kendi düzenine sahip. Ortak şablondaki değişiklikler bu ürüne yansımaz.');
            } else {
                if (!confirm('Bu ürüne özel düzen silinip ortak şablona dönülsün mü?')) { return; }
                delete Ly.blocks[k]; delete Ly.layout[k];
            }
            commit(); load(); show();
        };
        $('#ed-dv').onclick = function (e) { var b = e.target.closest('[data-dv]'); if (b) { EDT.dev = b.dataset.dv; fit(); topbar(); } };
        $('#ed-undo').onclick = undo; $('#ed-redo').onclick = redo;
        hist = [snap()]; hi = 0; btns(); show(); fit(); load();
    }

    /* ---------- Trendyol: Excel/CSV aktarma, yorumlar, fiyat-stok dosyası ---------- */
    var ty = { tab: 'products', rows: null, file: '', kind: '', info: '', result: '', map: {}, mode: 'stock', sel: {}, mask: true, source: 'trendyol', onlyText: true, fallback: '' };
    function norm(h) { return String(h == null ? '' : h).toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/[^a-z0-9ğüşöç]/g, ''); }
    function parseCSV(t) {
        t = t.replace(/^﻿/, ''); var first = t.split(/\r?\n/)[0] || '', d = [';', '\t', ','].sort(function (a, b) { return first.split(b).length - first.split(a).length; })[0];
        var rows = [], row = [], cell = '', q = false;
        for (var i = 0; i < t.length; i++) {
            var c = t[i];
            if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else { q = false; } } else { cell += c; } }
            else if (c === '"') { q = true; } else if (c === d) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') { cell += c; }
        }
        if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
        rows = rows.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); });
        var hd = (rows.shift() || []).map(function (x) { return String(x).trim(); });
        return rows.map(function (r) { var o = {}; hd.forEach(function (h, i) { o[h || 'Sütun' + (i + 1)] = r[i] == null ? '' : r[i]; }); return o; });
    }
    function loadXLSX() {
        if (window.XLSX) { return Promise.resolve(); }
        return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = res; s.onerror = function () { rej(new Error('Excel okuyucu yüklenemedi. İnternet bağlantınızı kontrol edin veya dosyayı CSV olarak kaydedip yükleyin.')); }; document.head.appendChild(s); });
    }
    function bestSheet(wb) {
        var best = null;
        wb.SheetNames.forEach(function (n) {
            var aoa = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' }), hr = -1, sc = 0;
            for (var i = 0; i < Math.min(aoa.length, 20); i++) { var c = aoa[i].filter(function (x) { return /barkod|barcode|modelkodu|ürünadı|urunadi|fiyat|stok|görsel|gorsel|renk|beden|kategori|marka|yorum|puan/.test(norm(x)); }).length; if (c > sc) { sc = c; hr = i; } }
            if (hr > -1 && (!best || sc > best.sc)) { best = { sc: sc, aoa: aoa, hr: hr }; }
        });
        if (!best) { return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' }); }
        var used = {}, hd = best.aoa[best.hr].map(function (x, i) { var n = String(x == null ? '' : x).trim() || 'Sütun ' + (i + 1); if (used[n]) { used[n]++; n += ' ' + used[n]; } else { used[n] = 1; } return n; });
        return best.aoa.slice(best.hr + 1).filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); }).map(function (r) { var o = {}; hd.forEach(function (h, i) { o[h] = r[i] == null ? '' : r[i]; }); return o; });
    }
    function readTable(file) {
        return new Promise(function (res, rej) {
            var fr = new FileReader();
            if (/\.(csv|tsv|txt)$/i.test(file.name)) { fr.onload = function () { res(parseCSV(fr.result)); }; fr.readAsText(file, 'utf-8'); }
            else if (/\.json$/i.test(file.name)) { fr.onload = function () { try { var j = JSON.parse(fr.result); res(Array.isArray(j) ? j : (j.content || j.reviews || j.data || [])); } catch (e) { rej(new Error('JSON okunamadı.')); } }; fr.readAsText(file, 'utf-8'); }
            else { fr.onload = function () { loadXLSX().then(function () { var wb = XLSX.read(fr.result, { type: 'array' }); res(bestSheet(wb)); }).catch(rej); }; fr.readAsArrayBuffer(file); }
        });
    }
    function colFinder(rows) {
        var keys = rows.length ? Object.keys(rows[0]) : [], nk = keys.map(norm);
        return function (tests, ex) { for (var t = 0; t < tests.length; t++) { var tt = norm(tests[t]); for (var i = 0; i < keys.length; i++) { if ((nk[i] === tt || (tt.length > 4 && nk[i].indexOf(tt) > -1)) && !(ex && ex.test(nk[i]))) { return keys[i]; } } } return null; };
    };
    function num(v) { if (typeof v === 'number') { return v; } var s = String(v == null ? '' : v).replace(/[^\d.,-]/g, ''); if (s.indexOf(',') > -1) { s = s.replace(/\./g, '').replace(',', '.'); } return parseFloat(s) || 0; }
    function strip(h) { return String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim(); }
    function imgUrl(u) { u = String(u || '').trim(); if (!u) { return ''; } if (/^https?:/.test(u)) { return u; } if (u.charAt(0) === '/') { return 'https://cdn.dsmcdn.com' + u; } return ''; }
    function guessCat(txt) { txt = norm(txt); var m = { kolye: 'kolyeler', bileklik: 'bileklikler', tesbih: 'tesbihler', set: 'hediye-setleri' }; for (var k in m) { if (txt.indexOf(k) > -1 && S.cats.some(function (c) { return c.slug === m[k]; })) { return m[k]; } } return S.cats.length ? S.cats[0].slug : ''; }

    var TYF = [['barcode', 'Barkod'], ['model', 'Model kodu (varyantları birleştirir)'], ['stockCode', 'Stok kodu'], ['name', 'Ürün adı'], ['desc', 'Açıklama'], ['sale', 'Satış fiyatı'], ['list', 'Piyasa / liste fiyatı'], ['stock', 'Stok adedi'], ['cat', 'Kategori'], ['url', 'Ürün linki'], ['cid', 'İçerik ID']];
    var HEXN = { altin: '#d4af37', gold: '#d4af37', sari: '#e6c84a', gumus: '#c0c0c0', silver: '#c0c0c0', rose: '#e0a899', roze: '#e0a899', siyah: '#1a1a1a', black: '#1a1a1a', beyaz: '#ffffff', white: '#ffffff', kirmizi: '#c0392b', mavi: '#2c6ecb', yesil: '#2e8b57', mor: '#7e57c2', pembe: '#f48fb1', turuncu: '#f39c12', kahverengi: '#7b4a2b', gri: '#9e9e9e', lacivert: '#1f2a5a', bordo: '#7b1e3a', bej: '#d8c3a5', turkuaz: '#30b8b0', celik: '#b9bec5', bronz: '#b0763c', antrasit: '#3c3f44' };
    function guessHex(l) { var n = norm(l).replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ü/g, 'u'); for (var k in HEXN) { if (n.indexOf(k) > -1) { return HEXN[k]; } } return '#cccccc'; }
    function looksImg(v) { v = String(v == null ? '' : v); return /https?:\/\/\S+\.(jpe?g|png|webp|gif)(\?\S*)?/i.test(v) || /https?:\/\/[^\s,|;]*(dsmcdn|cdn)[^\s,|;]*/i.test(v); }
    function autoMap(rows) {
        var keys = rows.length ? Object.keys(rows[0]) : [], f = colFinder(rows), C = {
            barcode: f(['barkod', 'barcode']), model: f(['modelkodu', 'productmainid', 'modelcode', 'ürünanakodu', 'anakod']), stockCode: f(['stokkodu', 'stockcode', 'sku']), name: f(['ürünadı', 'urunadi', 'ürünismi', 'başlık', 'baslik', 'title', 'productname', 'ürün']),
            desc: f(['ürünaçıklaması', 'urunaciklamasi', 'açıklama', 'aciklama', 'description']), list: f(['piyasasatışfiyatı', 'piyasasatisfiyati', 'listprice', 'listefiyat', 'piyasa']),
            sale: f(['trendyoldasatılacakfiyat', 'trendyoldasatilacakfiyat', 'saleprice', 'satışfiyatı', 'satisfiyati', 'indirimlifiyat', 'fiyat', 'price'], /piyasa|list|kdvoran/),
            stock: f(['ürünstokadedi', 'stokadedi', 'stoksayisi', 'stokmiktari', 'quantity', 'stok', 'adet', 'miktar'], /kod/), cat: f(['kategoriismi', 'kategori', 'categoryname']), url: f(['ürünlinki', 'urunlinki', 'productunurl', 'producturl', 'url', 'link']), cid: f(['içerikid', 'contentid', 'productcontentid'])
        };
        if (!C.sale && C.list) { C.sale = C.list; }
        var imgCols = keys.filter(function (k) {
            if (/^(görsel|gorsel|image|resim|fotoğraf|foto|photo|picture|img)/.test(norm(k)) || norm(k) === 'images') { return true; }
            var vals = rows.slice(0, 60).map(function (r) { return r[k]; }).filter(function (x) { return String(x == null ? '' : x).trim() !== ''; });
            return vals.length > 0 && vals.filter(looksImg).length / vals.length > .5;
        });
        var varCols = keys.filter(function (k) { var n = norm(k); return /^(renk|color|beden|size|boyut|ebat|olcu|ölçü|numara|uzunluk|zincir|tas|taş|materyal|varyant|variant|secenek|seçenek)/.test(n) && !/kodu|id$/.test(n) && imgCols.indexOf(k) < 0 && !/(modelkodu)/.test(n); });
        return { col: C, imgCols: imgCols, varCols: varCols, group: C.model ? 'colorsplit' : 'name' };
    }
    function splitUrls(v) { return String(v == null ? '' : v).split(/[\s,|;]+/).map(imgUrl).filter(Boolean); }
    function groupProducts(rows, am) {
        var C = am.col, g = {}, order = [], g0 = am.group;
        function cell(r, k) { return k && r[k] != null ? String(r[k]).trim() : ''; }
        function lw(x) { return ' ' + String(x == null ? '' : x).toLocaleLowerCase('tr').replace(/[^a-z0-9ğüşöçı]+/g, ' ').trim() + ' '; }
        function baseName(r, nm) { var n = lw(nm); am.varCols.forEach(function (k) { var v = lw(cell(r, k)); if (v.trim()) { n = n.split(v).join(' '); } }); return n.replace(/\s+/g, ' ').trim(); }
        var colCols = am.varCols.filter(function (k) { return /renk|color/i.test(k); });
        rows.forEach(function (r, ri) {
            var bc = cell(r, C.barcode), nm = cell(r, C.name), key = g0 === 'row' ? 'r' + ri : (g0 === 'colorsplit' && cell(r, C.model) && (cell(r, C.model) + '|' + baseName(r, nm) + '|' + colCols.map(function (k) { return lw(cell(r, k)); }).join('|'))) || (g0 === 'modelname' && cell(r, C.model) && (cell(r, C.model) + '|' + baseName(r, nm))) || (g0 === 'model' && cell(r, C.model)) || (g0 === 'name' && nm && norm(nm)) || cell(r, C.model) || bc || nm; if (!key) { return; }
            var o = g[key]; if (!o) { o = g[key] = { key: key, name: nm || key, desc: strip(cell(r, C.desc)), cat: cell(r, C.cat), images: [], variants: [], url: cell(r, C.url), cid: cell(r, C.cid), model: cell(r, C.model), stockCode: cell(r, C.stockCode), names: [], attrs: {} }; order.push(key); }
            var ims = []; am.imgCols.forEach(function (k) { splitUrls(r[k]).forEach(function (u) { if (ims.indexOf(u) < 0) { ims.push(u); } }); });
            ims.forEach(function (u) { if (o.images.indexOf(u) < 0) { o.images.push(u); } });
            var at = {}; am.varCols.forEach(function (k) { var v = cell(r, k); if (v) { at[k] = v; (o.attrs[k] = o.attrs[k] || {})[v] = 1; } });
            if (nm) { o.names.push(nm); }
            if (g0 === 'colorsplit' && colCols.length && !o.cadd) { var cv = colCols.map(function (k) { return cell(r, k); }).filter(Boolean).join(' '); o.cadd = 1; if (cv && lw(o.name).indexOf(lw(cv)) < 0) { o.name = o.name + ' ' + cv; o.keepName = 1; } }
            if (!o.desc) { o.desc = strip(cell(r, C.desc)); }
            o.variants.push({ barcode: bc, attrs: at, label: am.varCols.map(function (k) { return at[k]; }).filter(Boolean).join(' / '), stock: C.stock ? Math.max(0, Math.round(num(r[C.stock]))) : 0, price: C.sale ? num(r[C.sale]) : 0, list: C.list ? num(r[C.list]) : 0, images: ims });
        });
        order.forEach(function (k) {
            var o = g[k];
            if (!o.keepName && o.variants.length > 1 && o.names.length > 1) { var w = o.names[0].split(/\s+/), i = 0; while (i < w.length && o.names.every(function (n) { return n.split(/\s+/)[i] === w[i]; })) { i++; } if (i >= 2) { o.name = w.slice(0, i).join(' '); } }
            o.varyCols = Object.keys(o.attrs).filter(function (c) { return Object.keys(o.attrs[c]).length > 1; });
        });
        return { list: order.map(function (k) { return g[k]; }) };
    }
    function buildVariantOption(g, minP) {
        var vs = g.variants.filter(function (v) { return v.label || v.barcode; }); if (g.variants.length < 2) { return null; }
        var vc = g.varyCols, one = vc.length === 1, name = 'Seçenek', type = 'select';
        if (one) { name = vc[0].replace(/\s+/g, ' ').trim(); name = name.charAt(0).toLocaleUpperCase('tr') + name.slice(1); type = /renk|color/i.test(vc[0]) ? 'color' : 'select'; }
        var seen = {}, firstImgs = g.variants.map(function (v) { return v.images[0] || ''; }), distinct = firstImgs.filter(function (x, i) { return x && firstImgs.indexOf(x) === i; }).length > 1;
        var values = g.variants.map(function (v, i) {
            var lab = (one ? v.attrs[vc[0]] : v.label) || ('Seçenek ' + (i + 1)); if (seen[lab]) { lab += ' (' + (v.barcode || (i + 1)) + ')'; } seen[lab] = 1;
            var o = { label: lab, sub: '', price: Math.round(((v.price || minP) - minP) * 100) / 100, hex: type === 'color' ? guessHex(lab) : '', stock: v.stock, barcode: v.barcode };
            if (distinct && v.images[0]) { o.image = v.images[0]; } return o;
        });
        return { name: name, type: type, required: true, placeholder: '', maxLength: 0, help: '', role: 'none', values: values, ty: true };
    }
    function vrefs(p) { var out = []; (p.options || []).forEach(function (o) { if (o.type !== 'select' && o.type !== 'color') { return; } (o.values || []).forEach(function (v) { if (v.barcode) { out.push({ o: o, v: v }); } }); }); return out; }
    function allBarcodes(p) { var t = p.ty || {}; return [t.barcode].concat(vrefs(p).map(function (r) { return r.v.barcode; })).filter(Boolean); }
    function setVAbs(p, r, abs) {
        var o = r.o, a = o.values.map(function (v) { return (v === r.v ? abs : (+p.price || 0) + (+v.price || 0)); }), mn = Math.min.apply(null, a);
        p.price = Math.round(mn * 100) / 100; o.values.forEach(function (v, i) { v.price = Math.round((a[i] - mn) * 100) / 100; });
    }
    function findExisting(g) {
        return S.products.filter(function (p) {
            var t = p.ty || {}, bc = allBarcodes(p);
            return (g.fid && t.finsateId === g.fid) || (g.cid && t.contentId === g.cid) || (g.model && !g.variants.some(function (v) { return v.barcode; }) && t.modelCode === g.model) || g.variants.some(function (v) { return v.barcode && bc.indexOf(v.barcode) > -1; });
        })[0];
    }
    function regroup() { ty.groups = groupProducts(ty.rows, ty.am).list; ty.sel = {}; ty.groups.forEach(function (g, i) { ty.sel[i] = true; }); }
    function applyImport() {
        var made = 0, upd = 0, skip = 0;
        ty.groups.forEach(function (g, gi) {
            if (!ty.sel[gi]) { skip++; return; }
            var ex = findExisting(g), vs = g.variants, prs = vs.map(function (v) { return v.price; }).filter(function (x) { return x > 0; }), minP = prs.length ? Math.min.apply(null, prs) : 0;
            var maxL = Math.max.apply(null, vs.map(function (v) { return v.list || 0; })), stock = vs.reduce(function (a, v) { return a + v.stock; }, 0);
            var tyd = { barcode: vs.length === 1 ? vs[0].barcode : '', modelCode: g.model, stockCode: g.stockCode, contentId: g.cid, url: g.url }; if (g.fid) { tyd.finsateId = g.fid; }
            var vopt = buildVariantOption(g, minP);
            if (ex) {
                if (ty.mode === 'skip') { skip++; return; }
                ex.ty = Object.assign(ex.ty || {}, tyd); delete ex.ty.variants;
                if (ty.mode === 'all') {
                    ex.name = g.name || ex.name; if (g.desc) { ex.description = g.desc; ex.short = g.desc.split('\n')[0].slice(0, 160); } if (g.images.length) { ex.images = g.images; }
                    ex.options = (ex.options || []).filter(function (o) { return !o.ty; }); if (vopt) { ex.options.unshift(vopt); }
                    ex.price = minP || ex.price; ex.compare = maxL > (minP || 0) ? maxL : 0; ex.stock = stock;
                } else {
                    var refs = vrefs(ex), hit = 0;
                    vs.forEach(function (v) { var r = v.barcode && refs.filter(function (x) { return x.v.barcode === v.barcode; })[0]; if (r) { r.v.stock = v.stock; if (v.price) { setVAbs(ex, r, v.price); } hit++; } });
                    if (hit) { syncStock(ex); } else { ex.price = minP || ex.price; ex.stock = stock; }
                    if (maxL) { ex.compare = maxL > ex.price ? maxL : 0; }
                }
                upd++; return;
            }
            var p = blank(); var base = slugify(g.name || g.key), id = base || 'urun', n = 2; while (S.products.some(function (x) { return x.id === id; })) { id = base + '-' + n++; }
            p.id = id; p.name = g.name; p.category = ty.map[g.cat] || guessCat(g.cat + ' ' + g.name); p.price = minP; p.compare = maxL > minP ? maxL : 0; p.stock = stock; p.images = g.images; p.description = g.desc; p.short = g.desc.split('\n')[0].slice(0, 160); p.badge = ''; p.highlights = []; p.ty = tyd; p.preview = { kind: 'none', shape: '' };
            if (vopt) { p.options.push(vopt); }
            S.products.unshift(p); made++;
        });
        persist().then(function () { unmark(); ty.result = made + ' yeni ürün eklendi, ' + upd + ' ürün güncellendi' + (skip ? ', ' + skip + ' atlandı' : '') + '. Mağazada görünür.'; ty.rows = null; ty.groups = null; drawTy(); });
    }
    function maskName(n) { n = String(n || '').trim(); if (!n) { return 'Trendyol Müşterisi'; } if (n.indexOf('*') > -1) { return n; } return n.split(/\s+/).map(function (w) { return w.charAt(0).toLocaleUpperCase('tr') + '***'; }).join(' '); }
    function reviewRows(rows) {
        var f = colFinder(rows), C = {
            barcode: f(['barkod', 'barcode']), model: f(['modelkodu', 'productmainid']), cid: f(['içerikid', 'contentid', 'productcontentid', 'ürünid']), pname: f(['ürünadı', 'urunadi', 'productname', 'ürün', 'urun', 'başlık']),
            text: f(['yorummetni', 'yorum', 'comment', 'değerlendirmemetni', 'review', 'metin', 'içerik'], /id$/), stars: f(['puan', 'rate', 'rating', 'yıldız', 'yildiz', 'star']), date: f(['yorumtarihi', 'tarih', 'date', 'createddate', 'lastmodifieddate']), user: f(['kullanıcıadı', 'kullanıcı', 'kullanici', 'müşteri', 'musteri', 'username', 'isim', 'ad']), id: f(['yorumid', 'reviewid', 'id'])
        };
        var out = [];
        rows.forEach(function (r) {
            var text = C.text ? String(r[C.text]).trim() : ''; if (ty.onlyText && !text) { return; }
            var st = Math.max(1, Math.min(5, Math.round(num(C.stars ? r[C.stars] : 5)) || 5)), pid = '', bc = C.barcode ? String(r[C.barcode]).trim() : '', md = C.model ? String(r[C.model]).trim() : '', cid = C.cid ? String(r[C.cid]).trim() : '', pn = C.pname ? norm(r[C.pname]) : '';
            var pr = S.products.filter(function (p) { var t = p.ty || {}, bcs = allBarcodes(p); return (bc && bcs.indexOf(bc) > -1) || (md && t.modelCode === md) || (cid && t.contentId === cid) || (pn && (norm(p.name) === pn || (pn.length > 12 && (norm(p.name).indexOf(pn) > -1 || pn.indexOf(norm(p.name)) > -1)))); })[0];
            var d = C.date ? r[C.date] : ''; if (typeof d === 'number') { d = new Date(Math.round((d - 25569) * 86400000)).toISOString().slice(0, 10); } else { var m = String(d).match(/(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/); d = m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : (String(d).match(/^\d{4}-\d{2}-\d{2}/) || [''])[0]; }
            var nm = C.user ? String(r[C.user]) : '';
            out.push({ pid: pr ? pr.id : '', matched: !!pr, name: ty.mask ? maskName(nm) : (nm || 'Müşteri'), stars: st, text: text, date: d, rid: C.id ? String(r[C.id]) : '' });
        });
        return out;
    }
    function applyReviews() {
        var add = 0, dup = 0, miss = 0, have = {}; S.reviews.forEach(function (r) { have[r.id] = 1; });
        ty.rv.forEach(function (r) {
            var pid = r.pid || ty.fallback; if (!pid) { miss++; return; }
            var hs = (pid + '|' + r.name + '|' + r.date + '|' + r.text).split('').reduce(function (h, c) { return (h * 31 + c.charCodeAt(0)) | 0; }, 7), id = ty.source + ':' + (r.rid || ('h' + hs));
            if (have[id]) { dup++; return; } have[id] = 1;
            S.reviews.push({ id: id, pid: pid, name: r.name, stars: r.stars, text: r.text, date: r.date, source: ty.source, home: true }); add++;
        });
        persist().then(function () { unmark(); ty.result = add + ' yorum eklendi' + (dup ? ', ' + dup + ' tanesi zaten vardı' : '') + (miss ? ', ' + miss + ' tanesi bir ürünle eşleşmediği için atlandı' : '') + '.'; ty.rv = null; ty.rows = null; drawTy(); });
    }
    function exportRows() {
        var out = [], skipped = 0;
        S.products.forEach(function (p) {
            var t = p.ty || {}, refs = vrefs(p);
            if (refs.length) { refs.forEach(function (r) { var st = r.v.stock === undefined || r.v.stock === '' ? p.stock : r.v.stock; out.push([r.v.barcode, t.stockCode || '', p.name + ' - ' + r.v.label, p.active === false ? 0 : st, p.compare || '', Math.round(((+p.price || 0) + (+r.v.price || 0)) * 100) / 100]); }); }
            else if (t.barcode) { out.push([t.barcode, t.stockCode || '', p.name, p.active === false ? 0 : p.stock, p.compare || '', p.price]); }
            else { skipped++; }
        });
        return { rows: out, skipped: skipped };
    }
    function download(name, text) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
    function csvCell(v) { v = String(v == null ? '' : v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }

    function drawTy() {
        var el = $('#ty-body'); if (!el) { return; }
        var tabs = [['products', 'Ürünleri aktar'], ['reviews', 'Yorumları aktar'], ['export', 'Fiyat ve stok dosyası']];
        var h = '<div class="tabs">' + tabs.map(function (t) { return '<a data-tytab="' + t[0] + '" class="' + (ty.tab === t[0] ? 'on' : '') + '">' + t[1] + '</a>'; }).join('') + '</div>';
        if (ty.result) { h += '<div class="note" style="background:#e6f6ec;border-color:#b9e3c8;color:#17673a"><b>Tamam.</b> ' + esc(ty.result) + '</div>'; }
        if (ty.err) { h += '<div class="note" style="background:#fde8e6;border-color:#f3b8b2;color:#8f1d12">' + esc(ty.err) + '</div>'; }
        var drop = function (id, label, hint) { return '<div class="card"><h2>' + label + '</h2><p class="sub">' + hint + '</p><label class="btn pri" style="cursor:pointer">Dosya seç (.xlsx, .csv, .json)<input type="file" id="' + id + '" accept=".xlsx,.xls,.csv,.tsv,.txt,.json" hidden></label>' + (ty.file ? ' <span class="sub">' + esc(ty.file) + '</span>' : '') + '</div>'; };
        if (ty.tab === 'products') {
            h += drop('ty-file', 'Trendyol ürün listesi', 'Trendyol satıcı panelinde <b>Ürünlerim</b> sayfasından ürün listesini Excel olarak dışa aktarın ve buraya yükleyin. Sütunlar (barkod, ürün adı, fiyat, stok, görseller…) otomatik tanınır. Aynı model kodu ve aynı ürün adına sahip satırlar tek ilan (renk/beden seçeneği) olur; farklı ürünler ayrı ayrı alınır.');
            if (ty.groups) {
                var cats = {}; ty.groups.forEach(function (g) { cats[g.cat] = 1; });
                var keys0 = ty.rows && ty.rows.length ? Object.keys(ty.rows[0]) : [], am = ty.am, warn = [];
                if (!am.col.sale) { warn.push('Fiyat sütunu bulunamadı'); } if (!am.col.stock) { warn.push('Stok sütunu bulunamadı'); } if (!am.imgCols.length) { warn.push('Görsel sütunu bulunamadı'); }
                var nImg = ty.groups.reduce(function (a, g) { return a + g.images.length; }, 0), nVar = ty.groups.filter(function (g) { return g.variants.length > 1; }).length;
                h += '<div class="card"><h2>Sütun eşleştirme <span class="sp"></span><span class="tag">' + keys0.length + ' sütun · ' + ty.rows.length + ' satır</span></h2>' + (warn.length ? '<div class="note" style="background:#fde8e6;border-color:#f3b8b2;color:#8f1d12"><b>' + warn.join(' · ') + '.</b> Aşağıdan doğru sütunu seçin.</div>' : '<p class="sub">Sütunlar otomatik tanındı. Yanlış olan varsa değiştirin; liste anında güncellenir. Şu an <b>' + ty.groups.length + '</b> ürün, <b>' + nVar + '</b> tanesi varyantlı, toplam <b>' + nImg + '</b> görsel okundu.</p>') +
                    '<div class="grid3">' + TYF.map(function (f) { return '<label class="f"><span>' + f[1] + '</span><select data-tycol="' + f[0] + '"><option value="">— yok —</option>' + keys0.map(function (k) { return '<option value="' + esc(k) + '"' + (am.col[f[0]] === k ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select></label>'; }).join('') + '</div>' +
                    '<h3 style="font-size:14px;margin:14px 0 6px">Görsel sütunları</h3><div class="chips2">' + keys0.map(function (k) { return '<label class="chk"><input type="checkbox" data-tyimg="' + esc(k) + '"' + (am.imgCols.indexOf(k) > -1 ? ' checked' : '') + '> ' + esc(k) + '</label>'; }).join('') + '</div>' +
                    '<h3 style="font-size:14px;margin:14px 0 6px">Varyant sütunları (renk, beden, model…)</h3><div class="chips2">' + keys0.map(function (k) { return '<label class="chk"><input type="checkbox" data-tyvar="' + esc(k) + '"' + (am.varCols.indexOf(k) > -1 ? ' checked' : '') + '> ' + esc(k) + '</label>'; }).join('') + '</div>' +
                    '<label class="f" style="max-width:380px;margin-top:12px"><span>Satırlar nasıl ürün olsun?</span><select id="ty-group"><option value="colorsplit"' + (am.group === 'colorsplit' ? ' selected' : '') + '>Renk ayrı ilan, beden aynı ilanda seçenek — önerilen</option><option value="modelname"' + (am.group === 'modelname' ? ' selected' : '') + '>Aynı model kodu + aynı ürün adı = tek ilan (renk ve beden birlikte seçenek olur)</option><option value="model"' + (am.group === 'model' ? ' selected' : '') + '>Yalnızca model koduna göre tek ilan</option><option value="name"' + (am.group === 'name' ? ' selected' : '') + '>Aynı ürün adına sahip satırlar tek ürün (varyant)</option><option value="row"' + (am.group === 'row' ? ' selected' : '') + '>Her barkod / satır ayrı ürün</option></select></label></div>';
                h += '<div class="card"><h2>' + ty.groups.length + ' ürün bulundu</h2><div class="grid2"><label class="f"><span>Sitede zaten varsa</span><select id="ty-mode"><option value="stock"' + (ty.mode === 'stock' ? ' selected' : '') + '>Sadece fiyat ve stoğu güncelle</option><option value="all"' + (ty.mode === 'all' ? ' selected' : '') + '>Ad, açıklama, görseller, fiyat ve stoğu güncelle</option><option value="skip"' + (ty.mode === 'skip' ? ' selected' : '') + '>Atla</option></select></label></div>';
                var ck = Object.keys(cats).filter(Boolean);
                if (ck.length) { h += '<h3 style="font-size:14px;margin:14px 0 6px">Kategori eşleştirme</h3><div class="grid2">' + ck.map(function (c) { return '<label class="f"><span>' + esc(c) + '</span><select data-tycat="' + esc(c) + '">' + S.cats.map(function (x) { return '<option value="' + esc(x.slug) + '"' + ((ty.map[c] || guessCat(c)) === x.slug ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></label>'; }).join('') + '</div>'; }
                h += '<table class="t" style="margin-top:14px"><thead><tr><th style="width:30px"><input type="checkbox" id="ty-all" checked></th><th>Ürün</th><th>Fiyat</th><th>Stok</th><th>Varyant</th><th>Görsel</th><th>Durum</th></tr></thead><tbody>' + ty.groups.map(function (g, i) {
                    var ex = findExisting(g), pr = g.variants.map(function (v) { return v.price; }).filter(Boolean), mn = pr.length ? Math.min.apply(null, pr) : 0, mx = pr.length ? Math.max.apply(null, pr) : 0;
                    return '<tr><td><input type="checkbox" data-tysel="' + i + '"' + (ty.sel[i] ? ' checked' : '') + '></td><td><div class="nm">' + (g.images[0] ? '<img class="thumb" src="' + esc(g.images[0]) + '" alt="">' : '<span class="thumb ph"></span>') + '<span>' + esc(g.name) + '</span></div></td><td>' + (mn ? mn.toLocaleString('tr-TR') + (mx > mn ? '–' + mx.toLocaleString('tr-TR') : '') + ' TL' : '—') + '</td><td>' + g.variants.reduce(function (a, v) { return a + v.stock; }, 0) + '</td><td>' + g.variants.length + '</td><td>' + g.images.length + '</td><td>' + (ex ? '<span class="chipst plan">Güncellenecek</span>' : '<span class="chipst on">Yeni</span>') + '</td></tr>';
                }).join('') + '</tbody></table><div style="margin-top:14px"><button class="btn pri" id="ty-go">Seçilenleri aktar</button></div></div>';
            }
        } else if (ty.tab === 'reviews') {
            h += drop('ty-file', 'Trendyol yorumları', 'Yorumları Excel/CSV/JSON dosyası olarak yükleyin. Her yorum, barkod, model kodu, içerik ID veya ürün adına göre sitedeki ürünle eşleştirilir. Yorumlar ürün sayfasında <b>"Trendyol Yorumu"</b> etiketiyle gösterilir.');
            h += '<div class="card"><h2>veya yapıştırın</h2><p class="sub">Excel\'den kopyaladığınız tabloyu (başlık satırıyla) ya da JSON listesini buraya yapıştırın.</p><textarea id="ty-paste" rows="4" style="width:100%" placeholder="Barkod&#9;Puan&#9;Yorum&#9;Tarih&#9;Kullanıcı"></textarea><div style="margin-top:8px"><button class="btn" id="ty-parse">Yapıştırılanı oku</button></div></div>';
            if (ty.rv) {
                var mt = ty.rv.filter(function (r) { return r.matched; }).length;
                h += '<div class="card"><h2>' + ty.rv.length + ' yorum bulundu · ' + mt + ' tanesi bir ürünle eşleşti</h2><div class="grid2"><label class="f"><span>Eşleşmeyen yorumlar şu ürüne eklensin</span><select id="ty-fb"><option value="">Eklenmesin (atla)</option>' + S.products.map(function (p) { return '<option value="' + esc(p.id) + '"' + (ty.fallback === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select><small>Dosyada ürün sütunu yoksa yorumların ait olduğu ürünü seçin.</small></label><label class="f"><span>Etiket</span><select id="ty-src"><option value="trendyol"' + (ty.source === 'trendyol' ? ' selected' : '') + '>Trendyol Yorumu</option><option value="manual"' + (ty.source === 'manual' ? ' selected' : '') + '>Müşteri Yorumu</option></select></label></div>' +
                    '<label class="chk"><input type="checkbox" id="ty-mask"' + (ty.mask ? ' checked' : '') + '> Müşteri adlarını gizle (A*** K***) — önerilir</label><label class="chk"><input type="checkbox" id="ty-txt"' + (ty.onlyText ? ' checked' : '') + '> Sadece yazılı yorumları al</label>' +
                    '<table class="t" style="margin-top:10px"><thead><tr><th>Ürün</th><th>Puan</th><th>Yorum</th></tr></thead><tbody>' + ty.rv.slice(0, 8).map(function (r) { var p = S.products.filter(function (x) { return x.id === r.pid; })[0]; return '<tr><td>' + (p ? esc(p.name) : '<span class="chipst off">Eşleşmedi</span>') + '</td><td>' + r.stars + ' ★</td><td>' + esc(r.text.slice(0, 90)) + '</td></tr>'; }).join('') + '</tbody></table>' + (ty.rv.length > 8 ? '<p class="sub">…ve ' + (ty.rv.length - 8) + ' yorum daha</p>' : '') + '<div style="margin-top:14px"><button class="btn pri" id="ty-rgo">Yorumları ekle</button></div></div>';
            }
            h += '<p class="sub">Eklenen yorumları <a href="#/reviews">Yorumlar</a> sayfasından yönetebilirsiniz. Aynı yorum tekrar yüklenirse ikinci kez eklenmez.</p>';
        } else if (ty.tab === 'export') {
            var ex = exportRows();
            h += '<div class="card"><h2>Trendyol\'a fiyat ve stok gönderme dosyası</h2><p class="sub">Panelde ürün fiyat/stoğunu değiştirdikten sonra bu dosyayı indirip Trendyol satıcı panelindeki toplu fiyat/stok güncelleme ekranına yükleyebilir ya da sütunları kendi şablonunuza kopyalayabilirsiniz. Finsate ile otomatik fiyat/stok güncellemesi, site hostinge kurulduğunda Admin → Entegrasyon (API) sayfasındaki API bilgileriyle yapılır; bu önizleme sitesi internetten erişilebilir bir sunucu olmadığı için Finsate\'e bağlanamaz.</p><p><b>' + ex.rows.length + '</b> satır hazır' + (ex.skipped ? ' · <span style="color:#b3261e">' + ex.skipped + ' üründe barkod yok, dosyaya dahil değil</span>' : '') + '</p><button class="btn pri" id="ty-exp"' + (ex.rows.length ? '' : ' disabled') + '>CSV indir</button>' +
                (ex.rows.length ? '<table class="t" style="margin-top:12px"><thead><tr><th>Barkod</th><th>Ürün</th><th>Stok</th><th>Satış fiyatı</th></tr></thead><tbody>' + ex.rows.slice(0, 10).map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[2]) + '</td><td>' + r[3] + '</td><td>' + r[5] + '</td></tr>'; }).join('') + '</tbody></table>' : '') + '</div>';
        }
        el.innerHTML = h;
    }
    function initTy() {
        var main = $('#main'); drawTy();
        main.onclick = function (e) {
            var t = e.target.closest('[data-tytab]'); if (t) { ty.tab = t.dataset.tytab; ty.result = ''; ty.err = ''; ty.groups = null; ty.rv = null; ty.file = ''; drawTy(); return; }
            if (e.target.id === 'ty-go') { applyImport(); }
            if (e.target.id === 'ty-rgo') { applyReviews(); }
            if (e.target.id === 'ty-exp') { var x = exportRows(); download('trendyol-fiyat-stok.csv', ['Barkod', 'Stok Kodu', 'Ürün Adı', 'Stok Adedi', 'Piyasa Satış Fiyatı', 'Trendyol\'da Satılacak Fiyat'].join(';') + '\r\n' + x.rows.map(function (r) { return r.map(csvCell).join(';'); }).join('\r\n')); }
            if (e.target.id === 'ty-parse') { var v = $('#ty-paste').value.trim(); if (!v) { return; } try { ty.rows = v.charAt(0) === '[' || v.charAt(0) === '{' ? [].concat(JSON.parse(v)) : parseCSV(v); ty.rv = reviewRows(ty.rows); ty.err = ty.rv.length ? '' : 'Okunabilen yorum bulunamadı. Başlık satırında Yorum ve Puan sütunları olmalı.'; ty.file = 'yapıştırılan veri'; } catch (x) { ty.err = 'Veri okunamadı.'; } drawTy(); }
            if (e.target.id === 'ty-all') { ty.groups.forEach(function (g, i) { ty.sel[i] = e.target.checked; }); drawTy(); }
        };
        main.onchange = function (e) {
            var t = e.target;
            if (t.id === 'ty-file') {
                var f = t.files[0]; if (!f) { return; } ty.result = ''; ty.err = ''; ty.file = f.name;
                readTable(f).then(function (rows) {
                    ty.rows = rows;
                    if (ty.tab === 'products') { ty.am = autoMap(rows); regroup(); if (!ty.groups.length) { ty.err = 'Üründe okunabilir satır bulunamadı. İlk satırın sütun başlıkları olduğundan emin olun.'; } }
                    else { ty.rv = reviewRows(rows); if (!ty.rv.length) { ty.err = 'Yorum bulunamadı. Dosyada "Yorum" ve "Puan" sütunları olmalı.'; } }
                    drawTy();
                }).catch(function (er) { ty.err = er.message || 'Dosya okunamadı.'; drawTy(); });
            }
            if (t.dataset.tycol !== undefined) { ty.am.col[t.dataset.tycol] = t.value; if (t.dataset.tycol === 'model') { ty.am.group = t.value ? 'model' : 'name'; } regroup(); drawTy(); return; }
            if (t.dataset.tyimg !== undefined || t.dataset.tyvar !== undefined) { var arr = t.dataset.tyimg !== undefined ? ty.am.imgCols : ty.am.varCols, cn = t.dataset.tyimg !== undefined ? t.dataset.tyimg : t.dataset.tyvar, ix = arr.indexOf(cn); if (t.checked && ix < 0) { arr.push(cn); } if (!t.checked && ix > -1) { arr.splice(ix, 1); } regroup(); drawTy(); return; }
            if (t.id === 'ty-group') { ty.am.group = t.value; regroup(); drawTy(); return; }
            if (t.id === 'ty-mode') { ty.mode = t.value; }
            if (t.dataset.tycat) { ty.map[t.dataset.tycat] = t.value; }
            if (t.dataset.tysel) { ty.sel[t.dataset.tysel] = t.checked; }
            if (t.id === 'ty-fb') { ty.fallback = t.value; } if (t.id === 'ty-src') { ty.source = t.value; }
            if (t.id === 'ty-mask' || t.id === 'ty-txt') { ty.mask = $('#ty-mask').checked; ty.onlyText = $('#ty-txt').checked; if (ty.rows) { ty.rv = reviewRows(ty.rows); drawTy(); } }
        };
    }

    /* ---------- Yorumlar sayfası ---------- */
    var rvq = { pid: '', q: '' };
    function drawReviews() {
        var el = $('#rv-body'); if (!el) { return; }
        var list = S.reviews.filter(function (r) { return (!rvq.pid || r.pid === rvq.pid) && (!rvq.q || (r.text + r.name).toLocaleLowerCase('tr').indexOf(rvq.q.toLocaleLowerCase('tr')) > -1); });
        el.innerHTML = '<div class="tools"><select id="rv-p"><option value="">Tüm ürünler</option>' + S.products.map(function (p) { return '<option value="' + esc(p.id) + '"' + (rvq.pid === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select><input id="rv-q" placeholder="Yorumlarda ara" value="' + esc(rvq.q) + '"></div>' +
            (list.length ? '<table class="t"><thead><tr><th>Ürün</th><th>Yorum</th><th>Puan</th><th>Ana sayfada</th><th></th></tr></thead><tbody>' + list.slice(0, 100).map(function (r) { var p = S.products.filter(function (x) { return x.id === r.pid; })[0]; return '<tr><td style="max-width:180px">' + (p ? esc(p.name) : '<i>silinmiş ürün</i>') + '</td><td><div style="max-width:420px"><b>' + esc(r.name) + '</b> <span class="chipst">' + esc(r.source === 'trendyol' ? 'Trendyol Yorumu' : 'Müşteri Yorumu') + '</span><br>' + esc(r.text.slice(0, 160)) + '</div></td><td>' + r.stars + ' ★</td><td><input type="checkbox" data-rvh="' + esc(r.id) + '"' + (r.home !== false ? ' checked' : '') + '></td><td><button class="btn sm dng" data-rvd="' + esc(r.id) + '">Sil</button></td></tr>'; }).join('') + '</tbody></table>' + (list.length > 100 ? '<p class="sub">İlk 100 yorum gösteriliyor.</p>' : '') : '<div class="empty" style="padding:30px;text-align:center;color:#777">' + (S.reviews.length ? 'Filtreye uyan yorum yok.' : 'Henüz yorum yok. Trendyol yorumlarını <a href="#/trendyol">Trendyol</a> sayfasından aktarabilirsiniz. Sitede yalnızca burada görünen gerçek yorumlar gösterilir.') + '</div>');
    }
    function initReviews() {
        drawReviews(); var main = $('#main');
        main.oninput = function (e) { if (e.target.id === 'rv-q') { rvq.q = e.target.value; drawReviews(); var i = $('#rv-q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } };
        main.onchange = function (e) {
            if (e.target.id === 'rv-p') { rvq.pid = e.target.value; drawReviews(); }
            if (e.target.dataset.rvh) { var r = S.reviews.filter(function (x) { return x.id === e.target.dataset.rvh; })[0]; if (r) { r.home = e.target.checked; persist().then(function () { toast('Kaydedildi.'); }); } }
        };
        main.onclick = function (e) { var d = e.target.closest('[data-rvd]'); if (d && confirm('Bu yorum silinsin mi?')) { S.reviews = S.reviews.filter(function (x) { return x.id !== d.dataset.rvd; }); persist().then(function () { toast('Silindi.'); drawReviews(); }); } };
    }

    /* ---------- Giriş ---------- */
    function boot() {
        shell();
        var main = $('#main');
        main.addEventListener('input', function (e) { onInput(e); if (e.target.id === 'psearch') { q.s = e.target.value; $('#plist').innerHTML = prodTable(); } });
        main.addEventListener('change', function (e) { if (e.target.id === 'pstatus') { q.st = e.target.value; $('#plist').innerHTML = prodTable(); return; }
            if (e.target.id === 'pcat') { q.cat = e.target.value; $('#plist').innerHTML = prodTable(); return; }
            if (e.target.id === 'psrc') { q.src = e.target.value; $('#plist').innerHTML = prodTable(); return; }
            if (e.target.id === 'psort') { q.sort = e.target.value; $('#plist').innerHTML = prodTable(); return; }
            if (e.target.id === 'bcat') { var v = e.target.value; if (!v) { return; } S.products.forEach(function (p) { if (q.sel[p.id]) { p.category = v === '__none' ? '' : v; } }); persist().then(function () { toast('Kategori güncellendi.'); $('#plist').innerHTML = prodTable(); }); return; } onInput(e); onFile(e); });
        document.addEventListener('click', onClick);
        document.addEventListener('pointerdown', dzDown); document.addEventListener('pointermove', dzMove); document.addEventListener('pointerup', dzUp);
        document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); cmdkOpen(); return; } if ((e.ctrlKey || e.metaKey) && !e.altKey && /^[zyZY]$/.test(e.key) && curView === 'previews' && DZ.id && tplById(DZ.id) && tplById(DZ.id).kind === 'design') { var tg = e.target; if (!(tg && (tg.tagName === 'TEXTAREA' || (tg.tagName === 'INPUT' && /^(text|number|search|)$/.test(tg.type))))) { e.preventDefault(); dzHist(/^[yY]$/.test(e.key) || e.shiftKey ? 1 : -1); return; } } if (curView === 'editor' && window.__edKeys) { window.__edKeys(e); } });
        $('#burger').addEventListener('click', function () { $('#side').classList.toggle('open'); });
        window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
        var lastHash = location.hash;
        window.addEventListener('hashchange', function () {
            if (dirty && !confirm('Kaydedilmemiş değişiklikler var. Sayfadan ayrılmak istiyor musunuz?')) { history.replaceState(null, '', lastHash || '#/'); return; }
            if (dirty) { dbGet().then(function (s) { S = merge(s); unmark(); lastHash = location.hash; route(); }); return; }
            lastHash = location.hash; route();
        });
        route();
    }
    /* ---- Giriş güvenliği: PBKDF2 doğrulama, kilitleme, zaman aşımı ---- */
    function b64d(x) { var b = atob(x), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) { u[i] = b.charCodeAt(i); } return u; }
    function b64e(u) { var s = ''; for (var i = 0; i < u.length; i++) { s += String.fromCharCode(u[i]); } return btoa(s); }
    function pbk(pw, salt, it) {
        return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']).then(function (k) {
            return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: it }, k, 256);
        }).then(function (b) { return new Uint8Array(b); });
    }
    function eqb(a, b) { if (a.length !== b.length) { return false; } var r = 0; for (var i = 0; i < a.length; i++) { r |= a[i] ^ b[i]; } return r === 0; }
    function checkPw(pw) { var p = AUTH.split('$'); return pbk(pw, b64d(p[2]), +p[1]).then(function (h) { return eqb(h, b64d(p[3])); }); }
    function mkHash(pw) { var salt = crypto.getRandomValues(new Uint8Array(16)); return pbk(pw, salt, 600000).then(function (h) { return 'pbkdf2$600000$' + b64e(salt) + '$' + b64e(h); }); }
    window.__saMkHash = mkHash;
    /* ---- Şifreli yedek (AES-GCM) ---- */
    function aesKey(pw, salt, it) { return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']).then(function (k) { return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: it }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }); }
    function encBackup(obj, pw) { var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); return aesKey(pw, salt, 300000).then(function (k) { return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(JSON.stringify(obj))); }).then(function (c) { return { enc: 1, it: 300000, salt: b64e(salt), iv: b64e(iv), data: b64e(new Uint8Array(c)) }; }); }
    function decBackup(j, pw) { return aesKey(pw, b64d(j.salt), j.it).then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(j.iv) }, k, b64d(j.data)); }).then(function (b) { return JSON.parse(new TextDecoder().decode(b)); }); }
    function saveFile(txt, name) { var u = URL.createObjectURL(new Blob([txt], { type: 'application/json' })), l = document.createElement('a'); l.href = u; l.download = name; l.click(); }
    var LK = 'sa-lock';
    function lockInfo() { try { return JSON.parse(localStorage.getItem(LK) || '{}'); } catch (x) { return {}; } }
    function lockSave(o) { try { localStorage.setItem(LK, JSON.stringify(o)); } catch (x) { } }
    function lockWait(n) { return n < 3 ? 0 : n < 5 ? 30 : n < 8 ? 300 : n < 12 ? 3600 : 86400; }
    var IDLE_MS = 30 * 60 * 1000, lastAct = Date.now();
    function logout() { try { sessionStorage.removeItem('sa-admin'); } catch (x) { } location.reload(); }
    function watchIdle() {
        ['click', 'keydown', 'mousemove', 'touchstart', 'scroll'].forEach(function (ev) { document.addEventListener(ev, function () { lastAct = Date.now(); }, { passive: true }); });
        setInterval(function () { if (Date.now() - lastAct > IDLE_MS) { logout(); } }, 20000);
    }
    function login() {
        $('#app').innerHTML = '<div class="login"><form class="box" id="lf"><div class="logo">S</div><h1>SteelArt Yönetim</h1><p>Mağazanı yönetmek için giriş yap.</p><div class="err" id="le" hidden></div><label class="f"><span>Kullanıcı adı</span><input type="text" id="lu" autocomplete="username"></label><label class="f"><span>Şifre</span><input type="password" id="lp" autocomplete="current-password" autofocus></label><button class="btn pri" style="width:100%;justify-content:center" id="lb">Giriş yap</button></form></div>';
        var busy = false;
        $('#lf').addEventListener('submit', function (e) {
            e.preventDefault(); if (busy) { return; }
            var li = lockInfo(), now = Date.now(), er = $('#le');
            if (li.until && li.until > now) { er.textContent = 'Çok fazla deneme. ' + Math.ceil((li.until - now) / 1000) + ' sn sonra tekrar deneyin.'; er.hidden = false; return; }
            busy = true; $('#lb').disabled = true;
            var okUser = $('#lu').value.trim() === 'admin';
            checkPw($('#lp').value).then(function (okp) {
                busy = false; $('#lb').disabled = false;
                if (okp && okUser) { lockSave({}); try { sessionStorage.setItem('sa-admin', '1'); } catch (x) { } lastAct = Date.now(); start(); return; }
                var n = (li.n || 0) + 1, w = lockWait(n); lockSave({ n: n, until: w ? Date.now() + w * 1000 : 0 });
                er.textContent = w ? 'Hatalı giriş. ' + w + ' sn beklemeniz gerekiyor.' : 'Kullanıcı adı veya şifre hatalı.'; er.hidden = false; $('#lp').value = '';
            }, function () { busy = false; $('#lb').disabled = false; er.textContent = 'Bu tarayıcı güvenli girişi desteklemiyor (HTTPS gerekir).'; er.hidden = false; });
        });
    }
    window.__stDraft = function () { return S; };
    try { if ('serviceWorker' in navigator) { navigator.serviceWorker.register('/SteelArt-Preview/yonetim-hkdh4sqgd6/sw.js').catch(function () { }); } } catch (x) { }
    var PWA = null; window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); PWA = e; var b = document.getElementById('pwab'); if (b) { b.hidden = false; } });
    function start() { watchIdle(); dbGet().then(function (s) { S = merge(s); boot(); syncCheck(); document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { syncCheck(); } }); }); }
    var ok = false; try { ok = sessionStorage.getItem('sa-admin') === '1'; } catch (x) { }
    if (ok) { start(); } else { login(); }
})();
