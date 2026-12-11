/* SteelArt önizleme — statik mağaza katmanı
 * PHP uygulamasının sunucu tarafı işlerini (filtreleme, sepet, admin düzenlemeleri) tarayıcıda yapar. */
(function () {
    'use strict';
    var D = window.STORE || { base: '', products: [], cats: [] };
    var B = D.base;
    var CART_KEY = 'steelart-static-cart';
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var money = function (n) { return Number(n || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var bySlug = {}, byId = {};
    D.products.forEach(function (p) { bySlug[p.slug] = p; byId[p.id] = p; });

    /* ---------- Sepet (localStorage) ---------- */
    function getCart() { try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch (e) { return []; } }
    function setCart(c) {
        try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch (e) { return false; }
        paintCount(); return true;
    }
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
                    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
                    ok(c.toDataURL('image/jpeg', 0.8));
                };
                im.onerror = function () { ok(''); };
                im.src = fr.result;
            };
            fr.onerror = function () { ok(''); };
            fr.readAsDataURL(file);
        });
    }

    var state = null; // admin (IndexedDB) verisi
    function eff(p) { // admin düzenlemesi uygulanmış ürün
        var o = {}; for (var k in p) { o[k] = p[k]; }
        var a = state && state.byId[p.slug];
        if (a) {
            if (a.name) { o.name = a.name; }
            if (a.price !== '' && a.price != null && !isNaN(Number(a.price))) { o.price = Number(a.price); }
            if (a.stock !== '' && a.stock != null && !isNaN(Number(a.stock))) { o.stock = Number(a.stock); }
            if (a.image) { o.img = a.image; }
            if (typeof a.badge === 'string') { o.badge = a.badge; }
            if (a.description) { o.short = a.description; }
            if (a.category) { o.catName = a.category; }
            o.active = a.active !== false;
        } else { o.active = true; }
        return o;
    }

    function addToCart(fd) {
        var p = byId[parseInt(fd.get('product_id'), 10)];
        if (!p) { return Promise.resolve({ ok: false, errors: ['Ürün bulunamadı.'] }); }
        var e = eff(p);
        if (e.stock <= 0) { return Promise.resolve({ ok: false, errors: ['Bu ürün şu an stokta yok.'] }); }
        var qty = Math.max(1, Math.min(99, parseInt(fd.get('quantity'), 10) || 1));
        qty = Math.min(qty, Math.max(1, e.stock));
        var form = $('#product-form');
        var custom = [], mod = 0, errors = [], jobs = [];
        if (form && String(form.querySelector('[name=product_id]').value) === String(p.id)) {
            $$('.option-group', form).forEach(function (g) {
                var type = g.dataset.type;
                var label = ($('.option-label', g) || {}).textContent || '';
                label = label.replace(/\s*\*\s*$/, '').trim();
                var req = !!$('[required],[data-required]', g);
                if (type === 'file') {
                    var f = $('input[type=file]', g), file = f && f.files && f.files[0];
                    if (file) {
                        jobs.push(shrink(file).then(function (url) { custom.push({ label: label, type: 'file', value: url }); }));
                    } else if (req) { errors.push('"' + label + '" için fotoğraf yüklemelisiniz.'); }
                } else if (type === 'color' || type === 'select') {
                    var r = $('input[type=radio]:checked', g);
                    if (r) {
                        var lab = r.closest('label');
                        var name = ($('.swatch-name', lab) || $('span', lab) || {}).textContent || '';
                        var sub = $('.swatch-sub', lab);
                        var dot = $('.swatch-dot', lab);
                        var c = dot ? (dot.getAttribute('style') || '').replace(/.*--c:\s*([^;]+).*/, '$1') : '';
                        mod += parseFloat(r.dataset.price) || 0;
                        var txt = name.replace(/\s+/g, ' ').trim();
                        if (type === 'select') { txt = txt.replace(/\s*[+−-]?[\d.,]+\s*TL\s*$/, '').trim(); }
                        custom.push({ label: label, type: type, value: txt + (sub ? ' ' + sub.textContent.trim() : ''), color: c });
                    } else if (req) { errors.push('"' + label + '" seçmelisiniz.'); }
                } else {
                    var inp = $('input', g), v = inp ? inp.value.trim() : '';
                    if (v) { custom.push({ label: label, type: type, value: v }); }
                    else if (req) { errors.push('"' + label + '" alanını doldurmalısınız.'); }
                }
            });
        }
        if (errors.length) { return Promise.resolve({ ok: false, errors: errors }); }
        return Promise.all(jobs).then(function () {
            var price = Math.round((e.price + mod) * 100) / 100;
            var cart = getCart();
            var sig = p.slug + '|' + custom.map(function (c) { return c.label + '=' + (c.type === 'file' ? c.value.length : c.value); }).join('|');
            var key = 's' + sig.split('').reduce(function (h, ch) { return (h * 31 + ch.charCodeAt(0)) | 0; }, 7);
            var ex = cart.filter(function (i) { return i.key === key; })[0];
            if (ex) { ex.quantity = Math.min(99, ex.quantity + qty); ex.price = price; }
            else { cart.push({ key: key, slug: p.slug, name: e.name, price: price, quantity: qty, image: e.img, customization: custom }); }
            if (!setCart(cart)) { return { ok: false, errors: ['Sepet kaydedilemedi (tarayıcı depolama alanı dolu olabilir). Daha küçük bir fotoğraf deneyin.'] }; }
            return { ok: true, count: cartCount(), message: '"' + e.name + '" sepete eklendi.', redirect: B + '/sepet/' };
        });
    }

    var realFetch = window.fetch;
    window.fetch = function (url, opts) {
        if (String(url).indexOf('/sepet/ekle') !== -1) {
            return addToCart(opts.body).then(function (r) {
                return new Response(JSON.stringify(r), { status: 200, headers: { 'Content-Type': 'application/json' } });
            });
        }
        return realFetch.apply(this, arguments);
    };

    // "Hemen Satın Al": main.js doğrulamasından sonra sepete ekleyip sepete git
    var pf = $('#product-form');
    if (pf) {
        pf.addEventListener('submit', function (e) {
            if (e.defaultPrevented) { return; }
            e.preventDefault();
            var fd = new FormData(pf);
            addToCart(fd).then(function (r) {
                if (r.ok) { location.href = B + '/sepet/'; return; }
                var box = $('#form-errors');
                if (box) { box.innerHTML = '<ul>' + r.errors.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>'; box.hidden = false; }
            });
        });
    }

    /* ---------- Sepet sayfası ---------- */
    function renderCart() {
        var page = $('.cart-page');
        if (!page) { return; }
        var items = getCart();
        if (!items.length) { return; } // sunucu çıktısı zaten "sepet boş"
        var total = items.reduce(function (s, i) { return s + i.price * i.quantity; }, 0);
        var html = '<h1 class="cart-title">Sepetim</h1><div class="cart-layout"><div class="cart-items">';
        items.forEach(function (i) {
            var thumb = i.image ? '<img src="' + esc(i.image) + '" alt="">' : '<span class="img-placeholder"></span>';
            var opts = (i.customization || []).map(function (c) {
                var v = c.type === 'file'
                    ? '<a href="' + esc(c.value) + '" target="_blank" rel="noopener" class="cart-photo"><img src="' + esc(c.value) + '" alt="Yüklenen fotoğraf"></a>'
                    : (c.color ? '<span class="color-dot" style="background:' + esc(c.color) + '"></span> ' : '') + esc(c.value);
                return '<li><strong>' + esc(c.label) + ':</strong> ' + v + '</li>';
            }).join('');
            html += '<div class="cart-item"><a class="cart-thumb" href="' + B + '/urun/' + esc(i.slug) + '/">' + thumb + '</a>' +
                '<div class="cart-info"><h3><a href="' + B + '/urun/' + esc(i.slug) + '/">' + esc(i.name) + '</a></h3>' +
                (opts ? '<ul class="cart-options">' + opts + '</ul>' : '') +
                '<div class="cart-controls"><form class="inline-form" data-cart-update="' + esc(i.key) + '">' +
                '<input type="number" value="' + i.quantity + '" min="0" max="99" aria-label="Adet"> <button type="submit" class="btn btn-sm btn-soft">Güncelle</button></form>' +
                '<button type="button" class="link-danger" data-cart-remove="' + esc(i.key) + '">Kaldır</button></div></div>' +
                '<div class="cart-line-price">' + money(i.price * i.quantity) + ' TL' +
                (i.quantity > 1 ? '<small>' + money(i.price) + ' TL × ' + i.quantity + '</small>' : '') + '</div></div>';
        });
        html += '</div><aside class="cart-summary"><h3>Sipariş Özeti</h3>' +
            '<div class="sum-row"><span>Ara Toplam</span><span>' + money(total) + ' TL</span></div>' +
            '<div class="sum-row free"><span>Kargo</span><span>Ücretsiz</span></div>' +
            '<div class="sum-row total"><span>Toplam</span><span>' + money(total) + ' TL</span></div>' +
            '<button type="button" class="btn btn-primary btn-full" id="wa-order">WhatsApp ile Sipariş Ver</button>' +
            '<p class="muted small">Önizleme sürümünde ödeme alınmaz; sipariş WhatsApp mesajı olarak hazırlanır.</p>' +
            '<a href="' + B + '/urunler/" class="btn btn-outline btn-full">Alışverişe Devam Et</a></aside></div>';
        page.innerHTML = html;
        $$('[data-cart-update]', page).forEach(function (f) {
            f.addEventListener('submit', function (e) {
                e.preventDefault();
                var q = parseInt($('input', f).value, 10) || 0, c = getCart();
                c = q <= 0 ? c.filter(function (i) { return i.key !== f.dataset.cartUpdate; })
                    : c.map(function (i) { if (i.key === f.dataset.cartUpdate) { i.quantity = Math.min(99, q); } return i; });
                setCart(c); renderCart_reset();
            });
        });
        $$('[data-cart-remove]', page).forEach(function (b) {
            b.addEventListener('click', function () {
                setCart(getCart().filter(function (i) { return i.key !== b.dataset.cartRemove; })); renderCart_reset();
            });
        });
        var wa = $('#wa-order');
        if (wa) {
            wa.addEventListener('click', function () {
                var lines = getCart().map(function (i) {
                    return i.name + ' x' + i.quantity + ' - ' + money(i.price * i.quantity) + ' TL\n' +
                        (i.customization || []).map(function (c) { return c.label + ': ' + (c.type === 'file' ? '(fotoğraf yüklendi)' : c.value); }).join(', ');
                }).join('\n\n');
                window.open('https://wa.me/905535468133?text=' + encodeURIComponent('Merhaba SteelArt, sipariş vermek istiyorum:\n\n' + lines + '\n\nToplam: ' + money(total) + ' TL'), '_blank');
            });
        }
    }
    var emptyHTML = null;
    function renderCart_reset() {
        var page = $('.cart-page');
        if (!getCart().length && emptyHTML) { page.innerHTML = emptyHTML; } else { renderCart(); }
    }

    /* ---------- Listeleme: filtre / sıralama ---------- */
    function slugOfCard(card) {
        var a = $('.product-card-title a', card);
        var m = a && a.getAttribute('href').match(/\/urun\/([^\/?#]+)/);
        return m ? m[1] : '';
    }
    function applyListing() {
        var grid = $('.product-grid');
        if (!grid) { return; }
        var q = new URLSearchParams(location.search);
        var cat = q.get('kategori') || '', term = (q.get('q') || '').toLocaleLowerCase('tr');
        var min = q.get('min') !== null && q.get('min') !== '' ? parseFloat(q.get('min')) : null;
        var max = q.get('max') !== null && q.get('max') !== '' ? parseFloat(q.get('max')) : null;
        var color = (q.get('renk') || '').toLowerCase(), kisisel = q.getAll('kisisel[]'), stok = q.get('stok') === '1';
        var sort = q.get('sirala') || 'onerilen';
        var map = { isim: 'text', foto: 'file', tarih: 'date' };

        // form kontrollerini URL'e göre doldur
        var minI = $('input[name=min]'), maxI = $('input[name=max]');
        if (minI && min !== null) { minI.value = min; }
        if (maxI && max !== null) { maxI.value = max; }
        var lo = $('.range-lo'), hi = $('.range-hi');
        if (lo && min !== null) { lo.value = min; lo.dispatchEvent(new Event('input')); }
        if (hi && max !== null) { hi.value = max; hi.dispatchEvent(new Event('input')); }
        var colorIn = $('#filter-color'); if (colorIn) { colorIn.value = color; }
        $$('.color-filter').forEach(function (b) {
            var on = b.dataset.color.toLowerCase() === color;
            b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        $$('input[name="kisisel[]"]').forEach(function (c) { c.checked = kisisel.indexOf(c.value) !== -1; });
        var st = $('input[name=stok]'); if (st) { st.checked = stok; }
        var ss = $('#sort-select'); if (ss) { ss.value = sort; }
        var hid = $('#filter-form input[name=kategori]');
        if (cat && !hid) { var h = document.createElement('input'); h.type = 'hidden'; h.name = 'kategori'; h.value = cat; $('#filter-form').appendChild(h); }
        if (term && !$('#filter-form input[name=q]')) { var h2 = document.createElement('input'); h2.type = 'hidden'; h2.name = 'q'; h2.value = q.get('q'); $('#filter-form').appendChild(h2); }

        var catInfo = D.cats.filter(function (c) { return c.slug === cat; })[0];
        var cards = $$('.product-card', grid).map(function (el) { return { el: el, p: bySlug[slugOfCard(el)] }; }).filter(function (x) { return x.p; });
        cards.forEach(function (x) { x.e = eff(x.p); });
        var shown = cards.filter(function (x) {
            var e = x.e;
            if (!e.active) { return false; }
            if (cat && !(x.p.cat === cat || x.p.parent === cat)) { return false; }
            if (term && (e.name + ' ' + e.short).toLocaleLowerCase('tr').indexOf(term) === -1) { return false; }
            if (min !== null && e.price < min) { return false; }
            if (max !== null && e.price > max) { return false; }
            if (color && x.p.colors.indexOf(color) === -1) { return false; }
            for (var i = 0; i < kisisel.length; i++) { if (x.p.types.indexOf(map[kisisel[i]]) === -1) { return false; } }
            if (stok && e.stock <= 0) { return false; }
            return true;
        });
        var cmp = {
            'onerilen': function (a, b) { return (b.p.featured - a.p.featured) || (b.p.rc - a.p.rc) || (b.p.id - a.p.id); },
            'fiyat-artan': function (a, b) { return (a.e.price - b.e.price) || (b.p.id - a.p.id); },
            'fiyat-azalan': function (a, b) { return (b.e.price - a.e.price) || (b.p.id - a.p.id); },
            'cok-satan': function (a, b) { return (b.p.rc - a.p.rc) || (b.p.id - a.p.id); },
            'yeni': function (a, b) { return b.p.id - a.p.id; }
        }[sort] || null;
        if (cmp) { shown.sort(cmp); }
        cards.forEach(function (x) { x.el.style.display = 'none'; });
        shown.forEach(function (x) { x.el.style.display = ''; grid.appendChild(x.el); paintCard(x.el, x.e); });

        var heading = catInfo ? catInfo.name : 'Tüm Ürünler';
        var cnt = $('.listing-count'); if (cnt) { cnt.innerHTML = esc(heading) + ' <span>(' + shown.length + ' ürün)</span>'; }
        var h1 = $('.page-header h1'); if (h1) { h1.textContent = heading; }
        $$('.category-list a').forEach(function (a) {
            var m = a.getAttribute('href').match(/kategori=([^&]+)/);
            a.classList.toggle('active', (m ? decodeURIComponent(m[1]) : '') === cat);
        });
        var empty = $('.static-empty');
        if (!shown.length) {
            if (!empty) {
                empty = document.createElement('div'); empty.className = 'empty-state static-empty';
                empty.innerHTML = '<p>Seçtiğiniz filtrelere uygun ürün bulunamadı.</p><a href="' + B + '/urunler/" class="btn btn-primary">Filtreleri Temizle</a>';
                grid.parentNode.insertBefore(empty, grid.nextSibling);
            }
        } else if (empty) { empty.remove(); }
        grid.style.visibility = '';
    }

    function paintCard(el, e) {
        var t = $('.product-card-title a', el); if (t) { t.textContent = e.name; }
        var pr = $('.product-card-price', el); if (pr) { pr.innerHTML = money(e.price) + ' <small>TL</small>'; }
        var img = $('.product-card-media img', el); if (img && e.img) { img.src = e.img; }
        var b = $('.product-badge', el), wrap = $('.product-card-image', el);
        if (e.badge) {
            if (!b) { b = document.createElement('span'); wrap.insertBefore(b, wrap.firstChild); }
            b.className = 'product-badge' + (e.badge === 'Popüler' ? ' popular' : ''); b.textContent = e.badge;
        } else if (b) { b.remove(); }
    }

    /* ---------- Ürün sayfası: admin düzenlemelerini uygula ---------- */
    function applyProduct() {
        var m = location.pathname.match(/\/urun\/([^\/]+)\/?$/);
        if (!m || !bySlug[m[1]]) { return; }
        var p = bySlug[m[1]], e = eff(p);
        var h1 = $('.product-title'); if (h1) { h1.textContent = e.name; }
        document.title = e.name + ' | SteelArt Kuyumculuk';
        var bc = $('.breadcrumb strong'); if (bc) { bc.textContent = e.name; }
        var d = $('.product-desc'); if (d) { d.textContent = e.short; }
        var badge = $('.badge-custom');
        if (badge && typeof e.badge === 'string' && state && state.byId[p.slug]) { /* ürün sayfası rozeti ayrı alan; kart rozetine dokunma */ }
        var box = $('.product-price[data-base]');
        if (box && Math.abs(parseFloat(box.dataset.base) - e.price) > 0.001) {
            box.dataset.base = e.price;
            var r = $('input[type=radio]:checked'); if (r) { r.dispatchEvent(new Event('change', { bubbles: true })); }
            else { var pv = $('#price-value'); if (pv) { pv.textContent = money(e.price); } }
        }
        if (e.img && e.img !== p.img) {
            var gi = $('#gallery-image'); if (gi) { gi.src = e.img; try { var arr = JSON.parse(gi.dataset.images); arr[0] = e.img; gi.dataset.images = JSON.stringify(arr); } catch (x) { } }
            var th = $('.gallery-thumb img'); if (th) { th.src = e.img; }
        }
        if (e.stock <= 0) {
            var add = $('[data-add]'); if (add) { add.disabled = true; }
            var sm = $('.stock-main'); if (sm) { sm.innerHTML = '<span class="dot"></span> Tükendi'; $('.stock-status').classList.add('out'); }
        }
        if (!e.active) {
            var main = $('.product-detail');
            if (main) { main.innerHTML = '<div class="empty-state big"><p>Bu ürün şu an yayında değil.</p><a href="' + B + '/urunler/" class="btn btn-primary">Ürünlere Dön</a></div>'; }
        }
        // Benzer ürün kartları
        $$('.product-card').forEach(function (el) { var s = bySlug[slugOfCard(el)]; if (s) { paintCard(el, eff(s)); } });
    }

    /* ---------- Başlat ---------- */
    function loadState() {
        return new Promise(function (ok) {
            try {
                var r = indexedDB.open('steelart-preview-db', 1);
                r.onupgradeneeded = function () { r.result.createObjectStore('state'); };
                r.onerror = function () { ok(null); };
                r.onsuccess = function () {
                    try {
                        var g = r.result.transaction('state').objectStore('state').get('main');
                        g.onsuccess = function () { ok(g.result || null); };
                        g.onerror = function () { ok(null); };
                    } catch (e) { ok(null); }
                };
            } catch (e) { ok(null); }
        });
    }

    var grid = $('.product-grid');
    if (grid) { grid.style.visibility = 'hidden'; }
    paintCount();
    var pageCart = $('.cart-page');
    if (pageCart) { emptyHTML = pageCart.innerHTML; }

    loadState().then(function (s) {
        if (s && s.v === 2 && Array.isArray(s.products)) {
            state = { byId: {} };
            s.products.forEach(function (a) { state.byId[a.id] = a; });
        }
    }).catch(function () { }).then(function () {
        applyListing();
        applyProduct();
        // anasayfa kartları
        $$('.product-card').forEach(function (el) { if (!grid && !$('#product-form')) { var s = bySlug[slugOfCard(el)]; if (s) { paintCard(el, eff(s)); } } });
        renderCart();
        if (grid) { grid.style.visibility = ''; }
    });
})();
