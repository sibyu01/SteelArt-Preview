# SteelArt Preview

Bu depo yalnızca SteelArt mağazasının tarayıcıdan incelenebilen görsel ön izlemesini barındırır.

- Ana proje ve gerçek PHP/MySQL uygulaması özel `Finsate-Site` deposunda kalır.
- Bu ön izleme gerçek sipariş, ödeme, oturum veya veritabanı bağlantısı içermez.
- Sayfa, kaynak projedeki mevcut `preview/index.html` dosyasından aktarılmıştır.

## Yayın
GitHub Pages, `main` dalındaki GitHub Actions iş akışıyla yayınlanır.

## Güvenlik notları
- Yönetim paneli tahmin edilemez bir adreste durur ve PBKDF2 ile doğrulanır; şifre depoda saklanmaz, yalnızca tuzlu karma (hash) bulunur.
- Statik barındırmada HTTP başlıkları ayarlanamadığı için CSP `<meta>` ile uygulanır.
- Gerçek sipariş/ödeme/müşteri verisi için sunucu (PHP/MySQL) gerekir.
