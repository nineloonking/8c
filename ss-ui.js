// ss-ui.js - 小六壬連環：UI 互動（modal、說明）＋開機啟動

function showHourModal() {
    document.getElementById('hourModal').style.display = 'block';
}

function hideHourModal() {
    document.getElementById('hourModal').style.display = 'none';
}
function showDayModal() {
    const input = document.getElementById('manualDate');
    const { dateStr } = getNowHK();
    input.value = manualDateStr || dateStr;
    document.getElementById('dayModal').style.display = 'block';
}
function hideDayModal() {
    document.getElementById('dayModal').style.display = 'none';
}
function applyManualDate() {
    const v = document.getElementById('manualDate').value;
    if (!v) {
        alert('請選擇日期');
        return;
    }
    manualDateStr = v;
    hideDayModal();
    queryLiuren();   // 用新日期重算 月神／日神／時神
}

function calculateManualHourGod() {
    const hourPos = parseInt(document.getElementById('manualHour').value);
    if (isNaN(hourPos) || hourPos < 1 || hourPos > 12) {
        alert('請輸入 1 到 12 的數字');
        return;
    }
    const hourGodIndex = (currentDayGodIndex + (hourPos - 1)) % 6;
    const newHourGod = liurenGods[hourGodIndex];

    if (currentSnapshot) {
        currentSnapshot.hourGod = newHourGod;
        currentSnapshot.hourGodIndex = hourGodIndex;
    }
    hideHourModal();
    renderCurrentGods();   // 整表重畫，不必再找 hourGodCell
}

function resetToNow() {
    manualDateStr = null;   // 清掉手動日期（若你有用這個變數）
    queryLiuren();          // 用現在香港時間重起課
}

function onLogin() {
    alert('登入功能尚未接上');
}

// 點擊選單外面或按 Esc 時收起
document.addEventListener('click', (e) => {
    const picker = document.getElementById('itemPicker');
    if (picker && !picker.contains(e.target)) closeItemPicker();
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeItemPicker(); closeHelp(); }
});
function showGodInfo(godName) {
    if (!siuData || !siuData.gods[godName]) {
        showMessageBox(godName, "<p>暫無資料</p>");
        return;
    }
    const g = siuData.gods[godName];
    const color = elementColor[g.element] || "#8B4513";

    const contentHTML = `
        <p style="margin:0 0 8px 0;"><strong style="color:${color}; font-size:1.2em;">${g.name}</strong></p>
        <p style="margin:4px 0;">性質：${g.nature}</p>
        <p style="margin:4px 0;">特徵：${g.traits}</p>
        ${g.fortune ? `<p style="margin:4px 0;">吉凶：${g.fortune}</p>` : ""}
        <p style="margin:4px 0;">陰陽：${g.yinYang}　五行：${g.element}</p>
        ${g.details ? `<p style="margin:12px 0 0 0; color:#555; white-space:pre-wrap;">${g.details}</p>` : ""}
    `;

    showMessageBox(g.name, contentHTML);
}

// ====================== 使用說明 ======================
function showHelp() {
    document.getElementById('helpOverlay').style.display = 'flex';
}
function closeHelp() {
    document.getElementById('helpOverlay').style.display = 'none';
}
window.showHelp = showHelp;
window.closeHelp = closeHelp;

// ====================== 開機啟動 ======================
fetch("SiuSixYamData.json")
  .then(r => r.json())
  .then(data => {
    siuData = data;
    // 若已有畫面，可再 render 一次套顏色
    if (currentSnapshot) renderCurrentGods();
    renderItems();
  })
  .catch(err => console.error("載入六神資料失敗", err));
loadData();
window.auth.onAuthStateChanged(user => {
    if (user && typeof loadFromCloud === 'function') {
        setTimeout(loadFromCloud, 800); // 等 Firebase 就緒
    }
	//已登入 → 顯示名 | 未登入 → 「登入」（配色跟 index：淡黃底 + 啡字，由 .login-btn CSS 控制）
	const btn = document.getElementById('loginBtn');
    if (user) {
        btn.textContent = (typeof resolveDisplayName === 'function') ? resolveDisplayName(user, '已登入') : (user.displayName || user.email || '已登入');
    } else {
        btn.textContent = '登入';
    }
});

if (!items.length) {
    addSampleItem();
}
refreshItemSelect();
renderItems();
queryLiuren();
