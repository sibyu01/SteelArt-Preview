/* SteelArt önizleme — statik mağaza motoru
 * Sayfa iskeletleri statiktir; içerik (ürünler, seçenekler, menü, bannerlar) admin panelinin
 * tarayıcıda sakladığı veriden (IndexedDB) çizilir. Veri yoksa varsayılanlar kullanılır. */
(function () {
    'use strict';
    var D = window.STORE, B = D.base, CART_KEY = 'steelart-static-cart';
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var money = function (n) { return Number(n || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var nl2br = function (s) { return esc(s).replace(/\n/g, '<br>'); };
    var url = function (u) { u = u || '#'; return /^(\/(?!\/))/.test(u) ? B + u : u; };
    var icon = function (n, s) {
        return '<svg class="icon" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (D.icons[n] || D.icons.gem) + '</svg>';
    };
    var img = function (s) { return !s ? '' : (/^(data:|https?:)/.test(s) ? s : (s.indexOf(B + '/') === 0 ? s : B + s)); };
    var S = null, P = [], bySlug = {};

    /* ---------- Veri ---------- */
    function loadState() {
        return new Promise(function (ok) {
            try {
                var r = indexedDB.open('steelart-preview-db', 1);
                r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains('state')) { r.result.createObjectStore('state'); } };
                r.onerror = function () { ok(null); };
                r.onsuccess = function () {
                    try {
                        var g = r.result.transaction('state').objectStore('state').get('v3');
                        g.onsuccess = function () { ok(g.result && g.result.v === 3 ? g.result : null); };
                        g.onerror = function () { ok(null); };
                    } catch (e) { ok(null); }
                };
            } catch (e) { ok(null); }
        });
    }
    function merge(base, over) { // varsayılan + kaydedilmiş (eksik alanlar varsayılandan gelir)
        var o = JSON.parse(JSON.stringify(base));
        if (!over) { return o; }
        ['products', 'cats', 'topbar', 'menu', 'footerQuick', 'footerService'].forEach(function (k) { if (over[k]) { o[k] = over[k]; } });
        ['settings', 'cms'].forEach(function (k) { for (var x in (over[k] || {})) { o[k][x] = over[k][x]; } });
        return o;
    }
    function catName(slug) { var c = S.cats.filter(function (x) { return x.slug === slug; })[0]; return c ? c.name : ''; }
    function prodColors(p) {
        var out = [];
        (p.options || []).forEach(function (o) { if (o.type === 'color') { o.values.forEach(function (v) { out.push({ name: v.label, hex: v.hex || '#ddd' }); }); } });
        return out;
    }
    function needsOptions(p) { return (p.options || []).some(function (o) { return o.required; }); }

    /* ---------- Sepet ---------- */
    function getCart() { try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch (e) { return []; } }
    function setCart(c) { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch (e) { return false; } paintCount(); return true; }
    function cartCount() { return getCart().reduce(function (s, i) { return s + i.quantity; }, 0); }
    function paintCount() { $$('.cart-count').forEach(function (el) { el.textContent = cartCount(); }); }
    function shrink(file) {
        return new Promise(function (ok) {
            var fr = new FileReader();
            fr.onload = function () {
                var im = new Image();
                im.onload = function () {
                    var s = Math.min(1, 480 / Math.max(im.width, im.height)), c = document.createElement('canvas');
                    c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
                    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.8));
                };
                im.onerror = function () { ok(''); }; im.src = fr.result;
            };
            fr.onerror = function () { ok(''); }; fr.readAsDataURL(file);
        });
    }
    function addToCart(fd) {
        var p = bySlug[fd.get('product_id')];
        if (!p) { return Promise.resolve({ ok: false, errors: ['Ürün bulunamadı.'] }); }
        if (p.stock <= 0) { return Promise.resolve({ ok: false, errors: ['Bu ürün şu an stokta yok.'] }); }
        var qty = Math.max(1, Math.min(Math.min(99, p.stock), parseInt(fd.get('quantity'), 10) || 1));
        var form = $('#product-form'), custom = [], mod = 0, errors = [], jobs = [];
        if (form && form.querySelector('[name=product_id]').value === p.id) {
            $$('.option-group', form).forEach(function (g) {
                var type = g.dataset.type, label = g.dataset.label || '', req = !!$('[required],[data-required]', g);
                if (type === 'file') {
                    var f = $('input[type=file]', g), file = f && f.files && f.files[0];
                    if (file) { jobs.push(shrink(file).then(function (u) { custom.push({ label: label, type: 'file', value: u }); })); }
                    else if (req) { errors.push('"' + label + '" için fotoğraf yüklemelisiniz.'); }
                } else if (type === 'color' || type === 'select') {
                    var r = $('input[type=radio]:checked', g);
                    if (r) {
                        mod += parseFloat(r.dataset.price) || 0;
                        custom.push({ label: label, type: type, value: r.dataset.text, color: r.dataset.hex || '' });
                    } else if (req) { errors.push('"' + label + '" seçmelisiniz.'); }
                } else {
                    var inp = $('input', g), v = inp ? inp.value.trim() : '';
                    if (v) { custom.push({ label: label, type: type, value: v }); } else if (req) { errors.push('"' + label + '" alanını doldurmalısınız.'); }
                }
            });
        }
        if (errors.length) { return Promise.resolve({ ok: false, errors: errors }); }
        return Promise.all(jobs).then(function () {
            var price = Math.round((p.price + mod) * 100) / 100, cart = getCart();
            var sig = p.id + '|' + custom.map(function (c) { return c.label + '=' + (c.type === 'file' ? c.value.length : c.value); }).join('|');
            var key = 's' + sig.split('').reduce(function (h, ch) { return (h * 31 + ch.charCodeAt(0)) | 0; }, 7);
            var ex = cart.filter(function (i) { return i.key === key; })[0];
            if (ex) { ex.quantity = Math.min(99, ex.quantity + qty); ex.price = price; }
            else { cart.push({ key: key, slug: p.id, name: p.name, price: price, quantity: qty, image: img(p.images[0]), customization: custom }); }
            if (!setCart(cart)) { return { ok: false, errors: ['Sepet kaydedilemedi (depolama alanı dolu olabilir).'] }; }
            return { ok: true, count: cartCount(), message: '"' + p.name + '" sepete eklendi.', redirect: B + '/sepet/' };
        });
    }
    var realFetch = window.fetch;
    window.fetch = function (u, o) {
        if (String(u).indexOf('/sepet/ekle') !== -1) {
            return addToCart(o.body).then(function (r) { return new Response(JSON.stringify(r), { status: 200, headers: { 'Content-Type': 'application/json' } }); });
        }
        return realFetch.apply(this, arguments);
    };

    /* ---------- Parçalar ---------- */
    function stars(r) { var pc = Math.round(Math.max(0, Math.min(5, r)) / 5 * 100); return '<span class="stars" role="img"><span class="stars-bg">★★★★★</span><span class="stars-fg" style="width:' + pc + '%">★★★★★</span></span>'; }
    function card(p) {
        var colors = prodColors(p), inStock = p.stock > 0, im = img(p.images[0]);
        var h = '<div class="product-card" data-slug="' + esc(p.id) + '"><div class="product-card-image">';
        if (p.cardBadge) { h += '<span class="product-badge ' + (p.cardBadge === 'Popüler' ? 'popular' : '') + '">' + esc(p.cardBadge) + '</span>'; }
        h += '<button type="button" class="wishlist-btn" data-wishlist="' + esc(p.id) + '" aria-label="Favorilere ekle" aria-pressed="false">' + icon('heart', 18) + '</button>';
        h += '<a href="' + pUrl(p) + '" class="product-card-media" tabindex="-1" aria-hidden="true">' + (im ? '<img src="' + esc(im) + '" alt="' + esc(p.name) + '" loading="lazy">' : '<span class="img-placeholder">' + icon('gem', 36) + '</span>') + '</a></div>';
        h += '<div class="product-card-body"><h3 class="product-card-title"><a href="' + pUrl(p) + '">' + esc(p.name) + '</a></h3>';
        h += '<div class="product-card-price">' + money(p.price) + ' <small>TL</small></div>';
        if (p.rc) { h += '<div class="product-card-rating">' + stars(p.rating) + '<span>(' + p.rc + ')</span></div>'; }
        h += '<div class="product-card-footer"><div class="color-info">';
        if (colors.length) {
            h += '<div class="color-dots">' + colors.slice(0, 3).map(function (c) { return '<span class="color-dot" style="background:' + esc(c.hex) + '" title="' + esc(c.name) + '"></span>'; }).join('') + '</div>';
            h += '<a class="color-count" href="' + pUrl(p) + '">' + colors.length + ' Renk Seçeneği ' + icon('chev-d', 12) + '</a>';
        }
        h += '</div>';
        if (!inStock) { h += '<span class="sold-out">Tükendi</span>'; }
        else if (needsOptions(p)) { h += '<a class="add-cart-btn" href="' + pUrl(p) + '" aria-label="Seçenekleri belirle" title="Seçenekleri belirle">' + icon('cart', 20) + '</a>'; }
        else { h += '<form method="post" action="' + B + '/sepet/ekle/" data-quick-add><input type="hidden" name="product_id" value="' + esc(p.id) + '"><input type="hidden" name="quantity" value="1"><button type="submit" class="add-cart-btn" aria-label="Sepete ekle">' + icon('cart', 20) + '</button></form>'; }
        return h + '</div></div></div>';
    }
    var built = {}; D.products.forEach(function (x) { built[x.id] = 1; });
    function purl(id) { return built[id] ? B + '/urun/' + id + '/' : B + '/urun/?s=' + encodeURIComponent(id); }
    function pUrl(p) { return purl(p.id); }

    /* ---------- Ortak alanlar: üst çubuk, menü, alt bilgi ---------- */
    function chrome() {
        var cs = S.settings, here = location.pathname.replace(/\/+$/, '') + '/', q = location.search;
        // üst çubuk
        var tb = $$('.top-bar-item'); S.topbar.forEach(function (t, i) {
            var el = tb[i]; if (!el) { return; }
            var svg = $('svg', el); el.innerHTML = ''; if (svg) { el.appendChild(svg); } el.appendChild(document.createTextNode(' ' + t));
            if (i === 0 && el.tagName === 'A') { el.href = 'https://wa.me/' + cs.whatsapp; }
        });
        // logo
        $$('.logo-title').forEach(function (e) { e.textContent = cs.logoTitle; });
        $$('.logo-subtitle').forEach(function (e) { e.textContent = cs.logoSub; });
        // ana menü
        var nav = $('.main-nav');
        if (nav) {
            nav.innerHTML = S.menu.map(function (m) {
                var u = url(m.url), path = u.split('?')[0], qs = u.indexOf('?') > -1 ? u.slice(u.indexOf('?')) : '';
                var cur = (path.replace(/\/+$/, '') + '/') === here && (qs === '' ? q === '' || here === B + '/' : q.indexOf(qs.slice(1)) > -1);
                return '<a href="' + esc(u) + '" class="nav-link' + (cur ? ' active' : '') + '">' + esc(m.label) + '</a>';
            }).join('');
        }
        // alt bilgi
        var fd = $('.footer-desc'); if (fd) { fd.textContent = cs.footerText; }
        var cols = $$('.footer-col');
        [S.footerQuick, S.footerService].forEach(function (list, i) {
            var ul = cols[i] && $('ul', cols[i]);
            if (ul) { ul.innerHTML = list.map(function (l) { return '<li><a href="' + esc(url(l.url)) + '">' + esc(l.label) + '</a></li>'; }).join(''); }
        });
        var cp = $('.footer-bottom p'); if (cp) { cp.innerHTML = '&copy; ' + new Date().getFullYear() + ' ' + esc(cs.copyright); }
        var ig = $('.social-links a[aria-label=Instagram]'); if (ig && cs.instagram) { ig.href = cs.instagram; ig.target = '_blank'; }
        var wa = $('.social-links a[aria-label=WhatsApp]'); if (wa) { wa.href = 'https://wa.me/' + cs.whatsapp; wa.target = '_blank'; }
        paintCount();
    }

    /* ---------- Ana sayfa ---------- */
    function home() {
        var c = S.cms, set = function (sel, v) { var e = $(sel); if (e) { e.textContent = v; } };
        set('.hero-badge', c.heroBadge);
        var t = $('.hero-title'); if (t) { t.innerHTML = nl2br(c.heroTitle); }
        set('.hero-desc', c.heroDesc);
        var b = $('.hero .btn'); if (b) { b.textContent = c.heroBtn; b.href = url(c.heroLink); }
        var hi = $('.hero-image > div');
        if (hi && c.heroImage) { hi.outerHTML = '<img src="' + esc(img(c.heroImage)) + '" alt="" style="width:100%;height:420px;object-fit:cover;border-radius:16px">'; }
        $$('.trust-item').forEach(function (el, i) {
            var x = c.trust[i]; if (!x) { return; }
            $('.trust-title', el).textContent = x.title; $('.trust-desc', el).textContent = x.desc;
        });
        // kategoriler
        var grid = $('.category-grid');
        if (grid) {
            grid.innerHTML = S.cats.filter(function (x) { return !x.parent; }).map(function (x) {
                return '<a href="' + B + '/urunler/?kategori=' + esc(x.slug) + '" class="category-card"><div class="category-card-ph">' + icon(({ kolyeler: 'necklace', bileklikler: 'bracelet', tesbihler: 'beads', 'kisiye-ozel': 'image', 'hediye-setleri': 'gift' })[x.slug] || 'tag', 40) + '</div><div class="category-card-body"><span class="category-card-title">' + esc(x.name) + '</span><span class="category-card-arrow">→</span></div></a>';
            }).join('');
        }
        var st = $$('.section-title')[0]; if (st) { st.textContent = c.bestTitle; }
        var pg = $$('.product-grid')[0];
        if (pg) {
            var list = P.filter(function (p) { return p.active && p.featured; }).slice(0, 4);
            if (list.length < 4) { P.filter(function (p) { return p.active && !p.featured; }).slice(0, 4 - list.length).forEach(function (p) { list.push(p); }); }
            pg.innerHTML = list.map(card).join('');
        }
        [1, 2].forEach(function (n) {
            var el = $('.banner-card.' + (n === 1 ? 'dark' : 'gold')); if (!el) { return; }
            $('h3', el).textContent = c['banner' + n + 'Title']; $('p', el).textContent = c['banner' + n + 'Text'];
            var a = $('a', el); a.textContent = c['banner' + n + 'Btn']; a.href = url(c['banner' + n + 'Link']);
            if (c['banner' + n + 'Image']) { el.style.background = 'linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),url(' + img(c['banner' + n + 'Image']) + ') center/cover'; }
        });
    }

    /* ---------- Ürün listesi ---------- */
    function listing() {
        var q = new URLSearchParams(location.search), cat = q.get('kategori') || '', term = (q.get('q') || '').toLocaleLowerCase('tr');
        var min = q.get('min') ? parseFloat(q.get('min')) : null, max = q.get('max') ? parseFloat(q.get('max')) : null;
        var color = (q.get('renk') || '').toLowerCase(), kis = q.getAll('kisisel[]'), stok = q.get('stok') === '1', sort = q.get('sirala') || 'onerilen';
        var map = { isim: 'text', foto: 'file', tarih: 'date' };
        var act = P.filter(function (p) { return p.active; });
        var catObj = S.cats.filter(function (x) { return x.slug === cat; })[0];
        var heading = catObj ? catObj.name : S.cms.listTitle;
        // başlık
        var h1 = $('.page-header h1'); if (h1) { h1.textContent = heading; }
        var pd = $('.page-header p'); if (pd) { pd.textContent = S.cms.listDesc; }
        var ph = $('.page-header');
        if (ph && S.cms.listImage) { ph.style.background = 'linear-gradient(90deg,rgba(247,241,230,.95) 30%,rgba(247,241,230,.2)),url(' + img(S.cms.listImage) + ') center/cover'; }
        var bc = $('.breadcrumb'); if (bc) { bc.innerHTML = '<a href="' + B + '/" class="crumb-home">' + icon('home', 18) + ' Ana Sayfa</a><span>›</span>' + (catObj ? '<a href="' + B + '/urunler/">Ürünler</a><span>›</span><strong>' + esc(catObj.name) + '</strong>' : '<strong>Ürünler</strong>'); }
        // kenar çubuğu
        var inCat = function (p, slug) { var c = S.cats.filter(function (x) { return x.slug === p.category; })[0]; return p.category === slug || (c && c.parent === slug); };
        var cl = $('.category-list');
        if (cl) {
            var lk = function (slug) { return B + '/urunler/' + (slug ? '?kategori=' + encodeURIComponent(slug) : ''); };
            cl.innerHTML = '<li><a href="' + lk('') + '" class="' + (cat ? '' : 'active') + '"><span class="cat-name">' + icon('grid', 20) + ' Tüm Ürünler</span><span class="cat-count">' + act.length + '</span></a></li>' +
                S.cats.map(function (c) {
                    var n = act.filter(function (p) { return inCat(p, c.slug); }).length;
                    return '<li><a href="' + lk(c.slug) + '" class="' + (cat === c.slug ? 'active' : '') + '" style="' + (c.parent ? 'padding-left:34px' : '') + '"><span class="cat-name">' + esc(c.name) + '</span><span class="cat-count">' + n + '</span></a></li>';
                }).join('');
        }
        var prices = act.map(function (p) { return p.price; }), lo = Math.floor(Math.min.apply(null, prices.concat([9999])) / 50) * 50, hi = Math.ceil(Math.max.apply(null, prices.concat([0])) / 50) * 50;
        if (!prices.length) { lo = 0; hi = 1000; } if (hi <= lo) { hi = lo + 50; }
        $$('.range-lo,.range-hi').forEach(function (r) { r.min = lo; r.max = hi; });
        var rl = $('.range-lo'), rh = $('.range-hi'); if (rl) { rl.value = min !== null ? min : lo; } if (rh) { rh.value = max !== null ? max : hi; }
        var rg = $('.range'); if (rg) { rg.dataset.min = lo; rg.dataset.max = hi; }
        $$('.price-field input').forEach(function (i) { i.min = lo; i.max = hi; });
        var mi = $('input[name=min]'), ma = $('input[name=max]');
        if (mi) { mi.dataset.default = lo; mi.value = min !== null ? min : lo; } if (ma) { ma.dataset.default = hi; ma.value = max !== null ? max : hi; }
        // renk filtresi
        var seen = {}, cf = $('.color-filters');
        act.forEach(function (p) { prodColors(p).forEach(function (c) { if (!seen[c.hex.toLowerCase()]) { seen[c.hex.toLowerCase()] = c.name; } }); });
        if (cf) { cf.innerHTML = Object.keys(seen).map(function (h) { return '<button type="button" class="color-filter ' + (color === h ? 'active' : '') + '" data-color="' + h + '" style="background:' + h + '" title="' + esc(seen[h]) + '" aria-label="' + esc(seen[h]) + '" aria-pressed="' + (color === h) + '"></button>'; }).join(''); }
        var fc = $('#filter-color'); if (fc) { fc.value = color; }
        var fm = $('#filter-form');
        if (fm) {
            if (cat) { var hc = document.createElement('input'); hc.type = 'hidden'; hc.name = 'kategori'; hc.value = cat; fm.appendChild(hc); }
            if (term) { var ht = document.createElement('input'); ht.type = 'hidden'; ht.name = 'q'; ht.value = q.get('q'); fm.appendChild(ht); }
        }
        $$('input[name="kisisel[]"]').forEach(function (c) {
            c.checked = kis.indexOf(c.value) !== -1;
            var n = act.filter(function (p) { return (p.options || []).some(function (o) { return o.type === map[c.value]; }); }).length;
            var m = c.parentNode.querySelector('.muted'); if (m) { m.textContent = '(' + n + ')'; }
        });
        var sk = $('input[name=stok]'); if (sk) { sk.checked = stok; var sm = sk.parentNode.querySelector('.muted'); if (sm) { sm.textContent = '(' + act.filter(function (p) { return p.stock > 0; }).length + ')'; } }
        var ss = $('#sort-select'); if (ss) { ss.value = sort; }
        var cb = $('.clear-filters'); if (cb) { cb.href = B + '/urunler/' + (cat ? '?kategori=' + encodeURIComponent(cat) : ''); }
        // ürünler
        var shown = act.filter(function (p) {
            if (cat && !inCat(p, cat)) { return false; }
            if (term && (p.name + ' ' + p.short).toLocaleLowerCase('tr').indexOf(term) === -1) { return false; }
            if (min !== null && p.price < min) { return false; }
            if (max !== null && p.price > max) { return false; }
            if (color && !prodColors(p).some(function (c) { return c.hex.toLowerCase() === color; })) { return false; }
            for (var i = 0; i < kis.length; i++) { if (!(p.options || []).some(function (o) { return o.type === map[kis[i]]; })) { return false; } }
            if (stok && p.stock <= 0) { return false; }
            return true;
        });
        var idx = function (p) { return P.indexOf(p); };
        var cmp = {
            onerilen: function (a, b) { return (b.featured - a.featured) || (b.rc - a.rc) || (idx(b) - idx(a)); },
            'fiyat-artan': function (a, b) { return (a.price - b.price) || (idx(b) - idx(a)); },
            'fiyat-azalan': function (a, b) { return (b.price - a.price) || (idx(b) - idx(a)); },
            'cok-satan': function (a, b) { return (b.rc - a.rc) || (idx(b) - idx(a)); },
            yeni: function (a, b) { return idx(b) - idx(a); }
        }[sort];
        if (cmp) { shown = shown.slice().sort(cmp); }
        var cnt = $('.listing-count'); if (cnt) { cnt.innerHTML = esc(heading) + ' <span>(' + shown.length + ' ürün)</span>'; }
        var grid = $('.product-grid');
        if (grid) {
            if (shown.length) { grid.innerHTML = shown.map(card).join(''); }
            else { grid.outerHTML = '<div class="empty-state"><p>Seçtiğiniz filtrelere uygun ürün bulunamadı.</p><a href="' + B + '/urunler/" class="btn btn-primary">Filtreleri Temizle</a></div>'; }
        }
    }

    /* ---------- Ürün sayfası ---------- */
    function optionHTML(o, i, p) {
        var id = 'o' + i, req = o.required, label = esc(o.name) + (req ? ' <span class="required">*</span>' : '');
        var h = '<div class="option-group" data-option="' + id + '" data-type="' + o.type + '" data-label="' + esc(o.name) + '">';
        if (o.type === 'text') {
            h += '<label class="option-label" for="opt-' + id + '">' + label + '</label><div class="input-counter"><input type="text" id="opt-' + id + '" name="opt[' + id + ']" class="form-control js-text"' + (o.maxLength ? ' maxlength="' + o.maxLength + '"' : '') + ' placeholder="' + esc(o.placeholder) + '"' + (req ? ' required' : '') + ' autocomplete="off">' + (o.maxLength ? '<span class="counter"><span class="js-count">0</span> / ' + o.maxLength + '</span>' : '') + '</div>';
            if (o.help) { h += '<p class="help-text">' + icon('check', 14) + ' ' + esc(o.help) + '</p>'; }
        } else if (o.type === 'date' || o.type === 'number') {
            h += '<label class="option-label" for="opt-' + id + '">' + label + '</label><input type="' + o.type + '" id="opt-' + id + '" name="opt[' + id + ']" class="form-control" placeholder="' + esc(o.placeholder) + '"' + (req ? ' required' : '') + '>';
            if (o.help) { h += '<p class="help-text">' + esc(o.help) + '</p>'; }
        } else if (o.type === 'color') {
            h += '<span class="option-label">' + label + '</span><div class="swatches" role="radiogroup">' + o.values.map(function (v, j) {
                return '<label class="swatch"><input type="radio" name="opt[' + id + ']" value="' + j + '" data-price="' + (v.price || 0) + '" data-text="' + esc(v.label + (v.sub ? ' (' + v.sub + ')' : '')) + '" data-hex="' + esc(v.hex || '#ddd') + '"' + (req ? ' required' : '') + (req && j === 0 ? ' checked' : '') + '><span class="swatch-dot" style="--c:' + esc(v.hex || '#ddd') + '">' + icon('check', 14) + '</span><span class="swatch-name">' + esc(v.label) + '</span>' + (v.sub ? '<span class="swatch-sub">(' + esc(v.sub) + ')</span>' : '') + (v.price ? '<span class="swatch-price">' + (v.price > 0 ? '+' : '−') + money(Math.abs(v.price)) + ' TL</span>' : '') + '</label>';
            }).join('') + '</div>';
        } else if (o.type === 'select') {
            h += '<span class="option-label">' + label + '</span><div class="option-buttons" role="radiogroup">' + o.values.map(function (v, j) {
                return '<label class="option-btn"><input type="radio" name="opt[' + id + ']" value="' + j + '" data-price="' + (v.price || 0) + '" data-text="' + esc(v.label + (v.sub ? ' (' + v.sub + ')' : '')) + '"' + (req ? ' required' : '') + (req && j === 0 ? ' checked' : '') + '><span>' + esc(v.label) + (v.sub ? ' <small>(' + esc(v.sub) + ')</small>' : '') + (v.price ? '<small class="opt-price">' + (v.price > 0 ? '+' : '−') + money(Math.abs(v.price)) + ' TL</small>' : '') + '</span></label>';
            }).join('') + '</div>';
        }
        return h + '</div>';
    }
    function productPage() {
        var root = $('#product-root'); if (!root) { return false; }
        var m = location.pathname.match(/\/urun\/([^\/]+)\/?$/), slug = m ? m[1] : new URLSearchParams(location.search).get('s');
        var p = bySlug[slug];
        if (!p || !p.active) {
            root.innerHTML = '<div class="empty-state big"><p>Bu ürün bulunamadı veya şu an yayında değil.</p><a href="' + B + '/urunler/" class="btn btn-primary">Ürünlere Dön</a></div>'; return true;
        }
        document.title = p.name + ' | SteelArt Kuyumculuk';
        var inStock = p.stock > 0, files = [], others = [], text = null;
        (p.options || []).forEach(function (o, i) { var x = { o: o, i: i }; if (o.type === 'file') { files.push(x); } else { others.push(x); if (o.type === 'text' && !text) { text = x; } } });
        var hasPrev = files.length || text, ims = p.images.map(img), main = ims[0];
        var c = S.cats.filter(function (x) { return x.slug === p.category; })[0];
        var hl = p.highlights.map(function (l) { var s = l.split('|'); return s.length > 1 ? [s[0].trim(), s[1].trim()] : ['gem', s[0].trim()]; });
        var ship = p.tabShipping.length ? p.tabShipping : ['Aynı gün kargo, ücretsiz teslimat.'], ret = p.tabReturn.length ? p.tabReturn : ['14 gün içinde kolay iade ve değişim.'];
        var h = '<nav class="breadcrumb"><a href="' + B + '/" class="crumb-home">' + icon('home', 18) + ' Ana Sayfa</a><span>›</span>' + (c ? '<a href="' + B + '/urunler/?kategori=' + esc(c.slug) + '">' + esc(c.name) + '</a><span>›</span>' : '') + '<strong>' + esc(p.name) + '</strong></nav>';
        h += '<div class="product-detail-grid"><div class="product-left"><div class="product-gallery" data-gallery>';
        if (ims.length > 1) { h += '<div class="gallery-thumbs">' + ims.map(function (s, i) { return '<button type="button" class="gallery-thumb ' + (i ? '' : 'active') + '" data-index="' + i + '"><img src="' + esc(s) + '" alt=""></button>'; }).join('') + '</div>'; }
        h += '<div class="gallery-main">';
        if (main) {
            h += '<img src="' + esc(main) + '" alt="' + esc(p.name) + '" id="gallery-image" data-images=\'' + esc(JSON.stringify(ims)) + '\'>';
            if (ims.length > 1) { h += '<button type="button" class="gallery-arrow prev" data-dir="-1" aria-label="Önceki">' + icon('chev-l', 20) + '</button><button type="button" class="gallery-arrow next" data-dir="1" aria-label="Sonraki">' + icon('chev-r', 20) + '</button>'; }
            h += '<button type="button" class="zoom-btn" data-zoom>' + icon('zoom', 18) + ' Büyüt</button>';
        } else { h += '<span class="img-placeholder large">' + icon('gem', 64) + '<small>Ürün görseli eklenmemiş</small></span>'; }
        h += '<button type="button" class="wishlist-btn" data-wishlist="' + esc(p.id) + '" aria-label="Favorilere ekle" aria-pressed="false">' + icon('heart', 20) + '</button></div></div>';
        if (hl.length) { h += '<div class="feature-icons">' + hl.map(function (x) { return '<div class="feature-icon-item">' + icon(x[0], 30) + '<span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div>'; }
        h += '<div class="product-tabs"><div class="tab-nav"><button type="button" class="tab-btn active" data-tab="desc">Ürün Açıklaması</button>' + (p.tabFeatures.length ? '<button type="button" class="tab-btn" data-tab="features">Özellikler</button>' : '') + '<button type="button" class="tab-btn" data-tab="shipping">Kargo &amp; Teslimat</button><button type="button" class="tab-btn" data-tab="return">İade &amp; Değişim</button></div>';
        h += '<div class="tab-content active" id="tab-desc">' + (p.features.length ? '<ul class="feature-list">' + p.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '') + ((!p.features.length || p.description.trim()) ? '<p class="long-desc">' + nl2br(p.description || p.short) + '</p>' : '') + '</div>';
        if (p.tabFeatures.length) { h += '<div class="tab-content" id="tab-features"><ul class="feature-list">' + p.tabFeatures.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul></div>'; }
        h += '<div class="tab-content" id="tab-shipping">' + ship.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div><div class="tab-content" id="tab-return">' + ret.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div></div></div>';
        // sağ
        h += '<div class="product-info"><div class="product-badge-row">' + (p.badge ? '<span class="badge-custom">' + icon('gem', 14) + ' ' + esc(p.badge) + '</span>' : '<span></span>') + '</div>';
        h += '<div class="title-row"><h1 class="product-title">' + esc(p.name) + '</h1><div class="stock-status ' + (inStock ? '' : 'out') + '"><span class="stock-main"><span class="dot"></span> ' + (inStock ? 'Stokta Var' : 'Tükendi') + '</span>' + (inStock ? '<span class="stock-note">' + esc(p.stockNote || 'Aynı gün kargoya verilir.') + '</span>' : '') + '</div></div>';
        if (p.rc > 0) { h += '<div class="product-rating">' + stars(p.rating) + '<span>(' + p.rc + ' Değerlendirme)</span></div>'; }
        if (p.short) { h += '<p class="product-desc">' + esc(p.short) + '</p>'; }
        h += '<div class="product-price" data-base="' + p.price + '"><span id="price-value">' + money(p.price) + '</span> <span class="cur">TL</span>' + (p.compare > p.price ? '<s class="compare-price">' + money(p.compare) + ' TL</s>' : '') + '</div>';
        h += '<form id="product-form" method="post" action="' + B + '/sepet/ekle/"><input type="hidden" name="product_id" value="' + esc(p.id) + '"><input type="hidden" name="quantity" id="qty-input" value="1"><div class="form-errors" id="form-errors" role="alert" hidden></div>';
        if (p.options.length) {
            var step = 1;
            h += '<div class="customization-box" id="customization">';
            if (files.length) {
                h += '<section class="cust-section"><h3 class="customization-title"><span class="step-no">' + (step++) + '</span> ' + (files.length > 1 ? 'Fotoğraflar' : 'Fotoğraf Yükle') + '</h3>' + files.map(function (x) {
                    var o = x.o, id = 'o' + x.i;
                    return '<div class="option-group" data-option="' + id + '" data-type="file" data-label="' + esc(o.name) + '">' + (files.length > 1 ? '<span class="option-label">' + esc(o.name) + (o.required ? ' <span class="required">*</span>' : '') + '</span>' : '') +
                        '<div class="dropzone" data-dropzone><input type="file" id="opt-' + id + '" name="opt[' + id + ']" accept="image/jpeg,image/png,image/webp" ' + (o.required ? 'data-required="1" data-label="' + esc(o.name) + '"' : '') + ' hidden><div class="dropzone-empty">' + icon('image', 40) + '<div class="dropzone-text"><strong>' + esc(o.placeholder || 'Fotoğrafınızı seçin') + '</strong><small>JPG, PNG, WEBP • Maks. 10 MB' + (o.help ? ' • ' + esc(o.help) : '') + '</small><button type="button" class="btn btn-primary btn-sm" data-pick>' + icon('upload', 16) + ' Fotoğraf Seç</button></div></div><div class="dropzone-filled" hidden><img alt="Seçilen fotoğraf" class="dz-thumb"><div class="dz-meta"><strong class="dz-name"></strong><small class="dz-size"></small></div><button type="button" class="dz-remove" aria-label="Kaldır">' + icon('close', 16) + '</button></div></div></div>';
                }).join('') + '</section>';
            }
            if (hasPrev) {
                h += '<section class="cust-section"><h3 class="customization-title">' + (files.length ? '<span class="step-no">' + (step++) + '</span>' : icon('eye', 20)) + ' Önizleme</h3><div class="preview-box" id="live-preview" data-has-file="' + (files.length ? 1 : 0) + '">' + (main ? '<img class="preview-bg" src="' + esc(main) + '" alt="">' : '') + '<div class="preview-photo" hidden><img alt="Fotoğraf önizlemesi"></div><div class="preview-text" hidden></div><p class="preview-hint">' + (files.length ? 'Fotoğrafınızı yükledikten sonra ürününüz bu şekilde görünür.' : 'Seçimlerinizi yaptıkça önizleme güncellenir.') + '</p></div></section>';
            }
            if (others.length) {
                h += '<section class="cust-section"><h3 class="customization-title">' + (files.length ? '<span class="step-no">' + (step++) + '</span>' : icon('pencil', 20)) + ' ' + (files.length ? 'Özelleştirme Seçenekleri' : 'Kişiselleştirme Seçenekleri') + '</h3>' + others.map(function (x) { return optionHTML(x.o, x.i, p); }).join('') + '</section>';
            }
            h += '</div>';
        }
        h += '<div class="product-actions"><div class="row"><div class="qty-selector" data-qty><button class="qty-btn" type="button" data-step="-1" aria-label="Azalt">−</button><span class="qty-value" id="qty-value">1</span><button class="qty-btn" type="button" data-step="1" aria-label="Artır">+</button></div><button type="submit" class="btn btn-primary btn-add" data-add ' + (inStock ? '' : 'disabled') + '>' + icon('cart', 20) + ' Sepete Ekle</button></div><button type="submit" name="buy" value="1" class="btn btn-outline btn-full" ' + (inStock ? '' : 'disabled') + '>' + icon('bolt', 18) + ' Hemen Satın Al</button></div></form></div></div>';
        // benzer ürünler
        var rel = P.filter(function (x) { return x.active && x.id !== p.id && x.category === p.category; });
        P.filter(function (x) { return x.active && x.id !== p.id && x.category !== p.category; }).forEach(function (x) { if (rel.length < 4) { rel.push(x); } });
        rel = rel.slice(0, 4);
        if (rel.length) { h += '<div class="related-section"><div class="section-header"><h2 class="section-title left">Benzer Ürünler</h2><div class="carousel-nav"><button type="button" data-carousel="-1" aria-label="Önceki">' + icon('chev-l', 18) + '</button><button type="button" data-carousel="1" aria-label="Sonraki">' + icon('chev-r', 18) + '</button></div></div><div class="product-carousel" id="related-track">' + rel.map(card).join('') + '</div></div>'; }
        root.innerHTML = h;
        return true;
    }

    /* ---------- Sepet sayfası ---------- */
    var emptyHTML = null;
    function renderCart() {
        var page = $('.cart-page'); if (!page) { return; }
        if (emptyHTML === null) { emptyHTML = page.innerHTML; }
        var items = getCart();
        if (!items.length) { page.innerHTML = emptyHTML; return; }
        var total = items.reduce(function (s, i) { return s + i.price * i.quantity; }, 0);
        var html = '<h1 class="cart-title">Sepetim</h1><div class="cart-layout"><div class="cart-items">';
        items.forEach(function (i) {
            var opts = (i.customization || []).map(function (c) {
                var v = c.type === 'file' ? '<a href="' + esc(c.value) + '" target="_blank" rel="noopener" class="cart-photo"><img src="' + esc(c.value) + '" alt="Yüklenen fotoğraf"></a>' : (c.color ? '<span class="color-dot" style="background:' + esc(c.color) + '"></span> ' : '') + esc(c.value);
                return '<li><strong>' + esc(c.label) + ':</strong> ' + v + '</li>';
            }).join('');
            html += '<div class="cart-item"><a class="cart-thumb" href="' + purl(i.slug) + '">' + (i.image ? '<img src="' + esc(i.image) + '" alt="">' : '<span class="img-placeholder"></span>') + '</a><div class="cart-info"><h3><a href="' + purl(i.slug) + '">' + esc(i.name) + '</a></h3>' + (opts ? '<ul class="cart-options">' + opts + '</ul>' : '') +
                '<div class="cart-controls"><form class="inline-form" data-cart-update="' + esc(i.key) + '"><input type="number" value="' + i.quantity + '" min="0" max="99" aria-label="Adet"> <button type="submit" class="btn btn-sm btn-soft">Güncelle</button></form><button type="button" class="link-danger" data-cart-remove="' + esc(i.key) + '">Kaldır</button></div></div><div class="cart-line-price">' + money(i.price * i.quantity) + ' TL' + (i.quantity > 1 ? '<small>' + money(i.price) + ' TL × ' + i.quantity + '</small>' : '') + '</div></div>';
        });
        html += '</div><aside class="cart-summary"><h3>Sipariş Özeti</h3><div class="sum-row"><span>Ara Toplam</span><span>' + money(total) + ' TL</span></div><div class="sum-row free"><span>Kargo</span><span>Ücretsiz</span></div><div class="sum-row total"><span>Toplam</span><span>' + money(total) + ' TL</span></div><button type="button" class="btn btn-primary btn-full" id="wa-order">WhatsApp ile Sipariş Ver</button><p class="muted small">Önizleme sürümünde ödeme alınmaz; sipariş WhatsApp mesajı olarak hazırlanır.</p><a href="' + B + '/urunler/" class="btn btn-outline btn-full">Alışverişe Devam Et</a></aside></div>';
        page.innerHTML = html;
        $$('[data-cart-update]', page).forEach(function (f) {
            f.addEventListener('submit', function (e) {
                e.preventDefault(); var q = parseInt($('input', f).value, 10) || 0, c = getCart();
                c = q <= 0 ? c.filter(function (i) { return i.key !== f.dataset.cartUpdate; }) : c.map(function (i) { if (i.key === f.dataset.cartUpdate) { i.quantity = Math.min(99, q); } return i; });
                setCart(c); renderCart();
            });
        });
        $$('[data-cart-remove]', page).forEach(function (b) { b.addEventListener('click', function () { setCart(getCart().filter(function (i) { return i.key !== b.dataset.cartRemove; })); renderCart(); }); });
        $('#wa-order', page).addEventListener('click', function () {
            var lines = getCart().map(function (i) { return i.name + ' x' + i.quantity + ' - ' + money(i.price * i.quantity) + ' TL\n' + (i.customization || []).map(function (c) { return c.label + ': ' + (c.type === 'file' ? '(fotoğraf yüklendi)' : c.value); }).join(', '); }).join('\n\n');
            window.open('https://wa.me/' + S.settings.whatsapp + '?text=' + encodeURIComponent('Merhaba, sipariş vermek istiyorum:\n\n' + lines + '\n\nToplam: ' + money(total) + ' TL'), '_blank');
        });
    }

    /* ---------- Başlat ---------- */
    function loadScript(src) { return new Promise(function (ok) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ok; document.body.appendChild(s); }); }
    function reveal() { document.documentElement.classList.remove('st-wait'); }

    loadState().catch(function () { return null; }).then(function (saved) {
        S = merge(D, saved); P = S.products; P.forEach(function (p) { p.options = p.options || []; p.images = p.images || []; p.features = p.features || []; p.highlights = p.highlights || []; p.tabFeatures = p.tabFeatures || []; p.tabShipping = p.tabShipping || []; p.tabReturn = p.tabReturn || []; bySlug[p.id] = p; });
        try {
            chrome();
            if ($('#product-root')) { productPage(); }
            else if ($('.listing-layout')) { listing(); }
            else if ($('.hero')) { home(); }
            else if ($('.cart-page')) { renderCart(); }
        } catch (e) { if (window.console) { console.error(e); } }
        return loadScript(B + '/assets/js/main.js');
    }).then(function () {
        var pf = $('#product-form');
        if (pf) {
            pf.addEventListener('submit', function (e) {
                if (e.defaultPrevented) { return; }
                e.preventDefault();
                addToCart(new FormData(pf)).then(function (r) {
                    if (r.ok) { location.href = B + '/sepet/'; return; }
                    var box = $('#form-errors'); if (box) { box.innerHTML = '<ul>' + r.errors.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>'; box.hidden = false; }
                });
            });
        }
        reveal();
    }).catch(reveal);
})();
