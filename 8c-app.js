// 8c-app.js - 子平八字命盤：排盤入口、紀錄管理、反推、說明、開機啟動

// ── storage key 遷移：舊 bazi* → 新 8c*（開機執行一次，舊紀錄自動搬過去）──
(function migrateStorageKeys() {
    try {
        const map = { 'baziRecords': '8cRecords', 'baziLastDate': '8cLastDate', 'baziLastTime': '8cLastTime', 'baziLastGender': '8cLastGender' };
        for (const oldKey in map) {
            const oldVal = localStorage.getItem(oldKey);
            if (oldVal !== null && localStorage.getItem(map[oldKey]) === null) {
                localStorage.setItem(map[oldKey], oldVal);
            }
        }
    } catch (e) {}
})();

let data8c = null;
let currentLoadedRecordId = null;
let reverse8cEnabled = false;

async function load8cData() {
    if (data8c) return data8c;
    try {
        const res = await fetch('8c-data.json');
        data8c = await res.json();
        return data8c;
    } catch (e) { return null; }
}
window.load8cData = load8cData;

function saveToLocal() {
    const date = document.getElementById('mydate').value;
    const time = document.getElementById('mytime').value;
    const gender = document.getElementById('gender').value;
    localStorage.setItem('8cLastDate', date);
    localStorage.setItem('8cLastTime', time);
    localStorage.setItem('8cLastGender', gender);
}

function loadFromLocal() {
    const savedDate = localStorage.getItem('8cLastDate');
    const savedTime = localStorage.getItem('8cLastTime');
    const savedGender = localStorage.getItem('8cLastGender');
    if (savedDate) document.getElementById('mydate').value = savedDate;
    if (savedTime) document.getElementById('mytime').value = savedTime;
    if (savedGender) document.getElementById('gender').value = savedGender;
}

function setNow() {
    const nowInHK = new Date(new Date().toLocaleString("en-US", {timeZone: "Asia/Hong_Kong"}));
    const yyyy = nowInHK.getFullYear();
    const mm = String(nowInHK.getMonth() + 1).padStart(2, '0');
    const dd = String(nowInHK.getDate()).padStart(2, '0');
    const hh = String(nowInHK.getHours()).padStart(2, '0');
    const mi = String(nowInHK.getMinutes()).padStart(2, '0');

    document.getElementById('mydate').value = `${yyyy}-${mm}-${dd}`;
    document.getElementById('mytime').value = `${hh}:${mi}`;
    document.getElementById('currentYear').value = `${yyyy}-${mm}-${dd}`;
    query8cFate();
}

async function query8cFate() {
    if (typeof window.render8cFate === 'function') {
        await window.render8cFate();
    }
}

function updateMainTitleColor() {
    const title = document.getElementById('mainTitle');
    if (title) title.style.color = '#C9A227';
}

window.toggleGamChuSwitch = function() {
    isGamChuMode = !isGamChuMode;
    localStorage.setItem('gamChuMode', isGamChuMode);
    updateSwitchUI();
    updateMainTitleColor();

    const recordArea = document.getElementById('jinZhuRecordArea');
    if (recordArea) recordArea.style.display = isGamChuMode ? 'block' : 'none';
};

function updateSwitchUI() {
    const btn = document.getElementById('modeSwitch');
    if (btn) {
        btn.textContent = isGamChuMode ? 'ON' : 'OFF';
        btn.style.backgroundColor = isGamChuMode ? '#10b981' : '#e5e7eb';
        btn.style.color = isGamChuMode ? 'white' : '#374151';
    }
}

// ====================== 可搜尋的下拉選單 ======================
let allRecords = [];

function renderRecordOptions(filteredRecords) {
    const container = document.getElementById('optionsList');
    container.innerHTML = '';

    if (filteredRecords.length === 0) {
        const div = document.createElement('div');
        div.className = 'option-item';
        div.style.color = '#999';
        div.textContent = '找不到符合的紀錄';
        container.appendChild(div);
        return;
    }

    filteredRecords.forEach(record => {
        const div = document.createElement('div');
        div.className = 'option-item';
        if (record.id === currentLoadedRecordId) div.classList.add('selected');
        
        const categoryTag = record.category ? ` [${record.category}]` : '';
        div.textContent = (record.code ? record.code + ' ' : '') + record.name + categoryTag + (record.note ? ' (' + record.note + ')' : '');
        div.onclick = () => {
            selectRecord(record);
        };
        container.appendChild(div);
    });
}

