/* SteelArt — katman tabanlı canlı önizleme çizici (mağaza ve yönetim paneli ortak kullanır) */
(function (w) {
    'use strict';
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    function rgb(h) { h = String(h || '#d4af37').replace('#', ''); if (h.length === 3) { h = h.replace(/(.)/g, '$1$1'); } var n = parseInt(h, 16); return isNaN(n) ? [212, 175, 55] : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    function shade(h, a) { var c = rgb(h), t = a > 0 ? 255 : 0, k = Math.abs(a); return '#' + c.map(function (v) { var x = Math.round(v + (t - v) * k); return ('0' + x.toString(16)).slice(-2); }).join(''); }
    function grad(id, h, user) {
        var pos = user ? 'gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="140" y2="250"' : 'x1="0" y1="0" x2="0.35" y2="1"';
        return '<linearGradient id="' + id + '" ' + pos + '><stop offset="0" stop-color="' + shade(h, .55) + '"/><stop offset=".3" stop-color="' + shade(h, .12) + '"/><stop offset=".55" stop-color="' + h + '"/><stop offset=".8" stop-color="' + shade(h, -.28) + '"/><stop offset="1" stop-color="' + shade(h, .2) + '"/></linearGradient>';
    }
    var FONTS = [
        ['option', 'Müşterinin seçtiği yazı tipi'], ["'Playfair Display',serif", 'Playfair Display (klasik)'], ["'Great Vibes',cursive", 'Great Vibes (el yazısı)'], ["'Dancing Script',cursive", 'Dancing Script'],
        ["'Allura',cursive", 'Allura (zarif)'], ["'Caveat',cursive", 'Caveat (günlük el yazısı)'], ["'Cinzel',serif", 'Cinzel (büyük harf)'], ["'Montserrat',sans-serif", 'Montserrat (modern)']
    ];
    var COLORS = [['metal', 'Metal (seçilen renk)'], ['metalDark', 'Koyu metal'], ['metalLight', 'Açık metal'], ['#ffffff', 'Beyaz'], ['#1a1a1a', 'Siyah'], ['none', 'Yok']];
    var SHAPES = [['circle', 'Daire'], ['oval', 'Oval'], ['rect', 'Dikdörtgen'], ['rounded', 'Yuvarlak köşeli'], ['heart', 'Kalp'], ['diamond', 'Baklava']];
    var TYPES = { text: 'Yazı', photo: 'Fotoğraf', date: 'Tarih', shape: 'Şekil', chain: 'Zincir', image: 'Görsel' };
    var HEART = 'M0 58 C-80 4 -76 -54 -36 -54 C-16 -54 0 -41 0 -27 C0 -41 16 -54 36 -54 C76 -54 80 4 0 58Z';

    function n(v, d) { v = parseFloat(v); return isNaN(v) ? d : v; }
    function fillOf(c, hex) {
        if (!c || c === 'none') { return 'none'; }
        if (c === 'metal') { return 'url(#mg)'; } if (c === 'metalDark') { return shade(hex, -.6); } if (c === 'metalLight') { return shade(hex, .45); }
        return c;
    }
    function shapeEl(sh, cx, cy, W, H, attrs) {
        attrs = attrs || '';
        if (sh === 'circle') { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + (Math.min(W, H) / 2) + '" ' + attrs + '/>'; }
        if (sh === 'oval') { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (W / 2) + '" ry="' + (H / 2) + '" ' + attrs + '/>'; }
        if (sh === 'heart') { return '<path d="' + HEART + '" transform="translate(' + cx + ' ' + (cy - 2 * H / 116) + ') scale(' + (W / 160) + ' ' + (H / 116) + ')" ' + attrs + '/>'; }
        if (sh === 'diamond') { return '<path d="M' + cx + ' ' + (cy - H / 2) + ' L' + (cx + W / 2) + ' ' + cy + ' L' + cx + ' ' + (cy + H / 2) + ' L' + (cx - W / 2) + ' ' + cy + 'Z" stroke-linejoin="round" ' + attrs + '/>'; }
        return '<rect x="' + (cx - W / 2) + '" y="' + (cy - H / 2) + '" width="' + W + '" height="' + H + '" rx="' + (sh === 'rounded' ? Math.min(W, H) * .18 : 0) + '" ' + attrs + '/>';
    }
    function ghostPhoto(cx, cy, W, H) {
        var m = Math.min(W, H);
        return '<rect x="' + (cx - W / 2) + '" y="' + (cy - H / 2) + '" width="' + W + '" height="' + H + '" fill="#ece4d6"/><circle cx="' + cx + '" cy="' + (cy - m * .1) + '" r="' + (m * .2) + '" fill="#cdbfa8"/><ellipse cx="' + cx + '" cy="' + (cy + m * .42) + '" rx="' + (m * .36) + '" ry="' + (m * .26) + '" fill="#cdbfa8"/>';
    }
    function rot(L, cx, cy) { return L.rot ? ' transform="rotate(' + n(L.rot, 0) + ' ' + cx + ' ' + cy + ')"' : ''; }

    function draw(design, st) {
        st = st || {}; design = design || { layers: [] };
        var hex = st.hex || '#d4af37', sample = !!st.sample, slots = st.slots || {}, out = '', hint = '', missPhoto = false, missText = false;
        var defs = grad('mg', hex) + grad('mgc', hex, true) + '<filter id="ds" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="2.5" stdDeviation="2.5" flood-color="#000" flood-opacity=".28"/></filter><filter id="gray"><feColorMatrix type="saturate" values="0"/></filter>';
        var chainK = 1 + (n(st.chain, 45) - 45) / 45 * 1.2, sizeK = n(st.scale, 1);
        if (design.bg) { out += '<rect x="0" y="0" width="400" height="250" fill="' + esc(design.bg) + '"/>'; }
        (design.layers || []).forEach(function (L, idx) {
            if (L.hidden) { return; }
            var t = L.type, x = n(L.x, 200), y = n(L.y, 125), id = 'L' + idx, sh = L.shadow ? ' filter="url(#ds)"' : '', op = +L.opacity > 0 && +L.opacity < 1 ? ' opacity="' + (+L.opacity) + '"' : '';
            if (t === 'chain') {
                var x1 = n(L.x1, 0), y1 = n(L.y1, 0), x2 = n(L.x2, 400), y2 = n(L.y2, 0), sag = n(L.sag, 60) * (L.link ? chainK : 1), mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + 2 * sag, wd = n(L.width, 3.4);
                var da = L.style === 'solid' ? '' : L.style === 'bead' ? ' stroke-dasharray="0.1 ' + (wd * 2.2) + '" stroke-width="' + (wd * 2.4) + '"' : ' stroke-dasharray="' + (wd * 2) + ' ' + (wd * .9) + '"';
                out += '<path d="M' + x1 + ' ' + y1 + ' Q' + mx + ' ' + my + ' ' + x2 + ' ' + y2 + '" fill="none" stroke="' + (L.color && L.color !== 'metal' ? fillOf(L.color, hex) : 'url(#mgc)') + '" stroke-width="' + wd + '" stroke-linecap="round"' + da + sh + op + '/>';
            } else if (t === 'shape') {
                var W = (n(L.w, 60) || 60) * (L.sizeLink ? sizeK : 1), H = (n(L.h, 60) || 60) * (L.sizeLink ? sizeK : 1), f = fillOf(L.fill || 'metal', hex), sw = n(L.sw, 0), sc = L.stroke ? fillOf(L.stroke, hex) : 'none';
                var at = 'fill="' + f + '"' + (sw > 0 ? ' stroke="' + (sc === 'none' ? shade(hex, -.4) : sc) + '" stroke-width="' + sw + '"' : '') + ' stroke-linejoin="round"';
                out += '<g' + rot(L, x, y) + sh + op + '>' + shapeEl(L.shape || 'circle', x, y, W, H, at) + '</g>';
            } else if (t === 'image') {
                var Wi = n(L.w, 120) || 120, Hi = n(L.h, 80) || 80;
                if (L.src) { out += '<g' + rot(L, x, y) + sh + op + '><image href="' + esc(L.src) + '" x="' + (x - Wi / 2) + '" y="' + (y - Hi / 2) + '" width="' + Wi + '" height="' + Hi + '" preserveAspectRatio="' + (L.fit === 'meet' ? 'xMidYMid meet' : 'xMidYMid slice') + '"/></g>'; }
                else if (sample) { out += '<rect x="' + (x - Wi / 2) + '" y="' + (y - Hi / 2) + '" width="' + Wi + '" height="' + Hi + '" fill="#ece4d6" stroke="#bbb" stroke-dasharray="4 3"/><text x="' + x + '" y="' + y + '" font-size="11" text-anchor="middle" dominant-baseline="central" fill="#999">Görsel yükleyin</text>'; }
            } else if (t === 'photo') {
                var Wp = (n(L.w, 120) || 120) * (L.sizeLink ? sizeK : 1), Hp = (n(L.h, 120) || 120) * (L.sizeLink ? sizeK : 1), ring = n(L.ring, 0), shp = L.shape || 'circle', ph = (slots[L.id] || {}).photo || '';
                var shown = ph || (L.src && !L.slotless ? L.src : '');
                if (!ph) { missPhoto = true; }
                var cid = 'pc' + idx;
                out += '<g' + rot(L, x, y) + op + '>';
                if (ring > 0) { out += '<g' + sh + '>' + shapeEl(shp, x, y, Wp + ring * 2, Hp + ring * 2, 'fill="url(#mg)"') + '</g>' + shapeEl(shp, x, y, Wp + 3, Hp + 3, 'fill="' + shade(hex, -.35) + '"'); }
                out += '<clipPath id="' + cid + '">' + shapeEl(shp, x, y, Wp, Hp, '') + '</clipPath><g clip-path="url(#' + cid + ')">' +
                    (shown ? '<image href="' + esc(shown) + '" x="' + (x - Wp / 2) + '" y="' + (y - Hp / 2) + '" width="' + Wp + '" height="' + Hp + '" preserveAspectRatio="xMidYMid slice"' + (L.gray ? ' filter="url(#gray)"' : '') + '/>' : ghostPhoto(x, y, Wp, Hp)) + '</g>' +
                    shapeEl(shp, x, y, Wp, Hp, 'fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1"') + '</g>';
            } else if (t === 'text' || t === 'date') {
                var sv = slots[L.id] || {}, raw = L.fixed ? L.fixed : (t === 'date' ? (sv.date ? String(sv.date).split('-').reverse().join('.') : '') : (sv.text || '')), emp = !raw;
                var lab = emp ? (sample ? (L.sample || L.placeholder || L.label || 'Yazı') : (L.placeholder || L.label || (t === 'date' ? '01.01.2025' : 'Yazınız'))).replace(/^Örn[.:]*\s*/i, '') : raw;
                if (emp && !L.fixed) { missText = true; }
                var fo = L.font === 'option' || !L.font ? (st.font ? st.font.css : "'Playfair Display',serif") : L.font, up = L.upper || (L.font === 'option' && st.font && st.font.upper) || (!L.font && st.font && st.font.upper);
                if (up) { lab = lab.toLocaleUpperCase('tr'); }
                var size = n(L.size, 40) || 40, mw = n(L.w, 260) || 260, col = fillOf(L.color || 'metal', hex), ghost = emp && !L.fixed && !sample ? ' opacity=".35"' : '';
                var cv = n(L.curve, 0), common = ' font-family="' + esc(fo) + '" font-size="' + size + '" text-anchor="middle" dominant-baseline="central"' + (up ? ' letter-spacing="3"' : '') + (L.bold ? ' font-weight="700"' : '') + (L.spacing ? ' letter-spacing="' + n(L.spacing, 0) + '"' : '');
                var emb = (L.color || 'metal') === 'metal' ? ' stroke="' + shade(hex, -.45) + '" stroke-width=".7"' : '';
                var body;
                if (cv) {
                    var pid = 'tp' + idx; body = '<path id="' + pid + '" d="M' + (x - mw / 2) + ' ' + y + ' Q' + x + ' ' + (y + 2 * cv) + ' ' + (x + mw / 2) + ' ' + y + '" fill="none"/>' +
                        '<text class="fit" data-max="' + mw + '"' + common + ' fill="' + col + '"' + emb + ghost + '><textPath href="#' + pid + '" startOffset="50%">' + esc(lab) + '</textPath></text>';
                } else {
                    body = (L.emboss ? '<text class="fit" data-max="' + mw + '" x="' + x + '" y="' + (y + 1.5) + '"' + common + ' fill="#fff" fill-opacity=".55"' + ghost + '>' + esc(lab) + '</text>' : '') +
                        '<text class="fit" data-max="' + mw + '" x="' + x + '" y="' + y + '"' + common + ' fill="' + col + '"' + emb + ghost + '>' + esc(lab) + '</text>';
                }
                out += '<g' + rot(L, x, y) + sh + op + '>' + body + '</g>';
            }
        });
        if (missPhoto && (design.layers || []).some(function (L) { return L.type === 'photo' && !L.hidden; })) { hint = 'Fotoğrafınızı yükleyin — ürün üzerinde bu şekilde görünür.'; }
        else if (missText && (design.layers || []).some(function (L) { return (L.type === 'text' || L.type === 'date') && !L.fixed && !L.hidden; })) { hint = 'Bilgilerinizi girin — ürün üzerinde bu şekilde görünür.'; }
        return { svg: '<svg viewBox="0 0 400 250" role="img" aria-label="Canlı önizleme"><defs>' + defs + '</defs>' + out + '</svg>', hint: hint };
    }
    function fit(stage) {
        Array.prototype.forEach.call(stage.querySelectorAll('text.fit'), function (t) {
            var max = parseFloat(t.dataset.max) || 300, fs = parseFloat(t.getAttribute('font-size')), wd = 0;
            try { wd = t.getBBox().width; } catch (e) { }
            if (wd > max) { t.setAttribute('font-size', (fs * max / wd).toFixed(1)); }
        });
    }
    function slots(design) { return (design && design.layers || []).filter(function (L) { return !L.hidden && (L.type === 'photo' || ((L.type === 'text' || L.type === 'date') && !L.fixed)); }); }

    /* ---- Hazır başlangıç tasarımları ---- */
    var ch = function (x1, y1, x2, y2, sag, o) { return Object.assign({ type: 'chain', label: 'Zincir', x1: x1, y1: y1, x2: x2, y2: y2, sag: sag, width: 3.4, style: 'link', shadow: true }, o || {}); };
    var tx = function (label, x, y, o) { return Object.assign({ type: 'text', label: label, x: x, y: y, w: 260, size: 44, font: 'option', color: 'metal', shadow: true, emboss: false, placeholder: 'Örn. Elif', required: true, maxLength: 12, help: 'Türkçe karakter kullanabilirsiniz.' }, o || {}); };
    var STARTERS = [
        { id: 'blank', name: 'Boş tasarım', desc: 'Sıfırdan kendiniz çizin', layers: [] },
        { id: 'name', name: 'Zincir üzerinde isim', desc: 'Kolye ucu yok, yazı zincirin altında', layers: [ch(10, -5, 390, -5, 62, { link: true }), tx('İsim', 200, 130, { size: 66, w: 330 })] },
        { id: 'plate', name: 'Yatay plaka', desc: 'Zincire bağlı isim plakası', layers: [ch(-10, 125, 80, 125, 0, { style: 'link', width: 4 }), ch(320, 125, 410, 125, 0, { style: 'link', width: 4 }), { type: 'shape', label: 'Plaka', shape: 'rounded', x: 200, y: 125, w: 250, h: 86, fill: 'metal', stroke: 'metalDark', sw: 1, shadow: true }, { type: 'shape', label: 'Plaka çerçeve', shape: 'rounded', x: 200, y: 125, w: 236, h: 72, fill: 'none', stroke: '#ffffff', sw: 1, opacity: .4 }, tx('İsim', 200, 125, { size: 40, w: 210, color: 'metalDark', emboss: true, shadow: false })] },
        { id: 'vbar', name: 'Dikey plaka (tarih)', desc: 'Dikey kolye ucu, üzerinde tarih/isim', layers: [ch(110, -5, 200, 44, 8), ch(290, -5, 200, 44, 8), { type: 'shape', label: 'Halka', shape: 'circle', x: 200, y: 44, w: 14, h: 14, fill: 'none', stroke: 'metal', sw: 3 }, { type: 'shape', label: 'Plaka', shape: 'rounded', x: 200, y: 147, w: 60, h: 190, fill: 'metal', stroke: 'metalDark', sw: 1, shadow: true }, { type: 'date', label: 'Tarih', x: 200, y: 147, rot: -90, w: 150, size: 30, font: "'Playfair Display',serif", color: 'metalDark', emboss: true, spacing: 2, placeholder: '14.02.2024', required: false, maxLength: 0, help: '' }] },
        { id: 'round', name: 'Yuvarlak fotoğraf kolye', desc: 'Fotoğraflı yuvarlak kolye ucu', layers: [ch(28, -5, 200, 62, 38), ch(372, -5, 200, 62, 38), { type: 'shape', label: 'Halka', shape: 'circle', x: 200, y: 62, w: 12, h: 12, fill: 'none', stroke: 'metal', sw: 3 }, { type: 'photo', label: 'Fotoğraf', x: 200, y: 150, w: 130, h: 130, shape: 'circle', ring: 9, shadow: false, sizeLink: true, required: true, placeholder: 'Fotoğrafınızı seçin' }] },
        { id: 'heart', name: 'Kalp fotoğraf kolye', desc: 'Kalp şeklinde fotoğraflı kolye ucu', layers: [ch(28, -5, 200, 62, 38), ch(372, -5, 200, 62, 38), { type: 'shape', label: 'Halka', shape: 'circle', x: 200, y: 62, w: 12, h: 12, fill: 'none', stroke: 'metal', sw: 3 }, { type: 'photo', label: 'Fotoğraf', x: 200, y: 150, w: 150, h: 116, shape: 'heart', ring: 8, sizeLink: true, required: true, placeholder: 'Fotoğrafınızı seçin' }] },
        { id: 'locket', name: 'Kapaklı kolye (iki fotoğraf)', desc: 'Sol ve sağ kapak için ayrı fotoğraf', layers: [ch(30, -5, 200, 58, 40), ch(370, -5, 200, 58, 40), { type: 'shape', label: 'Halka', shape: 'circle', x: 200, y: 58, w: 12, h: 12, fill: 'none', stroke: 'metal', sw: 3 }, { type: 'photo', label: 'Sol kapak fotoğrafı', x: 142, y: 140, w: 104, h: 104, shape: 'circle', ring: 8, shadow: true, required: false, placeholder: 'Fotoğrafınızı seçin' }, { type: 'photo', label: 'Sağ kapak fotoğrafı', x: 258, y: 140, w: 104, h: 104, shape: 'circle', ring: 8, shadow: true, required: false, placeholder: 'Fotoğrafınızı seçin' }] },
        { id: 'beads', name: 'Tesbih / boncuk + yazı', desc: 'Yazı için ortası boş, kendi görselinizi ekleyebilirsiniz', layers: [ch(60, 20, 340, 20, 150, { style: 'bead', width: 4 }), tx('Yazı', 200, 100, { size: 36, w: 150 })] }
    ];
    function starter(id) {
        var s = STARTERS.filter(function (x) { return x.id === id; })[0] || STARTERS[0], d = { layers: JSON.parse(JSON.stringify(s.layers)) };
        d.layers.forEach(function (L, i) { L.id = 'l' + Date.now().toString(36) + i; }); return d;
    }

    /* ---- kargo süresi (saat bazlı) ---- */
    var SHIPDEF = { on: true, cutoff: '11:00', days: [1, 2, 3, 4, 5, 6], holidays: '', prep: 0, textToday: 'Bugün kargoda', textTomorrow: 'Yarın kargoda', textDay: '{gün} kargoda', countdown: true };
    var TRD = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'], TRM = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    function ist(t) {
        var f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' }).formatToParts(new Date(t)), o = {};
        f.forEach(function (x) { o[x.type] = x.value; });
        return { y: +o.year, m: +o.month, d: +o.day, h: (+o.hour) % 24, mi: +o.minute, dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday) };
    }
    function ship(cfg, prepOv, now) {
        var c = {}; Object.keys(SHIPDEF).forEach(function (k) { c[k] = cfg && cfg[k] !== undefined && cfg[k] !== '' ? cfg[k] : SHIPDEF[k]; });
        if (c.on === false) { return null; }
        var t = ist(now || Date.now()), cm = (c.cutoff || '11:00').split(':'), cut = (+cm[0] || 0) * 60 + (+cm[1] || 0), nowM = t.h * 60 + t.mi;
        var hol = String(c.holidays || '').split(/[\s,;]+/).filter(Boolean), days = (c.days || []).map(Number);
        var key = function (d) { return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); };
        var work = function (d) { return days.indexOf(d.getUTCDay()) > -1 && hol.indexOf(key(d)) < 0; };
        var day = new Date(Date.UTC(t.y, t.m - 1, t.d)), today = new Date(day.getTime()), off = 0, left = cut - nowM;
        var prep = prepOv === undefined || prepOv === null || prepOv === '' ? +c.prep || 0 : +prepOv || 0;
        if (!work(day) || left <= 0) { do { day.setUTCDate(day.getUTCDate() + 1); off++; } while (!work(day) && off < 21); }
        for (var i = 0; i < prep; i++) { do { day.setUTCDate(day.getUTCDate() + 1); off++; } while (!work(day) && off < 60); }
        var diff = Math.round((day - today) / 86400000), res = { diff: diff, prep: prep, date: day };
        if (diff === 0) { res.main = c.textToday; var hh = Math.floor(left / 60), mm = left % 60; res.sub = c.countdown ? 'Siparişi ' + (hh ? hh + ' saat ' : '') + mm + ' dk içinde verirseniz.' : ''; }
        else if (diff === 1) { res.main = c.textTomorrow; res.sub = ''; }
        else { res.main = String(c.textDay).replace('{gün}', diff < 7 ? TRD[day.getUTCDay()] : day.getUTCDate() + ' ' + TRM[day.getUTCMonth()] + ' ' + TRD[day.getUTCDay()]); res.sub = ''; }
        return res;
    }
    w.SAPV = { ship: ship, SHIPDEF: SHIPDEF, draw: draw, fit: fit, slots: slots, starters: STARTERS, starter: starter, FONTS: FONTS, COLORS: COLORS, SHAPES: SHAPES, TYPES: TYPES, shade: shade };
})(window);
