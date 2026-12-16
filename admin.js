/* SteelArt önizleme — yönetim paneli (Shopify tarzı, tarayıcıda çalışır) */
(function () {
    'use strict';
    var D = window.STORE, B = D.base, DB_KEY = 'v3', PASS = 'steelart-demo';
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
        back: '<path d="m15 18-6-6 6-6"/>'
    };
    var ic = function (n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICON[n] + '</svg>'; };

    /* ---------- Veri ---------- */
    var dtab = 'coupons', S = null, cur = null, curNew = false, dirty = false, tab = 'home', q = { s: '', st: '' };
    var KEYS = ['products', 'cats', 'topbar', 'menu', 'footerQuick', 'footerService', 'settings', 'cms', 'pages', 'texts', 'imgs', 'discounts', 'reviews', 'blocks'];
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
    function merge(saved) {
        var o = clone(D); delete o.icons;
        if (saved) {
            KEYS.forEach(function (k) { if (saved[k] !== undefined) { if (k === 'settings' || k === 'cms') { for (var x in saved[k]) { o[k][x] = saved[k][x]; } } else { o[k] = clone(saved[k]); } } });
        }
        return o;
    }
    function persist() { var out = { v: 3 }; KEYS.forEach(function (k) { out[k] = S[k]; }); return dbPut(out); }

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
    var routes = {
        dash: function () {
            var act = S.products.filter(function (p) { return p.active; }), low = S.products.filter(function (p) { return p.stock <= 5; });
            return '<div class="wrap"><div class="head"><h1>Genel Bakış</h1></div>' +
                '<div class="note">Bu bir önizleme panelidir: yaptığınız değişiklikler yalnızca bu tarayıcıda saklanır ve mağazada hemen görünür. Gerçek siteye geçişte bu alanlar veritabanına bağlanacak.</div>' +
                '<div class="stats"><div class="stat"><span>Toplam ürün</span><b>' + S.products.length + '</b></div><div class="stat"><span>Yayında</span><b>' + act.length + '</b></div><div class="stat"><span>Stoğu azalan</span><b>' + low.length + '</b></div><div class="stat"><span>Kategori</span><b>' + S.cats.length + '</b></div></div>' +
                '<div class="cols"><div class="card"><h2>Stoğu azalan ürünler</h2>' + (low.length ? '<table class="t"><tbody>' + low.map(function (p) { return '<tr class="row" data-go="#/products/' + esc(p.id) + '"><td><div class="nm">' + thumb(p) + esc(p.name) + '</div></td><td>' + stockHtml(p.stock) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="empty">Tüm ürünlerin stoğu yeterli.</div>') + '</div>' +
                '<div class="card"><h2>Hızlı işlemler</h2><div style="display:grid;gap:8px"><a class="btn pri" href="#/products/new">+ Ürün ekle</a><a class="btn" href="#/editor">Sitede yazı ve görsel düzenle</a><a class="btn" href="#/discounts">İndirim ve kupon tanımla</a><a class="btn" href="#/pages">Banner ve yazıları düzenle</a><a class="btn" href="#/menu">Menüyü düzenle</a><a class="btn" href="' + B + '/" target="_blank">Mağazayı görüntüle ↗</a></div></div></div></div>';
        },
        products: function () {
            return '<div class="wrap"><div class="head"><h1>Ürünler</h1><span class="sp"></span><a class="btn pri" href="#/products/new">+ Ürün ekle</a></div><div class="card" style="padding:0"><div style="padding:12px 12px 0"><div class="tools"><input type="search" id="psearch" placeholder="Ürün ara…" value="' + esc(q.s) + '"><select id="pstatus"><option value="">Tüm durumlar</option><option value="1"' + (q.st === '1' ? ' selected' : '') + '>Yayında</option><option value="0"' + (q.st === '0' ? ' selected' : '') + '>Taslak</option><option value="low"' + (q.st === 'low' ? ' selected' : '') + '>Stoğu azalan</option></select></div></div><div id="plist">' + prodTable() + '</div></div></div>';
        },
        product: function () {
            var p = cur, i = S.products.indexOf(p);
            var pre = curNew ? 'cur' : 'cur';
            var h = '<div class="wrap">' + linkList() + '<div class="head"><button class="back" data-go="#/products" aria-label="Geri">' + ic('back') + '</button><h1>' + (curNew ? 'Yeni ürün' : esc(p.name || 'Ürün')) + '</h1><span class="sp"></span>' + (curNew ? '' : '<a class="btn" href="' + purl(p.id) + '" target="_blank">Mağazada gör ↗</a>') + '</div><div class="cols"><div>';
            h += '<div class="card"><h2>Ürün bilgileri</h2>' + fld('Ürün adı', 'cur.name', { ph: 'Örn. Kişiye Özel İsim Kolye' }) + fld('Kısa açıklama', 'cur.short', { type: 'area', rows: 2, hint: 'Ürün adının altında ve arama sonuçlarında görünür.' }) + fld('Detaylı açıklama', 'cur.description', { type: 'area', rows: 5 }) + '</div>';
            h += '<div class="card"><h2>Görseller <span class="sp"></span><span class="tag">İlk görsel ana görseldir</span></h2><div class="imgs">' + p.images.map(function (s, k) {
                return '<div class="im"><img src="' + esc(img(s)) + '" alt="">' + (k === 0 ? '<span class="main">Ana</span>' : '') + '<div class="bar"><button data-a="imove" data-i="' + k + '" data-d="-1" title="Sola">←</button><button data-a="imove" data-i="' + k + '" data-d="1" title="Sağa">→</button><button data-a="idel" data-i="' + k + '" title="Sil">✕</button></div></div>';
            }).join('') + '<label class="add-im"><div><div style="font-size:22px">+</div>Görsel ekle</div><input type="file" accept="image/*" multiple hidden data-a="addimgs"></label></div></div>';
            h += '<div class="card"><h2>Fiyat ve stok</h2>' + (p.ty && p.ty.variants && p.ty.variants.length > 1 ? '<p class="sub" style="margin-top:0">Bu üründe varyantlar var: fiyat ve stok aşağıdaki Varyantlar bölümünden hesaplanır.</p>' : '') + '<div class="grid3">' + fld('Fiyat', 'cur.price', { type: 'number', num: 1, pre: '₺', step: '0.01', min: 0 }) + fld('Karşılaştırma fiyatı', 'cur.compare', { type: 'number', num: 1, pre: '₺', step: '0.01', min: 0, hint: 'İndirim göstermek için (üstü çizili).' }) + fld('Stok adedi', 'cur.stock', { type: 'number', num: 1, min: 0 }) + '</div></div>';
                        if (!p.ty) { p.ty = { barcode: '', modelCode: '', stockCode: '', contentId: '', url: '', variants: [] }; }
            var vs = p.ty.variants, hv = vs.length > 1;
            h += '<div class="card"><h2>Varyantlar <span class="sp"></span><span class="tag">Renk, boyut, model… her birinin kendi fiyatı ve stoğu</span></h2><p class="sub">Müşteri ürün sayfasında bunlardan birini seçer. Stoğu 0 olan varyant "Tükendi" görünür. Toplam stok ve en düşük fiyat otomatik hesaplanır.</p>' +
                '<label class="f" style="max-width:320px"><span>Seçim başlığı</span><input type="text" data-b="cur.variantName" value="' + esc(p.variantName || 'Seçenek') + '" placeholder="Renk, Boyut, Model…"></label>' +
                (vs.length ? '<table class="t vt"><thead><tr><th>Varyant adı</th><th>Fiyat (₺)</th><th>Stok</th><th>Barkod / SKU</th><th></th></tr></thead><tbody>' + vs.map(function (v, j) { var V = 'cur.ty.variants.' + j; return '<tr><td><input type="text" data-b="' + V + '.label" value="' + esc(v.label) + '" placeholder="Altın"></td><td><input type="number" step="0.01" min="0" data-b="' + V + '.price" data-num="1" value="' + (v.price || 0) + '"></td><td><input type="number" min="0" data-b="' + V + '.stock" data-num="1" value="' + (v.stock || 0) + '"></td><td><input type="text" data-b="' + V + '.barcode" value="' + esc(v.barcode) + '"></td><td><button class="btn sm ico dng" data-a="vrdel" data-i="' + j + '" title="Sil">✕</button></td></tr>'; }).join('') + '</tbody></table>' : '<div class="empty" style="padding:12px">Varyant yok. Tek seçenekli ürünlerde burayı boş bırakın.</div>') +
                '<div class="vq"><input type="text" id="vq" placeholder="Hızlı ekle: Altın, Gümüş, Rose"><button class="btn sm" data-a="vquick">Ekle</button><button class="btn sm" data-a="vradd">+ Boş satır</button></div></div>';
h += '<div class="card"><h2>Kişiselleştirme seçenekleri <span class="sp"></span></h2><p class="sub">Müşterinin ürün sayfasında doldurduğu alanlar: isim yazma, fotoğraf yükleme, renk, zincir uzunluğu vb.</p>' + p.options.map(optionCard).join('') +
                '<div class="chips" style="margin-top:6px"><span class="tag" style="background:none;padding-left:0">Seçenek ekle:</span><button class="btn sm" data-a="oadd" data-t="text">+ Yazı / İsim</button><button class="btn sm" data-a="oadd" data-t="file">+ Fotoğraf yükleme</button><button class="btn sm" data-a="oadd" data-t="date">+ Tarih</button><button class="btn sm" data-a="oadd" data-t="color">+ Renk</button><button class="btn sm" data-a="oadd" data-t="select">+ Seçim listesi</button></div></div>';
            if (!p.preview) { p.preview = { kind: 'none', shape: '' }; }
            var PV = [['text|necklace', 'Kolye — isim (zincir üzerinde)'], ['text|bar', 'Kolye — tarih plakası (dikey)'], ['photo|round', 'Kolye — yuvarlak fotoğraf'], ['photo|heart', 'Kolye — kalp fotoğraf'], ['photo|locket', 'Kolye — kapaklı fotoğraf'], ['text|plate', 'Bileklik — isim plakası'], ['text|chainplate', 'Zincir bileklik — isim plakası'], ['photo|strap', 'Bileklik — deri kayış + fotoğraf'], ['text|beads', 'Tesbih — isimli'], ['stones|beads', 'Tesbih — taş rengi'], ['none|', 'Önizleme yok']], pk = p.preview.kind + '|' + (p.preview.shape || '');
            h += '<div class="card"><h2>Canlı önizleme</h2><p class="sub">Ürün sayfasında müşterinin seçimlerini anında gösteren çizim. Her üründe kişiselleştirme kutusunun en üstünde yer alır.</p><label class="f"><span>Önizleme türü</span><select data-pv="1">' + PV.map(function (x) { return '<option value="' + x[0] + '"' + (pk === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' + (p.preview.kind === 'photo' && p.preview.shape === 'locket' ? sideUI(p) : '') + '</div>';
            if (!p.ty) { p.ty = { barcode: '', modelCode: '', stockCode: '', contentId: '', url: '', variants: [] }; }
            h += '<div class="card"><h2>Barkod ve entegrasyon kodları</h2><p class="sub">Finsate / Trendyol ile fiyat-stok eşleştirmesi ve yorumların bu ürüne bağlanması için kullanılır. Varyantlı ürünlerde her varyantın barkodu yukarıdaki Varyantlar bölümündedir.</p><div class="grid2">' + fld('Barkod', 'cur.ty.barcode') + fld('Model kodu', 'cur.ty.modelCode') + fld('İçerik ID', 'cur.ty.contentId') + fld('Stok kodu', 'cur.ty.stockCode') + '</div>' + fld('Trendyol ürün linki', 'cur.ty.url', { ph: 'https://www.trendyol.com/...' }) + '</div>';
            h += '<div class="card"><h2>Ürün sayfası içeriği</h2>' + fld('Özellik maddeleri', 'cur.features', { type: 'area', lines: 1, rows: 5, hint: 'Her satır bir madde. Açıklama sekmesinde ✓ işaretli liste olarak görünür.' }) +
                fld('Öne çıkan ikonlar', 'cur.highlights', { type: 'area', lines: 1, rows: 4, hint: 'Her satır: <b>ikon|Yazı</b> — örn. <b>shield|Paslanmaz Çelik</b>. İkonlar: gem, shield, drop, gift, truck, leaf, image, tag' }) +
                fld('"Özellikler" sekmesi', 'cur.tabFeatures', { type: 'area', lines: 1, rows: 3, hint: 'Boş bırakılırsa sekme gizlenir.' }) + '<div class="grid2">' + fld('"Kargo & Teslimat" sekmesi', 'cur.tabShipping', { type: 'area', lines: 1, rows: 3 }) + fld('"İade & Değişim" sekmesi', 'cur.tabReturn', { type: 'area', lines: 1, rows: 3 }) + '</div>' + fld('Stok notu', 'cur.stockNote', { ph: 'Aynı gün kargoya verilir.' }) + '</div>';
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
                return '<div class="catrow"><div class="le" style="grid-template-columns:1.3fr 1fr auto"><input type="text" data-b="S.cats.' + i + '.name" value="' + esc(c.name) + '"><select data-b="S.cats.' + i + '.parent"><option value="">Ana kategori</option>' + S.cats.filter(function (x) { return x !== c && !x.parent; }).map(function (x) { return '<option value="' + esc(x.slug) + '"' + (c.parent === x.slug ? ' selected' : '') + '>' + esc(x.name) + ' altında</option>'; }).join('') + '</select><span><span class="tag">' + n + ' ürün</span> <button class="btn sm ico dng" data-a="catdel" data-i="' + i + '">✕</button></span></div><details class="catimg"><summary>' + (c.image ? 'Kategori görseli ✓' : 'Kategori görseli ekle') + '</summary>' + imgField('Ana sayfadaki kategori kartı görseli', 'S.cats.' + i + '.image') + '</details></div>';
            }).join('') + '<button class="btn" data-a="catadd">+ Kategori ekle</button></div></div>';
        },
        pages: function () {
            var c = S.cms, T = function (id, l) { return '<a class="' + (tab === id ? 'on' : '') + '" data-tab="' + id + '">' + l + '</a>'; };
            var h = '<div class="wrap narrow"><div class="head"><h1>Sayfalar ve bannerlar</h1></div><div class="card pgtip"><span><b>Görsel düzenleyici</b> ile sayfayı canlı görerek görsel, banner, video ve yeni bölüm ekleyebilirsiniz.</span> <a class="btn sm pri" href="#/editor">Görsel düzenleyiciyi aç</a></div><div class="tabs">' + T('home', 'Ana sayfa') + T('list', 'Ürünler sayfası') + T('static', 'Hakkımızda, İletişim, Bilgi') + T('footer', 'Alt bilgi') + '</div>';
            if (tab === 'home') {
                h += '<div class="card"><h2>Ana banner (hero)</h2>' + fld('Üst etiket', 'S.cms.heroBadge') + fld('Başlık', 'S.cms.heroTitle', { type: 'area', rows: 2, hint: 'Satır sonu yeni satır olarak görünür.' }) + fld('Açıklama', 'S.cms.heroDesc', { type: 'area', rows: 3 }) + '<div class="grid2">' + fld('Buton yazısı', 'S.cms.heroBtn') + fld('Buton bağlantısı', 'S.cms.heroLink', { ph: '/urunler/' }) + '</div>' + imgField('Banner görseli', 'S.cms.heroImage', 'Önerilen: yatay, en az 1000 px genişlik.') + '</div>';
                h += '<div class="card"><h2>Güven şeridi</h2>' + c.trust.map(function (t, i) { return '<div class="grid2">' + fld('Başlık ' + (i + 1), 'S.cms.trust.' + i + '.title') + fld('Açıklama ' + (i + 1), 'S.cms.trust.' + i + '.desc') + '</div>'; }).join('') + '</div>';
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
        discounts: function () {
            var D2 = S.discounts, today = new Date().toISOString().slice(0, 10);
            var st = function (d) { if (!d.active) { return ['Kapalı', 'off']; } if (d.from && d.from > today) { return ['Planlandı', 'plan']; } if (d.to && d.to < today) { return ['Süresi doldu', 'off']; } return ['Aktif', 'on']; };
            var chip = function (d) { var x = st(d); return '<span class="chipst ' + x[1] + '">' + x[0] + '</span>'; };
            var cats = function (k, i, d) { return '<div class="f"><span style="display:block;font-weight:550;margin-bottom:6px;font-size:13px">Geçerli kategoriler</span><div class="chips">' + S.cats.map(function (c) { return '<button type="button" class="chipb' + (d.cats.indexOf(c.slug) > -1 ? ' on' : '') + '" data-a="dcat" data-k="' + k + '" data-i="' + i + '" data-slug="' + esc(c.slug) + '">' + esc(c.name) + '</button>'; }).join('') + '</div><small class="hint">' + (d.cats.length ? 'Sadece seçili kategorilerdeki ürünlere uygulanır.' : 'Hiçbiri seçilmediyse tüm ürünlere uygulanır.') + '</small></div>'; };
            var dates = function (P) { return '<div class="grid2">' + fld('Başlangıç tarihi', P + '.from', { type: 'date', hint: 'Boş = hemen' }) + fld('Bitiş tarihi', P + '.to', { type: 'date', hint: 'Boş = süresiz' }) + '</div>'; };
            var h = '<div class="wrap narrow"><div class="head"><h1>İndirimler</h1></div><div class="tabs"><a class="' + (dtab === 'coupons' ? 'on' : '') + '" data-dtab="coupons">İndirim kodları (' + D2.coupons.length + ')</a><a class="' + (dtab === 'auto' ? 'on' : '') + '" data-dtab="auto">Otomatik indirimler (' + D2.auto.length + ')</a></div>';
            if (dtab === 'coupons') {
                h += '<div class="note">Müşteri sepette kodu yazdığında indirim uygulanır. <b>Önizleme notu:</b> kullanım adedi sınırlanamaz ve takip edilemez; gerçek siteye geçişte bu da eklenecek.</div><button class="btn pri" data-a="dcadd" style="margin-bottom:14px">+ İndirim kodu ekle</button>';
                D2.coupons.forEach(function (c, i) {
                    var P = 'S.discounts.coupons.' + i, dup = D2.coupons.some(function (x, j) { return j !== i && String(x.code).toLocaleUpperCase('tr') === String(c.code).toLocaleUpperCase('tr'); });
                    h += '<div class="card"><div style="display:flex;align-items:center;gap:10px;margin-bottom:12px"><h2 style="margin:0">' + esc(c.code || 'Kod yok') + '</h2>' + chip(c) + '<span class="sp"></span><label class="chk" style="margin:0"><input type="checkbox" data-b="' + P + '.active" data-bool="1" data-re="1"' + (c.active ? ' checked' : '') + '> Aktif</label><button class="btn sm dng" data-a="dcdel" data-i="' + i + '">Sil</button></div>' +
                        '<div class="grid2">' + fld('İndirim kodu', P + '.code', { hint: dup ? '<b style="color:#b3261e">Aynı kod başka kuponda da var.</b>' : 'Müşterinin yazacağı kod. Büyük/küçük harf fark etmez.' }) + '<label class="f"><span>İndirim türü</span><select data-b="' + P + '.type" data-re="1"><option value="percent"' + (c.type === 'percent' ? ' selected' : '') + '>Yüzde (%)</option><option value="fixed"' + (c.type === 'fixed' ? ' selected' : '') + '>Sabit tutar (TL)</option><option value="ship"' + (c.type === 'ship' ? ' selected' : '') + '>Ücretsiz kargo</option></select></label></div>' +
                        '<div class="grid2">' + (c.type === 'ship' ? '<div></div>' : fld(c.type === 'percent' ? 'İndirim oranı (%)' : 'İndirim tutarı (TL)', P + '.value', { type: 'number', num: 1, min: 0 })) + fld('Minimum sepet tutarı (TL)', P + '.min', { type: 'number', num: 1, min: 0, hint: '0 = sınır yok' }) + '</div>' + dates(P) + (c.type === 'ship' ? '' : cats('coupons', i, c)) + '</div>';
                });
                if (!D2.coupons.length) { h += '<div class="card"><p class="sub">Henüz kupon yok.</p></div>'; }
            } else {
                h += '<div class="note">Şartı sağlayan sepetlere kodsuz, otomatik uygulanır. Birden fazla indirim şartı sağlanırsa müşteri için en yüksek olan uygulanır. Şart henüz sağlanmamışsa sepette "X TL daha ekleyin" ipucu gösterilir.</div><button class="btn pri" data-a="daadd" style="margin-bottom:14px">+ Otomatik indirim ekle</button>';
                D2.auto.forEach(function (c, i) {
                    var P = 'S.discounts.auto.' + i;
                    h += '<div class="card"><div style="display:flex;align-items:center;gap:10px;margin-bottom:12px"><h2 style="margin:0">' + esc(c.name || 'İndirim') + '</h2>' + chip(c) + '<span class="sp"></span><label class="chk" style="margin:0"><input type="checkbox" data-b="' + P + '.active" data-bool="1" data-re="1"' + (c.active ? ' checked' : '') + '> Aktif</label><button class="btn sm dng" data-a="dadel" data-i="' + i + '">Sil</button></div>' +
                        fld('İndirim adı (müşteri sepette görür)', P + '.name') + '<div class="grid2"><label class="f"><span>İndirim türü</span><select data-b="' + P + '.type" data-re="1"><option value="percent"' + (c.type === 'percent' ? ' selected' : '') + '>Yüzde (%)</option><option value="fixed"' + (c.type === 'fixed' ? ' selected' : '') + '>Sabit tutar (TL)</option></select></label>' + fld(c.type === 'percent' ? 'Oran (%)' : 'Tutar (TL)', P + '.value', { type: 'number', num: 1, min: 0 }) + '</div>' +
                        '<div class="grid2">' + fld('Minimum sepet tutarı (TL)', P + '.minTotal', { type: 'number', num: 1, min: 0, hint: '0 = şart yok' }) + fld('Minimum ürün adedi', P + '.minQty', { type: 'number', num: 1, min: 0, hint: '0 = şart yok' }) + '</div>' + dates(P) + cats('auto', i, c) + '</div>';
                });
                if (!D2.auto.length) { h += '<div class="card"><p class="sub">Henüz otomatik indirim yok. Örn. "1000 TL üzeri %10 indirim" veya "2 ürün alana %15" tanımlayabilirsiniz.</p></div>'; }
            }
            return h + '</div>';
        },
        integration: function () {
            return '<div class="wrap narrow"><div class="head"><h1>Entegrasyon (API)</h1></div>' +
            '<div class="note"><b>Bu sayfa önizlemede sadece bilgilendirme içindir.</b> API bilgileri, site hostinge (PHP/MySQL) kurulunca sitenin kendi yönetim panelinde, <b>Entegrasyon (API)</b> sayfasında üretilir. Önizleme sitesi internetten erişilebilir bir sunucu olmadığı için Finsate ona bağlanamaz.</div>' +
            '<div class="card"><h2>Nasıl çalışacak?</h2><ol class="sub" style="line-height:1.9"><li>Canlı sitede <b>Entegrasyon (API) → API bilgisi oluştur</b> dersiniz. Site size <b>Mağaza ID, API Key ve API Secret</b> verir (Trendyol\'daki gibi).</li><li>Bu bilgileri ve sitenin API adresini <b>Finsate</b>\'e girersiniz.</li><li>Finsate\'te ürünleri bu sitedeki ürünlerle <b>stok kodu (SKU) veya barkod</b> üzerinden eşleştirirsiniz.</li><li>Finsate\'te stok/fiyat güncelleyince değişiklik otomatik siteye gelir.</li></ol></div>' +
            '<div class="card"><h2>Şimdiden yapabileceğiniz hazırlık</h2><p class="sub">Ürün düzenleme sayfasında <b>Trendyol bağlantısı</b> bölümündeki barkod ve stok kodu alanlarını Finsate\'teki kodlarla aynı yapın. Trendyol\'dan aktardığınız ürünlerde barkodlar zaten dolu gelir. Aktarım için <a href="#/trendyol">Trendyol aktarımı</a> sayfasını kullanın.</p></div></div>';
        },
        trendyol: function () { return '<div class="wrap narrow"><div class="head"><h1>Trendyol aktarımı</h1></div><div id="ty-body"></div></div>'; },
        reviews: function () { return '<div class="wrap"><div class="head"><h1>Yorumlar</h1><span class="sp"></span><a class="btn pri" href="#/trendyol">Trendyol\'dan aktar</a></div><div class="note">Sitede yalnızca burada listelenen gerçek yorumlar gösterilir. Ürünün puanı ve yorum sayısı bu yorumlardan hesaplanır.</div><div class="card" style="padding:0"><div id="rv-body" style="padding:12px"></div></div></div>'; },
        editor: function () {
            var opt = function (v, l, sel) { return '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(l) + '</option>'; };
            var pg = '<optgroup label="Sayfalar">' + opt('/', 'Ana sayfa') + opt('/urunler/', 'Ürünler (liste)') + opt('/sepet/', 'Sepet ve sipariş formu') + '</optgroup><optgroup label="Hakkımızda, İletişim, Bilgi">' + S.pages.map(function (x) { return opt(x.path.indexOf('?') > -1 ? x.path : x.path + '/', x.menuTitle || x.title); }).join('') + '</optgroup><optgroup label="Ürün sayfaları">' + S.products.map(function (x) { return opt(window.STORE.products.some(function (d) { return d.id === x.id; }) ? '/urun/' + x.id + '/' : '/urun/?s=' + x.id, x.name); }).join('') + '</optgroup>';
            return '<div class="wrap" style="max-width:none">' + linkList() + '<div class="head"><h1>Görsel düzenleyici</h1><span class="sp"></span><div class="edbar"><select id="ed-page">' + pg + '</select><div class="seg"><button type="button" id="ed-d" class="on">Bilgisayar</button><button type="button" id="ed-m">Telefon</button></div></div></div>' +
                '<div class="note">Sayfayı seçin. <b>Yazıya tıklayarak</b> düzenleyin; görsellerde <b>🖼 Görseli değiştir</b> düğmesini kullanın; yeni banner, ürün kartı, video, yorum gibi alanlar için sağdaki <b>Bloklar</b> sekmesinden <b>+ Yeni blok ekle</b> deyin. Her değişiklik anında kaydedilir.</div>' +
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
                '<div class="card"><h2>Sipariş ve kargo</h2><p class="sub">Müşteri WhatsApp ile sipariş verirken bu ayarlar kullanılır.</p><div class="grid2">' + fld('Sipariş no öneki', 'S.settings.orderPrefix', { ph: 'SA', hint: 'Örn. SA-261212-4821' }) + fld('Kargo ücreti (TL)', 'S.settings.shipFee', { type: 'number', num: 1, min: 0, hint: '0 = ücretsiz kargo' }) + '</div>' + fld('Ücretsiz kargo limiti (TL)', 'S.settings.freeOver', { type: 'number', num: 1, min: 0, hint: 'Sepet bu tutara ulaşınca kargo ücretsiz olur. 0 = limit yok.' }) +
                fld('Ödeme yöntemleri', 'S.settings.payMethods', { type: 'area', rows: 3, lines: 1, hint: 'Her satıra bir yöntem. Müşteri sipariş formunda seçer.' }) + fld('Ödeme bilgilendirme metni', 'S.settings.payNote', { type: 'area', rows: 2 }) + fld('Sipariş özeti notu', 'S.settings.orderNote', { type: 'area', rows: 2, hint: 'Sepet özetinin altında görünür.' }) + fld('WhatsApp mesajı — açılış satırı (isteğe bağlı)', 'S.settings.orderGreeting', { ph: 'Merhaba, web sitenizden sipariş vermek istiyorum.' }) + fld('WhatsApp mesajı — kapanış satırı', 'S.settings.orderClosing') + '</div>' +
                '<div class="card"><h2>Yedekleme</h2><p class="sub">Önizleme verileri bu tarayıcıda saklanır. Başka bir cihaza taşımak veya yedek almak için dışa aktarın.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-a="export">Yedeği indir</button><label class="btn" style="cursor:pointer">Yedekten yükle<input type="file" accept=".json" hidden data-a="import"></label><button class="btn dng" data-a="reset">Varsayılana sıfırla</button></div></div></div>';
        }
    };
    function purl(id) { var b = D.products.some(function (x) { return x.id === id; }); return b ? B + '/urun/' + id + '/' : B + '/urun/?s=' + encodeURIComponent(id); }
    function thumb(p) { return p.images[0] ? '<img class="thumb" src="' + esc(img(p.images[0])) + '" alt="">' : '<div class="thumb ph">' + ic('img') + '</div>'; }
    function prodTable() {
        var list = S.products.filter(function (p) {
            if (q.s && (p.name + ' ' + catName(p.category)).toLocaleLowerCase('tr').indexOf(q.s.toLocaleLowerCase('tr')) === -1) { return false; }
            if (q.st === '1') { return p.active; } if (q.st === '0') { return !p.active; } if (q.st === 'low') { return p.stock <= 5; } return true;
        });
        if (!list.length) { return '<div class="empty">Ürün bulunamadı.</div>'; }
        return '<table class="t"><thead><tr><th>Ürün</th><th>Durum</th><th>Stok</th><th class="hm">Kategori</th><th style="text-align:right">Fiyat</th></tr></thead><tbody>' + list.map(function (p) {
            return '<tr class="row" data-go="#/products/' + esc(p.id) + '"><td><div class="nm">' + thumb(p) + '<span>' + esc(p.name) + '<span class="hint" style="font-weight:400">' + p.options.length + ' seçenek</span></span></div></td><td>' + pillFor(p) + '</td><td>' + stockHtml(p.stock) + '</td><td class="hm">' + esc(catName(p.category)) + '</td><td style="text-align:right;font-weight:600">' + money(p.price) + ' TL</td></tr>';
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
    function optionCard(o, i) {
        var T = { text: 'Yazı alanı', file: 'Fotoğraf yükleme', date: 'Tarih', number: 'Sayı', color: 'Renk seçimi', select: 'Seçim listesi' };
        var P = 'cur.options.' + i, h = '<div class="opt"><div class="opt-h"><input type="text" data-b="' + P + '.name" value="' + esc(o.name) + '" placeholder="Seçenek adı"><select data-b="' + P + '.type" data-re="1">' + Object.keys(T).map(function (k) { return '<option value="' + k + '"' + (o.type === k ? ' selected' : '') + '>' + T[k] + '</option>'; }).join('') + '</select>' +
            '<label class="chk" style="margin:0"><input type="checkbox" data-b="' + P + '.required" data-bool="1"' + (o.required ? ' checked' : '') + '> Zorunlu</label>' +
            '<button class="btn sm ico" data-a="omove" data-i="' + i + '" data-d="-1" ' + (i === 0 ? 'disabled' : '') + '>↑</button><button class="btn sm ico" data-a="omove" data-i="' + i + '" data-d="1" ' + (i === cur.options.length - 1 ? 'disabled' : '') + '>↓</button><button class="btn sm ico dng" data-a="odel" data-i="' + i + '">✕</button></div><div class="opt-b">';
        if (o.type === 'color' || o.type === 'select') {
            var col = o.type === 'color';
            var RL = col ? [['', 'Otomatik'], ['metal', 'Metal rengi'], ['stone', 'Taş / boncuk rengi']] : [['', 'Otomatik (adına göre)'], ['font', 'Yazı tipi seçimi'], ['chain', 'Zincir uzunluğu'], ['size', 'Ölçü / çap'], ['none', 'Önizlemeyi etkilemez']];
            h += '<label class="f" style="margin-bottom:10px"><span>Önizlemedeki görevi</span><select data-b="' + P + '.role" data-re="1">' + RL.map(function (r) { return '<option value="' + r[0] + '"' + ((o.role || '') === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></label>';
            h += '<div class="vals ' + (col ? '' : 'sel') + '"><div class="vh">' + (col ? '<span style="width:38px">Renk</span>' : '') + '<span>Ad</span><span>Açıklama</span><span>Fiyat farkı</span><span></span></div>' + o.values.map(function (v, j) {
                var VP = P + '.values.' + j;
                return '<div class="v">' + (col ? '<input type="color" data-b="' + VP + '.hex" value="' + esc(/^#[0-9a-f]{6}$/i.test(v.hex) ? v.hex : '#cccccc') + '">' : '') + '<input type="text" data-b="' + VP + '.label" value="' + esc(v.label) + '" placeholder="' + (col ? 'Altın' : '45 cm') + '"><input type="text" data-b="' + VP + '.sub" value="' + esc(v.sub) + '" placeholder="isteğe bağlı">' + (!col && o.role === 'font' ? '<select data-b="' + VP + '.font">' + [['', 'Otomatik']].concat((window.STORE.fonts || []).map(function (f) { return [f.id, f.label]; })).map(function (f) { return '<option value="' + f[0] + '"' + ((v.font || '') === f[0] ? ' selected' : '') + '>' + f[1] + '</option>'; }).join('') + '</select>' : '') +  '<div class="pre"><i>+₺</i><input type="number" data-num="1" step="1" data-b="' + VP + '.price" value="' + (v.price || 0) + '"></div><button class="btn sm ico dng" data-a="vdel" data-i="' + i + '" data-j="' + j + '">✕</button></div>';
            }).join('') + '<button class="btn sm" data-a="vadd" data-i="' + i + '">+ ' + (col ? 'Renk' : 'Seçenek') + ' ekle</button></div>';
        } else {
            h += '<div class="grid2">' + fld(o.type === 'file' ? 'Yükleme alanı yazısı' : 'Örnek metin (placeholder)', P + '.placeholder') + (o.type === 'text' ? fld('Maksimum karakter', P + '.maxLength', { type: 'number', num: 1, min: 0, hint: '0 = sınırsız' }) : '') + '</div>' + fld('Yardım metni', P + '.help', { hint: 'Alanın altında küçük yazı olarak görünür.' });
        }
        return h + '</div></div>';
    }

    /* ---------- Çizim ---------- */
    var NAV = [['#/', 'Genel bakış', 'home'], ['#/products', 'Ürünler', 'tag'], ['#/editor', 'Görsel düzenleyici', 'layout'], ['#/discounts', 'İndirimler', 'tag'], ['#/trendyol', 'Trendyol aktarımı', 'grid'], ['#/integration', 'Entegrasyon (API)', 'cog'], ['#/reviews', 'Yorumlar', 'menu'], ['#/cats', 'Kategoriler', 'grid'], ['#/pages', 'Sayfalar ve bannerlar', 'grid'], ['#/menu', 'Menü', 'menu'], ['#/settings', 'Ayarlar', 'cog']];
    function shell() {
        $('#app').innerHTML = '<div class="top"><button class="burger" id="burger" aria-label="Menü">☰</button><div class="brand"><i>S</i>STEELART <span style="font-weight:400;opacity:.6">Yönetim</span></div><span class="sp"></span><a class="view" href="' + B + '/" target="_blank">Mağazayı görüntüle ↗</a><button class="out" data-a="logout">Çıkış</button></div>' +
            '<nav class="side" id="side">' + NAV.map(function (n) { return '<a href="' + n[0] + '" data-nav="' + n[0] + '">' + ic(n[2]) + n[1] + '</a>'; }).join('') + '</nav>' +
            '<div class="savebar" id="savebar"><b>Kaydedilmemiş değişiklikler</b><button class="btn" data-a="discard">Vazgeç</button><button class="btn pri" data-a="save">Kaydet</button></div><main id="main"></main>';
    }
    function route() {
        var h = location.hash || '#/', m;
        $$('[data-nav]').forEach(function (a) { var t = a.dataset.nav; a.classList.toggle('on', t === '#/' ? h === '#/' || h === '#' : h.indexOf(t) === 0); });
        $('#side').classList.remove('open');
        var view = 'dash';
        cur = null; curNew = false;
        if (h === '#/products/new') { view = 'product'; curNew = true; cur = blank(); }
        else if ((m = h.match(/^#\/products\/(.+)$/))) { cur = S.products.filter(function (p) { return p.id === decodeURIComponent(m[1]); })[0]; view = cur ? 'product' : 'products'; }
        else if (h.indexOf('#/products') === 0) { view = 'products'; }
        else if (h.indexOf('#/cats') === 0) { view = 'cats'; } else if (h.indexOf('#/pages') === 0) { view = 'pages'; }
        else if (h.indexOf('#/integration') === 0) { view = 'integration'; } else if (h.indexOf('#/trendyol') === 0) { view = 'trendyol'; } else if (h.indexOf('#/reviews') === 0) { view = 'reviews'; } else if (h.indexOf('#/editor') === 0) { view = 'editor'; } else if (h.indexOf('#/discounts') === 0) { view = 'discounts'; } else if (h.indexOf('#/menu') === 0) { view = 'menu'; } else if (h.indexOf('#/settings') === 0) { view = 'settings'; }
        renderMain(view); window.scrollTo(0, 0);
    }
    var curView = 'dash';
    var openCards = {};
    function fold() {
        var cs = document.querySelectorAll('#main .wrap > .card:not(.pgtip)');
        cs.forEach(function (c, i) {
            var h = c.querySelector('h2'); if (!h) { return; }
            var key = tab + ':' + (h.textContent || '').slice(0, 30), op = key in openCards ? openCards[key] : i === 0;
            c.classList.add('fold'); if (!op) { c.classList.add('closed'); }
            h.addEventListener('click', function () { c.classList.toggle('closed'); openCards[key] = !c.classList.contains('closed'); });
        });
    }
    function renderMain(view) { curView = view || curView; var y = window.scrollY; $('#main').innerHTML = routes[curView](); if (curView === 'pages') { fold(); } window.scrollTo(0, y); if (curView === 'editor') { initEditor(); } else if (curView === 'trendyol') { initTy(); } else if (curView === 'reviews') { initReviews(); } }
    function blank() {
        return { id: '', name: '', category: '', price: 0, compare: 0, stock: 10, active: true, featured: false, rc: 0, rating: 0, badge: 'Kişiye Özel Tasarım', cardBadge: '', short: '', description: '', images: [], stockNote: '', features: [], highlights: ['gem|Kişiye Özel', 'shield|Paslanmaz Çelik', 'gift|Hediye Kutusu', 'truck|Hızlı Kargo'], tabFeatures: [], tabShipping: [], tabReturn: [], options: [] };
    }

    /* ---------- Olaylar ---------- */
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
        return persist().then(function () {
            unmark(); toast('Kaydedildi — mağazada görünür.');
            if (curNew) { curNew = false; location.hash = '#/products/' + cur.id; } else { renderMain(); }
        }).catch(function () { toast('Kaydedilemedi: depolama alanı dolu olabilir. Görselleri küçültün.'); });
    }
    function syncVariants(p) {
        var vs = (p.ty && p.ty.variants) || [], labs = vs.filter(function (v) { return v.label && v.label.trim(); }), nm = (p.variantName || 'Seçenek').trim() || 'Seçenek';
        var idx = -1; p.options.forEach(function (o, k) { if (idx < 0 && o.type === 'select' && (o.variant || (o.name === nm && o.role === 'none'))) { idx = k; } });
        if (labs.length < 2) { if (idx > -1 && p.options[idx].variant) { p.options.splice(idx, 1); } return; }
        var prices = labs.map(function (v) { return +v.price || 0; }), minP = Math.min.apply(null, prices);
        var vals = labs.map(function (v) { return { label: v.label.trim(), sub: '', price: Math.round(((+v.price || 0) - minP) * 100) / 100, hex: '', out: (+v.stock || 0) <= 0 }; });
        var o = idx > -1 ? p.options[idx] : { name: nm, type: 'select', required: true, placeholder: '', maxLength: 0, help: '', role: 'none', values: [] };
        o.name = nm; o.variant = true; o.values = vals; o.required = true; if (idx < 0) { p.options.unshift(o); }
        p.price = minP; p.stock = vs.reduce(function (a, v) { return a + (+v.stock || 0); }, 0);
    }
    function onInput(e) {
        var el = e.target, b = el.dataset && el.dataset.b;
        if (el.dataset && el.dataset.pv) { var q = el.value.split('|'); cur.preview = { kind: q[0], shape: q[1] }; if (q[1] === 'locket') { cur.preview.sides = ['photo', 'photo']; } syncSides(cur); mark(); renderMain(); return; }
        if (el.dataset && el.dataset.sd !== undefined) { if (!cur.preview.sides) { cur.preview.sides = ['glyph', 'photo']; } cur.preview.sides[+el.dataset.sd] = el.value; syncSides(cur); mark(); renderMain(); return; }
        if (!b || (b.indexOf('cur.') === 0 && !cur)) { return; }
        var v = el.value;
        if (v === '__custom' && el.dataset.lp) { var u = prompt('Bağlantı adresi (örn. /urunler/?kategori=kolye veya https://…):', ''); if (!u) { renderMain(); return; } v = u.trim(); setp(b, v); mark(); renderMain(); return; }
        if (el.dataset.bool) { v = el.type === 'checkbox' ? el.checked : v === '1'; }
        else if (el.dataset.num) { v = parseFloat(v); if (isNaN(v)) { v = 0; } }
        else if (el.dataset.lines) { v = v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
        setp(b, v); mark();
        if (/^cur\.ty\.variants\.\d+\./.test(b) || b === 'cur.variantName') { syncVariants(cur); }
        if (/^cur\.preview\.(photo|text)Fee$/.test(b)) { syncSides(cur); }
        var tm = b.match(/^cur\.options\.(\d+)\.type$/);
        if (tm) { var oo = cur.options[tm[1]]; if ((v === 'color' || v === 'select') && !oo.values.length) { oo.values = OPT[v]().values; } }
        if (el.dataset.re && e.type === 'change') { renderMain(); }
    }
    function onClick(e) {
        var go = e.target.closest('[data-go]'); if (go) { location.hash = go.dataset.go; return; }
        var tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; renderMain(); return; }
        var dt = e.target.closest('[data-dtab]'); if (dt) { dtab = dt.dataset.dtab; renderMain(); return; }
        var el = e.target.closest('[data-a]'); if (!el || el.tagName === 'INPUT') { return; }
        var a = el.dataset.a, i = parseInt(el.dataset.i, 10), d = parseInt(el.dataset.d, 10), path = el.dataset.path;
        if (a === 'save') { save(); return; }
        if (a === 'discard') { dbGet().then(function (s) { S = merge(s); unmark(); if (curNew) { location.hash = '#/products'; } else { route(); } }); return; }
        if (a === 'logout') { try { sessionStorage.removeItem('sa-admin'); } catch (x) { } location.reload(); return; }
        var changed = true;
        if (a === 'imove') { move(cur.images, i, d); } else if (a === 'idel') { cur.images.splice(i, 1); }
        else if (a === 'oadd') { cur.options.push(OPT[el.dataset.t]()); }
        else if (a === 'odel') { if (!confirm('Bu seçenek silinsin mi?')) { return; } cur.options.splice(i, 1); }
        else if (a === 'omove') { move(cur.options, i, d); }
        else if (a === 'vrdel') { cur.ty.variants.splice(+el.dataset.i, 1); syncVariants(cur); renderMain(); mark(); return; }
        else if (a === 'vradd') { cur.ty.variants.push({ barcode: '', label: '', stock: 10, price: cur.price || 0 }); mark(); renderMain(); return; }
        else if (a === 'vquick') { var q = ($('#vq').value || '').split(/[,\n]/).map(function (x) { return x.trim(); }).filter(Boolean); if (!q.length) { toast('Virgülle ayırarak adları yazın.'); return; } q.forEach(function (n) { cur.ty.variants.push({ barcode: '', label: n, stock: 10, price: cur.price || 0 }); }); syncVariants(cur); mark(); renderMain(); return; }
        else if (a === 'vadd') { var o = cur.options[i]; o.values.push({ label: '', sub: '', price: 0, hex: o.type === 'color' ? '#cccccc' : '' }); }
        else if (a === 'vdel') { cur.options[i].values.splice(parseInt(el.dataset.j, 10), 1); }
        else if (a === 'lmove') { move(getp(path), i, d); } else if (a === 'ldel') { getp(path).splice(i, 1); } else if (a === 'ladd') { getp(path).push({ label: '', url: '/' }); }
        else if (a === 'clearimg') { setp(path, ''); }
        else if (a === 'radd') { S.cms.reviews.push({ name: 'Müşteri', text: '', stars: 5 }); }
        else if (a === 'rdel') { S.cms.reviews.splice(i, 1); }
        else if (a === 'dcadd') { S.discounts.coupons.unshift({ id: 'k' + Date.now(), code: 'KOD' + Math.floor(100 + Math.random() * 900), type: 'percent', value: 10, min: 0, from: '', to: '', cats: [], active: true }); }
        else if (a === 'dcdel') { if (!confirm('Bu kupon silinsin mi?')) { return; } S.discounts.coupons.splice(i, 1); }
        else if (a === 'daadd') { S.discounts.auto.unshift({ id: 'a' + Date.now(), name: '500 TL üzeri %10 indirim', type: 'percent', value: 10, minTotal: 500, minQty: 0, from: '', to: '', cats: [], active: true }); }
        else if (a === 'dadel') { if (!confirm('Bu indirim silinsin mi?')) { return; } S.discounts.auto.splice(i, 1); }
        else if (a === 'dcat') { var arr = S.discounts[el.dataset.k][i].cats, ix = arr.indexOf(el.dataset.slug); if (ix > -1) { arr.splice(ix, 1); } else { arr.push(el.dataset.slug); } }
        else if (a === 'secadd') { S.pages[i].sections.push({ t: 'Yeni bölüm', p: '' }); }
        else if (a === 'secdel') { S.pages[i].sections.splice(parseInt(el.dataset.j, 10), 1); }
        else if (a === 'pgdel') { if (!confirm('"' + S.pages[i].title + '" sayfası silinsin mi? Menülerdeki bağlantıyı da kaldırmayı unutmayın.')) { return; } S.pages.splice(i, 1); }
        else if (a === 'pgadd') { var tt = prompt('Sayfa başlığı:'); if (!tt) { return; } var ps = slugify(tt); while (S.pages.some(function (x) { return x.slug === ps; })) { ps += '-2'; } S.pages.push({ slug: ps, path: '/sayfa/?s=' + ps, type: 'info', menuTitle: tt, eyebrow: 'BİLGİ', title: tt, intro: '', sections: [{ t: 'Başlık', p: '' }] }); }
        else if (a === 'catadd') { var nm = prompt('Kategori adı:'); if (!nm) { return; } var sl = slugify(nm); while (S.cats.some(function (c) { return c.slug === sl; })) { sl += '-2'; } S.cats.push({ slug: sl, name: nm, parent: '' }); }
        else if (a === 'catdel') { var c = S.cats[i]; if (!confirm('"' + c.name + '" silinsin mi? Bu kategorideki ürünler kategorisiz kalır.')) { return; } S.products.forEach(function (p) { if (p.category === c.slug) { p.category = ''; } }); S.cats.forEach(function (x) { if (x.parent === c.slug) { x.parent = ''; } }); S.cats.splice(i, 1); }
        else if (a === 'dup') { var cp = clone(cur); cp.name += ' (kopya)'; var base = cp.id + '-kopya', id = base, n = 2; while (S.products.some(function (p) { return p.id === id; })) { id = base + n++; } cp.id = id; cp.active = false; S.products.unshift(cp); persist().then(function () { toast('Ürün çoğaltıldı (taslak olarak).'); location.hash = '#/products/' + id; }); return; }
        else if (a === 'delprod') { if (!confirm('"' + cur.name + '" kalıcı olarak silinsin mi?')) { return; } S.products.splice(S.products.indexOf(cur), 1); persist().then(function () { unmark(); toast('Ürün silindi.'); location.hash = '#/products'; }); return; }
        else if (a === 'export') { var out = { v: 3 }; KEYS.forEach(function (k) { out[k] = S[k]; }); var u = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' })), l = document.createElement('a'); l.href = u; l.download = 'steelart-yedek.json'; l.click(); return; }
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
            var fr = new FileReader(); fr.onload = function () { try { var j = JSON.parse(fr.result); if (j.v !== 3) { throw 0; } S = merge(j); mark(); toast('Yedek yüklendi. Kaydet\'e basarak onaylayın.'); renderMain(); } catch (x) { toast('Geçersiz yedek dosyası.'); } }; fr.readAsText(el.files[0]);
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
        html: { n: 'Özel kod', d: 'Instagram, harita vb. HTML', f: [['code', 'HTML kodu', 'area', 7]] }
    };
    function bkDefault(type) {
        var id = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        var d = {
            banner: { title: 'Yeni kampanya', text: 'Kısa bir açıklama yazın.', btn: 'Keşfet', link: '/urunler/', height: 'm', align: 'left', overlay: 35, image: '', full: false }, image: { image: '', alt: '', link: '', caption: '', full: false },
            video: { src: '', poster: '', caption: '', autoplay: false }, text: { title: 'Başlık', text: 'Metninizi buraya yazın.', align: 'left', bg: 'none', btn: '', link: '' },
            products: { title: 'Ürünlerimiz', source: 'featured', ids: [], count: 4, cols: 4, linkText: 'Tümünü Gör →', link: '/urunler/' }, reviews: { title: 'Müşteri Yorumları', count: 3, pid: '' },
            imagetext: { image: '', title: 'Başlık', text: 'Açıklama yazın.', btn: '', link: '', side: 'left' }, gallery: { title: '', images: [], cols: 3 },
            faq: { title: 'Sık Sorulan Sorular', items: 'Kargo ne kadar sürer?|1-3 iş günü içinde kargoya verilir.\nİade yapabilir miyim?|14 gün içinde iade edebilirsiniz.' }, spacer: { height: 40 }, html: { code: '' }
        }[type];
        return Object.assign({ id: id, type: type, slot: 'bottom' }, JSON.parse(JSON.stringify(d)));
    }
    function readData(file, max) {
        return new Promise(function (ok) { if (file.size > max) { toast('Dosya çok büyük (en fazla ' + Math.round(max / 1048576) + ' MB). Bağlantı (URL) kullanmayı deneyin.'); ok(''); return; } var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = function () { ok(''); }; fr.readAsDataURL(file); });
    }
    function slotLabel(path) {
        if (path.indexOf('cat:') === 0) { var c = S.cats.filter(function (x) { return x.slug === path.slice(4); })[0]; return 'Kategori görseli' + (c ? ': ' + c.name : ''); }
        return { 'cms.heroImage': 'Ana banner görseli', 'cms.banner1Image': 'Kampanya banner 1 arka planı', 'cms.banner2Image': 'Kampanya banner 2 arka planı', 'cms.listImage': 'Ürünler sayfası banner görseli' }[path] || 'Görsel';
    }
    function slotGet(path) { if (path.indexOf('cat:') === 0) { var c = S.cats.filter(function (x) { return x.slug === path.slice(4); })[0]; return (c && c.image) || ''; } return S.cms[path.slice(4)] || ''; }
    function slotSet(path, v) { if (path.indexOf('cat:') === 0) { var c = S.cats.filter(function (x) { return x.slug === path.slice(4); })[0]; if (c) { c.image = v; } } else { S.cms[path.slice(4)] = v; } }

    function initEditor() {
        S.blocks = S.blocks || {};
        var fr = $('#ed-fr'), sel = $('#ed-page'), panel = $('#ed-panel'), wrap = $('#ed-wrap'), doc = null, ov = null, current = null, tabE = 'edit', selB = '', keepY = 0, goTo = '', key = 'home', tmr = 0;
        function say(m) { var s = $('#ed-st'); if (s) { s.textContent = m; clearTimeout(say.t); say.t = setTimeout(function () { var q = $('#ed-st'); if (q) { q.textContent = ''; } }, 2200); } }
        function saveNow() { clearTimeout(tmr); return persist().then(function () { unmark(); say('Kaydedildi ✓'); }).catch(function () { toast('Kaydedilemedi: depolama alanı dolu olabilir. Görselleri küçültün.'); }); }
        function saveSoon() { clearTimeout(tmr); say('Kaydediliyor…'); tmr = setTimeout(saveNow, 500); }
        function reload(scrollTo) { keepY = doc && doc.defaultView ? doc.defaultView.scrollY : 0; goTo = scrollTo || ''; try { fr.contentWindow.location.reload(); } catch (e) { fr.src = fr.src; } }
        function list() { return (S.blocks[key] = S.blocks[key] || []); }
        function blk(id) { return list().filter(function (b) { return b.id === id; })[0]; }
        function tabs() { $('#ed-tabs').innerHTML = [['edit', 'Düzenle'], ['blocks', 'Bloklar' + (list().length ? ' (' + list().length + ')' : '')], ['log', 'Değişiklikler']].map(function (t) { return '<a data-et="' + t[0] + '" class="' + (tabE === t[0] ? 'on' : '') + '">' + t[1] + '</a>'; }).join(''); }
        function show() { tabs(); if (tabE === 'edit') { drawEdit(); } else if (tabE === 'blocks') { drawBlocks(); } else { drawLog(); } }

        /* --- Değişiklikler sekmesi --- */
        function drawLog() {
            var T = S.texts, I = S.imgs, kt = Object.keys(T), ki = Object.keys(I);
            panel.innerHTML = (kt.length + ki.length ? '<ul class="edl">' + kt.map(function (k) { return '<li><div><small>' + esc(k.slice(0, 60)) + '</small><b>' + esc(T[k].slice(0, 60)) + '</b></div><button class="btn sm" data-ti="' + esc(k) + '">Geri al</button></li>'; }).join('') + ki.map(function (k) { return '<li><div><small>Görsel</small><b>' + esc(k.slice(-48)) + '</b></div><button class="btn sm" data-ii="' + esc(k) + '">Geri al</button></li>'; }).join('') + '</ul>' : '<p class="sub">Henüz yazı veya görsel değişikliği yok. Eklediğiniz bloklar "Bloklar" sekmesindedir.</p>');
        }

        /* --- Düzenle sekmesi (seçili yazı / görsel alanı) --- */
        function drawEdit() {
            if (!current) { panel.innerHTML = '<p class="sub"><b>Yazı:</b> sayfadaki bir yazıya tıklayın.<br><b>Görsel:</b> görselin köşesindeki <span class="chipdemo">🖼 Görseli değiştir</span> düğmesine tıklayın (banner, kategori kartı, ürün sayfası banner\'ı).<br><b>Yeni bölüm:</b> "Bloklar" sekmesinden banner, ürün kartı, video, yorum vb. ekleyin.</p><p class="sub">Aynı yazı sitenin başka yerlerinde de geçiyorsa hepsi birlikte değişir.</p>'; return; }
            var x = current;
            if (x.type === 'text') {
                var n = x.node, shown = n.nodeValue.trim(), orig = n.__o || shown;
                panel.innerHTML = '<label class="f"><span>Bu yazı</span><textarea id="ed-t" rows="' + Math.min(8, Math.max(3, Math.ceil(shown.length / 28))) + '">' + esc(shown) + '</textarea></label>' + (orig !== shown ? '<p class="sub">Varsayılan: <i>' + esc(orig) + '</i></p>' : '') + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" id="ed-ap">Uygula</button>' + (orig !== shown ? '<button class="btn" id="ed-rs">Varsayılana dön</button>' : '') + '</div>';
                $('#ed-t').focus();
                $('#ed-ap').onclick = function () {
                    var v = $('#ed-t').value.trim(); if (!v) { toast('Yazı boş olamaz.'); return; }
                    if (v === orig) { delete S.texts[orig]; } else { S.texts[orig] = v; }
                    n.__o = orig; n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), v); box(x, true); saveNow().then(drawEdit);
                };
                var rs = $('#ed-rs'); if (rs) { rs.onclick = function () { delete S.texts[orig]; n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), orig); saveNow().then(drawEdit); }; }
            } else if (x.type === 'img') {
                var im = x.el, k = im.__s || im.getAttribute('src');
                panel.innerHTML = '<img src="' + esc(im.src) + '" alt="" class="edprev"><label class="btn pri" style="cursor:pointer">Görsel seç<input type="file" accept="image/*" hidden id="ed-f"></label> ' + (S.imgs[k] ? '<button class="btn" id="ed-ri">Varsayılana dön</button>' : '');
                $('#ed-f').onchange = function (ev) { fileToData(ev.target.files[0], 1600).then(function (u) { if (!u) { return; } im.__s = k; S.imgs[k] = u; im.setAttribute('src', u); if (im.srcset) { im.removeAttribute('srcset'); } saveNow().then(drawEdit); }); };
                var ri = $('#ed-ri'); if (ri) { ri.onclick = function () { delete S.imgs[k]; im.setAttribute('src', k); saveNow().then(drawEdit); }; }
            } else if (x.type === 'slot') {
                var p = x.path, v = slotGet(p);
                panel.innerHTML = '<h3 style="font-size:14px;margin:0 0 8px">' + esc(slotLabel(p)) + '</h3>' + (v ? '<img src="' + esc(img(v)) + '" alt="" class="edprev">' : '<div class="edprev ph">Henüz görsel yok</div>') +
                    '<label class="btn pri" style="cursor:pointer">Görsel / GIF seç<input type="file" accept="image/*" hidden id="ed-sf"></label> ' + (v ? '<button class="btn dng" id="ed-sr">Kaldır</button>' : '') +
                    '<label class="f" style="margin-top:10px"><span>veya görsel bağlantısı</span><input type="text" id="ed-su" placeholder="https://…" value="' + (/^data:/.test(v) ? '' : esc(v)) + '"></label><p class="sub">Önerilen: banner için yatay (örn. 1600×700), kategori kartı için 600×450.</p>';
                var apply = function (u) { slotSet(p, u); saveNow().then(function () { reload(); drawEdit(); }); };
                $('#ed-sf').onchange = function (ev) { var f = ev.target.files[0]; if (!f) { return; } (f.type === 'image/gif' ? readData(f, 3 * 1048576) : fileToData(f, 1800)).then(function (u) { if (u) { apply(u); } }); };
                $('#ed-su').onchange = function (ev) { var u = ev.target.value.trim(); if (/^https?:\/\//.test(u) || u === '') { apply(u); } else { toast('Bağlantı https:// ile başlamalı.'); } };
                var sr = $('#ed-sr'); if (sr) { sr.onclick = function () { apply(''); }; }
            }
        }

        /* --- Bloklar sekmesi --- */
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
            if (t === 'src') { return L + '<select data-bf="' + k + '"><option value="featured"' + (v === 'featured' ? ' selected' : '') + '>Ana sayfada öne çıkarılanlar</option><option value="new"' + (v === 'new' ? ' selected' : '') + '>Son eklenen ürünler</option><option value="manual"' + (v === 'manual' ? ' selected' : '') + '>Elle seçeceğim</option>' + S.cats.map(function (c) { return '<option value="cat:' + esc(c.slug) + '"' + (v === 'cat:' + c.slug ? ' selected' : '') + '>Kategori: ' + esc(c.name) + '</option>'; }).join('') + '</select></label>'; }
            if (t === 'ids') { if (b.source !== 'manual') { return ''; } return '<div class="f"><span style="display:block;font-weight:550;margin-bottom:5px;font-size:13px">' + esc(lab) + '</span><div class="pk">' + S.products.map(function (p) { return '<label class="chk"><input type="checkbox" data-bids="' + esc(p.id) + '"' + ((v || []).indexOf(p.id) > -1 ? ' checked' : '') + '> ' + esc(p.name) + '</label>'; }).join('') + '</div></div>'; }
            if (t === 'pid') { return L + '<select data-bf="' + k + '"><option value="">Tüm ürünler</option>' + S.products.map(function (p) { return '<option value="' + esc(p.id) + '"' + (v === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select></label>'; }
            return '';
        }
        function slotOptions() { var home = key === 'home', ks = home ? ['top', 'after-hero', 'after-cats', 'after-trust', 'after-best', 'after-banners', 'after-reviews', 'bottom'] : ['top', 'bottom']; return ks; }
        function drawBlocks() {
            var arr = list(), h = '<p class="sub" style="margin-top:0">Bu sayfadaki bloklar. Sayfada bir bloğa tıklayarak da seçebilirsiniz.</p>';
            if (arr.length) {
                h += '<div class="bkl">' + arr.map(function (b, i) {
                    var d = BKS[b.type] || { n: b.type }, sm = b.title || b.caption || (b.text || '').slice(0, 30) || '';
                    return '<div class="bki' + (selB === b.id ? ' on' : '') + (b.hidden ? ' off' : '') + '" data-bid="' + b.id + '"><div class="bkn"><b>' + esc(d.n) + '</b><small>' + esc(String(sm).slice(0, 36)) + (b.hidden ? ' · gizli' : '') + '</small></div><span class="bka"><button data-ba="up" title="Yukarı"' + (i === 0 ? ' disabled' : '') + '>↑</button><button data-ba="down" title="Aşağı"' + (i === arr.length - 1 ? ' disabled' : '') + '>↓</button><button data-ba="hide" title="Göster/gizle">' + (b.hidden ? '○' : '●') + '</button><button data-ba="dup" title="Çoğalt">⧉</button><button data-ba="del" title="Sil" class="dng">✕</button></span></div>';
                }).join('') + '</div>';
            } else { h += '<div class="empty" style="padding:14px">Bu sayfada henüz blok yok.</div>'; }
            h += '<h3 style="font-size:14px;margin:16px 0 8px">+ Yeni blok ekle</h3><div class="bkt">' + Object.keys(BKS).map(function (t) { return '<button data-add="' + t + '"><b>' + BKS[t].n + '</b><small>' + BKS[t].d + '</small></button>'; }).join('') + '</div>';
            var b = selB && blk(selB);
            if (b) {
                var d = BKS[b.type];
                h += '<div class="bkform"><h3 style="font-size:14px;margin:0 0 10px">' + d.n + ' ayarları <span id="ed-st" class="sub" style="float:right;font-weight:400"></span></h3>' +
                    '<label class="f"><span>Sayfadaki yeri</span><select data-bf="slot">' + slotOptions().map(function (s) { return '<option value="' + s + '"' + (b.slot === s ? ' selected' : '') + '>' + SLOT_TR[s] + '</option>'; }).join('') + '</select></label>' + d.f.map(function (f) { return bfield(b, f); }).join('') + '</div>';
            }
            panel.innerHTML = h;
        }
        function live(b) {
            var w = fr.contentWindow; if (!doc || !w || !w.__stBlock) { return; }
            var el = doc.querySelector('[data-bk="' + b.id + '"]'), html = ''; try { html = b.hidden ? '' : w.__stBlock(b); } catch (e) { html = ''; }
            var t = doc.createElement('div'); t.innerHTML = html;
            if (el && t.firstChild) { el.replaceWith(t.firstChild); chips(); box(null); } else { reload(b.id); }
        }
        panel.addEventListener('click', function (e) {
            var t = e.target.closest('[data-ti]'), g = e.target.closest('[data-ii]');
            if (t) { delete S.texts[t.dataset.ti]; saveNow().then(function () { drawLog(); reload(); }); return; }
            if (g) { delete S.imgs[g.dataset.ii]; saveNow().then(function () { drawLog(); reload(); }); return; }
            var ad = e.target.closest('[data-add]');
            if (ad) { var nb = bkDefault(ad.dataset.add); list().push(nb); selB = nb.id; saveNow().then(function () { drawBlocks(); reload(nb.id); }); return; }
            var ba = e.target.closest('[data-ba]');
            if (ba) {
                e.stopPropagation(); var id = ba.closest('[data-bid]').dataset.bid, arr = list(), i = arr.map(function (b) { return b.id; }).indexOf(id), b = arr[i], a = ba.dataset.ba;
                if (a === 'up' || a === 'down') { move(arr, i, a === 'up' ? -1 : 1); } else if (a === 'hide') { b.hidden = !b.hidden; } else if (a === 'dup') { var c = JSON.parse(JSON.stringify(b)); c.id = bkDefault('spacer').id; arr.splice(i + 1, 0, c); } else if (a === 'del') { if (!confirm('Bu blok silinsin mi?')) { return; } arr.splice(i, 1); if (selB === id) { selB = ''; } }
                saveNow().then(function () { drawBlocks(); reload(a === 'del' ? '' : id); tabs(); }); return;
            }
            var it = e.target.closest('[data-bid]');
            if (it) { selB = selB === it.dataset.bid ? '' : it.dataset.bid; drawBlocks(); if (selB) { scrollTo(selB); } return; }
            var b2 = blk(selB); if (!b2) { return; }
            var cl = e.target.closest('[data-bclr]'); if (cl) { b2[cl.dataset.bclr] = ''; saveNow().then(function () { drawBlocks(); live(b2); }); return; }
            var gd = e.target.closest('[data-bgdel]'); if (gd) { b2.images.splice(+gd.dataset.bgdel, 1); saveNow().then(function () { drawBlocks(); live(b2); }); }
        });
        function scrollTo(id) { var el = doc && doc.querySelector('[data-bk="' + id + '"]'); if (el) { el.scrollIntoView({ block: 'center' }); box({ type: 'block', el: el }, true); } }
        function onField(e) {
            var el = e.target, b = blk(selB); if (!b) { return; }
            if (el.dataset.bf) {
                var k = el.dataset.bf, v = el.type === 'checkbox' ? el.checked : el.value;
                if (el.dataset.num || el.dataset.sn === '1') { v = parseFloat(v) || 0; }
                b[k] = v;
                if (k === 'slot') { saveNow().then(function () { reload(b.id); }); return; }
                if (k === 'source') { saveNow().then(function () { drawBlocks(); live(b); }); return; }
                live(b); saveSoon();
            } else if (el.dataset.bimg && e.type === 'change') { b[el.dataset.bimg] = el.value.trim(); live(b); saveNow().then(drawBlocks); }
            else if (el.dataset.bids !== undefined) { var ids = b.ids = b.ids || [], i = ids.indexOf(el.dataset.bids); if (el.checked && i < 0) { ids.push(el.dataset.bids); } if (!el.checked && i > -1) { ids.splice(i, 1); } live(b); saveSoon(); }
            else if (el.dataset.bfile && e.type === 'change') { var f = el.files[0]; if (f) { (f.type === 'image/gif' ? readData(f, 3 * 1048576) : fileToData(f, 1800)).then(function (u) { if (u) { b[el.dataset.bfile] = u; live(b); saveNow().then(drawBlocks); } }); } }
            else if (el.dataset.bvid && e.type === 'change') { var vf = el.files[0]; if (vf) { readData(vf, 6 * 1048576).then(function (u) { if (u) { b[el.dataset.bvid] = u; live(b); saveNow().then(drawBlocks); } }); } }
            else if (el.dataset.bgadd && e.type === 'change') { var fs = Array.prototype.slice.call(el.files); Promise.all(fs.map(function (q) { return q.type === 'image/gif' ? readData(q, 3 * 1048576) : fileToData(q, 1400); })).then(function (us) { b.images = (b.images || []).concat(us.filter(Boolean)); live(b); saveNow().then(drawBlocks); }); }
        }
        panel.addEventListener('input', function (e) { if (e.target.dataset.bf && /^(text|textarea|number)$/.test(e.target.type)) { onField(e); } });
        panel.addEventListener('change', onField);
        $('#ed-tabs').onclick = function (e) { var a = e.target.closest('[data-et]'); if (a) { tabE = a.dataset.et; show(); } };

        /* --- Sayfa üzerinde seçim --- */
        function rectOf(x) { if (x.type === 'text') { var rg = doc.createRange(); rg.selectNodeContents(x.node); return rg.getBoundingClientRect(); } return x.el.getBoundingClientRect(); }
        function box(x, strong) {
            if (!ov || !ov.isConnected) { ov = doc.createElement('div'); ov.setAttribute('data-ed-ov', '1'); ov.style.cssText = 'position:absolute;z-index:2147483000;pointer-events:none;border-radius:4px;transition:all .06s'; doc.body.appendChild(ov); }
            if (!x) { ov.style.display = 'none'; return; }
            var r = rectOf(x), w = doc.defaultView; ov.style.display = 'block'; ov.style.left = (r.left + w.scrollX - 3) + 'px'; ov.style.top = (r.top + w.scrollY - 3) + 'px'; ov.style.width = (r.width + 6) + 'px'; ov.style.height = (r.height + 6) + 'px';
            ov.style.border = '2px solid ' + (x.type === 'block' ? '#b8860b' : '#2c6ecb'); ov.style.background = strong ? 'rgba(44,110,203,.14)' : 'rgba(44,110,203,.06)';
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
        function choose(x) {
            if (x.type === 'block') { current = null; selB = x.id; tabE = 'blocks'; show(); box(x, true); var it = panel.querySelector('[data-bid="' + x.id + '"]'); if (it && it.scrollIntoView) { it.scrollIntoView({ block: 'nearest' }); } return; }
            current = x; box(x, true); tabE = 'edit'; show();
        }
        function chips() {
            if (!doc) { return; }
            Array.prototype.slice.call(doc.querySelectorAll('.ed-chip')).forEach(function (c) { c.remove(); });
            Array.prototype.slice.call(doc.querySelectorAll('[data-st-img]')).forEach(function (el) {
                var path = el.getAttribute('data-st-img'); if (path.indexOf('blk:') === 0) { path = ''; }
                var c = doc.createElement('button'); c.type = 'button'; c.className = 'ed-chip'; c.textContent = '🖼 Görseli değiştir'; c.setAttribute('data-path', path || el.getAttribute('data-st-img'));
                if (getComputedStyle(el).position === 'static') { el.style.position = 'relative'; }
                el.appendChild(c);
            });
        }
        function setup() {
            doc = fr.contentDocument; ov = null; current = null; if (!doc || !doc.body) { return; }
            key = (fr.contentWindow.__stPage && fr.contentWindow.__stPage()) || 'home';
            var st = doc.createElement('style'); st.textContent = '*{cursor:pointer!important}html{scroll-behavior:auto!important}.top-bar{pointer-events:auto}.ed-chip{position:absolute!important;top:10px;right:10px;z-index:50;background:#1f1a14;color:#fff;border:0;border-radius:8px;padding:7px 12px;font:600 12px Inter,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.35);opacity:.92}.ed-chip:hover{background:#b8860b;opacity:1}[data-bk]{outline:1px dashed rgba(184,134,11,.55);outline-offset:-1px}'; doc.head.appendChild(st);
            chips();
            doc.addEventListener('mousemove', function (e) { var x = pick(e); if (!current || !x || x.node !== current.node) { box(x && x, false); } if (!x && current) { box(current, true); } });
            doc.addEventListener('click', function (e) {
                e.preventDefault(); e.stopPropagation();
                var c = e.target.closest && e.target.closest('.ed-chip'); if (c) { var p = c.getAttribute('data-path'); if (p.indexOf('blk:') === 0) { var bid = p.slice(4).split('.')[0]; choose({ type: 'block', el: c.closest('[data-bk]'), id: bid }); } else { choose({ type: 'slot', el: c.parentNode, path: p }); } return; }
                var x = pick(e); if (x) { choose(x); }
            }, true);
            doc.addEventListener('submit', function (e) { e.preventDefault(); }, true);
            if (keepY) { doc.defaultView.scrollTo(0, keepY); keepY = 0; }
            if (goTo) { scrollTo(goTo); goTo = ''; }
            show();
        }
        function load() {
            current = null; selB = ''; var path = sel.value, B2 = B + path;
            fr.onload = function () { var tries = 0; (function w() { var d = fr.contentDocument; if (d && d.documentElement && !d.documentElement.classList.contains('st-wait') && d.body && d.body.children.length > 3) { setTimeout(setup, 250); } else if (tries++ < 40) { setTimeout(w, 150); } else { setup(); } })(); };
            fr.src = B2 + (B2.indexOf('?') > -1 ? '&' : '?') + 'edit=1';
        }
        function fit() {
            if (wrap.classList.contains('mob')) { fr.style.cssText = ''; return; }
            var k = Math.min(1, wrap.clientWidth / 1280); fr.style.cssText = 'width:1280px;flex:none;height:' + (wrap.clientHeight / k) + 'px;transform:scale(' + k + ');transform-origin:top left;margin-right:' + (-(1280 - 1280 * k)) + 'px';
        }
        window.addEventListener('resize', fit);
        sel.onchange = load;
        $('#ed-d').onclick = function () { wrap.classList.remove('mob'); fit(); $('#ed-d').classList.add('on'); $('#ed-m').classList.remove('on'); };
        $('#ed-m').onclick = function () { wrap.classList.add('mob'); fit(); $('#ed-m').classList.add('on'); $('#ed-d').classList.remove('on'); };
        show(); fit(); load();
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
    function readTable(file) {
        return new Promise(function (res, rej) {
            var fr = new FileReader();
            if (/\.(csv|tsv|txt)$/i.test(file.name)) { fr.onload = function () { res(parseCSV(fr.result)); }; fr.readAsText(file, 'utf-8'); }
            else if (/\.json$/i.test(file.name)) { fr.onload = function () { try { var j = JSON.parse(fr.result); res(Array.isArray(j) ? j : (j.content || j.reviews || j.data || [])); } catch (e) { rej(new Error('JSON okunamadı.')); } }; fr.readAsText(file, 'utf-8'); }
            else { fr.onload = function () { loadXLSX().then(function () { var wb = XLSX.read(fr.result, { type: 'array' }); res(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' })); }).catch(rej); }; fr.readAsArrayBuffer(file); }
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

    function groupProducts(rows) {
        var f = colFinder(rows), C = {
            barcode: f(['barkod', 'barcode']), model: f(['modelkodu', 'productmainid', 'modelcode', 'ürünanakodu', 'anakod']), stockCode: f(['stokkodu', 'stockcode']), name: f(['ürünadı', 'urunadi', 'ürünismi', 'başlık', 'baslik', 'title', 'productname']),
            desc: f(['ürünaçıklaması', 'urunaciklamasi', 'açıklama', 'aciklama', 'description']), list: f(['piyasasatışfiyatı', 'piyasasatisfiyati', 'listprice', 'listefiyat', 'piyasa']), sale: f(['trendyoldasatılacakfiyat', 'trendyoldasatilacakfiyat', 'saleprice', 'satışfiyatı', 'satisfiyati', 'fiyat'], /piyasa|list/),
            stock: f(['ürünstokadedi', 'stokadedi', 'quantity', 'stok', 'adet']), cat: f(['kategori', 'categoryname']), color: f(['renk', 'color']), size: f(['beden', 'size']), url: f(['ürünlinki', 'urunlinki', 'productunurl', 'producturl', 'url', 'link']), cid: f(['içerikid', 'contentid', 'productcontentid'])
        };
        var imgCols = rows.length ? Object.keys(rows[0]).filter(function (k) { return /^(görsel|gorsel|image|resim|fotoğraf|foto)/.test(norm(k)) || norm(k) === 'images'; }) : [];
        var g = {}, order = [];
        rows.forEach(function (r) {
            var key = (C.model && String(r[C.model]).trim()) || (C.barcode && String(r[C.barcode]).trim()) || (C.name && String(r[C.name]).trim()); if (!key) { return; }
            var o = g[key]; if (!o) { o = g[key] = { key: key, name: C.name ? String(r[C.name]).trim() : key, desc: C.desc ? strip(r[C.desc]) : '', cat: C.cat ? String(r[C.cat]) : '', images: [], variants: [], url: C.url ? String(r[C.url]).trim() : '', cid: C.cid ? String(r[C.cid]).trim() : '', model: C.model ? String(r[C.model]).trim() : '', stockCode: C.stockCode ? String(r[C.stockCode]).trim() : '' }; order.push(key); }
            imgCols.forEach(function (k) { String(r[k]).split(/[\s,|]+/).forEach(function (u) { u = imgUrl(u); if (u && o.images.indexOf(u) < 0) { o.images.push(u); } }); });
            var lab = [C.color && r[C.color], C.size && r[C.size]].filter(function (x) { return x && String(x).trim(); }).join(' / ');
            if (C.name) { o.names = o.names || []; o.names.push(String(r[C.name]).trim()); }
            o.variants.push({ barcode: C.barcode ? String(r[C.barcode]).trim() : '', label: lab, stock: C.stock ? Math.max(0, Math.round(num(r[C.stock]))) : 0, price: C.sale ? num(r[C.sale]) : 0, list: C.list ? num(r[C.list]) : 0 });
        });
        order.forEach(function (k) {
            var o = g[k]; if (o.variants.length > 1 && o.names && o.names.length > 1) {
                var w = o.names[0].split(/\s+/), i = 0; while (i < w.length && o.names.every(function (n) { return n.split(/\s+/)[i] === w[i]; })) { i++; }
                if (i >= 2) { o.name = w.slice(0, i).join(' '); }
            }
        });
        return { list: order.map(function (k) { return g[k]; }), found: C };
    }
    function findExisting(g) {
        return S.products.filter(function (p) {
            var t = p.ty || {}, bc = [t.barcode].concat((t.variants || []).map(function (v) { return v.barcode; })).filter(Boolean);
            return (g.fid && t.finsateId === g.fid) || (g.cid && t.contentId === g.cid) || (g.model && t.modelCode === g.model) || g.variants.some(function (v) { return v.barcode && bc.indexOf(v.barcode) > -1; });
        })[0];
    }
    function applyImport() {
        var made = 0, upd = 0, skip = 0;
        ty.groups.forEach(function (g, gi) {
            if (!ty.sel[gi]) { skip++; return; }
            var ex = findExisting(g), vs = g.variants, minP = Math.min.apply(null, vs.map(function (v) { return v.price || Infinity; })); if (!isFinite(minP)) { minP = 0; }
            var maxL = Math.max.apply(null, vs.map(function (v) { return v.list || 0; })), stock = vs.reduce(function (a, v) { return a + v.stock; }, 0);
            var tyd = { barcode: vs.length === 1 ? vs[0].barcode : '', modelCode: g.model, stockCode: g.stockCode, contentId: g.cid, url: g.url, variants: vs.map(function (v) { return { barcode: v.barcode, label: v.label, stock: v.stock, price: v.price }; }) }; if (g.fid) { tyd.finsateId = g.fid; }
            if (ex) {
                if (ty.mode === 'skip') { skip++; return; }
                ex.price = minP || ex.price; ex.compare = maxL > (minP || 0) ? maxL : 0; ex.stock = stock;
                ex.ty = Object.assign(ex.ty || {}, tyd);
                if (ty.mode === 'all') { ex.name = g.name || ex.name; if (g.desc) { ex.description = g.desc; ex.short = g.desc.split('\n')[0].slice(0, 160); } if (g.images.length) { ex.images = g.images; } }
                upd++; return;
            }
            var p = blank(); var base = slugify(g.name || g.key), id = base || 'urun', n = 2; while (S.products.some(function (x) { return x.id === id; })) { id = base + '-' + n++; }
            p.id = id; p.name = g.name; p.category = ty.map[g.cat] || guessCat(g.cat + ' ' + g.name); p.price = minP; p.compare = maxL > minP ? maxL : 0; p.stock = stock; p.images = g.images; p.description = g.desc; p.short = g.desc.split('\n')[0].slice(0, 160); p.badge = ''; p.highlights = []; p.ty = tyd; p.preview = { kind: 'none', shape: '' };
            var labs = vs.filter(function (v) { return v.label; });
            if (labs.length > 1) { p.options.push({ name: 'Seçenek', type: 'select', required: true, placeholder: '', maxLength: 0, help: '', role: 'none', values: labs.map(function (v) { return { label: v.label, sub: '', price: Math.round((v.price - minP) * 100) / 100, hex: '' }; }) }); }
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
            var pr = S.products.filter(function (p) { var t = p.ty || {}, bcs = [t.barcode].concat((t.variants || []).map(function (v) { return v.barcode; })); return (bc && bcs.indexOf(bc) > -1) || (md && t.modelCode === md) || (cid && t.contentId === cid) || (pn && (norm(p.name) === pn || (pn.length > 12 && (norm(p.name).indexOf(pn) > -1 || pn.indexOf(norm(p.name)) > -1)))); })[0];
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
            var t = p.ty || {}, vs = t.variants || [];
            if (vs.length > 1) { vs.forEach(function (v) { if (v.barcode) { out.push([v.barcode, t.stockCode || '', p.name + (v.label ? ' - ' + v.label : ''), v.stock, p.compare || '', v.price]); } }); }
            else if (t.barcode || (vs[0] && vs[0].barcode)) { out.push([t.barcode || vs[0].barcode, t.stockCode || '', p.name, p.active ? p.stock : 0, p.compare || '', p.price]); }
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
            h += drop('ty-file', 'Trendyol ürün listesi', 'Trendyol satıcı panelinde <b>Ürünlerim</b> sayfasından ürün listesini Excel olarak dışa aktarın ve buraya yükleyin. Sütunlar (barkod, ürün adı, fiyat, stok, görseller…) otomatik tanınır. Aynı model koduna sahip varyantlar tek ürün olur.');
            if (ty.groups) {
                var cats = {}; ty.groups.forEach(function (g) { cats[g.cat] = 1; });
                h += '<div class="card"><h2>' + ty.groups.length + ' ürün bulundu</h2><div class="grid2"><label class="f"><span>Sitede zaten varsa</span><select id="ty-mode"><option value="stock"' + (ty.mode === 'stock' ? ' selected' : '') + '>Sadece fiyat ve stoğu güncelle</option><option value="all"' + (ty.mode === 'all' ? ' selected' : '') + '>Ad, açıklama, görseller, fiyat ve stoğu güncelle</option><option value="skip"' + (ty.mode === 'skip' ? ' selected' : '') + '>Atla</option></select></label></div>';
                var ck = Object.keys(cats).filter(Boolean);
                if (ck.length) { h += '<h3 style="font-size:14px;margin:14px 0 6px">Kategori eşleştirme</h3><div class="grid2">' + ck.map(function (c) { return '<label class="f"><span>' + esc(c) + '</span><select data-tycat="' + esc(c) + '">' + S.cats.map(function (x) { return '<option value="' + esc(x.slug) + '"' + ((ty.map[c] || guessCat(c)) === x.slug ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></label>'; }).join('') + '</div>'; }
                h += '<table class="t" style="margin-top:14px"><thead><tr><th style="width:30px"><input type="checkbox" id="ty-all" checked></th><th>Ürün</th><th>Fiyat</th><th>Stok</th><th>Varyant</th><th>Durum</th></tr></thead><tbody>' + ty.groups.map(function (g, i) {
                    var ex = findExisting(g), pr = g.variants.map(function (v) { return v.price; }).filter(Boolean), mn = pr.length ? Math.min.apply(null, pr) : 0;
                    return '<tr><td><input type="checkbox" data-tysel="' + i + '"' + (ty.sel[i] ? ' checked' : '') + '></td><td><div class="nm">' + (g.images[0] ? '<img class="thumb" src="' + esc(g.images[0]) + '" alt="">' : '<span class="thumb ph"></span>') + '<span>' + esc(g.name) + '</span></div></td><td>' + (mn ? mn.toLocaleString('tr-TR') + ' TL' : '—') + '</td><td>' + g.variants.reduce(function (a, v) { return a + v.stock; }, 0) + '</td><td>' + g.variants.length + '</td><td>' + (ex ? '<span class="chipst plan">Güncellenecek</span>' : '<span class="chipst on">Yeni</span>') + '</td></tr>';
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
                    if (ty.tab === 'products') { var r = groupProducts(rows); ty.groups = r.list; ty.sel = {}; ty.groups.forEach(function (g, i) { ty.sel[i] = true; }); if (!ty.groups.length) { ty.err = 'Üründe okunabilir satır bulunamadı. İlk satırın sütun başlıkları olduğundan emin olun.'; } }
                    else { ty.rv = reviewRows(rows); if (!ty.rv.length) { ty.err = 'Yorum bulunamadı. Dosyada "Yorum" ve "Puan" sütunları olmalı.'; } }
                    drawTy();
                }).catch(function (er) { ty.err = er.message || 'Dosya okunamadı.'; drawTy(); });
            }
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
        main.addEventListener('change', function (e) { if (e.target.id === 'pstatus') { q.st = e.target.value; $('#plist').innerHTML = prodTable(); return; } onInput(e); onFile(e); });
        document.addEventListener('click', onClick);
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
    function login() {
        $('#app').innerHTML = '<div class="login"><form class="box" id="lf"><div class="logo">S</div><h1>SteelArt Yönetim</h1><p>Mağazanı yönetmek için giriş yap.</p><div class="err" id="le" hidden>Şifre hatalı.</div><label class="f"><span>Kullanıcı adı</span><input type="text" value="admin" id="lu" autocomplete="username"></label><label class="f"><span>Şifre</span><input type="password" id="lp" autocomplete="current-password" autofocus></label><button class="btn pri" style="width:100%;padding:10px">Giriş yap</button><p class="hint" style="margin:14px 0 0">Önizleme hesabı: <b>admin</b> / <b>steelart-demo</b></p></form></div>';
        $('#lf').addEventListener('submit', function (e) {
            e.preventDefault();
            if ($('#lu').value.trim() === 'admin' && $('#lp').value === PASS) { try { sessionStorage.setItem('sa-admin', '1'); } catch (x) { } start(); } else { $('#le').hidden = false; }
        });
    }
    function start() { dbGet().then(function (s) { S = merge(s); boot(); }); }
    var ok = false; try { ok = sessionStorage.getItem('sa-admin') === '1'; } catch (x) { }
    if (ok) { start(); } else { login(); }
})();
