// site-menu.js - 標題下拉選單：撳 h1 標題展開／收起，切換頁面（index.html ↔ ss.html）

function toggleSiteMenu() {
    const menu = document.getElementById('siteMenu');
    if (menu) menu.classList.toggle('open');
}
window.toggleSiteMenu = toggleSiteMenu;

// 撳選單外面收埋（點標題本身唔會觸發，因為 h1 自己會 toggle）
document.addEventListener('click', function(e) {
    const menu = document.getElementById('siteMenu');
    if (!menu || !menu.classList.contains('open')) return;
    if (menu.contains(e.target)) return;
    const wrap = document.querySelector('.title-wrap');
    if (wrap && wrap.contains(e.target)) return;
    menu.classList.remove('open');
});

// 按 Esc 收埋
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const menu = document.getElementById('siteMenu');
        if (menu) menu.classList.remove('open');
    }
});