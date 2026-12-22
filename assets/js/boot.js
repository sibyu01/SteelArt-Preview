/* SteelArt – erken yükleme + çerçeve koruması */
(function () {
    try { if (window.top !== window.self) { void window.top.location.href; } } catch (e) { /* başka bir siteye gömülmüş */ document.documentElement.style.display = 'none'; try { window.top.location = window.self.location; } catch (x) { } }
    document.documentElement.classList.add('st-wait');
    setTimeout(function () { document.documentElement.classList.remove('st-wait'); }, 4000);
})();