function filterRecordOptions() {
    const keyword = document.getElementById('recordSearchInput').value.toLowerCase().trim();
    const categoryFilter = document.getElementById('categoryFilter').value;
    
    let filtered = allRecords;

    // 先篩選分類
    if (categoryFilter) {
        filtered = filtered.filter(r => r.category === categoryFilter);
    }

    // 再篩選關鍵字
    if (keyword) {
        filtered = filtered.filter(r => 
            (r.code && r.code.toLowerCase().includes(keyword)) ||
            (r.name && r.name.toLowerCase().includes(keyword)) ||
            (r.note && r.note.toLowerCase().includes(keyword))
        );
    }
    
    renderRecordOptions(filtered);
}

function toggleRecordDropdown() {
    const options = document.getElementById('selectOptions');
    const searchInput = document.getElementById('recordSearchInput');
    
    options.classList.toggle('show');
    
    if (options.classList.contains('show')) {
        searchInput.focus();
        filterRecordOptions();  // 顯示全部
    }
}

// 點擊外部關閉下拉
document.addEventListener('click', function(e) {
    const wrapper = document.getElementById('recordSelectWrapper');
    if (!wrapper.contains(e.target)) {
        document.getElementById('selectOptions').classList.remove('show');
    }
});

function selectRecord(record) {
    currentLoadedRecordId = record.id;
    
    document.getElementById('userCode').value = record.code || '';
    document.getElementById('userName').value = record.name || '';
    document.getElementById('userNote').value = record.note || '';
    document.getElementById('userCategory').value = record.category || '';
    document.getElementById('mydate').value = record.date;
    document.getElementById('mytime').value = record.time;
    document.getElementById('gender').value = record.gender || '男';
    if (record.year) document.getElementById('currentYear').value = record.year;
    
    // 更新顯示文字
    const display = document.getElementById('selectDisplay');
    display.innerHTML = (record.code ? record.code + ' ' : '') + record.name + 
                       (record.note ? ' (' + record.note + ')' : '') + 
                       ' <span style="font-size:1.2em;">▼</span>';
    
    document.getElementById('selectOptions').classList.remove('show');
    query8cFate();
}

function loadRecordOptions() {
    allRecords = JSON.parse(localStorage.getItem('8cRecords') || '[]');
    
    // 排序
    allRecords.sort((a, b) => {
        const codeA = a.code || '';
        const codeB = b.code || '';
        if (codeA === codeB) return 0;
        if (codeA === '') return 1;
        if (codeB === '') return -1;
        return codeB.localeCompare(codeA, 'zh-Hant', { numeric: true });
    });
    
    // 預設顯示第一筆或「選擇紀錄」
    const display = document.getElementById('selectDisplay');
    if (allRecords.length > 0 && !currentLoadedRecordId) {
        currentLoadedRecordId = allRecords[0].id;
        const r = allRecords[0];
        display.innerHTML = (r.code ? r.code + ' ' : '') + r.name + (r.note ? ' (' + r.note + ')' : '') + ' <span style="font-size:1.2em;">▼</span>';
    } else if (currentLoadedRecordId) {
        const selected = allRecords.find(r => r.id === currentLoadedRecordId);
        if (selected) {
            display.innerHTML = (selected.code ? selected.code + ' ' : '') + selected.name + 
                              (selected.note ? ' (' + selected.note + ')' : '') + ' <span style="font-size:1.2em;">▼</span>';
        }
    }
    
    // 預設載入第一筆
    if (allRecords.length > 0 && !document.getElementById('mydate').value) {
        const first = allRecords[0];
        document.getElementById('mydate').value = first.date;
        document.getElementById('mytime').value = first.time;
        document.getElementById('gender').value = first.gender || '男';
        if (first.year) document.getElementById('currentYear').value = first.year;
        query8cFate();
    }
}

