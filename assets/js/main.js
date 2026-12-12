/* SteelArt Kuyumculuk — mağaza arayüzü */
(function () {
    'use strict';

    var $ = function (sel, root) { return (root || document).querySelector(sel); };
    var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

    /* ---------- Bildirim (toast) ---------- */
    var toastTimer;
    function toast(message, opts) {
        opts = opts || {};
        var el = $('#toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'toast';
            el.setAttribute('role', 'status');
            document.body.appendChild(el);
        }
        el.className = 'toast' + (opts.error ? ' error' : '');
        el.textContent = '';
        var span = document.createElement('span');
        span.textContent = message;
        el.appendChild(span);
        if (opts.link) {
            var a = document.createElement('a');
            a.href = opts.link.href;
            a.textContent = opts.link.text;
            el.appendChild(a);
        }
        requestAnimationFrame(function () { el.classList.add('show'); });
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { el.classList.remove('show'); }, 4500);
    }

    function setCartCount(n) {
        $$('.cart-count').forEach(function (el) { el.textContent = n; });
    }

    /* ---------- Sepete ekleme (AJAX) ---------- */
    function postCart(form, submitter) {
        var data = new FormData(form);
        return fetch(form.action, {
            method: 'POST',
            body: data,
            headers: { 'X-Requested-With': 'fetch', 'Accept': 'application/json' },
            credentials: 'same-origin'
        }).then(function (res) {
            return res.json().catch(function () { return { ok: false, errors: ['Beklenmeyen bir hata oluştu.'] }; });
        });
    }

    function showFormErrors(errors) {
        var box = $('#form-errors');
        if (!box) { toast(errors[0], { error: true }); return; }
        box.textContent = '';
        var ul = document.createElement('ul');
        errors.forEach(function (msg) {
            var li = document.createElement('li');
            li.textContent = msg;
            ul.appendChild(li);
        });
        box.appendChild(ul);
        box.hidden = false;
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Ürün sayfası: "Sepete Ekle" AJAX, "Hemen Satın Al" normal gönderim (sepete yönlenir)
    var productForm = $('#product-form');
    if (productForm) {
        // Gizli dosya alanına `required` konamaz (tarayıcı uyarı gösteremez); zorunlu fotoğrafı burada denetle.
        var missingPhotos = function () {
            var missing = [];
            $$('input[type=file][data-required]', productForm).forEach(function (inp) {
                if (!inp.files || !inp.files.length) {
                    missing.push('"' + (inp.dataset.label || 'Fotoğraf') + '" için fotoğraf yüklemelisiniz.');
                    var zone = inp.closest('[data-dropzone]');
                    if (zone) { zone.classList.add('invalid'); }
                }
            });
            return missing;
        };

        productForm.addEventListener('submit', function (e) {
            var submitter = e.submitter;
            var errBox = $('#form-errors');
            if (errBox) { errBox.hidden = true; }
            $$('[data-dropzone].invalid').forEach(function (z) { z.classList.remove('invalid'); });

            var missing = missingPhotos();
            if (missing.length) {
                e.preventDefault();
                showFormErrors(missing);
                return;
            }
            if (!submitter || !submitter.hasAttribute('data-add')) { return; }
            e.preventDefault();
            if (!productForm.reportValidity()) { return; }

            submitter.disabled = true;

            postCart(productForm, submitter).then(function (res) {
                if (res.ok) {
                    setCartCount(res.count);
                    toast(res.message, { link: { href: ((window.STORE && window.STORE.base) || '') + '/sepet/', text: 'Sepete Git' } });
                } else {
                    showFormErrors(res.errors || ['Ürün sepete eklenemedi.']);
                }
            }).catch(function () {
                showFormErrors(['Bağlantı hatası. Lütfen tekrar deneyin.']);
            }).then(function () { submitter.disabled = false; });
        });
    }

    // Liste/kart: seçeneği olmayan ürünler için hızlı ekleme
    $$('form[data-quick-add]').forEach(function (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            postCart(form).then(function (res) {
                if (res.ok) {
                    setCartCount(res.count);
                    toast(res.message, { link: { href: ((window.STORE && window.STORE.base) || '') + '/sepet/', text: 'Sepete Git' } });
                } else {
                    toast((res.errors || ['Ürün eklenemedi.'])[0], { error: true });
                }
            }).catch(function () { toast('Bağlantı hatası.', { error: true }); });
        });
    });

    /* ---------- Adet seçici ---------- */
    $$('[data-qty]').forEach(function (box) {
        var value = $('.qty-value', box);
        var input = $('#qty-input');
        $$('.qty-btn', box).forEach(function (btn) {
            btn.addEventListener('click', function () {
                var next = parseInt(value.textContent, 10) + parseInt(btn.dataset.step, 10);
                next = Math.max(1, Math.min(99, next));
                value.textContent = next;
                if (input) { input.value = next; }
            });
        });
    });

    /* ---------- Sekmeler ---------- */
    $$('.tab-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            $$('.tab-btn').forEach(function (b) { b.classList.remove('active'); });
            $$('.tab-content').forEach(function (c) { c.classList.remove('active'); });
            btn.classList.add('active');
            var content = document.getElementById('tab-' + btn.dataset.tab);
            if (content) { content.classList.add('active'); }
        });
    });

    /* ---------- Galeri + büyütme ---------- */
    var gallery = $('[data-gallery]');
    var mainImg = $('#gallery-image');
    if (gallery && mainImg) {
        var images = [];
        try { images = JSON.parse(mainImg.dataset.images || '[]'); } catch (err) { images = []; }
        var current = 0;
        var thumbs = $$('.gallery-thumb', gallery);

        var show = function (i) {
            if (!images.length) { return; }
            current = (i + images.length) % images.length;
            mainImg.src = images[current];
            thumbs.forEach(function (t, idx) { t.classList.toggle('active', idx === current); });
        };
        thumbs.forEach(function (t) {
            t.addEventListener('click', function () { show(parseInt(t.dataset.index, 10)); });
        });
        $$('.gallery-arrow', gallery).forEach(function (a) {
            a.addEventListener('click', function () { show(current + parseInt(a.dataset.dir, 10)); });
        });

        var lightbox = $('#lightbox');
        var openZoom = function () {
            $('img', lightbox).src = images[current];
            lightbox.hidden = false;
        };
        var zoom = $('[data-zoom]', gallery);
        if (zoom && lightbox) {
            zoom.addEventListener('click', openZoom);
            mainImg.addEventListener('click', openZoom);
            lightbox.addEventListener('click', function (e) {
                if (e.target === lightbox || e.target.closest('.lightbox-close')) { lightbox.hidden = true; }
            });
            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape') { lightbox.hidden = true; }
            });
        }
    }

    /* ---------- Canlı fiyat (seçenek fiyat farkları) ---------- */
    var priceEl = $('#price-value');
    var priceBox = $('.product-price[data-base]');
    function formatMoney(n) {
        return n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    function updatePrice() {
        if (!priceEl || !priceBox) { return; }
        var total = parseFloat(priceBox.dataset.base) || 0;
        $$('#product-form input[type=radio]:checked').forEach(function (r) {
            total += parseFloat(r.dataset.price) || 0;
        });
        priceEl.textContent = formatMoney(total);
    }
    $$('#product-form input[type=radio]').forEach(function (r) { r.addEventListener('change', updatePrice); });
    updatePrice();

    /* ---------- Yazı alanı: sayaç + canlı önizleme ---------- */
    var preview = $('#live-preview');
    function refreshPreview() {
        if (!preview) { return; }
        var textEl = $('.preview-text', preview);
        var photoEl = $('.preview-photo', preview);
        var hasContent = !photoEl.hidden || !textEl.hidden;
        preview.classList.toggle('has-content', hasContent);
    }
    var firstText = $('.option-group[data-type="text"] .js-text');
    $$('.js-text').forEach(function (input) {
        var counter = $('.js-count', input.parentNode);
        var update = function () {
            if (counter) { counter.textContent = input.value.length; }
            if (preview && input === firstText) {
                var textEl = $('.preview-text', preview);
                textEl.textContent = input.value;
                textEl.hidden = input.value.trim() === '';
                refreshPreview();
            }
        };
        input.addEventListener('input', update);
        update();
    });

    /* ---------- Fotoğraf yükleme alanı ---------- */
    var MAX_BYTES = 10 * 1024 * 1024;
    var ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
    function humanSize(b) {
        return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
    }
    $$('[data-dropzone]').forEach(function (zone) {
        var input = $('input[type=file]', zone);
        var empty = $('.dropzone-empty', zone);
        var filled = $('.dropzone-filled', zone);
        var thumb = $('.dz-thumb', zone);
        var objectUrl = null;

        function clear() {
            input.value = '';
            if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
            empty.hidden = false;
            filled.hidden = true;
            if (preview) {
                $('.preview-photo', preview).hidden = true;
                refreshPreview();
            }
        }
        function accept(file) {
            if (ALLOWED.indexOf(file.type) === -1) {
                toast('Yalnızca JPG, PNG veya WEBP yükleyebilirsiniz.', { error: true }); clear(); return;
            }
            if (file.size > MAX_BYTES) {
                toast('Dosya en fazla 10 MB olabilir.', { error: true }); clear(); return;
            }
            if (objectUrl) { URL.revokeObjectURL(objectUrl); }
            objectUrl = URL.createObjectURL(file);
            thumb.src = objectUrl;
            $('.dz-name', zone).textContent = file.name;
            $('.dz-size', zone).textContent = humanSize(file.size);
            empty.hidden = true;
            filled.hidden = false;
            if (preview) {
                var photo = $('.preview-photo', preview);
                $('img', photo).src = objectUrl;
                photo.hidden = false;
                refreshPreview();
            }
        }

        $('[data-pick]', zone).addEventListener('click', function () { input.click(); });
        input.addEventListener('change', function () { if (input.files && input.files[0]) { accept(input.files[0]); } });
        $('.dz-remove', zone).addEventListener('click', clear);

        ['dragenter', 'dragover'].forEach(function (ev) {
            zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add('drag'); });
        });
        ['dragleave', 'drop'].forEach(function (ev) {
            zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove('drag'); });
        });
        zone.addEventListener('drop', function (e) {
            var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
            if (!f) { return; }
            try {
                var dt = new DataTransfer();
                dt.items.add(f);
                input.files = dt.files;
            } catch (err) { /* eski tarayıcı: sürükle-bırak yerine "Fotoğraf Seç" kullanılır */ return; }
            accept(f);
        });
    });

    /* ---------- Benzer ürünler kaydırma ---------- */
    var track = $('#related-track');
    $$('[data-carousel]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            if (!track) { return; }
            track.scrollBy({ left: parseInt(btn.dataset.carousel, 10) * (track.clientWidth * 0.8), behavior: 'smooth' });
        });
    });

    /* ---------- Favoriler (tarayıcıda saklanır) ---------- */
    var WL_KEY = 'steelart_wishlist';
    function readWishlist() {
        try { return JSON.parse(localStorage.getItem(WL_KEY) || '[]'); } catch (err) { return []; }
    }
    function writeWishlist(list) {
        try { localStorage.setItem(WL_KEY, JSON.stringify(list)); } catch (err) { /* özel mod */ }
    }
    function paintWishlist() {
        var list = readWishlist();
        $$('[data-wishlist]').forEach(function (btn) {
            var on = list.indexOf(btn.dataset.wishlist) !== -1;
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
    }
    $$('[data-wishlist]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var list = readWishlist();
            var id = btn.dataset.wishlist;
            var i = list.indexOf(id);
            if (i === -1) { list.push(id); toast('Favorilere eklendi.'); } else { list.splice(i, 1); }
            writeWishlist(list);
            paintWishlist();
        });
    });
    paintWishlist();

    /* ---------- Arama paneli ---------- */
    var searchToggle = $('#search-toggle');
    var searchPanel = $('#search-panel');
    if (searchToggle && searchPanel) {
        searchToggle.addEventListener('click', function () {
            var open = searchPanel.hidden;
            searchPanel.hidden = !open;
            searchToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (open) { $('input', searchPanel).focus(); }
        });
        if ($('input', searchPanel).value) { searchPanel.hidden = false; }
    }

    /* ---------- Listeleme filtreleri ---------- */
    var filterForm = $('#filter-form');
    if (filterForm) {
        var range = $('.range');
        var minInput = $('input[name=min]');
        var maxInput = $('input[name=max]');
        var submitTimer;
        var submitFilters = function () {
            clearTimeout(submitTimer);
            submitTimer = setTimeout(function () { filterForm.requestSubmit(); }, 350);
        };

        filterForm.addEventListener('submit', function () {
            // Varsayılan değerdeki alanları URL'e yazma
            [minInput, maxInput].forEach(function (inp) {
                if (inp && inp.value === inp.dataset.default) { inp.disabled = true; }
            });
            var color = $('#filter-color');
            if (color && color.value === '') { color.disabled = true; }
            var sort = $('#sort-select');
            if (sort && sort.value === 'onerilen') { sort.disabled = true; }
        });

        if (range && minInput && maxInput) {
            var lo = $('.range-lo', range), hi = $('.range-hi', range), fill = $('.range-fill', range);
            var bmin = parseInt(range.dataset.min, 10), bmax = parseInt(range.dataset.max, 10);
            var paintRange = function () {
                var a = (parseInt(lo.value, 10) - bmin) / (bmax - bmin) * 100;
                var b = (parseInt(hi.value, 10) - bmin) / (bmax - bmin) * 100;
                fill.style.left = a + '%';
                fill.style.right = (100 - b) + '%';
            };
            lo.addEventListener('input', function () {
                if (parseInt(lo.value, 10) > parseInt(hi.value, 10)) { lo.value = hi.value; }
                minInput.value = lo.value; paintRange();
            });
            hi.addEventListener('input', function () {
                if (parseInt(hi.value, 10) < parseInt(lo.value, 10)) { hi.value = lo.value; }
                maxInput.value = hi.value; paintRange();
            });
            lo.addEventListener('change', submitFilters);
            hi.addEventListener('change', submitFilters);
            [minInput, maxInput].forEach(function (inp) {
                inp.addEventListener('change', function () {
                    var a = Math.max(bmin, Math.min(bmax, parseInt(minInput.value, 10) || bmin));
                    var b = Math.max(bmin, Math.min(bmax, parseInt(maxInput.value, 10) || bmax));
                    if (a > b) { var t = a; a = b; b = t; }
                    minInput.value = a; maxInput.value = b; lo.value = a; hi.value = b;
                    paintRange(); submitFilters();
                });
            });
            paintRange();
        }

        $$('input[type=checkbox][form=filter-form]').forEach(function (c) { c.addEventListener('change', submitFilters); });
        var sortSel = $('#sort-select');
        if (sortSel) { sortSel.addEventListener('change', function () { filterForm.requestSubmit(); }); }

        $$('.color-filter').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var color = $('#filter-color');
                color.value = btn.classList.contains('active') ? '' : btn.dataset.color;
                filterForm.requestSubmit();
            });
        });
    }
})();
