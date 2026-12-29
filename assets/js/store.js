/* SteelArt önizleme — statik mağaza motoru
 * Sayfa iskeletleri statiktir; içerik (ürünler, seçenekler, menü, bannerlar) admin panelinin
 * tarayıcıda sakladığı veriden (IndexedDB) çizilir. Veri yoksa varsayılanlar kullanılır. */
(function () {
    'use strict';
    var D = window.STORE, B = D.base, CART_KEY = 'steelart-static-cart';
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var RSRC = { trendyol: 'Trendyol Yorumu', manual: 'Müşteri Yorumu' };
    function fmtDate(d) { if (!d) { return ''; } var x = new Date(d); return isNaN(x) ? '' : x.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }); }
    function reviewCard(r, home) {
        var n = Math.max(0, Math.min(5, Math.round(r.stars || 0)));
        return '<div class="review-card' + (home ? '' : ' rv-item') + '"><div class="review-stars">' + '★★★★★'.slice(0, n) + '<span class="rv-off">' + '★★★★★'.slice(0, 5 - n) + '</span></div><p class="review-text">' + (home ? '"' + esc(r.text) + '"' : nl2br(r.text)) + '</p><div class="review-author"><div class="rv-av">' + esc((r.name || '?').charAt(0)) + '</div><span>' + esc(r.name) + (r.date ? '<small>' + esc(fmtDate(r.date)) + '</small>' : '') + '</span><em class="rv-src ' + esc(r.source || '') + '">' + esc(RSRC[r.source] || 'Müşteri Yorumu') + '</em></div></div>';
    }
    function reviewsTab(p) {
        var rs = S.reviews.filter(function (r) { return r.pid === p.id; }).sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
        if (!rs.length) { return ''; }
        var dist = [5, 4, 3, 2, 1].map(function (n) { var c = rs.filter(function (r) { return Math.round(r.stars) === n; }).length; return '<div class="rv-bar"><span>' + n + ' ★</span><i><b style="width:' + Math.round(c / rs.length * 100) + '%"></b></i><span>' + c + '</span></div>'; }).join('');
        var h = '<div class="tab-content" id="tab-reviews"><div class="rv-sum"><div class="rv-big"><b>' + p.rating.toFixed(1).replace('.', ',') + '</b>' + stars(p.rating) + '<span>' + rs.length + ' değerlendirme</span></div><div class="rv-dist">' + dist + '</div></div><div class="rv-list">' + rs.slice(0, 30).map(function (r) { return reviewCard(r, false); }).join('') + '</div>';
        if (rs.length > 30) { h += '<p class="ct-help">En yeni 30 yorum gösteriliyor.</p>'; }
        if (p.ty && p.ty.url) { h += '<p class="ct-help">Yorumlar Trendyol müşterilerimizden alınmıştır. <a href="' + esc(p.ty.url) + '" target="_blank" rel="noopener nofollow">Trendyol\'da görüntüle ↗</a></p>'; }
        return h + '</div>';
    }
    var money = function (n) { return Number(n || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var nl2br = function (s) { return esc(s).replace(/\n/g, '<br>'); };
    var url = function (u) { u = u || '#'; return /^(\/(?!\/))/.test(u) ? B + u : u; };
    var icon = function (n, s) {
        return '<svg class="icon" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (D.icons[n] || D.icons.gem) + '</svg>';
    };
    var img = function (s) { return !s ? '' : (/^(data:|https?:)/.test(s) ? s : (s.indexOf(B + '/') === 0 ? s : B + s)); };
    var S = null, P = [], bySlug = {}, pageProduct = null;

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
        if (!over) { o.occasions = [{ id: 'sevgili', name: 'Sevgiliye', slug: 'sevgiliye', emoji: '💕' }, { id: 'anne', name: 'Anneye', slug: 'anneye', emoji: '🌷' }, { id: 'baba', name: 'Babaya', slug: 'babaya', emoji: '👔' }, { id: 'dogumgunu', name: 'Doğum günü', slug: 'dogum-gunu', emoji: '🎂' }, { id: 'yildonumu', name: 'Yıldönümü', slug: 'yildonumu', emoji: '💍' }, { id: 'arkadas', name: 'Arkadaşa', slug: 'arkadasa', emoji: '🎁' }]; return o; }
        ['products', 'cats', 'topbar', 'menu', 'footerQuick', 'footerService', 'pages', 'reviews'].forEach(function (k) { if (over[k]) { o[k] = over[k]; } });
        ['settings', 'cms', 'texts', 'imgs'].forEach(function (k) { o[k] = o[k] || {}; for (var x in (over[k] || {})) { o[k][x] = over[k][x]; } });
        if (over.discounts) { o.discounts = over.discounts; } if (over.blocks) { o.blocks = over.blocks; }
        ['layout', 'style', 'themes', 'previewTypes', 'optSets', 'contentSets', 'occasions'].forEach(function (k) { if (over[k]) { o[k] = over[k]; } }); if (!o.occasions) { o.occasions = [{ id: 'sevgili', name: 'Sevgiliye', slug: 'sevgiliye', emoji: '💕' }, { id: 'anne', name: 'Anneye', slug: 'anneye', emoji: '🌷' }, { id: 'baba', name: 'Babaya', slug: 'babaya', emoji: '👔' }, { id: 'dogumgunu', name: 'Doğum günü', slug: 'dogum-gunu', emoji: '🎂' }, { id: 'yildonumu', name: 'Yıldönümü', slug: 'yildonumu', emoji: '💍' }, { id: 'arkadas', name: 'Arkadaşa', slug: 'arkadasa', emoji: '🎁' }]; } if (over.live) { o.live = over.live; }
        var today = new Date().toISOString().slice(0, 10);
        ((o.discounts && o.discounts.campaigns) || []).forEach(function (c) {
            if (!c.active || (c.from && today < c.from) || (c.to && today > c.to)) { return; }
            (o.products || []).forEach(function (p) {
                var okP = c.scope === 'prods' ? (c.prods || []).indexOf(p.id) > -1 : c.scope === 'cats' ? (c.cats || []).indexOf(p.category) > -1 : true;
                if (!okP) { return; } var b0 = p.cp0 || p.price, v = Number(c.value) || 0, np = c.type === 'fixed' ? b0 - v : b0 * (1 - v / 100);
                np = Math.max(1, Math.round(np)); if (np < p.price) { p.cp0 = b0; p.compare = Math.max(p.compare || 0, b0); p.price = np; p.campaign = c.badge || c.name || ''; }
            });
        });
        (o.products || []).forEach(function (p) { // kategori şablonu (ürünün kendi şablonu yoksa)
            var ct = (o.cats || []).filter(function (c) { return c.slug === p.category; })[0], seen = 0;
            while (ct && seen++ < 4) {
                if ((ct.optSets || []).length && !p.noCatTpl) { p.optSets = (ct.optSets.filter(function (id) { return (p.optSets || []).indexOf(id) < 0; })).concat(p.optSets || []); }
                if (ct.contentSet && !p.contentSet) { p.contentSet = ct.contentSet; }
                if ((ct.optSets || []).length || ct.contentSet) { break; }
                ct = ct.parent ? (o.cats || []).filter(function (c) { return c.slug === ct.parent; })[0] : null;
            }
        });
        (o.products || []).forEach(function (p) { // ortak şablonları ürüne uygula
            if (p.optSets && p.optSets.length) { var pre = []; p.optSets.forEach(function (id) { var st = (o.optSets || []).filter(function (x) { return x.id === id; })[0]; if (st) { st.options.forEach(function (op) { pre.push(JSON.parse(JSON.stringify(op))); }); } }); p.options = pre.concat(p.options || []); }
            if (p.contentSet) { var cs = (o.contentSets || []).filter(function (x) { return x.id === p.contentSet; })[0]; if (cs) { ['features', 'highlights', 'tabFeatures', 'tabShipping', 'tabReturn', 'stockNote'].forEach(function (k) { if (cs.content[k] !== undefined) { p[k] = cs.content[k]; } }); } }
        });
        return o;
    }
    function catName(slug) { var c = S.cats.filter(function (x) { return x.slug === slug; })[0]; return c ? c.name : ''; }
    function isOut(v) { return !!v.out || (v.stock !== undefined && v.stock !== null && v.stock !== '' && +v.stock <= 0); }
    function prodColors(p) {
        var out = [];
        (p.options || []).forEach(function (o) { if (o.type === 'color') { o.values.forEach(function (v) { out.push({ name: v.label, hex: v.hex || '#ddd', img: v.image ? img(v.image) : '' }); }); } });
        return out;
    }
    function shipNote(p) {
        var custom = p.stockNote && p.stockNote !== 'Aynı gün kargoya verilir.', si = !custom && window.SAPV && SAPV.ship(S.settings.ship, p.prepDays);
        if (!si) { return '<span class="stock-note">' + esc(p.stockNote || 'Aynı gün kargoya verilir.') + '</span>'; }
        return '<span class="stock-note ship-note' + (si.diff === 0 ? ' today' : '') + '" data-prep="' + (p.prepDays === undefined || p.prepDays === null ? '' : p.prepDays) + '"><b>' + esc(si.main) + '</b>' + (si.sub ? ' <small>' + esc(si.sub) + '</small>' : '') + '</span>';
    }
    setInterval(function () { $$('.ship-note').forEach(function (el) { var si = SAPV.ship(S.settings.ship, el.dataset.prep); if (si) { el.className = 'stock-note ship-note' + (si.diff === 0 ? ' today' : ''); el.innerHTML = '<b>' + esc(si.main) + '</b>' + (si.sub ? ' <small>' + esc(si.sub) + '</small>' : ''); } }); }, 30000);
    function act0() { return P.filter(function (p) { return p.active; }); }
    function lowN(p) { var n = S.settings.lowStock === undefined || S.settings.lowStock === '' ? 5 : +S.settings.lowStock; return n > 0 && p.stock > 0 && p.stock <= n; }
    function needsOptions(p) { return (p.options || []).some(function (o) { return o.required; }); }

    /* ---------- Sepet ---------- */
    function getCart() { try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch (e) { return []; } }
    function setCart(c) { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); localStorage.setItem('steelart-cart-ts', String(Date.now())); } catch (e) { return false; } paintCount(); return true; }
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
                if (g.hidden) { return; }
                var type = g.dataset.type, label = g.dataset.label || '', req = !!$('[required],[data-required]', g);
                if (type === 'giftpack') {
                    var gp = $('input', g); if (gp && gp.checked) { mod += parseFloat(g.dataset.fee) || 0; custom.push({ label: label, type: 'text', value: 'Evet' }); }
                } else if (type === 'file') {
                    var f = $('input[type=file]', g), file = f && f.files && f.files[0];
                    if (file) { mod += parseFloat(g.dataset.fee) || 0; jobs.push(shrink(file).then(function (u) { custom.push({ label: label, type: 'file', value: u }); })); }
                    else if (req) { errors.push('"' + label + '" için fotoğraf yüklemelisiniz.'); }
                } else if (type === 'color' || type === 'select') {
                    var r = $('input[type=radio]:checked', g);
                    if (r) {
                        mod += parseFloat(r.dataset.price) || 0;
                        custom.push({ label: label, type: type, value: r.dataset.text, color: r.dataset.hex || '' });
                    } else if (req) { errors.push('"' + label + '" seçmelisiniz.'); }
                } else {
                    var inp = $('input', g), v = inp ? inp.value.trim() : '';
                    if (v) { mod += parseFloat(g.dataset.fee) || 0; custom.push({ label: label, type: type, value: v }); } else if (req) { errors.push('"' + label + '" alanını doldurmalısınız.'); }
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
        h += '<div class="product-card-body"><h3 class="product-card-title"><a href="' + pUrl(p) + '">' + esc(p.shortName || p.name) + '</a></h3>';
        h += '<div class="product-card-price">' + money(p.price) + ' <small>TL</small>' + (p.compare > p.price ? ' <s class="card-old">' + money(p.compare) + '</s>' : '') + '</div>' + (lowN(p) ? '<span class="low-tag">Son ' + p.stock + ' adet</span>' : '') + (p.campaign ? '<span class="camp-tag">' + esc(p.campaign) + '</span>' : '');
        if (p.rc) { h += '<div class="product-card-rating">' + stars(p.rating) + '<span>(' + p.rc + ')</span></div>'; }
        h += '<div class="product-card-footer"><div class="color-info">';
        if (colors.length) {
            h += '<div class="color-dots">' + colors.slice(0, 6).map(function (c) { return '<span class="color-dot' + (c.img ? ' has-img' : '') + '" style="background:' + esc(c.hex) + '" title="' + esc(c.name) + '"' + (c.img ? ' data-img="' + esc(c.img) + '"' : '') + '></span>'; }).join('') + (colors.length > 6 ? '<span class="color-more">+' + (colors.length - 6) + '</span>' : '') + '</div>';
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
        if (cs.logoImage) { $$('.logo-icon').forEach(function (e) { e.innerHTML = '<img src="' + esc(img(cs.logoImage)) + '" alt="" style="height:40px;width:auto;max-width:120px;object-fit:contain;display:block">'; }); }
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
        // mobil menü
        var ha = $('.header-actions');
        if (ha && nav && !$('.nav-toggle')) {
            var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'nav-toggle'; bt.setAttribute('aria-label', 'Menü'); bt.setAttribute('aria-expanded', 'false');
            bt.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
            bt.addEventListener('click', function () { var o = nav.classList.toggle('open'); bt.setAttribute('aria-expanded', o); document.body.classList.toggle('nav-open', o); });
            ha.appendChild(bt);
        }
        var side = $('.sidebar');
        if (side && !$('.filter-toggle')) {
            var fb = document.createElement('button'); fb.type = 'button'; fb.className = 'filter-toggle';
            fb.innerHTML = icon('filter', 18) + ' Filtrele &amp; Kategoriler';
            fb.addEventListener('click', function () { var o = side.classList.toggle('open'); fb.classList.toggle('on', o); });
            side.parentNode.insertBefore(fb, side);
        }
        paintCount();
    }

    /* ---------- Ana sayfa ---------- */
    function home() {
        var c = S.cms, set = function (sel, v) { var e = $(sel); if (e) { e.textContent = v; } };
        set('.hero-badge', c.heroBadge);
        var t = $('.hero-title'); if (t) { t.innerHTML = nl2br(c.heroTitle); }
        set('.hero-desc', c.heroDesc);
        var b = $('.hero .btn'); if (b) { b.textContent = c.heroBtn; b.href = url(c.heroLink); }
        var hr0 = $('.hero-image'); if (hr0) { hr0.setAttribute('data-st-img', 'cms.heroImage'); }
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
                return '<a href="' + B + '/urunler/?kategori=' + esc(x.slug) + '" class="category-card" data-st-img="cat:' + esc(x.slug) + '">' + (x.image ? '<img src="' + esc(img(x.image)) + '" alt="">' : '<div class="category-card-ph">' + icon(({ kolyeler: 'necklace', bileklikler: 'bracelet', tesbihler: 'beads', 'kisiye-ozel': 'image', 'hediye-setleri': 'gift' })[x.slug] || 'tag', 40) + '</div>') + '<div class="category-card-body"><span class="category-card-title">' + esc(x.name) + '</span><span class="category-card-arrow">→</span></div></a>';
            }).join('');
        }
        var st = $$('.section-title')[0]; if (st) { st.textContent = c.bestTitle; }
        var pg = $$('.product-grid')[0];
        if (pg) {
            var list = P.filter(function (p) { return p.active && p.featured; }).slice(0, 4);
            if (list.length < 4) { P.filter(function (p) { return p.active && !p.featured; }).slice(0, 4 - list.length).forEach(function (p) { list.push(p); }); }
            pg.innerHTML = list.map(card).join('');
        }
        var secs = $$('main > section'), rv = secs[5];
        if (rv) {
            var rt = $('.section-title', rv); if (rt) { rt.textContent = c.reviewsTitle; }
            var hr = (S.reviews || []).filter(function (r) { return r.home !== false && r.stars >= 4 && r.text && r.text.length > 20; }).sort(function (x, y) { return (y.stars - x.stars) || (y.text.length - x.text.length); }).slice(0, 3);
            var rg = $('.reviews-grid', rv); if (rg) { rg.innerHTML = hr.map(function (r) { return reviewCard(r, true); }).join(''); }
            if (!hr.length) { rv.style.display = 'none'; }
            var rl = $('.section-link', rv); if (rl) { rl.style.display = 'none'; }
        }
        ['hero', 'cats', 'trust', 'best', 'banners', 'reviews'].forEach(function (k, i) { if (c.hide && c.hide[k] && secs[i]) { secs[i].style.display = 'none'; } });
        ['hero', 'cats', 'trust', 'best', 'banners', 'reviews'].forEach(function (k, i) { if (secs[i]) { secs[i].setAttribute('data-sec', k); } });
        [1, 2].forEach(function (n) {
            var el = $('.banner-card.' + (n === 1 ? 'dark' : 'gold')); if (!el) { return; }
            $('h3', el).textContent = c['banner' + n + 'Title']; $('p', el).textContent = c['banner' + n + 'Text'];
            el.setAttribute('data-st-img', 'cms.banner' + n + 'Image'); var a = $('a', el); a.textContent = c['banner' + n + 'Btn']; a.href = url(c['banner' + n + 'Link']);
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
        var catObj = S.cats.filter(function (x) { return x.slug === cat; })[0], occ = q.get('hediye') || '', occObj = (S.occasions || []).filter(function (x) { return x.slug === occ; })[0];
        var heading = catObj ? catObj.name : occObj ? occObj.name + ' Hediyeler' : S.cms.listTitle;
        // başlık
        var h1 = $('.page-header h1'); if (h1) { h1.textContent = heading; }
        var pd = $('.page-header p'); if (pd) { pd.textContent = S.cms.listDesc; }
        var ph = $('.page-header'); if (ph) { ph.setAttribute('data-st-img', 'cms.listImage'); }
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
            if (occObj && (p.occasions || []).indexOf(occObj.id) < 0) { return false; }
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
    function feeTag(o) { return +o.fee ? ' <span class="opt-fee">+' + (+o.fee) + ' ₺</span>' : ''; }
    function optionHTML(o, i, p) {
        var id = 'o' + i, req = o.required, label = esc(o.name) + (req ? ' <span class="required">*</span>' : '') + feeTag(o);
        var role = roleOf(o), h = '<div class="option-group" data-option="' + id + '" data-type="' + o.type + '" data-label="' + esc(o.name) + '" data-role="' + role + '"' + (o.side ? ' data-side="' + o.side + '"' : '') + (o.slot ? ' data-slot="' + esc(o.slot) + '"' : '') + (+o.fee ? ' data-fee="' + (+o.fee) + '"' : '') + (o.showWhen ? ' data-show="' + o.showWhen + '" hidden' : '') + '>';
        if (o.type === 'text') {
            h += '<label class="option-label" for="opt-' + id + '">' + label + '</label><div class="input-counter"><input type="text" id="opt-' + id + '" name="opt[' + id + ']" class="form-control js-text"' + (o.maxLength ? ' maxlength="' + o.maxLength + '"' : '') + ' placeholder="' + esc(o.placeholder) + '"' + (req ? ' required' : '') + ' autocomplete="off">' + (o.maxLength ? '<span class="counter"><span class="js-count">0</span> / ' + o.maxLength + '</span>' : '') + '</div>';
            if (o.help) { h += '<p class="help-text">' + icon('check', 14) + ' ' + esc(o.help) + '</p>'; }
        } else if (o.type === 'date' || o.type === 'number') {
            h += '<label class="option-label" for="opt-' + id + '">' + label + '</label><input type="' + o.type + '" id="opt-' + id + '" name="opt[' + id + ']" class="form-control" placeholder="' + esc(o.placeholder) + '"' + (req ? ' required' : '') + '>';
            if (o.help) { h += '<p class="help-text">' + esc(o.help) + '</p>'; }
        } else if (o.type === 'color') {
            var fo = 0; o.values.some(function (x, k) { if (!isOut(x)) { fo = k; return true; } return false; });
            h += '<span class="option-label">' + label + '</span><div class="swatches' + '" role="radiogroup">' + o.values.map(function (v, j) {
                return '<label class="swatch"><input type="radio" name="opt[' + id + ']" value="' + j + '" data-price="' + (v.price || 0) + '" data-text="' + esc(v.label + (v.sub ? ' (' + v.sub + ')' : '')) + '" data-hex="' + esc(v.hex || '#ddd') + '"' + (v.image ? ' data-img="' + esc(img(v.image)) + '"' : '') + (req ? ' required' : '') + (isOut(v) ? ' disabled' : '') + (req && j === fo ? ' checked' : '') + '><span class="swatch-dot" style="--c:' + esc(v.hex || '#ddd') + '">' + icon('check', 14) + '</span><span class="swatch-name">' + esc(v.label) + (isOut(v) ? ' · Tükendi' : '') + '</span>' + (v.sub ? '<span class="swatch-sub">(' + esc(v.sub) + ')</span>' : '') + (v.price ? '<span class="swatch-price">' + (v.price > 0 ? '+' : '−') + money(Math.abs(v.price)) + ' TL</span>' : '') + '</label>';
            }).join('') + '</div>';
        } else if (o.type === 'select') {
            var firstOk = 0; o.values.some(function (x, k) { if (!isOut(x)) { firstOk = k; return true; } return false; });
            h += '<span class="option-label">' + label + '</span><div class="option-buttons" role="radiogroup">' + o.values.map(function (v, j) {
                var fid = role === 'font' ? (v.font || fontFor(v.label)) : '', ff = fid && FONT[fid] ? FONT[fid] : null;
                return '<label class="option-btn' + (ff ? ' font-btn' : '') + '"><input type="radio" name="opt[' + id + ']" value="' + j + '" data-price="' + (v.price || 0) + '" data-text="' + esc(v.label + (v.sub ? ' (' + v.sub + ')' : '')) + '"' + (ff ? ' data-font="' + fid + '"' : '') + (v.image ? ' data-img="' + esc(img(v.image)) + '"' : '') + (req ? ' required' : '') + (isOut(v) ? ' disabled' : '') + (req && j === firstOk ? ' checked' : '') + '><span>' + (ff ? '<em class="fb-sample" data-fontbtn="' + esc(v.label) + '" style="font-family:' + esc(ff.css) + (ff.upper ? ';text-transform:uppercase;letter-spacing:.1em' : '') + '">' + esc(v.label) + '</em><small class="fb-name">' + esc(v.label) + '</small>' : esc(v.label)) + (v.sub ? ' <small>(' + esc(v.sub) + ')</small>' : '') + (isOut(v) ? ' <small class="opt-price">Tükendi</small>' : '') + (v.price ? '<small class="opt-price">' + (v.price > 0 ? '+' : '−') + money(Math.abs(v.price)) + ' TL</small>' : '') + '</span></label>';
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
        var seo = p.seo || {}; document.title = (seo.title || (p.name + ' | SteelArt Kuyumculuk'));
        [['description', seo.desc || ''], ['og:title', seo.title || p.name], ['og:description', seo.desc || ''], ['og:image', seo.image ? img(seo.image) : (p.images[0] ? img(p.images[0]) : '')]].forEach(function (m) {
            if (!m[1]) { return; } var isOg = m[0].indexOf('og:') === 0, el = document.querySelector('meta[' + (isOg ? 'property' : 'name') + '="' + m[0] + '"]');
            if (!el) { el = document.createElement('meta'); el.setAttribute(isOg ? 'property' : 'name', m[0]); document.head.appendChild(el); } el.setAttribute('content', m[1]);
        });
        if (!$('#sa-fonts')) { var lk = document.createElement('link'); lk.id = 'sa-fonts'; lk.rel = 'stylesheet'; lk.href = 'https://fonts.googleapis.com/css2?family=Allura&family=Caveat:wght@600&family=Cinzel:wght@600&family=Dancing+Script:wght@600&family=Great+Vibes&family=Montserrat:wght@500&family=Playfair+Display:wght@600&display=swap'; document.head.appendChild(lk); }
        var inStock = p.stock > 0, files = [], others = [], text = null;
        (p.options || []).forEach(function (o, i) { var x = { o: o, i: i }; if (o.type === 'file') { files.push(x); } else { others.push(x); if (o.type === 'text' && !text) { text = x; } } });
        var pv = previewCfg(p); pageProduct = p; var ims = p.images.map(img), main = ims[0];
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
        h += '<div class="product-tabs"><div class="tab-nav"><button type="button" class="tab-btn active" data-tab="desc">Ürün Açıklaması</button>' + (p.tabFeatures.length ? '<button type="button" class="tab-btn" data-tab="features">Özellikler</button>' : '') + (p.rc ? '<button type="button" class="tab-btn" data-tab="reviews">Yorumlar (' + p.rc + ')</button>' : '') + '<button type="button" class="tab-btn" data-tab="shipping">Kargo &amp; Teslimat</button><button type="button" class="tab-btn" data-tab="return">İade &amp; Değişim</button></div>';
        h += '<div class="tab-content active" id="tab-desc">' + (p.features.length ? '<ul class="feature-list">' + p.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '') + ((!p.features.length || p.description.trim()) ? '<p class="long-desc">' + nl2br(p.description || p.short) + '</p>' : '') + '</div>';
        if (p.tabFeatures.length) { h += '<div class="tab-content" id="tab-features"><ul class="feature-list">' + p.tabFeatures.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul></div>'; }
        h += reviewsTab(p);
        h += '<div class="tab-content" id="tab-shipping">' + ship.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div><div class="tab-content" id="tab-return">' + ret.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div></div></div>';
        // sağ
        h += '<div class="product-info"><div class="product-badge-row">' + (p.badge ? '<span class="badge-custom">' + icon('gem', 14) + ' ' + esc(p.badge) + '</span>' : '<span></span>') + '</div>';
        h += '<div class="title-row"><h1 class="product-title">' + esc(p.name) + '</h1><div class="stock-status ' + (inStock ? '' : 'out') + '"><span class="stock-main"><span class="dot"></span> ' + (inStock ? 'Stokta Var' : 'Tükendi') + '</span>' + (inStock ? (lowN(p) ? '<span class="low-stock">Son ' + p.stock + ' adet!</span>' : shipNote(p)) : '') + '</div></div>';
        if (p.rc > 0) { h += '<div class="product-rating">' + stars(p.rating) + '<span>(' + p.rc + ' Değerlendirme)</span></div>'; }
        if (p.short) { h += '<p class="product-desc">' + esc(p.short) + '</p>'; }
        h += '<div class="product-price" data-base="' + p.price + '"><span id="price-value">' + money(p.price) + '</span> <span class="cur">TL</span>' + (p.compare > p.price ? '<s class="compare-price">' + money(p.compare) + ' TL</s>' : '') + '</div>';
        h += '<form id="product-form" method="post" action="' + B + '/sepet/ekle/"><input type="hidden" name="product_id" value="' + esc(p.id) + '"><input type="hidden" name="quantity" id="qty-input" value="1"><div class="form-errors" id="form-errors" role="alert" hidden></div>';
        if (p.options.length || pv.kind !== 'none') {
            var step = 1;
            h += '<div class="customization-box" id="customization">';
            if (pv.kind !== 'none') { h += '<section class="cust-section preview-sec"><div class="pv-box" id="product-preview"><div class="pv-head"><span>' + icon('eye', 18) + ' Canlı Önizleme</span><small>Seçimleriniz anında yansır</small></div><div class="pv-stage"></div><p class="pv-hint" hidden></p><div class="pv-cap"></div></div></section>'; }
            if (files.length) {
                h += '<section class="cust-section"><h3 class="customization-title"><span class="step-no">' + (step++) + '</span> ' + (files.length > 1 ? 'Fotoğraflar' : 'Fotoğraf Yükle') + '</h3>' + files.map(function (x) {
                    var o = x.o, id = 'o' + x.i;
                    return '<div class="option-group" data-option="' + id + '" data-type="file" data-label="' + esc(o.name) + '"' + (o.side ? ' data-side="' + o.side + '"' : '') + (o.slot ? ' data-slot="' + esc(o.slot) + '"' : '') + (+o.fee ? ' data-fee="' + (+o.fee) + '"' : '') + (o.showWhen ? ' data-show="' + o.showWhen + '" hidden' : '') + '>' + (files.length > 1 ? '<span class="option-label">' + esc(o.name) + (o.required ? ' <span class="required">*</span>' : '') + feeTag(o) + '</span>' : '') +
                        '<div class="dropzone" data-dropzone><input type="file" id="opt-' + id + '" name="opt[' + id + ']" accept="image/jpeg,image/png,image/webp" ' + (o.required ? 'data-required="1" data-label="' + esc(o.name) + '"' : '') + ' hidden><div class="dropzone-empty">' + icon('image', 40) + '<div class="dropzone-text"><strong>' + esc(o.placeholder || 'Fotoğrafınızı seçin') + '</strong><small>JPG, PNG, WEBP • Maks. 10 MB' + (o.help ? ' • ' + esc(o.help) : '') + '</small><button type="button" class="btn btn-primary btn-sm" data-pick>' + icon('upload', 16) + ' Fotoğraf Seç</button></div></div><div class="dropzone-filled" hidden><img alt="Seçilen fotoğraf" class="dz-thumb"><div class="dz-meta"><strong class="dz-name"></strong><small class="dz-size"></small></div><button type="button" class="dz-remove" aria-label="Kaldır">' + icon('close', 16) + '</button></div></div></div>';
                }).join('') + '</section>';
            }
            if (others.length) {
                h += '<section class="cust-section"><h3 class="customization-title">' + (files.length ? '<span class="step-no">' + (step++) + '</span>' : icon('pencil', 20)) + ' ' + (files.length ? 'Özelleştirme Seçenekleri' : 'Kişiselleştirme Seçenekleri') + '</h3>' + others.map(function (x) { return optionHTML(x.o, x.i, p); }).join('') + '</section>';
            }
            h += '</div>';
        }
        if (p.gift && p.gift.on) {
            var gf = +p.gift.fee || 0, gm = +S.settings.giftNoteMax || 200;
            h += '<div class="gift-box"><div class="option-group" data-type="giftpack" data-label="Hediye paketi" data-fee="' + gf + '"><label class="gift-chk"><input type="checkbox" id="gift-pack"> <span class="gift-ic">' + icon('gift', 20) + '</span><span><b>Hediye paketi olsun</b><small>Özel kutu ve ambalajla gönderilir</small></span><em>' + (gf ? '+' + gf + ' ₺' : 'Ücretsiz') + '</em></label></div>' +
                (p.gift.note !== false ? '<div class="option-group gift-note" data-type="text" data-label="Hediye notu" hidden><label class="gift-nl">Hediye notunuz <small>(isteğe bağlı)</small><input type="text" maxlength="' + gm + '" placeholder="Örn. Doğum günün kutlu olsun!"></label></div>' : '') + '</div>';
        }
        h += '<div class="product-actions"><div class="row"><div class="qty-selector" data-qty><button class="qty-btn" type="button" data-step="-1" aria-label="Azalt">−</button><span class="qty-value" id="qty-value">1</span><button class="qty-btn" type="button" data-step="1" aria-label="Artır">+</button></div><button type="submit" class="btn btn-primary btn-add" data-add ' + (inStock ? '' : 'disabled') + '>' + icon('cart', 20) + ' Sepete Ekle</button></div><button type="submit" name="buy" value="1" class="btn btn-outline btn-full" ' + (inStock ? '' : 'disabled') + '>' + icon('bolt', 18) + ' Hemen Satın Al</button></div></form></div></div>';
        var cross = (p.related || []).map(function (id) { return P.filter(function (x) { return x.id === id && x.active; })[0]; }).filter(Boolean).slice(0, 4);
        if (cross.length) { h += '<div class="related-section cross-section"><div class="section-header"><h2 class="section-title left">Bununla iyi gider</h2></div><div class="product-grid cross-grid">' + cross.map(card).join('') + '</div></div>'; }
        // benzer ürünler
        var rel = P.filter(function (x) { return x.active && x.id !== p.id && x.category === p.category; });
        P.filter(function (x) { return x.active && x.id !== p.id && x.category !== p.category; }).forEach(function (x) { if (rel.length < 4) { rel.push(x); } });
        rel = rel.slice(0, 4);
        if (rel.length) { h += '<div class="related-section"><div class="section-header"><h2 class="section-title left">Benzer Ürünler</h2><div class="carousel-nav"><button type="button" data-carousel="-1" aria-label="Önceki">' + icon('chev-l', 18) + '</button><button type="button" data-carousel="1" aria-label="Sonraki">' + icon('chev-r', 18) + '</button></div></div><div class="product-carousel" id="related-track">' + rel.map(card).join('') + '</div></div>'; }
        root.innerHTML = h;
        return true;
    }

    /* ---------- Sepet sayfası ---------- */
    /* ---------- Sepet, sipariş formu, WhatsApp mesajı ---------- */
    var CUST_KEY = 'steelart-customer';
    function note(msg, err) {
        var el = $('#st-note'); if (!el) { el = document.createElement('div'); el.id = 'st-note'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
        el.className = (err ? 'err ' : '') + 'show'; el.textContent = msg; clearTimeout(note.t); note.t = setTimeout(function () { el.className = err ? 'err' : ''; }, 3200);
    }
    function keyOf(id, custom) {
        var sig = id + '|' + custom.map(function (c) { return c.label + '=' + (c.type === 'file' ? c.value.length : c.value); }).join('|');
        return 's' + sig.split('').reduce(function (h, ch) { return (h * 31 + ch.charCodeAt(0)) | 0; }, 7);
    }
    function remembers() { try { return localStorage.getItem('steelart-remember') === '1'; } catch (e) { return false; } }
    function getCust() { if (!remembers()) { return {}; } try { return JSON.parse(localStorage.getItem(CUST_KEY) || '{}'); } catch (e) { return {}; } }
    function shipOf(total) {
        var st = S.settings, fee = Number(st.shipFee) || 0, free = Number(st.freeOver) || 0;
        if (fee <= 0 || (free > 0 && total >= free)) { return 0; }
        return fee;
    }
    function lineVal(c) { return c.type === 'file' ? 'Fotoğraf yüklendi' : c.value; }

    var COUPON_KEY = 'steelart-coupon';
    function getCouponCode() { try { return localStorage.getItem(COUPON_KEY) || ''; } catch (e) { return ''; } }
    function setCouponCode(c) { try { if (c) { localStorage.setItem(COUPON_KEY, c); } else { localStorage.removeItem(COUPON_KEY); } } catch (e) { } }
    function inRange(d) { var t = new Date().toISOString().slice(0, 10); return (!d.from || t >= d.from) && (!d.to || t <= d.to); }
    function elig(items, d) {
        var base = 0; items.forEach(function (i) { var p = bySlug[i.slug], okC = !d.cats || !d.cats.length || (p && d.cats.indexOf(p.category) > -1), okP = !d.prods || !d.prods.length || (p && d.prods.indexOf(p.id) > -1); if (okC && okP) { base += i.price * i.quantity; } }); return base;
    }
    function units(items, d) { var u = []; items.forEach(function (i) { var p = bySlug[i.slug]; if ((!d.cats || !d.cats.length || (p && d.cats.indexOf(p.category) > -1)) && (!d.prods || !d.prods.length || (p && d.prods.indexOf(p.id) > -1))) { for (var k = 0; k < i.quantity; k++) { u.push(i.price); } } }); return u.sort(function (a, b) { return b - a; }); }
    function ruleAmount(d, items) {
        var u = units(items, d), a = 0, X, Y, N, k;
        if (d.type === 'buyxpayy') { X = Math.max(2, +d.buy || 3); Y = Math.max(1, Math.min(X - 1, +d.pay || 2)); for (k = 0; k + X <= u.length; k += X) { for (var j = k + Y; j < k + X; j++) { a += u[j]; } } return Math.round(a * 100) / 100; }
        if (d.type === 'nth') { N = Math.max(2, +d.n || 2); for (k = N - 1; k < u.length; k += N) { a += u[k] * (Number(d.value) || 0) / 100; } return Math.round(a * 100) / 100; }
        return amountOf(d, elig(items, d));
    }
    function amountOf(d, base) { var a = d.type === 'percent' ? base * (Number(d.value) || 0) / 100 : Math.min(Number(d.value) || 0, base); return Math.round(Math.min(a, base) * 100) / 100; }
    function priceCart(items, code) {
        var st = S.settings, DS = S.discounts || { coupons: [], auto: [] }, sub = 0, qty = 0, res = { lines: [], hints: [], coupon: null, couponError: '', freeShip: false };
        items.forEach(function (i) { sub += i.price * i.quantity; qty += i.quantity; });
        sub = Math.round(sub * 100) / 100; res.sub = sub;
        var best = null;
        (DS.auto || []).forEach(function (d) {
            if (!d.active || !inRange(d)) { return; }
            var okTotal = !(Number(d.minTotal) > 0) || sub >= d.minTotal, okQty = !(Number(d.minQty) > 0) || qty >= d.minQty;
            if (okTotal && okQty) { if (d.type === 'ship') { res.freeShip = true; res.lines.push({ label: (d.name || 'Ücretsiz kargo'), amount: 0 }); } else { var a = ruleAmount(d, items); if (a > 0 && (!best || a > best.amount)) { best = { name: d.name || 'İndirim', amount: a }; } } }
            else if (d.name) { if (!okTotal) { res.hints.push(money(d.minTotal - sub) + ' TL daha ekleyin: ' + d.name); } else if (!okQty) { res.hints.push((d.minQty - qty) + ' ürün daha ekleyin: ' + d.name); } }
        });
        var disc = 0; if (best) { res.lines.push({ label: best.name, amount: best.amount }); disc += best.amount; }
        if (code) {
            var c = (DS.coupons || []).filter(function (k) { return k.active && String(k.code).trim().toLocaleUpperCase('tr') === code.trim().toLocaleUpperCase('tr'); })[0];
            if (!c) { res.couponError = 'Bu indirim kodu geçerli değil.'; }
            else if (!inRange(c)) { res.couponError = 'Bu kodun kullanım süresi dolmuş veya henüz başlamamış.'; }
            else if (Number(c.min) > 0 && sub - disc < c.min) { res.couponError = 'Bu kod için sepet tutarı en az ' + money(c.min) + ' TL olmalı.'; }
            else if (c.type !== 'ship' && elig(items, c) <= 0) { res.couponError = 'Bu kod sepetinizdeki ürünlerde geçerli değil.'; }
            else {
                res.coupon = { code: c.code };
                if (c.type === 'ship') { res.freeShip = true; res.lines.push({ label: 'Kupon (' + c.code + '): ücretsiz kargo', amount: 0 }); }
                else { var a2 = Math.min(amountOf(c, elig(items, c)), sub - disc); res.lines.push({ label: 'Kupon (' + c.code + ')', amount: a2 }); disc += a2; }
            }
        }
        res.discount = Math.round(disc * 100) / 100; res.net = Math.round((sub - disc) * 100) / 100;
        res.ship = res.freeShip ? 0 : shipOf(res.net); res.total = Math.round((res.net + res.ship) * 100) / 100;
        return res;
    }

    function changeQty(key, q) {
        var c = getCart();
        c = q <= 0 ? c.filter(function (i) { return i.key !== key; }) : c.map(function (i) { if (i.key === key) { var p = bySlug[i.slug]; i.quantity = Math.max(1, Math.min(p ? Math.max(1, Math.min(99, p.stock)) : 99, q)); } return i; });
        setCart(c); rerenderCart();
    }
    function rerenderCart() { var y = window.scrollY; renderCart(); window.scrollTo(0, y); }

    function openEdit(key) {
        var items = getCart(), it = items.filter(function (i) { return i.key === key; })[0], p = it && bySlug[it.slug];
        if (!it || !p) { note('Bu ürün artık düzenlenemiyor. Kaldırıp yeniden ekleyin.', true); return; }
        var cur = {}; (it.customization || []).forEach(function (c) { cur[c.label] = c; });
        var pick = {}, newFile = {}, opts = p.options || [];
        var m = document.createElement('div'); m.className = 'ct-modal';
        function selIdx(o) { var c = cur[o.name]; if (!c) { return -1; } for (var j = 0; j < o.values.length; j++) { var v = o.values[j]; if (v.label + (v.sub ? ' (' + v.sub + ')' : '') === c.value) { return j; } } return -1; }
        var body = opts.map(function (o, i) {
            var c = cur[o.name], h = '<div class="ct-f" data-i="' + i + '"><label class="ct-fl">' + esc(o.name) + (o.required ? ' <b>*</b>' : '') + '</label>';
            if (o.type === 'color' || o.type === 'select') {
                pick[i] = selIdx(o);
                h += '<div class="ct-chips">' + o.values.map(function (v, j) {
                    return '<button type="button" class="ct-chip' + (pick[i] === j ? ' on' : '') + '" data-j="' + j + '">' + (o.type === 'color' ? '<i style="background:' + esc(v.hex || '#ddd') + '"></i>' : '') + esc(v.label) + (v.sub ? ' <small>(' + esc(v.sub) + ')</small>' : '') + (v.price ? ' <small>' + (v.price > 0 ? '+' : '−') + money(Math.abs(v.price)) + ' TL</small>' : '') + '</button>';
                }).join('') + '</div>';
            } else if (o.type === 'file') {
                h += '<div class="ct-file">' + (c && c.value ? '<img src="' + esc(c.value) + '" alt="">' : '') + '<label class="btn btn-soft btn-sm">Fotoğrafı değiştir<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label></div>';
            } else {
                h += '<input class="ct-in" type="' + (o.type === 'date' ? 'date' : o.type === 'number' ? 'number' : 'text') + '"' + (o.maxLength ? ' maxlength="' + o.maxLength + '"' : '') + ' value="' + esc(c ? c.value : '') + '" placeholder="' + esc(o.placeholder) + '">';
            }
            return h + '<p class="ct-err" hidden></p></div>';
        }).join('');
        m.innerHTML = '<div class="ct-dlg" role="dialog" aria-modal="true" aria-label="Siparişi düzenle"><div class="ct-dlg-h"><div><small>Siparişi düzenle</small><h3>' + esc(p.name) + '</h3></div><button type="button" class="ct-x" aria-label="Kapat">' + icon('close', 20) + '</button></div><div class="ct-dlg-b">' + (body || '<p class="muted">Bu ürün için düzenlenecek seçenek yok.</p>') + '</div><div class="ct-dlg-f"><button type="button" class="btn btn-outline" data-cancel>Vazgeç</button><button type="button" class="btn btn-primary" data-save>Değişiklikleri kaydet</button></div></div>';
        document.body.appendChild(m); document.body.classList.add('modal-open');
        function close() { m.remove(); document.body.classList.remove('modal-open'); }
        m.addEventListener('click', function (e) {
            if (e.target === m || e.target.closest('.ct-x') || e.target.closest('[data-cancel]')) { close(); return; }
            var ch = e.target.closest('.ct-chip');
            if (ch) { var g = ch.closest('.ct-f'); pick[g.dataset.i] = parseInt(ch.dataset.j, 10); $$('.ct-chip', g).forEach(function (x) { x.classList.toggle('on', x === ch); }); }
        });
        $$('.ct-file input', m).forEach(function (f) {
            f.addEventListener('change', function () {
                var g = f.closest('.ct-f'), file = f.files && f.files[0]; if (!file) { return; }
                shrink(file).then(function (u) { if (!u) { return; } newFile[g.dataset.i] = u; var im = $('img', g); if (!im) { im = document.createElement('img'); $('.ct-file', g).insertBefore(im, $('.ct-file', g).firstChild); } im.src = u; });
            });
        });
        $('[data-save]', m).addEventListener('click', function () {
            var custom = [], mod = 0, bad = false;
            opts.forEach(function (o, i) {
                var g = $('.ct-f[data-i="' + i + '"]', m), er = $('.ct-err', g), msg = '', c = cur[o.name];
                if (o.type === 'color' || o.type === 'select') {
                    var v = o.values[pick[i]];
                    if (v) { mod += parseFloat(v.price) || 0; custom.push({ label: o.name, type: o.type, value: v.label + (v.sub ? ' (' + v.sub + ')' : ''), color: v.hex || '' }); } else if (o.required) { msg = 'Lütfen bir seçim yapın.'; }
                } else if (o.type === 'file') {
                    var u = newFile[i] || (c && c.value); if (u) { custom.push({ label: o.name, type: 'file', value: u }); } else if (o.required) { msg = 'Fotoğraf gerekli.'; }
                } else {
                    var val = $('.ct-in', g).value.trim(); if (val) { custom.push({ label: o.name, type: o.type, value: val }); } else if (o.required) { msg = 'Bu alan zorunlu.'; }
                }
                er.hidden = !msg; er.textContent = msg; if (msg) { bad = true; }
            });
            if (bad) { return; }
            var price = Math.round((p.price + mod) * 100) / 100, nk = keyOf(p.id, custom), all = getCart(), out = [];
            all.forEach(function (x) {
                if (x.key === key) { x.customization = custom; x.price = price; x.key = nk; }
                var ex = out.filter(function (y) { return y.key === x.key; })[0];
                if (ex) { ex.quantity = Math.min(99, ex.quantity + x.quantity); } else { out.push(x); }
            });
            if (!setCart(out)) { note('Kaydedilemedi: depolama alanı dolu olabilir.', true); return; }
            close(); rerenderCart(); note('Sipariş bilgileriniz güncellendi.');
        });
        var f0 = $('input:not([type=file]),button.ct-chip', m); if (f0) { f0.focus(); }
    }

    function orderMessage(items, cu, pr, no) {
        var total = pr.sub, ship = pr.ship;
        var st = S.settings, d = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
        var L = [];
        L.push('*YENİ SİPARİŞ — ' + no + '*');
        if (st.orderGreeting) { L.push(st.orderGreeting); }
        L.push(pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ' · ' + pad(d.getHours()) + ':' + pad(d.getMinutes()));
        L.push('', '*MÜŞTERİ BİLGİLERİ*', 'Ad Soyad: ' + cu.name, 'Telefon: ' + cu.phone);
        if (cu.email) { L.push('E-posta: ' + cu.email); }
        L.push('', '*TESLİMAT ADRESİ*', cu.address, cu.hood + ' Mah. · ' + cu.district + ' / ' + cu.city + (cu.zip ? ' · ' + cu.zip : ''));
        L.push('', '*SİPARİŞ DETAYI* (' + items.reduce(function (t, i) { return t + i.quantity; }, 0) + ' ürün)');
        items.forEach(function (i, n) {
            var pp = bySlug[i.slug]; L.push((n + 1) + ') *' + i.name + '*' + ((i.customization || []).length ? ' ✎ KİŞİYE ÖZEL' : '') + (pp ? '\n   ' + location.origin + pUrl(pp) : ''));
            if ((i.customization || []).length) { L.push('   Kişiselleştirme:'); }
            (i.customization || []).forEach(function (c) { L.push('   • ' + c.label + ': ' + lineVal(c)); });
            L.push('   Adet: ' + i.quantity + ' × ' + money(i.price) + ' TL = *' + money(i.price * i.quantity) + ' TL*');
        });
        L.push('', '------------------------------', 'Ara toplam: ' + money(total) + ' TL');
        pr.lines.forEach(function (l) { L.push(l.label + (l.amount ? ': -' + money(l.amount) + ' TL' : '')); });
        L.push('Kargo: ' + (ship ? money(ship) + ' TL' : 'Ücretsiz'), '*GENEL TOPLAM: ' + money(pr.total) + ' TL*');
        L.push('', 'Ödeme yöntemi: ' + cu.pay);
        if (cu.note) { L.push('Sipariş notu: ' + cu.note); }
        if (st.orderLookup) { L.push('', 'Sipariş sorgulama: ' + location.origin + B + '/siparis-sorgula/'); }
        if (items.some(function (i) { return (i.customization || []).some(function (c) { return c.type === 'file'; }); })) { L.push('', 'Not: Fotoğrafı bu sohbetten ayrıca göndereceğim.'); }
        L.push('', st.orderClosing || 'Siparişimin onaylanmasını rica ederim. Teşekkürler.');
        return L.join('\n');
    }

    function saveOrder(no, items, cu, pr, msg) {
        var o = { id: no, at: Date.now(), src: 'site', cust: cu, items: items.map(function (i) { return { name: i.name, slug: i.slug, image: i.image, quantity: i.quantity, price: i.price, customization: i.customization || [] }; }), sub: pr.sub, lines: pr.lines, ship: pr.ship, total: pr.total, pay: cu.pay, payStatus: 'wait', status: 'new', msg: msg };
        try {
            var r = indexedDB.open('steelart-preview-db', 1);
            r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains('state')) { r.result.createObjectStore('state'); } };
            r.onsuccess = function () { var t = r.result.transaction('state', 'readwrite'), os = t.objectStore('state'), g = os.get('orders'); g.onsuccess = function () { var a = g.result || []; a.unshift(o); os.put(a, 'orders'); }; };
        } catch (e) { /* özel mod */ }
    }
    /* ---------- Favoriler ---------- */
    function favIds() { try { return JSON.parse(localStorage.getItem('steelart_wishlist') || '[]'); } catch (e) { return []; } }
    function favPage() {
        var root = $('#fav-root'); if (!root) { return; }
        document.title = 'Favorilerim | ' + S.settings.logoTitle + ' ' + S.settings.logoSub;
        var list = favIds().map(function (id) { return P.filter(function (p) { return p.id === id && p.active; })[0]; }).filter(Boolean);
        var h = '<section class="pg-hero"><div class="container"><p class="pg-eye">FAVORİLERİM</p><h1>Beğendiğiniz ürünler</h1><p class="pg-intro">Kalp simgesiyle işaretlediğiniz ürünler bu cihazda saklanır; üyelik gerekmez.</p></div></section><div class="container fav-wrap">';
        if (!list.length) { h += '<div class="empty-state big"><p>Henüz favori ürününüz yok.</p><a class="btn btn-primary" href="' + B + '/urunler/">Ürünleri keşfet</a></div>'; }
        else {
            var txt = 'Favorilerim:\n' + list.map(function (p) { return '• ' + p.name + ' — ' + location.origin + pUrl(p); }).join('\n');
            h += '<div class="fav-bar"><b>' + list.length + ' ürün</b><span class="sp"></span><a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(txt.replace(/\\n/g, '\n')) + '">' + icon('whatsapp', 16) + ' Listeyi paylaş</a><button type="button" class="btn btn-outline btn-sm" id="fav-clear">Listeyi temizle</button></div><div class="product-grid">' + list.map(card).join('') + '</div>';
        }
        root.innerHTML = h + '</div>'; $$('.wishlist-btn', root).forEach(function (x) { x.setAttribute('aria-pressed', 'true'); });
        var c = $('#fav-clear', root); if (c) { c.addEventListener('click', function () { if (confirm('Tüm favoriler silinsin mi?')) { try { localStorage.setItem('steelart_wishlist', '[]'); } catch (e) { } favPage(); paintFav(); } }); }
    }
    function paintFav() { var n = favIds().length; $$('a[href$="/favoriler"]').forEach(function (a) { var b = $('.fav-badge', a); if (!b) { b = document.createElement('span'); b.className = 'fav-badge'; a.appendChild(b); } b.textContent = n; b.hidden = !n; }); }
    document.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('.wishlist-btn'); if (!b) { return; }
        if (b.closest('#fav-root')) { e.stopPropagation(); e.preventDefault(); var l = favIds().filter(function (x) { return x !== b.dataset.wishlist; }); try { localStorage.setItem('steelart_wishlist', JSON.stringify(l)); } catch (x) { } favPage(); paintFav(); return; }
        setTimeout(paintFav, 30);
    }, true);
    /* sepet hatırlatma */
    function cartReminder() {
        if ($('.cart-page') || EDIT || S.settings.cartReminder === false || S.settings.cartReminder === 'off') { return; }
        var n = cartCount(); if (!n) { return; }
        try { if (sessionStorage.getItem('sa-cr')) { return; } var ts = +localStorage.getItem('steelart-cart-ts') || 0; if (ts && Date.now() - ts < 10 * 60000) { return; } } catch (e) { }
        var b = document.createElement('div'); b.className = 'cart-remind'; b.innerHTML = '<span>' + icon('cart', 18) + ' Sepetinizde <b>' + n + ' ürün</b> sizi bekliyor.</span><a class="btn btn-primary btn-sm" href="' + B + '/sepet/">Sepete git</a><button type="button" aria-label="Kapat">×</button>';
        $('button', b).addEventListener('click', function () { b.remove(); try { sessionStorage.setItem('sa-cr', '1'); } catch (e) { } });
        document.body.appendChild(b);
    }
    document.addEventListener('change', function (e) { if (e.target && e.target.id === 'gift-pack') { var n = document.querySelector('.gift-note'); if (n) { n.hidden = !e.target.checked; } } });
    /* ---------- Sipariş sorgulama ---------- */
    function trackPage() {
        var root = $('#track-root'); if (!root) { return; }
        document.title = 'Sipariş Sorgulama | ' + S.settings.logoTitle + ' ' + S.settings.logoSub;
        var on = !!S.settings.orderLookup, wa = 'https://wa.me/' + String(S.settings.whatsapp || '905535468133').replace(/\D/g, '');
        var h = '<section class="pg-hero"><div class="container"><p class="pg-eye">SİPARİŞ SORGULAMA</p><h1>Siparişim nerede?</h1><p class="pg-intro">Sipariş numaranız ve telefon numaranızla siparişinizin durumunu görün.</p></div></section><div class="container track-wrap">';
        if (!on) { h += '<div class="card-lite track-off"><h3>Çok yakında</h3><p>Online sipariş sorgulama yakında aktif olacak. Şimdilik siparişinizi WhatsApp yazışmamızdan takip edebilir veya bize yazabilirsiniz.</p><a class="btn btn-primary" target="_blank" rel="noopener" href="' + wa + '">' + icon('whatsapp', 18) + ' WhatsApp\'tan sor</a></div>'; }
        else { h += '<form class="card-lite track-form" id="track-form"><label>Sipariş numarası<input name="no" required placeholder="SA-261219-1234" autocomplete="off"></label><label>Telefon numaranız<input name="phone" required placeholder="05XX XXX XX XX" inputmode="tel"></label><button class="btn btn-primary" type="submit">Sorgula</button></form><div id="track-res"></div>'; }
        root.innerHTML = h + '</div>';
        var f = $('#track-form'); if (!f) { return; }
        f.addEventListener('submit', function (e) {
            e.preventDefault(); var no = f.no.value.trim().toUpperCase(), ph = f.phone.value.replace(/\D/g, '').slice(-10), out = $('#track-res');
            var show = function (o) {
                if (!o || !ph || String((o.cust && o.cust.phone) || o.phone || '').replace(/\D/g, '').slice(-10) !== ph) { out.innerHTML = '<div class="card-lite track-err">Bu bilgilerle bir sipariş bulunamadı. Numarayı ve telefonu kontrol edin.</div>'; return; }
                var st = o.status || 'new', steps = [['Sipariş alındı', 1], ['Ödeme alındı', o.payStatus === 'paid' ? 1 : 0], ['Hazırlanıyor', st === 'prep' || st === 'ship' || st === 'done' ? 1 : 0], ['Kargoya verildi', st === 'ship' || st === 'done' ? 1 : 0], ['Teslim edildi', st === 'done' ? 1 : 0]];
                out.innerHTML = '<div class="card-lite track-ok"><h3>Sipariş ' + esc(o.id) + '</h3>' + (st === 'cancel' ? '<p class="track-c">Bu sipariş iptal edilmiştir.</p>' : '<ol class="track-steps">' + steps.map(function (x) { return '<li class="' + (x[1] ? 'on' : '') + '"><i></i>' + x[0] + '</li>'; }).join('') + '</ol>') + (o.cargo && o.cargo.code ? '<p>Kargo: <b>' + esc(o.cargo.firm || '') + '</b> — takip no: <b>' + esc(o.cargo.code) + '</b></p>' : '') + '<ul class="track-it">' + (o.items || []).map(function (i) { return '<li>' + i.quantity + '× ' + esc(i.name) + '</li>'; }).join('') + '</ul></div>';
            };
            if (S.settings.orderApi) { fetch(S.settings.orderApi + (S.settings.orderApi.indexOf('?') > -1 ? '&' : '?') + 'no=' + encodeURIComponent(no) + '&phone=' + encodeURIComponent(ph)).then(function (r) { return r.json(); }).then(show).catch(function () { out.innerHTML = '<div class="card-lite track-err">Şu an sorgulanamıyor, lütfen daha sonra deneyin.</div>'; }); return; }
            try { var r = indexedDB.open('steelart-preview-db', 1); r.onsuccess = function () { var g = r.result.transaction('state').objectStore('state').get('orders'); g.onsuccess = function () { show((g.result || []).filter(function (o) { return String(o.id).toUpperCase() === no; })[0]); }; }; r.onerror = function () { show(null); }; } catch (x) { show(null); }
        });
    }
    var emptyHTML = null;
    function renderCart() {
        var page = $('.cart-page'); if (!page) { return; }
        if (emptyHTML === null) { emptyHTML = page.innerHTML; }
        var items = getCart();
        if (!items.length) { page.innerHTML = emptyHTML; return; }
        var st = S.settings, cu = getCust(), pr = priceCart(items, getCouponCode()), total = pr.sub, ship = pr.ship, count = items.reduce(function (s, i) { return s + i.quantity; }, 0);
        var fv = function (k) { return esc(cu[k] || ''); };
        var html = '<h1 class="cart-title">Sepetim <small>' + count + ' ürün</small></h1><div class="ct-grid"><div class="ct-main"><section class="ct-card"><h2 class="ct-h"><span>1</span>Sepetinizdeki ürünler</h2>';
        items.forEach(function (i) {
            var p = bySlug[i.slug], max = p ? Math.max(1, Math.min(99, p.stock)) : 99;
            var opts = (i.customization || []).map(function (c) {
                var v = c.type === 'file' ? '<a href="' + esc(c.value) + '" target="_blank" rel="noopener" class="ct-ph"><img src="' + esc(c.value) + '" alt="Yüklenen fotoğraf"></a>' : (c.color ? '<i class="ct-dot" style="background:' + esc(c.color) + '"></i>' : '') + esc(c.value);
                return '<li><span>' + esc(c.label) + '</span><b>' + v + '</b></li>';
            }).join('');
            html += '<article class="ct-item"><a class="ct-thumb" href="' + purl(i.slug) + '">' + (i.image ? '<img src="' + esc(i.image) + '" alt="">' : '') + '</a><div class="ct-info"><h3><a href="' + purl(i.slug) + '">' + esc(i.name) + '</a></h3>' + (opts ? '<ul class="ct-opts">' + opts + '</ul>' : '') +
                '<div class="ct-row"><div class="ct-qty" data-key="' + esc(i.key) + '"><button type="button" data-d="-1" aria-label="Azalt">−</button><input type="number" min="1" max="' + max + '" value="' + i.quantity + '" aria-label="Adet"><button type="button" data-d="1" aria-label="Artır">+</button></div>' +
                '<button type="button" class="ct-lnk" data-edit="' + esc(i.key) + '">' + icon('pencil', 16) + ' Düzenle</button><button type="button" class="ct-lnk dng" data-rm="' + esc(i.key) + '">' + icon('trash', 16) + ' Kaldır</button></div></div>' +
                '<div class="ct-price">' + money(i.price * i.quantity) + ' TL' + (i.quantity > 1 ? '<small>' + money(i.price) + ' TL × ' + i.quantity + '</small>' : '') + '</div></article>';
        });
        html += '</section><section class="ct-card"><h2 class="ct-h"><span>2</span>Teslimat bilgileri</h2><form id="ct-form" novalidate autocomplete="on"><div class="ct-g2">' +
            fld('name', 'Ad Soyad', 'text', 'name', fv('name'), true) + fld('phone', 'Telefon', 'tel', 'tel', fv('phone'), true, '05XX XXX XX XX') + '</div>' + fld('email', 'E-posta (isteğe bağlı)', 'email', 'email', fv('email'), false) +
            '<div class="ct-g2">' + fld('city', 'İl', 'text', 'address-level1', fv('city'), true) + fld('district', 'İlçe', 'text', 'address-level2', fv('district'), true) + '</div>' +
            '<div class="ct-g2">' + fld('hood', 'Mahalle', 'text', 'off', fv('hood'), true) + fld('zip', 'Posta kodu (isteğe bağlı)', 'text', 'postal-code', fv('zip'), false) + '</div>' +
            '<div class="ct-fld" data-k="address"><label for="ct-address">Açık adres <b>*</b></label><textarea id="ct-address" name="address" rows="3" autocomplete="street-address" placeholder="Cadde / sokak, bina ve daire no">' + fv('address') + '</textarea><p class="ct-err" hidden></p></div>' +
            '<div class="ct-fld" data-k="note"><label for="ct-note">Sipariş notu (isteğe bağlı)</label><textarea id="ct-note" name="note" rows="2" placeholder="Hediye notu, teslimat tarifi vb.">' + fv('note') + '</textarea></div></form></section>' +
            '<section class="ct-card"><h2 class="ct-h"><span>3</span>Ödeme yöntemi</h2><div class="ct-pay">' + (st.payMethods || []).filter(function (m) { return !/kap[ıi]da/i.test(m); }).map(function (m, k) { return '<label class="ct-radio"><input type="radio" name="pay" value="' + esc(m) + '"' + ((cu.pay ? cu.pay === m : k === 0) ? ' checked' : '') + '><span>' + esc(m) + '</span></label>'; }).join('') + '</div>' + (st.payNote ? '<p class="ct-help">' + esc(st.payNote) + '</p>' : '') + '</section></div>' +
            '<aside class="ct-side"><div class="ct-card ct-sum"><h2>Sipariş özeti</h2><div class="ct-sr"><span>Ara toplam</span><b>' + money(total) + ' TL</b></div>' +
            pr.lines.map(function (l) { return '<div class="ct-sr disc"><span>' + esc(l.label) + '</span><b>' + (l.amount ? '−' + money(l.amount) + ' TL' : 'Ücretsiz') + '</b></div>'; }).join('') +
            '<div class="ct-sr"><span>Kargo</span><b>' + (ship ? money(ship) + ' TL' : 'Ücretsiz') + '</b></div>' +
            (ship && Number(st.freeOver) > 0 && !pr.freeShip ? '<p class="ct-help">' + money(Math.max(0, st.freeOver - pr.net)) + ' TL daha ekleyin, kargo ücretsiz olsun.</p>' : '') +
            pr.hints.slice(0, 2).map(function (h) { return '<p class="ct-promo">' + esc(h) + '</p>'; }).join('') +
            '<div class="ct-sr tot"><span>Genel toplam</span><b>' + money(pr.total) + ' TL</b></div>' +
            ((S.discounts.coupons || []).some(function (k) { return k.active; }) || getCouponCode() ? '<div class="ct-coupon">' + (pr.coupon ? '<div class="ct-coupon-ok"><span>' + icon('check', 16) + ' <b>' + esc(pr.coupon.code) + '</b> uygulandı</span><button type="button" class="ct-lnk dng" id="cp-rm">Kaldır</button></div>' : '<div class="ct-coupon-row"><input id="cp-in" type="text" placeholder="İndirim kodu" value="' + esc(getCouponCode()) + '" autocapitalize="characters"><button type="button" class="btn btn-outline" id="cp-ap">Uygula</button></div>' + (pr.couponError ? '<p class="ct-err">' + esc(pr.couponError) + '</p>' : '')) + '</div>' : '') +
            '<label class="ct-kvkk"><input type="checkbox" id="ct-rem"' + (remembers() ? ' checked' : '') + '> <span>Bilgilerimi sonraki siparişler için bu cihazda hatırla (isteğe bağlı)</span></label>' +
            '<label class="ct-kvkk"><input type="checkbox" id="ct-kvkk"> <span><a href="' + B + '/bilgi/gizlilik-kvkk/" target="_blank">Gizlilik ve KVKK</a> metnini okudum, bilgilerimin siparişim için kullanılmasını kabul ediyorum.</span></label><p class="ct-err" id="ct-kvkk-err" hidden>Devam etmek için onaylamalısınız.</p>' +
            '<button type="button" class="btn btn-primary btn-full ct-send" id="wa-order">' + icon('whatsapp', 20) + ' Siparişi WhatsApp ile Gönder</button>' +
            '<p class="ct-help">' + esc(st.orderNote || '') + '</p><a href="' + B + '/urunler/" class="btn btn-outline btn-full">Alışverişe devam et</a></div></aside></div>';
        page.innerHTML = html;

        function fld(k, label, type, ac, val, req, ph) { return '<div class="ct-fld" data-k="' + k + '"><label for="ct-' + k + '">' + label + (req ? ' <b>*</b>' : '') + '</label><input id="ct-' + k + '" name="' + k + '" type="' + type + '" autocomplete="' + ac + '" value="' + val + '"' + (ph ? ' placeholder="' + ph + '"' : '') + '><p class="ct-err" hidden></p></div>'; }

        $$('.ct-qty', page).forEach(function (w) {
            var inp = $('input', w), key = w.dataset.key;
            $$('button', w).forEach(function (b) { b.addEventListener('click', function () { changeQty(key, (parseInt(inp.value, 10) || 1) + parseInt(b.dataset.d, 10)); }); });
            inp.addEventListener('change', function () { changeQty(key, parseInt(inp.value, 10) || 1); });
        });
        $$('[data-rm]', page).forEach(function (b) { b.addEventListener('click', function () { changeQty(b.dataset.rm, 0); }); });
        $$('[data-edit]', page).forEach(function (b) { b.addEventListener('click', function () { openEdit(b.dataset.edit); }); });

        var cin = $('#cp-in', page); if (cin) {
            var ap = function () { var v = cin.value.trim(); setCouponCode(v); rerenderCart(); };
            $('#cp-ap', page).addEventListener('click', ap); cin.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); ap(); } });
        }
        var crm = $('#cp-rm', page); if (crm) { crm.addEventListener('click', function () { setCouponCode(''); rerenderCart(); }); }
        var form = $('#ct-form', page);
        function read() {
            var o = {}; $$('input,textarea', form).forEach(function (e) { o[e.name] = e.value.trim(); });
            var pay = $('input[name=pay]:checked', page); o.pay = pay ? pay.value : ''; return o;
        }
        function save() { try { var r = $('#ct-rem', page); if (r && r.checked) { localStorage.setItem('steelart-remember', '1'); localStorage.setItem(CUST_KEY, JSON.stringify(read())); } else { localStorage.removeItem('steelart-remember'); localStorage.removeItem(CUST_KEY); } } catch (e) {} }
        form.addEventListener('input', save); var rem = $('#ct-rem', page); if (rem) { rem.addEventListener('change', save); } $$('input[name=pay]', page).forEach(function (r) { r.addEventListener('change', save); });
        function validate() {
            var o = read(), errs = {}, digits = (o.phone || '').replace(/\D/g, '');
            if (o.name.length < 3 || o.name.indexOf(' ') === -1) { errs.name = 'Ad ve soyadınızı yazın.'; }
            if (!/^(90|0)?\d{10}$/.test(digits)) { errs.phone = 'Geçerli bir telefon numarası girin.'; }
            if (o.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email)) { errs.email = 'E-posta adresi geçersiz.'; }
            if (!o.city) { errs.city = 'İl gerekli.'; } if (!o.district) { errs.district = 'İlçe gerekli.'; } if (!o.hood) { errs.hood = 'Mahalle gerekli.'; }
            if (o.address.length < 10) { errs.address = 'Açık adresinizi eksiksiz yazın.'; }
            if ((st.payMethods || []).length && !o.pay) { errs.pay = 1; }
            var first = null;
            $$('.ct-fld', form).forEach(function (f) { var er = $('.ct-err', f); if (!er) { return; } var m = errs[f.dataset.k]; er.hidden = !m; er.textContent = m || ''; f.classList.toggle('bad', !!m); if (m && !first) { first = f; } });
            var kv = $('#ct-kvkk', page).checked; $('#ct-kvkk-err', page).hidden = kv;
            if (first) { first.scrollIntoView({ behavior: 'smooth', block: 'center' }); var i0 = $('input,textarea', first); if (i0) { i0.focus({ preventScroll: true }); } return null; }
            if (!kv) { $('#ct-kvkk', page).scrollIntoView({ behavior: 'smooth', block: 'center' }); return null; }
            o.phone = o.phone.replace(/\s+/g, ' '); return o;
        }
        $('#wa-order', page).addEventListener('click', function () {
            var o = validate(); if (!o) { return; }
            var d = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
            var no = (st.orderPrefix || 'SA') + '-' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + Math.floor(1000 + Math.random() * 9000);
            var msg = orderMessage(getCart(), o, priceCart(getCart(), getCouponCode()), no), link = 'https://wa.me/' + st.whatsapp + '?text=' + encodeURIComponent(msg);
            save(); saveOrder(no, getCart(), o, priceCart(getCart(), getCouponCode()), msg); showSent(page, no, msg, link);
            window.open(link, '_blank');
        });
    }
    function showSent(page, no, msg, link) {
        var m = document.createElement('div'); m.className = 'ct-modal';
        m.innerHTML = '<div class="ct-dlg ct-sent" role="dialog" aria-modal="true"><div class="ct-ok">' + icon('check', 30) + '</div><h3>Siparişiniz hazırlandı</h3><p>Sipariş numaranız <b>' + esc(no) + '</b>.<br>WhatsApp açılmadıysa aşağıdaki butonu kullanın. Mesajı <b>göndermeniz</b> gerekir; sipariş mesaj bize ulaştığında alınmış olur.</p><div class="ct-sent-b"><a class="btn btn-primary btn-full" href="' + esc(link) + '" target="_blank" rel="noopener">WhatsApp\'ı aç</a><button type="button" class="btn btn-outline btn-full" data-copy>Mesajı kopyala</button><button type="button" class="btn btn-soft btn-full" data-clear>Sepeti temizle</button><button type="button" class="ct-lnk" data-close>Kapat</button></div></div>';
        document.body.appendChild(m); document.body.classList.add('modal-open');
        function close() { m.remove(); document.body.classList.remove('modal-open'); }
        m.addEventListener('click', function (e) {
            if (e.target === m || e.target.closest('[data-close]')) { close(); }
            if (e.target.closest('[data-clear]')) { setCart([]); close(); renderCart(); }
            if (e.target.closest('[data-copy]')) { var done = function () { note('Mesaj kopyalandı.'); }; if (navigator.clipboard) { navigator.clipboard.writeText(msg).then(done, done); } else { var t = document.createElement('textarea'); t.value = msg; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (x) {} t.remove(); done(); } }
        });
    }

    /* ---------- Statik sayfalar (Hakkımızda, İletişim, Bilgi) ---------- */
    function pageData() {
        var root = $('#page-root'); if (!root) { return null; }
        var qs = new URLSearchParams(location.search).get('s'), here = location.pathname.replace(/\/+$/, '');
        return (S.pages || []).filter(function (p) { return qs ? p.slug === qs : (B + p.path).replace(/\/+$/, '') === here; })[0] || null;
    }
    function paras(t) { return String(t || '').split(/\n+/).filter(Boolean).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join(''); }
    function pageView() {
        var root = $('#page-root'), pg = pageData(), st = S.settings;
        if (!pg) { root.innerHTML = '<div class="container pg-wrap"><div class="empty-state big"><h2>Sayfa bulunamadı</h2><p>Aradığınız sayfa yayından kaldırılmış olabilir.</p><a class="btn btn-primary" href="' + B + '/">Ana sayfaya dön</a></div></div>'; document.title = 'Sayfa bulunamadı | ' + st.logoTitle; return; }
        document.title = pg.title + ' | ' + st.logoTitle + ' ' + st.logoSub;
        var wa = 'https://wa.me/' + st.whatsapp, h = '<section class="pg-hero"><div class="container"><p class="pg-eye">' + esc(pg.eyebrow) + '</p><h1>' + esc(pg.title) + '</h1>' + (pg.intro ? '<p class="pg-intro">' + esc(pg.intro) + '</p>' : '') + '</div></section>';
        if (pg.noHero) { h = ''; }
        if (pg.type === 'custom') { h += ''; } else if (pg.type === 'about') {
            h += '<section class="container pg-story"><div><p class="pg-eye">STEELART KUYUMCULUK</p><h2>' + esc(pg.storyTitle) + '</h2></div><div class="pg-text">' + paras(pg.story) + '<a class="btn btn-primary" href="' + B + '/urunler/">Ürünleri keşfet</a></div></section>' +
                (pg.sections.length ? '<section class="container pg-values">' + pg.sections.map(function (s, i) { return '<article><span>0' + (i + 1) + '</span><h3>' + esc(s.t) + '</h3><p>' + nl2br(s.p) + '</p></article>'; }).join('') + '</section>' : '');
        } else if (pg.type === 'contact') {
            var ch = [['WhatsApp', st.phone || st.whatsapp, wa], ['Instagram', st.instagram && st.instagram !== '#' ? st.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, '') : '', st.instagram], ['E-posta', st.email, st.email ? 'mailto:' + st.email : ''], ['Adres', st.address, '']].filter(function (c) { return c[1]; });
            h += '<section class="container pg-contact"><div class="pg-chan"><p class="pg-eye">İLETİŞİM KANALLARI</p><h2>En kolay yolu siz seçin.</h2>' + ch.map(function (c) { var t = '<div><strong>' + c[0] + '</strong><small>' + esc(c[1]) + '</small></div>' + (c[2] ? '<b>↗</b>' : ''); return c[2] ? '<a class="pg-ch" href="' + esc(c[2]) + '" target="_blank" rel="noopener">' + t + '</a>' : '<div class="pg-ch">' + t + '</div>'; }).join('') + (st.hours ? '<div class="pg-hours"><strong>Yanıt saatleri</strong><p>' + esc(st.hours) + '</p></div>' : '') + '</div>' +
                '<form class="pg-form" id="pg-form" novalidate><p class="pg-eye">MESAJ GÖNDERİN</p><h2>Bize yazın.</h2><label>Adınız soyadınız<input name="name" required></label><label>Telefon veya e-posta<input name="contact" required></label><label>Konu<select name="subject"><option>Ürün hakkında</option><option>Mevcut siparişim</option><option>Kişiselleştirme isteği</option><option>Diğer</option></select></label><label>Mesajınız<textarea name="message" rows="4" required></textarea></label><p class="ct-err" id="pg-err" hidden>Lütfen tüm alanları doldurun.</p><button class="btn btn-primary btn-full">' + icon('whatsapp', 20) + ' WhatsApp ile gönder</button></form></section>';
        } else {
            var infos = (S.pages || []).filter(function (p) { return p.type === 'info'; }), me = pg.slug;
            h += '<section class="container pg-info"><aside class="pg-menu"><strong>YARDIM VE BİLGİ</strong>' + infos.map(function (p) { return '<a href="' + esc(pagePath(p)) + '"' + (p.slug === me ? ' class="on"' : '') + '>' + esc(p.menuTitle || p.title) + '</a>'; }).join('') + '</aside><div class="pg-secs">' + pg.sections.map(function (s, i) { return '<section><span>' + (i < 9 ? '0' : '') + (i + 1) + '</span><div><h2>' + esc(s.t) + '</h2><p>' + nl2br(s.p) + '</p></div></section>'; }).join('') + '</div></section>';
        }
        root.innerHTML = h;
        var f = $('#pg-form', root);
        if (f) { f.addEventListener('submit', function (e) {
            e.preventDefault(); var v = {}; $$('input,select,textarea', f).forEach(function (x) { v[x.name] = x.value.trim(); });
            if (!v.name || !v.contact || !v.message) { $('#pg-err').hidden = false; return; } $('#pg-err').hidden = true;
            window.open('https://wa.me/' + st.whatsapp + '?text=' + encodeURIComponent('*Web sitesinden mesaj*\n\nAd Soyad: ' + v.name + '\nİletişim: ' + v.contact + '\nKonu: ' + v.subject + '\n\n' + v.message), '_blank');
        }); }
    }
    function pagePath(p) { return /^\/sayfa\/\?/.test(p.path) || p.path.indexOf('?') > -1 ? B + p.path : B + p.path + '/'; }

    /* ---------- Canlı önizleme ---------- */
    var FONT = {}; (D.fonts || []).forEach(function (f) { FONT[f.id] = f; });
    function fontFor(label) {
        var l = String(label).toLocaleLowerCase('tr');
        return /imza/.test(l) ? 'imza' : /el yaz/.test(l) ? 'elyazisi' : /minimal/.test(l) ? 'minimal' : /modern/.test(l) ? 'modern' : /zarif/.test(l) ? 'zarif' : /şık|sik/.test(l) ? 'sik' : /görkem|gorkem/.test(l) ? 'gorkemli' : 'klasik';
    }
    function roleOf(o) {
        if (o.role) { return o.role; }
        if (o.type === 'select' && /yazı tipi|yazi tipi|font/i.test(o.name)) { return 'font'; }
        if (o.type === 'color') { return /taş|tas/i.test(o.name) ? 'stone' : 'metal'; }
        return '';
    }
    function previewCfg(p) {
        if (p.preview && p.preview.tpl) { var tp = (S.previewTypes || []).filter(function (x) { return x.id === p.preview.tpl; })[0]; if (tp) { return Object.assign({}, p.preview, { kind: tp.kind, shape: tp.shape, design: tp.design }); } }
        if (p.preview && p.preview.kind) { return p.preview; }
        var t = p.options.map(function (o) { return o.type; });
        if (t.indexOf('file') > -1) { return { kind: 'photo', shape: 'round' }; }
        if (t.indexOf('text') > -1 || t.indexOf('date') > -1) { return { kind: 'text', shape: t.indexOf('date') > -1 && t.indexOf('text') === -1 ? 'bar' : 'necklace' }; }
        if (p.options.some(function (o) { return roleOf(o) === 'stone'; })) { return { kind: 'stones', shape: 'beads' }; }
        return { kind: 'none', shape: '' };
    }
    function rgb(h) { h = String(h || '#c9a227').replace('#', ''); if (h.length === 3) { h = h.replace(/(.)/g, '$1$1'); } var n = parseInt(h, 16); return isNaN(n) ? [201, 162, 39] : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    function shade(h, a) { var c = rgb(h), t = a > 0 ? 255 : 0, k = Math.abs(a); return '#' + c.map(function (v) { var x = Math.round(v + (t - v) * k); return ('0' + x.toString(16)).slice(-2); }).join(''); }
    function mgrad(id, h) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="' + shade(h, .55) + '"/><stop offset=".3" stop-color="' + shade(h, .12) + '"/><stop offset=".55" stop-color="' + h + '"/><stop offset=".8" stop-color="' + shade(h, -.28) + '"/><stop offset="1" stop-color="' + shade(h, -.1) + '"/></linearGradient>'; }
    function bgrad(id, h) { return '<radialGradient id="' + id + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="' + shade(h, .6) + '"/><stop offset=".45" stop-color="' + h + '"/><stop offset="1" stop-color="' + shade(h, -.5) + '"/></radialGradient>'; }
    function photoG(id, shapeSvg, x, y, w, h, photo, gray) {
        var cx = x + w / 2, cy = y + h / 2, m = Math.min(w, h);
        var inner = photo ? '<image href="' + esc(photo) + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid slice"' + (gray ? ' filter="url(#gray)"' : '') + '/>'
            : '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#ece4d6"/><circle cx="' + cx + '" cy="' + (cy - m * .1) + '" r="' + (m * .2) + '" fill="#cdbfa8"/><ellipse cx="' + cx + '" cy="' + (cy + m * .42) + '" rx="' + (m * .36) + '" ry="' + (m * .3) + '" fill="#cdbfa8"/>';
        return '<clipPath id="' + id + '">' + shapeSvg + '</clipPath><g clip-path="url(#' + id + ')">' + inner + '</g>';
    }
    function chainV(x1, y1, x2, y2, bx, by, hexG) { // iki taraftan sarkan zincir
        var s = 'fill="none" stroke="url(#mg)" stroke-width="3.2" stroke-dasharray="7 3" stroke-linecap="round"';
        return '<path d="M' + x1 + ' ' + y1 + ' Q' + ((x1 + bx) / 2) + ' ' + by * .75 + ' ' + bx + ' ' + by + '" ' + s + '/><path d="M' + x2 + ' ' + y2 + ' Q' + ((x2 + bx) / 2) + ' ' + by * .75 + ' ' + bx + ' ' + by + '" ' + s + '/>';
    }
    function linksH(y, from, to, step, kind) {
        var s = '';
        for (var x = from; x < to; x += step) {
            s += kind === 'ring' ? '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (step * .78) + '" ry="7" fill="none" stroke="url(#mg)" stroke-width="3" transform="rotate(' + (((x - from) / step) % 2 ? 90 : 0) + ' ' + x + ' ' + y + ')"/>'
                : '<rect x="' + x + '" y="' + (y - 14) + '" width="' + (step - 4) + '" height="28" rx="12" fill="none" stroke="url(#mg)" stroke-width="5"/>';
        }
        return s;
    }
    function drawPreview(cfg, st) {
        if (cfg.kind === 'design' && window.SAPV) { return window.SAPV.draw(cfg.design, st); }
        var hex = st.hex || '#d4af37', sh = cfg.shape, k = cfg.kind, svg = '', hint = '';
        var defs = mgrad('mg', hex) + '<filter id="ds" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="2.5" stdDeviation="2.5" flood-color="#000" flood-opacity=".28"/></filter><filter id="gray"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="1.15" intercept="-.04"/><feFuncG type="linear" slope="1.15" intercept="-.04"/><feFuncB type="linear" slope="1.15" intercept="-.04"/></feComponentTransfer></filter>';
        var fontCss = st.font ? st.font.css : "'Playfair Display',serif", up = st.font && st.font.upper;
        var shown = (st.name || '').trim(), empty = !shown, label = empty ? (st.placeholder || 'İsminiz') : shown;
        if (up) { label = label.toLocaleUpperCase('tr'); }
        var tAttr = ' font-family="' + esc(fontCss) + '" text-anchor="middle" dominant-baseline="central"' + (up ? ' letter-spacing="3"' : '');
        var op = empty ? ' opacity=".35"' : '';
        var depth = Math.max(110, Math.min(190, 120 + (st.chain - 40) * 3.2));
        if (k === 'text' && sh === 'necklace') {
            var cy = depth * .5 - 2.5, ty = cy + 58;
            svg = '<path d="M10 -5 Q200 ' + depth + ' 390 -5" fill="none" stroke="url(#mg)" stroke-width="3.4" stroke-dasharray="7 3" stroke-linecap="round" filter="url(#ds)"/>' +
                '<text class="fit" data-max="330" x="200" y="' + ty + '" font-size="68"' + tAttr + ' fill="url(#mg)" stroke="' + shade(hex, -.45) + '" stroke-width=".7" filter="url(#ds)"' + op + '>' + esc(label) + '</text>';
            hint = empty ? 'İsminizi yazın — kolyede bu şekilde görünür.' : '';
        } else if (k === 'text' && (sh === 'plate' || sh === 'chainplate')) {
            var pw = sh === 'plate' ? 250 : 196, ph = sh === 'plate' ? 86 : 70, px = 200 - pw / 2, py = 125 - ph / 2;
            svg = '<g filter="url(#ds)">' + (sh === 'plate' ? linksH(125, -10, px - 6, 38, 'link') + linksH(125, px + pw + 6, 410, 38, 'link') : linksH(125, 0, px - 4, 17, 'ring') + linksH(125, px + pw + 14, 410, 17, 'ring')) +
                '<rect x="' + px + '" y="' + py + '" width="' + pw + '" height="' + ph + '" rx="10" fill="url(#mg)" stroke="' + shade(hex, -.4) + '" stroke-width="1"/><rect x="' + (px + 6) + '" y="' + (py + 6) + '" width="' + (pw - 12) + '" height="' + (ph - 12) + '" rx="6" fill="none" stroke="' + shade(hex, -.25) + '" stroke-width="1"/></g>' +
                '<text class="fit" data-max="' + (pw - 40) + '" x="200" y="126.5" font-size="40"' + tAttr + ' fill="#fff" fill-opacity=".55"' + op + '>' + esc(label) + '</text>' +
                '<text class="fit" data-max="' + (pw - 40) + '" x="200" y="125" font-size="40"' + tAttr + ' fill="' + shade(hex, -.62) + '"' + op + '>' + esc(label) + '</text>';
            hint = empty ? 'İsminizi yazın — plakaya bu şekilde işlenir.' : '';
        } else if (k === 'text' && sh === 'bar') {
            var dt = st.date ? st.date.split('-').reverse().join('.') : '', dEmpty = !dt;
            svg = chainV(110, -5, 290, -5, 200, 44) + '<g filter="url(#ds)"><circle cx="200" cy="44" r="7" fill="none" stroke="url(#mg)" stroke-width="3"/><rect x="170" y="52" width="60" height="190" rx="9" fill="url(#mg)" stroke="' + shade(hex, -.4) + '" stroke-width="1"/><rect x="176" y="58" width="48" height="178" rx="6" fill="none" stroke="' + shade(hex, -.25) + '"/></g>' +
                '<g transform="rotate(-90 200 147)"><text class="fit" data-max="150" x="200" y="148.5" font-size="30" font-family="\'Playfair Display\',serif" text-anchor="middle" dominant-baseline="central" letter-spacing="2" fill="#fff" fill-opacity=".5"' + (dEmpty ? ' opacity=".35"' : '') + '>' + (dt || '14.07.2019') + '</text><text class="fit" data-max="150" x="200" y="147" font-size="30" font-family="\'Playfair Display\',serif" text-anchor="middle" dominant-baseline="central" letter-spacing="2" fill="' + shade(hex, -.62) + '"' + (dEmpty ? ' opacity=".35"' : '') + '>' + (dt || '14.07.2019') + '</text></g>';
            hint = dEmpty ? 'Tarih seçin — plakada bu şekilde görünür.' : '';
        } else if (k === 'photo' && (sh === 'round' || sh === 'heart')) {
            var s = st.scale || 1, r = 70 * s, cy2 = 250 - (sh === 'round' ? r + 16 : 70 * s + 8), top = cy2 - (sh === 'round' ? r + 10 : 58 * s + 6);
            svg = chainV(28, -5, 372, -5, 200, top, hex).replace(/url\(#mg\)/g, 'url(#mg)');
            if (sh === 'round') {
                svg += '<g filter="url(#ds)"><circle cx="200" cy="' + (top + 2) + '" r="6" fill="none" stroke="url(#mg)" stroke-width="3"/><circle cx="200" cy="' + cy2 + '" r="' + (r + 9) + '" fill="url(#mg)"/><circle cx="200" cy="' + cy2 + '" r="' + (r + 2) + '" fill="' + shade(hex, -.35) + '"/></g>' +
                    photoG('pc', '<circle cx="200" cy="' + cy2 + '" r="' + r + '"/>', 200 - r, cy2 - r, r * 2, r * 2, st.photo, false) + '<circle cx="200" cy="' + cy2 + '" r="' + r + '" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1"/>';
            } else {
                var H = 'M0 60 C-82 5 -78 -56 -36 -56 C-16 -56 0 -42 0 -28 C0 -42 16 -56 36 -56 C78 -56 82 5 0 60Z', T = 'translate(200 ' + cy2 + ') scale(' + (s * 1.02) + ')';
                svg += '<g filter="url(#ds)"><circle cx="200" cy="' + (top + 2) + '" r="6" fill="none" stroke="url(#mg)" stroke-width="3"/><g transform="' + T + '"><path d="' + H + '" fill="url(#mg)" stroke="url(#mg)" stroke-width="16" stroke-linejoin="round"/><path d="' + H + '" fill="' + shade(hex, -.35) + '" stroke="' + shade(hex, -.35) + '" stroke-width="6" stroke-linejoin="round"/></g></g>' +
                    '<g transform="' + T + '">' + photoG('ph', '<path d="' + H + '"/>', -90, -70, 180, 140, st.photo, false) + '</g>';
            }
            hint = st.photo ? '' : 'Fotoğrafınızı yükleyin — ürün üzerinde bu şekilde görünür.';
        } else if (k === 'photo' && sh === 'locket') {
            var rr = 62 * (st.scale || 1), cy3 = 138, sides = (cfg.sides && cfg.sides.length === 2 ? cfg.sides : ['glyph', 'photo']).map(function (m, n) { return m === 'choice' ? ({ photo: 'photo', text: 'text' }[(st.sel || {})[n ? 'R' : 'L']] || 'glyph') : m; });
            var cxs = [200 - rr - 8, 200 + rr + 8], ph0 = [st.photoL || (sides[0] === 'photo' && !cfg.sides ? st.photo : ''), st.photoR || st.photo || ''], tx = [st.textL, st.textR], ghost = false, missing = false;
            svg = chainV(30, -5, 370, -5, 200, 58, hex) + '<g filter="url(#ds)"><circle cx="200" cy="58" r="6" fill="none" stroke="url(#mg)" stroke-width="3"/><rect x="178" y="' + (cy3 - 14) + '" width="44" height="28" rx="6" fill="url(#mg)"/>';
            sides.forEach(function (m, n) {
                var cx = cxs[n];
                svg += '<circle cx="' + cx + '" cy="' + cy3 + '" r="' + (rr + 8) + '" fill="url(#mg)"/>' + (m === 'photo' ? '<circle cx="' + cx + '" cy="' + cy3 + '" r="' + (rr + 1) + '" fill="' + shade(hex, -.35) + '"/>' : '<circle cx="' + cx + '" cy="' + cy3 + '" r="' + (rr - 2) + '" fill="none" stroke="' + shade(hex, -.3) + '" stroke-width="1.5"/>');
            });
            svg += '</g>';
            sides.forEach(function (m, n) {
                var cx = cxs[n];
                if (m === 'photo') { if (!ph0[n]) { missing = true; } svg += photoG('pl' + n, '<circle cx="' + cx + '" cy="' + cy3 + '" r="' + (rr - 5) + '"/>', cx - rr, cy3 - rr, rr * 2, rr * 2, ph0[n], false); }
                else if (m === 'text') {
                    var tv = (tx[n] || '').trim(), te = !tv, tl = te ? (n ? 'Yazı' : 'Yazı') : tv; if (up) { tl = tl.toLocaleUpperCase('tr'); } if (te) { ghost = true; }
                    svg += '<text class="fit" data-max="' + Math.round(rr * 1.45) + '" x="' + cx + '" y="' + (cy3 + 1) + '" font-size="34"' + tAttr + ' fill="' + shade(hex, -.6) + '"' + (te ? ' opacity=".35"' : '') + '>' + esc(tl) + '</text>';
                } else if (st.glyph) { svg += '<text x="' + cx + '" y="' + (cy3 + 2) + '" font-size="' + (rr * 1.05) + '" text-anchor="middle" dominant-baseline="central" fill="' + shade(hex, -.55) + '" font-family="serif">' + st.glyph + '</text>'; }
            });
            hint = missing ? 'Fotoğrafınızı yükleyin — kapağın içine yerleşir.' : ghost ? 'Yazınızı girin — kapağın üzerinde bu şekilde görünür.' : '';
        } else if (k === 'photo' && sh === 'strap') {
            var st1 = function (x, w) { return '<rect x="' + x + '" y="92" width="' + w + '" height="66" rx="6" fill="#2a2522"/><path d="M' + x + ' 99 H' + (x + w) + ' M' + x + ' 151 H' + (x + w) + '" stroke="#e8d7b5" stroke-opacity=".45" stroke-dasharray="4 3"/>'; };
            svg = '<g filter="url(#ds)">' + st1(-10, 112) + st1(288, 122) + '<rect x="108" y="86" width="16" height="78" rx="3" fill="url(#mg)"/><rect x="276" y="86" width="16" height="78" rx="3" fill="url(#mg)"/><rect x="112" y="82" width="176" height="86" rx="9" fill="url(#mg)" stroke="' + shade(hex, -.4) + '"/></g>' +
                photoG('ps', '<rect x="121" y="91" width="158" height="68" rx="4"/>', 121, 91, 158, 68, st.photo, true) + '<rect x="121" y="91" width="158" height="68" rx="4" fill="none" stroke="rgba(0,0,0,.25)"/>';
            hint = st.photo ? '' : 'Fotoğrafınızı yükleyin — plakaya siyah-beyaz baskı yapılır.';
        } else if (k === 'text' && sh === 'beads' || k === 'stones') {
            var sc = st.stone || '#2b2b2b', N = 26, beads = '', rx = 128, ry = 74, cxx = 200, cyy = 100;
            for (var i = 0; i < N; i++) { var th = Math.PI / 2 + (i + .5) * 2 * Math.PI / N; beads += '<circle cx="' + (cxx + rx * Math.cos(th)).toFixed(1) + '" cy="' + (cyy + ry * Math.sin(th)).toFixed(1) + '" r="13" fill="url(#bg)"/>'; }
            var letters = k === 'text' ? (st.letters || '').trim() : '';
            svg = '<g filter="url(#ds)">' + beads + '<rect x="190" y="182" width="20" height="14" rx="3" fill="url(#mg)"/><circle cx="200" cy="168" r="11" fill="url(#bg)"/>' +
                '<path d="M192 196 L188 238 L212 238 L208 196Z" fill="' + shade(sc, -.2) + '"/><path d="M196 198 V238 M200 198 V238 M204 198 V238" stroke="' + shade(sc, .25) + '" stroke-opacity=".5"/><rect x="190" y="182" width="20" height="14" rx="3" fill="url(#mg)"/></g>' +
                (letters ? '<text x="200" y="189.5" font-size="11" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="' + shade(hex, -.65) + '" font-family="\'Playfair Display\',serif">' + esc(letters.toLocaleUpperCase('tr')) + '</text>' : '');
            if (k === 'text') { svg += '<text class="fit" data-max="150" x="200" y="100" font-size="36"' + tAttr + ' fill="url(#mg)" stroke="' + shade(hex, -.45) + '" stroke-width=".6" filter="url(#ds)"' + op + '>' + esc(label) + '</text>'; hint = empty ? 'İsminizi ve püskül harflerini yazın.' : ''; }
            defs += bgrad('bg', sc);
        }
        return { svg: '<svg viewBox="0 0 400 250" role="img" aria-label="Canlı önizleme"><defs>' + defs + '</defs>' + svg + '</svg>', hint: hint };
    }
    function bindPreview(p) {
        var box = $('#product-preview'), form = $('#product-form'); if (!box || !form) { return; }
        var cfg = previewCfg(p), stage = $('.pv-stage', box), cap = $('.pv-cap', box), hintEl = $('.pv-hint', box);
        var GLY = { 'Defne': '❧', 'Sonsuzluk': '∞', 'Kalp': '♥', 'Yıldız': '★', 'Hayat Ağacı': '✿', 'Düz': '' };
        function state() {
            var st = { chain: 45, scale: 1, hex: '#d4af37', placeholder: '' }, caps = [];
            var texts = $$('.option-group[data-type=text]:not([data-side]) input', form);
            var tl = $('.option-group[data-side=L][data-type=text]:not([hidden]) input', form), tr = $('.option-group[data-side=R][data-type=text]:not([hidden]) input', form); st.sel = {};
            ['L', 'R'].forEach(function (sd) { var rr = $('.option-group[data-side=' + sd + '][data-type=select] input:checked', form); if (rr) { var t = rr.dataset.text || ''; st.sel[sd] = /foto/i.test(t) ? 'photo' : /yaz/i.test(t) ? 'text' : 'plain'; } });
            if (tl) { st.textL = tl.value; } if (tr) { st.textR = tr.value; }
            ['L', 'R'].forEach(function (sd) { var im = $('.option-group[data-side=' + sd + '][data-type=file]:not([hidden]) .dropzone-filled:not([hidden]) .dz-thumb', form); if (im) { st['photo' + sd] = im.src; } });
            st.slots = {};
            $$('.option-group[data-slot]', form).forEach(function (g) {
                var sv = st.slots[g.dataset.slot] = {}, ty = g.dataset.type, ip = $('input:not([type=radio])', g);
                if (ty === 'file') { var im2 = $('.dropzone-filled:not([hidden]) .dz-thumb', g); if (im2) { sv.photo = im2.src; } } else if (ty === 'date') { sv.date = ip ? ip.value : ''; } else if (ip) { sv.text = ip.value; }
            });
            if (texts[0]) { st.name = texts[0].value; st.placeholder = texts[0].placeholder.replace(/^Örn[.:]*\s*/i, ''); }
            if (texts[1]) { st.letters = texts[1].value; }
            var dt = $('.option-group[data-type=date] input', form); if (dt) { st.date = dt.value; }
            var fi = $('.option-group[data-type=file]:not([data-side]) .dropzone-filled:not([hidden]) .dz-thumb', form); if (fi) { st.photo = fi.src; }
            $$('.option-group', form).forEach(function (g) {
                var r = $('input[type=radio]:checked', g); if (!r) { return; }
                var lab = g.dataset.label || '', role = g.dataset.role, txt = r.dataset.text || '';
                caps.push([lab, txt]);
                if (role === 'metal') { st.hex = r.dataset.hex || st.hex; }
                else if (role === 'stone') { st.stone = r.dataset.hex; if (cfg.kind === 'stones' || cfg.shape === 'beads') { st.hex = st.hex === '#d4af37' ? '#c9a227' : st.hex; } }
                else if (role === 'font') { st.font = FONT[r.dataset.font] || FONT.klasik; }
                else if (role === 'none') { }
                else if (role === 'chain' || /zincir/i.test(lab)) { st.chain = parseInt(txt, 10) || 45; }
                else if (role === 'size' || /çap|cap|ölçü/i.test(lab)) { st.scale = ({ 18: .86, 21: 1, 25: 1.15 })[parseInt(txt, 10)] || 1; }
                else if (/kapak/i.test(lab)) { st.glyph = GLY[r.dataset.text.replace(/\s*\(.*$/, '')] || ''; }
            });
            if (cfg.shape === 'strap' && !$('.option-group[data-role=metal]', form)) { st.hex = '#c4c8ce'; }
            st.caps = caps; return st;
        }
        function showHide() {
            ['L', 'R'].forEach(function (sd) { var sel = $('.option-group[data-side=' + sd + '][data-type=select]', form), prev = sel; if (!sel) { return; } $$('.option-group[data-show^="' + sd + ':"]', form).forEach(function (g) { if (prev.nextElementSibling !== g) { prev.parentNode.insertBefore(g, prev.nextSibling); } prev = g; }); });
            $$('.option-group[data-show]', form).forEach(function (g) {
                var a = g.dataset.show.split(':'), r = $('.option-group[data-side=' + a[0] + '][data-type=select] input:checked', form), t = r ? (r.dataset.text || '') : '';
                g.hidden = !(a[1] === 'photo' ? /foto/i.test(t) : /yaz/i.test(t));
            });
        }
        function refresh() {
            showHide(); var st = state(), out = drawPreview(cfg, st);
            stage.innerHTML = out.svg; hintEl.textContent = out.hint; hintEl.hidden = !out.hint;
            $$('text.fit', stage).forEach(function (t) {
                var max = parseFloat(t.dataset.max) || 300, fs = parseFloat(t.getAttribute('font-size')), w = 0;
                try { w = t.getBBox().width; } catch (e) { }
                if (w > max) { t.setAttribute('font-size', (fs * max / w).toFixed(1)); }
            });
            cap.innerHTML = st.caps.map(function (c) { return '<span><b>' + esc(c[0].replace(/\s*\(.*$/, '')) + ':</b> ' + esc(c[1]) + '</span>'; }).join('');
            $$('[data-fontbtn]', form).forEach(function (s) { s.textContent = (st.name || '').trim() || s.dataset.fontbtn; });
        }
        form.addEventListener('input', refresh); form.addEventListener('change', refresh);
        $$('[data-dropzone]', form).forEach(function (z) { new MutationObserver(refresh).observe(z, { attributes: true, subtree: true, attributeFilter: ['hidden', 'src'] }); });
        if (document.fonts && document.fonts.ready) { document.fonts.ready.then(refresh); }
        refresh();
    }

    /* ---------- Görsel düzenleyicinin kaydettiği yazı / görsel değişiklikleri ---------- */
    function applyOverrides() {
        var T = S.texts || {}, I = S.imgs || {};
        function run() {
            var tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { var pn = n.parentNode; return !pn || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(pn.nodeName) || (pn.closest && pn.closest('svg,#st-note')) ? 2 : 1; } }), n, list = [];
            while ((n = tw.nextNode())) { list.push(n); }
            list.forEach(function (n) {
                var raw = n.nodeValue, t = raw.trim(); if (!t && !n.__o) { return; }
                var key = n.__o || t;
                if (Object.prototype.hasOwnProperty.call(T, key)) { if (!n.__o) { n.__o = t; } if (t !== T[key]) { n.nodeValue = raw.replace(t, T[key]); } }
            });
            $$('img').forEach(function (im) {
                var k = im.__s || im.getAttribute('src'); if (!k) { return; }
                if (Object.prototype.hasOwnProperty.call(I, k)) { if (!im.__s) { im.__s = k; } if (im.getAttribute('src') !== I[k]) { im.setAttribute('src', I[k]); } }
            });
        }
        run();
        if (Object.keys(T).length || Object.keys(I).length) {
            var tm; new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(run, 60); }).observe(document.body, { childList: true, subtree: true });
        }
    }

    /* ---------- Esnek bloklar (banner, görsel, video, ürün kartları, yorum, SSS…) ---------- */
    var EDIT = /[?&]edit=1/.test(location.search);
    function pageKey() {
        var p = location.pathname; if (p.indexOf(B) === 0) { p = p.slice(B.length); }
        p = p.replace(/\/index\.html$/, '').replace(/^\/+|\/+$/g, '');
        if (!p) { return 'home'; }
        if (p === 'urun' || p.indexOf('urun/') === 0) {
            var sl = p === 'urun' ? (new URLSearchParams(location.search).get('s') || '') : p.slice(5);
            return sl && S && S.blocks && S.blocks['urun/' + sl] ? 'urun/' + sl : 'urun';
        }
        if (p === 'sayfa') { return 'sayfa/' + (new URLSearchParams(location.search).get('s') || ''); }
        return p;
    }
    window.__stPage = pageKey;
    var bkId = function (b) { return esc(b.id); };
    function bkWrap(b, cls, inner) { return '<section class="bk bk-' + b.type + (cls ? ' ' + cls : '') + '" data-bk="' + bkId(b) + '">' + inner + '</section>'; }
    function bkBox(b, full, inner) { return bkWrap(b, full ? 'bk-full' : '', full ? inner : '<div class="container">' + inner + '</div>'); }
    function bkPh(b, msg) { return EDIT ? bkWrap(b, '', '<div class="container"><div class="bk-ph">' + esc(msg) + '</div></div>') : ''; }
    function bkBtn(b) { return b.btn ? '<a class="btn btn-primary" href="' + esc(url(b.link)) + '">' + esc(b.btn) + '</a>' : ''; }
    function bkBg(im, ov) { var o = Math.max(0, Math.min(85, +ov || 0)) / 100; return im ? 'background:linear-gradient(rgba(0,0,0,' + o + '),rgba(0,0,0,' + o + ')),url(\'' + String(im).replace(/'/g, '%27') + '\') center/cover;' : ''; }
    function embedUrl(u) {
        u = String(u || '').trim(); var m;
        if ((m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/))) { return 'https://www.youtube-nocookie.com/embed/' + m[1]; }
        if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/))) { return 'https://player.vimeo.com/video/' + m[1]; }
        return '';
    }
    var BK = {
        banner: function (b) {
            var im = b.image ? img(b.image) : ''; if (!im && !b.title && !EDIT) { return ''; }
            var inner = '<div class="bk-banner-box bk-h-' + (b.height || 'm') + ' bk-al-' + (b.align || 'left') + '" style="' + esc(bkBg(im, b.overlay)) + '" data-st-img="blk:' + bkId(b) + '.image"><div class="bk-banner-in">' + (b.title ? '<h2>' + nl2br(b.title) + '</h2>' : '') + (b.text ? '<p>' + nl2br(b.text) + '</p>' : '') + bkBtn(b) + '</div></div>';
            return bkBox(b, b.full, inner);
        },
        image: function (b) {
            var im = b.image ? img(b.image) : ''; if (!im) { return bkPh(b, 'Görsel eklemek için bu alana tıklayın'); }
            var t = '<img src="' + esc(im) + '" alt="' + esc(b.alt || '') + '" loading="lazy">'; if (b.link) { t = '<a href="' + esc(url(b.link)) + '">' + t + '</a>'; }
            return bkBox(b, b.full, '<figure class="bk-fig" data-st-img="blk:' + bkId(b) + '.image">' + t + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>');
        },
        video: function (b) {
            var emb = embedUrl(b.src), src = b.src ? img(b.src) : ''; if (!src) { return bkPh(b, 'Video eklemek için bağlantı girin (YouTube, Vimeo veya .mp4)'); }
            var v = emb ? '<iframe src="' + esc(emb) + '" title="' + esc(b.caption || 'Video') + '" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>'
                : '<video src="' + esc(src) + '"' + (b.poster ? ' poster="' + esc(img(b.poster)) + '"' : '') + (b.autoplay ? ' autoplay muted loop playsinline' : ' controls playsinline') + ' preload="metadata"></video>';
            return bkBox(b, false, '<div class="bk-vid' + (emb ? ' emb' : '') + '">' + v + '</div>' + (b.caption ? '<p class="bk-cap">' + esc(b.caption) + '</p>' : ''));
        },
        text: function (b) {
            if (!b.title && !b.text) { return bkPh(b, 'Yazı eklemek için bu alana tıklayın'); }
            return bkWrap(b, 'bk-bg-' + (b.bg || 'none'), '<div class="container"><div class="bk-txt bk-al-' + (b.align || 'left') + '">' + (b.title ? '<h2 class="section-title">' + esc(b.title) + '</h2>' : '') + String(b.text || '').split(/\n{2,}/).filter(Boolean).map(function (x) { return '<p>' + nl2br(x) + '</p>'; }).join('') + bkBtn(b) + '</div></div>');
        },
        products: function (b) {
            var act = P.filter(function (p) { return p.active; }), n = Math.max(1, Math.min(12, +b.count || 4)), list = [], src = b.source || 'featured';
            if (src === 'manual') { list = (b.ids || []).map(function (id) { return act.filter(function (p) { return p.id === id; })[0]; }).filter(Boolean); }
            else if (src.indexOf('cat:') === 0) { var sl = src.slice(4); list = act.filter(function (p) { var c = S.cats.filter(function (x) { return x.slug === p.category; })[0]; return p.category === sl || (c && c.parent === sl); }); }
            else if (src === 'new') { list = act.slice().reverse(); }
            else if (src === 'sale') { list = act.filter(function (p) { return p.compare > p.price; }); }
            else if (src.indexOf('occ:') === 0) { var oc = src.slice(4); list = act.filter(function (p) { return (p.occasions || []).indexOf(oc) > -1; }); }
            else { list = act.filter(function (p) { return p.featured; }); if (list.length < n) { act.forEach(function (p) { if (list.indexOf(p) < 0) { list.push(p); } }); } }
            if (src !== 'manual') { list = list.slice(0, n); } if (!list.length) { return bkPh(b, src === 'manual' ? 'Seçtiğiniz ürünler yayında değil veya hiç ürün seçilmedi' : 'Bu seçimde gösterilecek ürün yok'); }
            var cols = Math.max(2, Math.min(5, +b.cols || 4));
            return bkBox(b, false, '<div class="section-header"><h2 class="section-title">' + esc(b.title || '') + '</h2>' + (b.linkText ? '<a class="section-link" href="' + esc(url(b.link || '/urunler/')) + '">' + esc(b.linkText) + '</a>' : '') + '</div><div class="product-grid bk-cols-' + cols + '">' + list.map(card).join('') + '</div>');
        },
        reviews: function (b) {
            var rs = (S.reviews || []).filter(function (r) { return r.text && (!b.pid || r.pid === b.pid); }).sort(function (x, y) { return (y.stars - x.stars) || (y.text.length - x.text.length); }).slice(0, Math.max(1, Math.min(9, +b.count || 3)));
            if (!rs.length) { return bkPh(b, 'Gösterilecek gerçek yorum yok (Yorumlar sayfasından yorum ekleyin)'); }
            return bkBox(b, false, '<div class="section-header"><h2 class="section-title">' + esc(b.title || 'Müşteri Yorumları') + '</h2></div><div class="reviews-grid">' + rs.map(function (r) { return reviewCard(r, true); }).join('') + '</div>');
        },
        imagetext: function (b) {
            var im = b.image ? img(b.image) : '';
            return bkBox(b, false, '<div class="bk-it bk-side-' + (b.side === 'right' ? 'right' : 'left') + '"><div class="bk-it-img" data-st-img="blk:' + bkId(b) + '.image">' + (im ? '<img src="' + esc(im) + '" alt="" loading="lazy">' : '<div class="bk-ph">Görsel ekleyin</div>') + '</div><div class="bk-it-txt">' + (b.title ? '<h2 class="section-title">' + esc(b.title) + '</h2>' : '') + (b.text ? '<p>' + nl2br(b.text) + '</p>' : '') + bkBtn(b) + '</div></div>');
        },
        gallery: function (b) {
            var ims = (b.images || []).filter(Boolean); if (!ims.length) { return bkPh(b, 'Galeri için görseller ekleyin'); }
            return bkBox(b, false, (b.title ? '<div class="section-header"><h2 class="section-title">' + esc(b.title) + '</h2></div>' : '') + '<div class="bk-gal bk-cols-' + Math.max(2, Math.min(4, +b.cols || 3)) + '">' + ims.map(function (u) { return '<img src="' + esc(img(u)) + '" alt="" loading="lazy">'; }).join('') + '</div>');
        },
        faq: function (b) {
            var it = String(b.items || '').split(/\n/).map(function (l) { var i = l.indexOf('|'); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : null; }).filter(Boolean);
            if (!it.length) { return bkPh(b, 'Sık sorulan sorular için soru|cevap satırları ekleyin'); }
            return bkBox(b, false, '<div class="bk-faqi">' + (b.title ? '<h2 class="section-title">' + esc(b.title) + '</h2>' : '') + it.map(function (x) { return '<details><summary>' + esc(x[0]) + '</summary><p>' + nl2br(x[1]) + '</p></details>'; }).join('') + '</div>');
        },
        occasions: function (b) {
            var oc = (S.occasions || []).filter(function (o) { return act0().some(function (p) { return (p.occasions || []).indexOf(o.id) > -1; }); }); if (!oc.length) { return bkPh(b, 'Hediye kategorileri için ürünlere "kime hediye" seçin'); }
            return bkBox(b, false, '<div class="section-header"><h2 class="section-title">' + esc(b.title || 'Kime hediye arıyorsunuz?') + '</h2></div><div class="occ-grid">' + oc.map(function (o) { return '<a class="occ-tile" href="' + B + '/urunler/?hediye=' + encodeURIComponent(o.slug) + '"><span>' + esc(o.emoji || '🎁') + '</span><b>' + esc(o.name) + '</b></a>'; }).join('') + '</div>');
        },
        insta: function (b) {
            var ims = (b.images || []).filter(Boolean), ig = S.settings.instagram, h = b.handle || (ig && ig !== '#' ? ig.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, '') : '');
            if (!ims.length) { return bkPh(b, 'Instagram bölümü için görseller ekleyin'); }
            return bkBox(b, false, '<div class="section-header"><h2 class="section-title">' + esc(b.title || 'Instagram') + '</h2>' + (h ? '<p class="section-sub">' + esc(h) + '</p>' : '') + '</div><div class="bk-insta">' + ims.slice(0, 8).map(function (u) { return '<a href="' + esc(ig && ig !== '#' ? ig : '#') + '" target="_blank" rel="noopener"><img src="' + esc(img(u)) + '" alt="" loading="lazy"></a>'; }).join('') + '</div>' + (ig && ig !== '#' ? '<p style="text-align:center;margin-top:14px"><a class="btn btn-outline btn-sm" href="' + esc(ig) + '" target="_blank" rel="noopener">Instagram\'da takip et</a></p>' : ''));
        },
        spacer: function (b) { return bkWrap(b, '', '<div style="height:' + Math.max(8, Math.min(240, +b.height || 40)) + 'px"></div>'); },
        html: function (b) { return b.code ? bkBox(b, false, '<div class="bk-html">' + b.code + '</div>') : bkPh(b, 'Özel HTML kodu ekleyin'); }
    };
    window.__stBlock = function (b) { return BK[b.type] ? BK[b.type](b) : ''; };
    function baseOrder(key, blocks) {
        var out = [], home = key === 'home';
        function bs(slot) { blocks.forEach(function (b) { if ((b.slot || 'bottom') === slot) { out.push('bk:' + b.id); } }); }
        if (home) { bs('top'); ['hero', 'cats', 'trust', 'best', 'banners', 'reviews'].forEach(function (k) { out.push('sec:' + k); bs('after-' + k); }); bs('bottom'); }
        else { bs('top'); out.push('sec:page'); bs('bottom'); }
        blocks.forEach(function (b) { if (out.indexOf('bk:' + b.id) < 0) { out.push('bk:' + b.id); } });
        return out;
    }
    function orderOf(key, blocks) {
        var base = baseOrder(key, blocks), seen = {}, lay = ((S.layout || {})[key] || []).filter(function (k) { if (base.indexOf(k) < 0 || seen[k]) { return false; } seen[k] = 1; return true; });
        if (lay.length < 2) { return base; }
        var out = base.slice(), i = 0; base.forEach(function (k, p) { if (seen[k]) { out[p] = lay[i++]; } });
        return out;
    }
    function placeBlocks() {
        var key = pageKey(), list = (S.blocks && S.blocks[key]) || [], main = $('main'); if (!main) { return; }
        var home = !!$('.hero'), secs = home ? $$('main > section') : [], idx = { hero: 0, cats: 1, trust: 2, best: 3, banners: 4, reviews: 5 }, last = {};
        list.forEach(function (b) {
            if (b.hidden || !BK[b.type]) { return; }
            var html; try { html = BK[b.type](b); } catch (e) { html = ''; } if (!html) { return; }
            var t = document.createElement('div'); t.innerHTML = html; var node = t.firstChild, slot = b.slot || 'bottom', ref = null;
            if (home && slot.indexOf('after-') === 0) { ref = secs[idx[slot.slice(6)]]; }
            if (ref) { var at = last[slot] || ref; at.parentNode.insertBefore(node, at.nextSibling); last[slot] = node; return; }
            if (slot === 'top') {
                var hd = !home && ($('main .page-header') || $('main .breadcrumb'));
                var at2 = last.top || hd; if (at2) { at2.parentNode.insertBefore(node, at2.nextSibling); } else { main.insertBefore(node, main.firstChild); }
                last.top = node; return;
            }
            main.appendChild(node);
        });
        /* Kayıtlı sıralamayı uygula (hazır bölümler dahil) */
        var ord = orderOf(key, list), els = [];
        ord.forEach(function (k) { var e = k.indexOf('bk:') === 0 ? main.querySelector('[data-bk="' + k.slice(3) + '"]') : (k.indexOf('sec:') === 0 && k !== 'sec:page' ? main.querySelector('[data-sec="' + k.slice(4) + '"]') : null); if (e && e.parentNode === main && els.indexOf(e) < 0) { els.push(e); } });
        if (els.length > 1) {
            var marks = Array.prototype.filter.call(main.children, function (c) { return els.indexOf(c) > -1; }).map(function (c) { var m = document.createComment(''); main.insertBefore(m, c); return m; });
            els.forEach(function (e, i) { main.replaceChild(e, marks[i]); });
        }
    }
    function applyTheme() {
        var q = (location.search.match(/[?&]theme=([a-z0-9]+)/) || [])[1], th = q || S.live || 'a'; S.theme = th;
        if (th !== 'a' && S.themes && S.themes[th]) {
            var T = S.themes[th]; S.texts = T.texts || {}; S.imgs = T.imgs || {}; S.blocks = T.blocks || {}; S.layout = T.layout || {}; S.style = T.style || {};
            S.cms = Object.assign({}, S.cms, T.cms || {}); S.cms.hide = Object.assign({}, (T.cms || {}).hide || {});
            S.cats.forEach(function (c) { if (T.catImg && Object.prototype.hasOwnProperty.call(T.catImg, c.slug)) { c.image = T.catImg[c.slug]; } });
        }
        var st = S.style || {}, css = '';
        if (/^#[0-9a-f]{6}$/i.test(st.accent || '')) { css += '--gold:' + st.accent + ';--gold-dark:' + shade(st.accent, -.18) + ';--gold-light:' + shade(st.accent, .45) + ';'; }
        if (/^#[0-9a-f]{6}$/i.test(st.cream || '')) { css += '--cream:' + st.cream + ';--cream-dark:' + shade(st.cream, -.04) + ';'; }
        if (/^#[0-9a-f]{6}$/i.test(st.dark || '')) { css += '--black:' + st.dark + ';'; }
        if (st.radius !== undefined && st.radius !== '' && !isNaN(+st.radius)) { css += '--radius:' + (+st.radius) + 'px;--radius-sm:' + Math.round(+st.radius * .66) + 'px;'; }
        var old = document.getElementById('st-theme'); if (old) { old.remove(); }
        if (css) { var el = document.createElement('style'); el.id = 'st-theme'; el.textContent = ':root{' + css + '}'; document.head.appendChild(el); }
    }

    /* Renk kutucuğu: üzerine gelince / dokununca kartın görselini değiştir */
    (function () {
        var orig = null;
        function media(d) { var c = d.closest('.product-card'); return c && c.querySelector('.product-card-media img'); }
        document.addEventListener('mouseover', function (e) { var d = e.target.closest && e.target.closest('.color-dot[data-img]'); if (!d) { return; } var im = media(d); if (!im) { return; } if (!im.hasAttribute('data-orig')) { im.setAttribute('data-orig', im.getAttribute('src')); } im.setAttribute('src', d.getAttribute('data-img')); });
        document.addEventListener('mouseout', function (e) { var d = e.target.closest && e.target.closest('.color-dot[data-img]'); if (!d) { return; } var im = media(d); if (im && im.hasAttribute('data-orig')) { im.setAttribute('src', im.getAttribute('data-orig')); } });
        document.addEventListener('click', function (e) { var d = e.target.closest && e.target.closest('.color-dot[data-img]'); if (!d) { return; } var im = media(d); if (im) { if (!im.hasAttribute('data-orig')) { im.setAttribute('data-orig', im.getAttribute('src')); } im.setAttribute('src', d.getAttribute('data-img')); } });
        document.addEventListener('change', function (e) {
            var r = e.target; if (!r || r.type !== 'radio' || !r.getAttribute('data-img') || !r.checked) { return; }
            var gi = document.getElementById('gallery-image'); if (!gi) { return; }
            gi.setAttribute('src', r.getAttribute('data-img')); if (gi.removeAttribute) { gi.removeAttribute('srcset'); }
            Array.prototype.forEach.call(document.querySelectorAll('.gallery-thumb.active'), function (t) { t.classList.remove('active'); });
        });
    })();

    /* ---------- Başlat ---------- */
    function loadScript(src) { return new Promise(function (ok) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ok; document.body.appendChild(s); }); }
    function reveal() { document.documentElement.classList.remove('st-wait'); }

    (function () { try { if (EDIT && window.parent !== window && window.parent.__stDraft) { var d = window.parent.__stDraft(); if (d) { return Promise.resolve(JSON.parse(JSON.stringify(d))); } } } catch (e) { } return Promise.all([loadState().catch(function () { return null; }), fetch(B + '/data/store.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })]).then(function (x) {
        var local = x[0], rm = x[1], m = {}; try { m = JSON.parse(localStorage.getItem('sa-sync') || '{}'); } catch (e) { }
        if (rm && rm.state && rm.state.v === 3 && !(local && m.dirty)) { return rm.state; }
        return local;
    }); })().then(function (saved) {
        S = merge(D, saved); try { applyTheme(); } catch (e) { if (window.console) { console.error(e); } } P = S.products; S.reviews = S.reviews || []; P.forEach(function (p) { var rs = S.reviews.filter(function (r) { return r.pid === p.id; }); p.rc = rs.length; p.rating = rs.length ? Math.round(rs.reduce(function (a, r) { return a + (Number(r.stars) || 0); }, 0) / rs.length * 10) / 10 : 0; }); P.forEach(function (p) { p.options = p.options || []; p.images = p.images || []; p.features = p.features || []; p.highlights = p.highlights || []; p.tabFeatures = p.tabFeatures || []; p.tabShipping = p.tabShipping || []; p.tabReturn = p.tabReturn || []; bySlug[p.id] = p; });
        try {
            chrome();
            if ($('#product-root')) { productPage(); }
            else if ($('.listing-layout')) { listing(); }
            else if ($('.hero')) { home(); }
            else if ($('.cart-page')) { renderCart(); }
            else if ($('#page-root')) { pageView(); }
            else if ($('#fav-root')) { favPage(); } else if ($('#track-root')) { trackPage(); }
            paintFav(); cartReminder();
            placeBlocks();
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
        if (pageProduct) { try { bindPreview(pageProduct); } catch (e) { if (window.console) { console.error(e); } } }
        try { applyOverrides(); } catch (e) { if (window.console) { console.error(e); } }
        reveal();
    }).catch(reveal);
})();