function save8cRecord() {
    const name = document.getElementById('userName').value.trim();
    const code = document.getElementById('userCode').value.trim();

    if (!name) {
        alert("請輸入姓名！");
        return;
    }

    let records = JSON.parse(localStorage.getItem('8cRecords') || '[]');

    const newRecord = {
        id: Date.now(),
        code: code,
        name: name,
        note: document.getElementById('userNote').value.trim(),
        category: document.getElementById('userCategory').value || '其他',
        date: document.getElementById('mydate').value,
        time: document.getElementById('mytime').value,
        gender: document.getElementById('gender').value,
        year: document.getElementById('currentYear').value
    };

    if (code) {
        const existIndex = records.findIndex(r => r.code === code);
        if (existIndex !== -1) {
            const oldName = records[existIndex].name || '';
            if (oldName !== name) {
                if (!confirm(`編號「${code}」已存在，原本名字是「${oldName}」，確定要覆蓋成「${name}」嗎？`)) return;
            }
            newRecord.id = records[existIndex].id;
            records[existIndex] = newRecord;
        } else {
            records.unshift(newRecord);
        }
    } else {
        records.unshift(newRecord);
    }

    if (records.length > 120) records.pop();

    localStorage.setItem('8cRecords', JSON.stringify(records));
    loadRecordOptions();

    if (currentUser) saveToCloud();

    alert("✅ 已儲存紀錄：" + (code ? code + " " : "") + name);
}

function deleteCurrentRecord() {
    if (!currentLoadedRecordId) {
        alert("請先選擇要刪除的紀錄！");
        return;
    }
    if (!confirm("確定要刪除這筆紀錄嗎？此操作無法復原。")) return;

    let records = JSON.parse(localStorage.getItem('8cRecords') || '[]');
    records = records.filter(r => r.id != currentLoadedRecordId);
    localStorage.setItem('8cRecords', JSON.stringify(records));

    document.getElementById('userName').value = '';
    document.getElementById('userNote').value = '';
    currentLoadedRecordId = null;

    loadRecordOptions();
    if (currentUser) saveToCloud();
    alert("✅ 已刪除紀錄");
    setNow();
}

function exportRecords() {
    const records = JSON.parse(localStorage.getItem('8cRecords') || '[]');
    if (records.length === 0) return alert("目前沒有任何紀錄可匯出！");
    
    const dataStr = JSON.stringify(records, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const link = document.createElement('a');
    link.href = dataUri;
    link.download = `8c_records_${new Date().toISOString().slice(0,10)}.json`;
    link.click();
}

function importRecords(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const imported = JSON.parse(e.target.result);
            if (!Array.isArray(imported)) return alert("檔案格式錯誤！");
            
            let current = JSON.parse(localStorage.getItem('8cRecords') || '[]');
            current = [...current, ...imported];
            const unique = {};
            current.forEach(r => unique[r.id] = r);
            localStorage.setItem('8cRecords', JSON.stringify(Object.values(unique)));
            loadRecordOptions();
            alert(`✅ 已匯入 ${imported.length} 筆紀錄！`);
        } catch(err) {
            alert("匯入失敗！");
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

// 其他原有功能（神煞、反推等）

// 點擊天干十二／地支十二 → MessageBox 詳細解釋
function showGodDetail(godName) {
    const data = window.data8c;
    if (!data || !data.daily12GodsMeaning) {
        alert("資料尚未載入");
        return;
    }

    const info = data.daily12GodsMeaning[godName];
    if (!info) {
        alert(`尚無「${godName}」的詳細資料`);
        return;
    }

    const contentHTML = `
        <div style="text-align:left;">
            <p><strong>吉兇：</strong>${info.luck}</p>
            <p><strong>星性：</strong>${info.nature}</p>
            <p style="margin-top:14px; color:#444; white-space:pre-line; line-height:1.7; text-align:left;">${info.detail || ''}</p>
        </div>
    `;

    showMessageBox(godName, contentHTML);
}
window.showGodDetail = showGodDetail;

// 點擊天干十神 → MessageBox 詳細解釋
function showTenGodDetail(godName) {
    const data = window.data8c;
    if (!data || !data.tenGodsMeaning) {
        alert("資料尚未載入");
        return;
    }

    const info = data.tenGodsMeaning[godName];
    if (!info) {
        alert(`尚無「${godName}」的詳細資料`);
        return;
    }

    const contentHTML = `
        <div style="text-align:left;">
            <p style="color:#444; white-space:pre-line; line-height:1.7; text-align:left;">${info.content || ''}</p>
        </div>
    `;

    showMessageBox(info.title || godName, contentHTML);
}
window.showTenGodDetail = showTenGodDetail;

function toggleReverse8c() {
    reverse8cEnabled = !reverse8cEnabled;
    const btn = document.getElementById('reverseToggleBtn');
    if (btn) {
        btn.textContent = reverse8cEnabled ? '反推 On' : '反推 Off';
        btn.style.backgroundColor = reverse8cEnabled ? '#10b981' : '#e5e7eb';
        btn.style.color = reverse8cEnabled ? 'white' : '#374151';
    }
    const area = document.getElementById('reverse8cArea');
    if (area) area.style.display = reverse8cEnabled ? 'block' : 'none';
}

function getTodayInHK() {
    const nowInHK = new Date(new Date().toLocaleString("en-US", {timeZone: "Asia/Hong_Kong"}));
    const yyyy = nowInHK.getFullYear();
    const mm = String(nowInHK.getMonth() + 1).padStart(2, '0');
    const dd = String(nowInHK.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

// ====================== 反向推算 - 60甲子選擇器 ======================
const stemsList = ["甲","乙","丙","丁","戊","己","庚","辛","壬","癸"];
const branchesList = ["子","丑","寅","卯","辰","巳","午","未","申","酉","戌","亥"];

// 產生 60 甲子
function getAllJiaZi() {
    const jiazi = [];
    for (let i = 0; i < 60; i++) {
        const stem = stemsList[i % 10];
        const branch = branchesList[i % 12];
        jiazi.push(stem + branch);
    }
    return jiazi;
}

let selectedPillars = {
    year: "",
    month: "",
    day: "",
    hour: ""
};

function showPillarSelector(type, buttonId) {
    const allJiaZi = getAllJiaZi();

    let gridHTML = `<div style="display: grid; grid-template-columns: repeat(10, 1fr); gap: 8px; max-height: 360px; overflow-y: auto; padding: 8px;">`;

    allJiaZi.forEach(jz => {
        gridHTML += `
            <button onclick="selectJiaZi('${type}', '${jz}', '${buttonId}')" 
                    style="padding: 6px 3px; font-size: 0.8em; border: 1px solid #D2B48C; 
                           border-radius: 8px; background: white; cursor: pointer; transition: all 0.2s;">
                ${jz}
            </button>`;
    });

    gridHTML += `</div>`;

    const titleMap = {
        year: "選擇年柱",
        month: "選擇月柱",
        day: "選擇日柱",
        hour: "選擇時柱"
    };

    showMessageBox(titleMap[type], gridHTML);
}

function selectJiaZi(type, jiazi, buttonId) {
    // 關閉 MessageBox
    const modal = document.getElementById('customMessageBox');
    if (modal) modal.remove();

    // 更新按鍵文字
    const btn = document.getElementById(buttonId);
    if (btn) {
        btn.innerHTML = jiazi;
        btn.style.fontWeight = 'bold';
        btn.style.color = '#8B4513';
    }

    // 儲存選擇
    selectedPillars[type] = jiazi;
}

// 執行反向推算（從四粒「選擇」按鈕讀取四柱）
function doReverse8cWithSelector() {
    const yearBtn = document.getElementById('btnYear');
    const monthBtn = document.getElementById('btnMonth');
    const dayBtn = document.getElementById('btnDay');
    const hourBtn = document.getElementById('btnHour');

    const year = yearBtn ? yearBtn.innerText.trim() : '';
    const month = monthBtn ? monthBtn.innerText.trim() : '';
    const day = dayBtn ? dayBtn.innerText.trim() : '';
    const hour = hourBtn ? hourBtn.innerText.trim() : '';

    // 檢查是否都已選擇
    if (!year || year === '選擇' || 
        !month || month === '選擇' || 
        !day || day === '選擇' || 
        !hour || hour === '選擇') {
        alert("請先把四柱全部選擇完畢！");
        return;
    }

    const resultBox = document.getElementById('reverseResult');
    resultBox.innerHTML = "正在反向推算中，請稍候...";

    const results = window.findDatesFromPillars(year, month, day, hour, 1940, 2060, 25);

    if (results.error) {
        resultBox.innerHTML = `<span style="color:red;">${results.error}</span>`;
        return;
    }

    if (results.length === 0) {
        resultBox.innerHTML = "在 1940~2060 年範圍內找不到符合的日期。";
        return;
    }

    // 顯示結果
    let html = `<strong>共找到 ${results.length} 筆可能日期：</strong><br><br>`;

    results.forEach((r, i) => {
        const dateStr = `${r.year}-${r.month.toString().padStart(2,'0')}-${r.day.toString().padStart(2,'0')}`;
        const timeStr = `${r.hour.toString().padStart(2,'0')}:00`;

        html += `<div onclick="fillBaziDate('${dateStr}', '${timeStr}')" 
                     style="margin-bottom:12px; padding:10px; background:white; border-radius:8px; border:1px solid #D2B48C; cursor:pointer; transition: all 0.2s;"
                     onmouseover="this.style.backgroundColor='#f0f8ff'" 
                     onmouseout="this.style.backgroundColor='white'">
            <strong>${i+1}. ${r.year}年${r.month}月${r.day}日　${r.timeRange}</strong><br>`;
        html += `四柱：${r.string8c}<br>`;
        if (r.lunar) html += `農曆：${r.lunar}`;
        html += `</div>`;
    });

    resultBox.innerHTML = html;
}

// 點擊反推結果 → 自動填入日期時間並重新計算
function fillBaziDate(dateStr, timeStr) {
    document.getElementById('mydate').value = dateStr;
    document.getElementById('mytime').value = timeStr;

    // 自動重新計算八字
    query8cFate();

    // 捲動到頂部
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

window.onload = () => {
    loadFromLocal();
    if (!document.getElementById('mydate').value) {
        const nowInHK = new Date(new Date().getTime() + 8 * 3600 * 1000);
        document.getElementById('mydate').value = nowInHK.toISOString().split('T')[0];
        document.getElementById('mytime').value = nowInHK.toISOString().split('T')[1].slice(0, 5);
        document.getElementById('gender').value = '男';
    }
    
    const savedMode = localStorage.getItem('gamChuMode');
    if (savedMode === 'true') isGamChuMode = true;
    
    updateMainTitleColor();
    const recordArea = document.getElementById('jinZhuRecordArea');
    if (recordArea && isGamChuMode) recordArea.style.display = 'block';
    
    loadRecordOptions();
    initReverse8c();
    query8cFate();
};

function initReverse8c() {
    reverse8cEnabled = false;
    const btn = document.getElementById('reverseToggleBtn');
    if (btn) {
        btn.textContent = '反推 Off';
        btn.style.backgroundColor = '#e5e7eb';
        btn.style.color = '#374151';
    }
    const area = document.getElementById('reverse8cArea');
    if (area) area.style.display = 'none';
}

// 說明彈窗
function showHelp() {
    document.getElementById('helpOverlay').style.display = 'flex';
}
function closeHelp() {
    document.getElementById('helpOverlay').style.display = 'none';
}
window.showHelp = showHelp;
window.closeHelp = closeHelp;

// 暴露必要函數給 HTML
window.save8cRecord = save8cRecord;
window.load8cRecord = () => {}; // 已由自訂下拉取代
window.deleteCurrentRecord = deleteCurrentRecord;
window.exportRecords = exportRecords;
window.importRecords = importRecords;
window.toggleReverse8c = toggleReverse8c;
window.toggleGamChuMode = window.toggleGamChuMode || function(){};
