// ss-manage.js - 小六壬連環：項目／分支管理（CRUD、picker、排序、批次、匯出匯入）

function exportSelectedItem() {
    if (!selectedItemId) {
        alert("請先選擇要匯出的項目");
        return;
    }
    const item = items.find(i => i.id === selectedItemId);
    if (!item) return;

    // 匯出時去掉 id（避免匯入時衝突），或保留也可以
    const data = {
        version: 1,
        exportedAt: new Date().toISOString(),
        item: {
            name: item.name,
            note: item.note || "卦象",
            gregorian: item.gregorian,
            lunarTime: item.lunarTime,
            monthGod: item.monthGod,
            dayGod: item.dayGod,
            hourGod: item.hourGod,
            hourGodIndex: item.hourGodIndex,
            branches: item.branches.map(b => ({
                code: b.code,
                desc: b.desc || "",
                number: b.number,
                result: b.result,
                mark: normalizeMark(b.mark)
            }))
        }
    };

    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${item.name || "item"}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

function importItem() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const data = JSON.parse(ev.target.result);
                let toImport = [];

                // 支援兩種格式
                if (Array.isArray(data.items)) {
                    // 匯出全部 的格式
                    toImport = data.items;
                } else if (data.item) {
                    // 匯出單一項目 的格式
                    toImport = [data.item];
                } else if (data.name) {
                    // 直接是 item 物件
                    toImport = [data];
                } else {
                    throw new Error("無法辨識的檔案格式");
                }

                if (!toImport.length) {
                    alert("檔案中沒有項目");
                    return;
                }

                const imported = [];
                toImport.forEach(raw => {
                    if (!raw.name) return;

                    const item = {
                        id: String(Date.now() + Math.random()),
                        name: raw.name,
                        note: raw.note || "卦象",
                        gregorian: raw.gregorian || "",
                        lunarTime: raw.lunarTime || "",
                        monthGod: raw.monthGod || "",
                        dayGod: raw.dayGod || "",
                        hourGod: raw.hourGod || "",
                        hourGodIndex: typeof raw.hourGodIndex === "number" ? raw.hourGodIndex : 0,
                        branches: Array.isArray(raw.branches) ? raw.branches.map(b => ({
                            code: b.code || "",
                            desc: b.desc || "",
                            number: b.number || codeToNumber(b.code || "1"),
                            result: b.result || "",
                            mark: normalizeMark(b.mark)
                        })) : []
                    };
                    items.push(item);
                    imported.push(item);
                });

                if (imported.length) {
                    selectedItemId = imported[imported.length - 1].id; // 選中最後匯入的
                    saveData();
                    refreshItemSelect();
                    renderItems();
                    alert(`已匯入 ${imported.length} 個項目`);
                } else {
                    alert("沒有有效的項目可匯入");
                }
            } catch (err) {
                alert("匯入失敗：" + err.message);
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

function exportAllItems() {
    if (!items.length) {
        alert("沒有項目可匯出");
        return;
    }

    const data = {
        version: 1,
        exportedAt: new Date().toISOString(),
        items: items.map(item => ({
            name: item.name,
            note: item.note || "卦象",
            gregorian: item.gregorian,
            lunarTime: item.lunarTime,
            monthGod: item.monthGod,
            dayGod: item.dayGod,
            hourGod: item.hourGod,
            hourGodIndex: item.hourGodIndex,
            branches: (item.branches || []).map(b => ({
                code: b.code,
                desc: b.desc || "",
                number: b.number,
                result: b.result,
                mark: normalizeMark(b.mark)
            }))
        }))
    };

    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `小六壬項目_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
}


function addItem() {
    //queryLiuren();   // ← 刪掉這行
    const name = document.getElementById('itemName').value.trim();
    if (!name) {
        alert('請輸入項目名稱');
        return;
    }
    if (!currentSnapshot) {
        alert('起課失敗，請稍後再試');
        return;
    }

    const item = {
        id: String(Date.now()),
        name,
		note: "卦象",   // ← 預設
        gregorian: currentSnapshot.gregorian,
        lunarTime: currentSnapshot.lunarTime,
        monthGod: currentSnapshot.monthGod,
        dayGod: currentSnapshot.dayGod,
        hourGod: currentSnapshot.hourGod,
        hourGodIndex: currentSnapshot.hourGodIndex,
        branches: []
    };
    items.push(item);
    selectedItemId = item.id;
    document.getElementById('itemName').value = '';
    saveData();
    refreshItemSelect();
    renderItems();
}

function deleteItemById(itemId) {
    const item = items.find(i => i.id === itemId);
    if (!item) return;

    const contentHTML = `
        <p style="margin:0 0 20px 0;">確定刪除項目「<strong>${escapeHtml(item.name)}</strong>」？</p>
        <div style="text-align:right;">
            <button type="button" onclick="closeMessageBox()"
                    style="padding:8px 18px; margin-right:8px; border:none; border-radius:8px; background:#ddd; color:#333; cursor:pointer;">取消</button>
            <button type="button" onclick="confirmDeleteItem('${itemId}')"
                    style="padding:8px 18px; border:none; border-radius:8px; background:#C62828; color:#fff; cursor:pointer;">刪除</button>
        </div>
    `;
    showMessageBox("刪除項目", contentHTML);
}

function confirmDeleteItem(itemId) {
    const item = items.find(i => i.id === itemId);
    if (item) {
        items = items.filter(i => i.id !== itemId);
        if (selectedItemId === itemId) selectedItemId = '';
        saveData();
        refreshItemSelect();
        renderItems();
    }
    closeMessageBox();
}

function addBranch() {
    if (!selectedItemId) {
        alert('請先新增或選擇一個項目');
        return;
    }
    const code = document.getElementById('branchCode').value.trim();
    const desc = document.getElementById('branchDesc').value.trim();
    if (!code) {
        alert('請輸入分支代號');
        return;
    }
    if (!/^[A-Za-z0-9]+$/.test(code)) {
        alert('分支代號只可以是數字或英文');
        return;
    }

    // ★ 必須先有這行，後面才能用 item
    const item = items.find(i => i.id === selectedItemId);
    if (!item) return;

    const n = codeToNumber(code);

    item.branches.push({ code, desc, number: n, result: "", mark: "未知🧿"});
    recalcBranchesFrom(item, item.branches.length - 1);
    document.getElementById('branchCode').value = '';
    document.getElementById('branchDesc').value = '';
    saveData();
    renderItems();
}

/* ---------- 分支：拖拽排序 ---------- */
let branchDrag = null;
let branchSortMode = false;   // false = 固定模式, true = 可排序模式

function onBranchDragStart(e, itemId, index) {
    if (!branchSortMode || currentSortItemId !== itemId) return;   // 只允許目前開啟排序的項目拖動
    if (e.button !== undefined && e.button !== 0) return;
    branchDrag = {
        itemId,
        index,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        active: false,
        slot: index
    };
    const handle = e.currentTarget;
    if (handle.setPointerCapture) {
        try { handle.setPointerCapture(e.pointerId); } catch (_) {}
    }
}

function onBranchDragMove(e) {
    const d = branchDrag;
    if (!d || e.pointerId !== d.pointerId) return;

    if (!d.active) {
        if (Math.abs(e.clientX - d.startX) < 6 && Math.abs(e.clientY - d.startY) < 6) return;
        d.active = true;
        const row = document.querySelector(`.branch-item[data-index="${d.index}"]`);
        if (row) row.classList.add('dragging');
    }

    if (e.cancelable) e.preventDefault();

    const el = document.elementFromPoint(e.clientX, e.clientY);
    const row = el && el.closest ? el.closest('.branch-item') : null;

    document.querySelectorAll('.branch-item.drop-before, .branch-item.drop-after')
        .forEach(r => r.classList.remove('drop-before', 'drop-after'));

    if (row) {
        const rect = row.getBoundingClientRect();
        const after = e.clientY > rect.top + rect.height / 2;
        row.classList.add(after ? 'drop-after' : 'drop-before');
        const idx = Number(row.dataset.index);
        d.slot = idx + (after ? 1 : 0);
    }
}

function onBranchDragEnd() {
    const d = branchDrag;
    if (!d) return;
    branchDrag = null;

    document.querySelectorAll('.branch-item.dragging, .branch-item.drop-before, .branch-item.drop-after')
        .forEach(r => r.classList.remove('dragging', 'drop-before', 'drop-after'));

    if (!d.active) return;

    let slot = d.slot;
    if (d.index < slot) slot -= 1;
    if (slot === d.index) return;

    const item = items.find(i => i.id === d.itemId);
    if (!item || !item.branches[d.index]) return;

    const [moved] = item.branches.splice(d.index, 1);
    item.branches.splice(slot, 0, moved);
    recalcBranchesFrom(item, Math.min(d.index, slot));
    saveData();
    renderItems();
}

let currentSortItemId = null;  // 目前正在排序的項目ID，null 表示沒有

function toggleBranchSortModeForItem(itemId) {
    if (currentSortItemId === itemId) {
        // 再次點擊 = 關閉排序模式
        branchSortMode = false;
        currentSortItemId = null;
    } else {
        // 點擊其他或第一次 = 開啟排序模式
        branchSortMode = true;
        currentSortItemId = itemId;
    }
    
    renderItems();   // 重新渲染所有按鈕與拖拽狀態
}

function updateSortButton(itemId) {
    const btn = document.getElementById(`sortToggleBtn-${itemId}`);
    if (!btn) return;
    const icon = btn.querySelector('.sort-icon');
    const text = btn.querySelector('.sort-text');
    const isActive = branchSortMode && currentSortItemId === itemId;

    if (isActive) {
        icon.textContent = '🔄';
        text.textContent = '排序分支⋮⋮';
        btn.style.background = '#C9A227';   // 金色 = 正在可拖動排序
    } else {
        icon.textContent = '🔄';
        text.textContent = '排序分支⋮⋮';
        btn.style.background = '#8B4513';   // 預設狀態（點擊後進入排序模式）
    }
}

/* ---------- 分支：插入 ---------- */
function insertBranch(itemId, beforeIndex) {
    const item = items.find(i => i.id === itemId);
    if (!item) return;

    const contentHTML = `
        <p style="margin:0 0 14px 0; color:#666;">在第 ${beforeIndex + 1} 支之前插入</p>
        <input type="text" id="insertBranchCodeInput" placeholder="分支代號（只准英數）"
               style="width:100%; padding:8px; font-size:1em; border:2px solid #8B4513; border-radius:8px; box-sizing:border-box; margin-bottom:8px;"
               oninput="this.value = this.value.replace(/[^A-Za-z0-9]/g, '')">
        <input type="text" id="insertBranchDescInput" placeholder="分支簡述"
               style="width:100%; padding:8px; font-size:1em; border:2px solid #8B4513; border-radius:8px; box-sizing:border-box;">
        <div style="margin-top:16px; text-align:right;">
            <button type="button" onclick="closeMessageBox()"
                    style="padding:8px 16px; margin-right:8px; border:none; border-radius:8px; background:#ddd; cursor:pointer;">取消</button>
            <button type="button" onclick="saveInsertBranch('${itemId}', ${beforeIndex})"
                    style="padding:8px 16px; border:none; border-radius:8px; background:#8B4513; color:#fff; cursor:pointer;">插入</button>
        </div>
    `;
    showMessageBox("插入分支", contentHTML);
    setTimeout(() => {
        const input = document.getElementById('insertBranchCodeInput');
        if (input) input.focus();
    }, 50);
}

function saveInsertBranch(itemId, beforeIndex) {
    const item = items.find(i => i.id === itemId);
    if (!item) return;

    const codeEl = document.getElementById('insertBranchCodeInput');
    const descEl = document.getElementById('insertBranchDescInput');
    const code = codeEl ? codeEl.value.trim() : '';
    const desc = descEl ? descEl.value.trim() : '';

    if (!code) { alert('請輸入分支代號'); return; }
    if (!/^[A-Za-z0-9]+$/.test(code)) { alert('分支代號只可以是數字或英文'); return; }

    item.branches.splice(beforeIndex, 0, {
        code,
        desc,
        number: codeToNumber(code),
        result: "",
        mark: "未知🧿"
    });
    recalcBranchesFrom(item, beforeIndex);
    saveData();
    closeMessageBox();
    renderItems();
}

/* ---------- 分支：刪除 ---------- */
function deleteBranch(itemId, branchIndex) {
    const item = items.find(i => i.id === itemId);
    if (!item || !item.branches[branchIndex]) return;

    const b = item.branches[branchIndex];
    const label = b.code + (b.desc ? '　' + b.desc : '');
    const contentHTML = `
        <p style="margin:0 0 20px 0;">確定刪除分支「<strong>${escapeHtml(label)}</strong>」？</p>
        <div style="text-align:right;">
            <button type="button" onclick="closeMessageBox()"
                    style="padding:8px 18px; margin-right:8px; border:none; border-radius:8px; background:#ddd; color:#333; cursor:pointer;">取消</button>
            <button type="button" onclick="confirmDeleteBranch('${itemId}', ${branchIndex})"
                    style="padding:8px 18px; border:none; border-radius:8px; background:#C62828; color:#fff; cursor:pointer;">刪除</button>
        </div>
    `;
    showMessageBox("刪除分支", contentHTML);
}

function confirmDeleteBranch(itemId, branchIndex) {
    const item = items.find(i => i.id === itemId);
    if (!item || !item.branches[branchIndex]) { closeMessageBox(); return; }

    item.branches.splice(branchIndex, 1);
    recalcBranchesFrom(item, branchIndex);
    saveData();
    closeMessageBox();
    renderItems();
}

/* ---------- 分支：批次新增 ---------- */
function openBatchBranch() {
    if (!selectedItemId) {
        alert('請先新增或選擇一個項目');
        return;
    }

    const contentHTML = `
        <p style="margin:0 0 8px 0; color:#666;">每行一支；一行多個代號會自動拆開。支援：</p>
        <pre style="margin:0 0 10px 0; padding:8px; background:#fdf8ef; border-radius:6px; font-size:0.85em; color:#555; white-space:pre-wrap;">5 第二號碼
7,第一號碼
13
5,7,15,31</pre>
        <textarea id="batchBranchInput" rows="6" placeholder="貼上分支資料…"
                  style="width:100%; padding:8px; font-size:1em; font-family:inherit; border:2px solid #8B4513; border-radius:8px; box-sizing:border-box; resize:vertical;"></textarea>
        <div style="margin-top:16px; text-align:right;">
            <button type="button" onclick="closeMessageBox()"
                    style="padding:8px 16px; margin-right:8px; border:none; border-radius:8px; background:#ddd; cursor:pointer;">取消</button>
            <button type="button" onclick="saveBatchBranches()"
                    style="padding:8px 16px; border:none; border-radius:8px; background:#8B4513; color:#fff; cursor:pointer;">加入</button>
        </div>
    `;
    showMessageBox("批次新增分支", contentHTML);
    setTimeout(() => {
        const ta = document.getElementById('batchBranchInput');
        if (ta) ta.focus();
    }, 50);
}

function parseBatchBranchLines(text) {
    const rows = [];
    String(text || '').split(/\r?\n/).forEach(rawLine => {
        const line = rawLine.trim();
        if (!line) return;

        // 一行多個純代號：5,7,15,31 或 5 7 15 31
        const tokens = line.split(/[\s,，、]+/).filter(Boolean);
        if (tokens.length > 1 && tokens.every(t => /^[A-Za-z0-9]+$/.test(t))) {
            tokens.forEach(code => rows.push({ code, desc: "" }));
            return;
        }

        // 代號 + 簡述：5 第二號碼 / 7,第一號碼
        const m = line.match(/^([A-Za-z0-9]+)[\s,，、]+(.*)$/);
        if (m) {
            rows.push({ code: m[1], desc: (m[2] || "").trim() });
        } else if (/^[A-Za-z0-9]+$/.test(line)) {
            rows.push({ code: line, desc: "" });
        } else {
            rows.push({ invalid: line });
        }
    });
    return rows;
}

function saveBatchBranches() {
    if (!selectedItemId) { alert('請先新增或選擇一個項目'); return; }
    const item = items.find(i => i.id === selectedItemId);
    const ta = document.getElementById('batchBranchInput');
    if (!item || !ta) return;

    const rows = parseBatchBranchLines(ta.value);
    const valid = rows.filter(r => !r.invalid);
    if (!valid.length) {
        alert('沒有有效的分支，請檢查格式');
        return;
    }

    const startIndex = item.branches.length;
    valid.forEach(r => {
        item.branches.push({
            code: r.code,
            desc: r.desc || "",
            number: codeToNumber(r.code),
            result: "",
            mark: "未知🧿"
        });
    });
    recalcBranchesFrom(item, startIndex);

    saveData();
    closeMessageBox();
    renderItems();

    const skipped = rows.length - valid.length;
    showMessageBox("批次新增完成",
        `<p style="margin:0;">已加入 <strong>${valid.length}</strong> 支分支。` +
        (skipped ? `<br>略過 ${skipped} 行（格式不符）。` : '') + `</p>`);
}

function editBranchDesc(itemId, branchIndex) {
    const item = items.find(i => i.id === itemId);
    if (!item || !item.branches[branchIndex]) return;

    const b = item.branches[branchIndex];
    const current = b.desc || "";

    // 用 MessageBox 較美；若沒載入可用 prompt
    if (typeof showMessageBox === "function") {
        const contentHTML = `
            <p style="margin:0 0 8px 0; color:#666;">代號：<strong>${escapeHtml(b.code)}</strong></p>
			<br><br>
            <input type="text" id="editBranchDescInput" value="${escapeHtml(current)}"
                   style="width:100%; padding:8px; font-size:1em; border:2px solid #8B4513; border-radius:8px; box-sizing:border-box;">
            <div style="margin-top:16px; text-align:right;">
                <button type="button" onclick="closeMessageBox()"
                        style="padding:8px 16px; margin-right:8px; border:none; border-radius:8px; background:#ddd; cursor:pointer;">取消</button>
                <button type="button" onclick="saveBranchDesc('${itemId}', ${branchIndex})"
                        style="padding:8px 16px; border:none; border-radius:8px; background:#8B4513; color:#fff; cursor:pointer;">儲存</button>
            </div>
        `;
        showMessageBox("修改分支簡述", contentHTML);
        setTimeout(() => {
            const input = document.getElementById("editBranchDescInput");
            if (input) { input.focus(); input.select(); }
        }, 50);
    } else {
        const next = prompt("修改分支簡述（代號 " + b.code + " 不可改）", current);
        if (next === null) return;
        b.desc = next.trim();
        saveData();
        renderItems();
    }
}

function saveBranchDesc(itemId, branchIndex) {
    const item = items.find(i => i.id === itemId);
    if (!item || !item.branches[branchIndex]) return;

    const input = document.getElementById("editBranchDescInput");
    if (!input) return;

    item.branches[branchIndex].desc = input.value.trim();
    saveData();
    closeMessageBox();
    renderItems();
}

function onItemSelect() {
    selectedItemId = document.getElementById('itemSelect').value;
    saveData();
    updateItemPickerLabel();
    renderItems();
}

function sortedItems() {
    // 依名稱由小至大排序（中文也適用）
    return [...items].sort((a, b) =>
        (a.name || '').localeCompare(b.name || '', 'zh-Hant')
    );
}

function refreshItemSelect() {
    const sel = document.getElementById('itemSelect');
    const sorted = sortedItems();

    // 隱藏的原生 select 只負責保存狀態，畫面由可搜尋下拉顯示
    sel.innerHTML = '<option value="">選擇項目</option>' +
        sorted.map(i => `<option value="${i.id}">${escapeHtml(i.name)}</option>`).join('');
    sel.value = selectedItemId || '';

    updateItemPickerLabel();
    const input = document.getElementById('itemSearchInput');
    renderItemPicker(input ? input.value : '');
}

function updateItemPickerLabel() {
    const label = document.getElementById('itemPickerLabel');
    if (!label) return;
    const item = items.find(i => i.id === selectedItemId);
    const name = item ? item.name : '選擇項目';
    label.textContent = name;
    label.classList.toggle('placeholder', !item);
    const btn = document.getElementById('itemPickerBtn');
    if (btn) btn.title = name;
}

function renderItemPicker(keyword) {
    const list = document.getElementById('itemPickerList');
    if (!list) return;

    const kw = (keyword || '').trim().toLowerCase();
    const all = sortedItems();
    const shown = kw
        ? all.filter(i =>
            (i.name || '').toLowerCase().includes(kw) ||
            (i.note || '').toLowerCase().includes(kw))
        : all;

    let html = `<div class="item-picker-count">共 ${all.length} 個項目` +
        (kw ? `，符合 ${shown.length} 個` : (all.length > 8 ? '（可輸入關鍵字搜尋）' : '')) +
        `</div>`;

    if (!shown.length) {
        html += '<div class="item-picker-empty">找不到符合的項目</div>';
    } else {
        html += shown.map(i => {
            const active = i.id === selectedItemId ? ' active' : '';
            const note = i.note && i.note !== '卦象'
                ? `<span class="item-picker-row-note">${escapeHtml(i.note)}</span>`
                : '';
            return `<div class="item-picker-row${active}" role="option" data-id="${escapeHtml(i.id)}"
                         onclick="selectItemFromPicker(this.dataset.id)">
                        <span class="item-picker-row-name">${escapeHtml(i.name)}</span>${note}
                    </div>`;
        }).join('');
    }

    list.innerHTML = html;
}

function selectItemFromPicker(id) {
    selectedItemId = id || '';
    const sel = document.getElementById('itemSelect');
    if (sel) sel.value = selectedItemId;
    saveData();
    updateItemPickerLabel();
    renderItems();
    closeItemPicker();
}

function openItemPicker() {
    const panel = document.getElementById('itemPickerPanel');
    const btn = document.getElementById('itemPickerBtn');
    const input = document.getElementById('itemSearchInput');
    if (!panel) return;

    panel.classList.add('open');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    if (input) input.value = '';
    renderItemPicker('');
    if (input) setTimeout(() => input.focus(), 0);
}

function closeItemPicker() {
    const panel = document.getElementById('itemPickerPanel');
    const btn = document.getElementById('itemPickerBtn');
    if (panel) panel.classList.remove('open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
}

function toggleItemPicker(e) {
    if (e) e.stopPropagation();
    const panel = document.getElementById('itemPickerPanel');
    if (!panel) return;
    if (panel.classList.contains('open')) closeItemPicker();
    else openItemPicker();
}

function filterItemPicker() {
    const input = document.getElementById('itemSearchInput');
    renderItemPicker(input ? input.value : '');
}

function onItemSearchKeydown(e) {
    if (e.key === 'Escape') {
        e.preventDefault();
        closeItemPicker();
        return;
    }
    if (e.key === 'Enter') {
        e.preventDefault();
        const first = document.querySelector('#itemPickerList .item-picker-row');
        if (first) selectItemFromPicker(first.dataset.id);
    }
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function saveData() {
    localStorage.setItem(ITEM_STORAGE_KEY, JSON.stringify({
        items,
        selectedItemId
    }));
    // 只要登入就上傳，不管開關
    if (typeof saveToCloud === 'function' && currentUser) {
        saveToCloud();
    }
}

function loadData() {
    try {
        let raw = localStorage.getItem(ITEM_STORAGE_KEY);
        // 沿用舊版資料（若有）
        if (!raw) raw = localStorage.getItem('xiaoliuren-data');
        if (!raw) return;
        const data = JSON.parse(raw);
        if (Array.isArray(data.items)) items = data.items;
        if (typeof data.selectedItemId === 'string') selectedItemId = data.selectedItemId;

        // 舊資料的狀態可能沒有圖示，載入時統一補上
        items.forEach(item => {
            (item.branches || []).forEach(b => {
                b.mark = normalizeMark(b.mark);
            });
        });
    } catch (e) {
        items = [];
        selectedItemId = '';
    }
}

function renderItems() {
    const box = document.getElementById('itemList');
    const shown = selectedItemId
        ? items.filter(i => i.id === selectedItemId)
        : [];
    if (!shown.length) {
        box.innerHTML = '';
        return;
    }

    box.innerHTML = shown.map(item => {
        const branchesHtml = item.branches.length
            ? item.branches.map((b, idx) => {
				const mark = normalizeMark(b.mark);
				const isSortable = branchSortMode && currentSortItemId === item.id;
				return `
				  <div class="branch-item" data-index="${idx}">
					<span class="branch-drag" 
          title="${isSortable ? '按住拖動改變順序' : '點擊右側「排序分支⋮⋮」即可拖動'}"
          style="color: ${isSortable ? '#d35400' : '#bbb'}; cursor: ${isSortable ? 'grab' : 'default'};"
		  onpointerdown="onBranchDragStart(event, '${item.id}', ${idx})"
		  onpointermove="onBranchDragMove(event)"
		  onpointerup="onBranchDragEnd(event)"
		  onpointercancel="onBranchDragEnd(event)">⋮⋮</span>
					<span class="branch-code"
						  style="cursor:pointer; text-decoration:underline dotted;"
						  onclick="editBranchCode('${item.id}', ${idx})"
						  title="點擊修改代號">
						${escapeHtml(b.code)}
					</span>
					<span class="branch-desc"
						  style="cursor:pointer; text-decoration:underline dotted;"
						  onclick="editBranchDesc('${item.id}', ${idx})">
					  ${escapeHtml(b.desc || "null")}
					</span>
					<span class="branch-result"
						  style="${godStyle(b.result)}"
						  onclick="showGodInfo('${b.result}')">${b.result}</span>
					<span class="branch-mark"
						  style="margin-left:8px; cursor:pointer; color:#8B4513; font-size:0.9em;"
						  onclick="editBranchMark('${item.id}', ${idx})"
						  title="點擊修改">
					  ${escapeHtml(mark)}
					</span>
					<span class="branch-actions">
						<button type="button" class="branch-action delete"
								onclick="deleteBranch('${item.id}', ${idx})"
								title="刪除分支">✕</button>
					</span>
				  </div>
				`;
			}).join("")
            : '<p class="empty-note">尚未新增分支</p>';

        return `
            <div class="item-card${item.id === selectedItemId ? ' selected' : ''}">
				<div class="item-head" style="display:flex; align-items:center; gap:10px;">
					<span style="cursor:pointer; text-decoration:underline dotted;"
						  onclick="editItemName('${item.id}')"
						  title="點擊修改名稱">
						${escapeHtml(item.name)}
					</span>
					<span>
						<span class="item-note"
							  style="margin-left:6px; font-size:0.8em; cursor:pointer; text-decoration:underline dotted; color:#555;"
							  onclick="editItemNote('${item.id}')">
							${escapeHtml(item.note || "卦象")}
						</span>
					</span>
					<button type="button"
							onclick="deleteItemById('${item.id}'); event.stopImmediatePropagation();"
							title="刪除項目"
							style="margin-left:auto; padding:2px 4px; font-size:0.8em; background:#C62828; color:#fff; border:none; border-radius:4px; cursor:pointer;">
						刪除
					</button>
					<button type="button"
							onclick="copyItemText('${item.id}'); event.stopImmediatePropagation();"
							style="padding:2px 4px; font-size:0.8em; background:#8B4513; color:#fff; border:none; border-radius:4px; cursor:pointer;">
						複製
					</button>
				</div>
                <div class="item-meta">${item.lunarTime}</div>
                <div class="gods-inline" style="display: flex;">
                    <span class="god-chip" style="${godStyle(item.monthGod)}"onclick="showGodInfo('${item.monthGod}')">${item.monthGod}</span>
                    <span class="god-chip" style="${godStyle(item.dayGod)}"onclick="showGodInfo('${item.dayGod}')">${item.dayGod}</span>
                    <span class="god-chip" style="${godStyle(item.hourGod)}"onclick="showGodInfo('${item.hourGod}')">${item.hourGod}</span>
                	<button id="sortToggleBtn-${item.id}" 
							onclick="toggleBranchSortModeForItem('${item.id}'); event.stopImmediatePropagation();"
							style="margin-left:auto; padding:2px 4px; font-size:0.85em; background:#8B4513; color:#fff; border:none; border-radius:6px; cursor:pointer;">
						<span class="sort-icon">🔄</span> <span class="sort-text">排序分支⋮⋮</span>
					</button>
				
				</div>

                <div class="branch-list">${branchesHtml}</div>
            </div>
        `;
    }).join('');

    // 更新所有排序按鈕狀態
    setTimeout(() => {
        if (selectedItemId) {
            updateSortButton(selectedItemId);
        }
    }, 10);
}

function editItemName(itemId) {
    const item = items.find(i => i.id === itemId);
    if (!item) return;
    const current = item.name || "";

    const contentHTML = `
        <p style="margin:0 0 6px 0;">項目名稱</p>
        <input type="text" id="editItemNameInput" value="${escapeHtml(current)}"
               style="width:100%; padding:8px; font-size:1.1em; border:2px solid #8B4513; border-radius:8px; box-sizing:border-box;">
        <div style="margin-top:16px; text-align:right;">
            <button type="button" onclick="closeMessageBox()"
                    style="padding:8px 16px; margin-right:8px; border:none; border-radius:8px; background:#ddd; cursor:pointer;">取消</button>
            <button type="button" onclick="saveItemName('${itemId}')"
                    style="padding:8px 16px; border:none; border-radius:8px; background:#8B4513; color:#fff; cursor:pointer;">儲存</button>
        </div>
    `;
    showMessageBox("修改項目名稱", contentHTML);
    setTimeout(() => {
        const input = document.getElementById("editItemNameInput");
        if (input) { input.focus(); input.select(); }
    }, 50);
}

function saveItemName(itemId) {
    const item = items.find(i => i.id === itemId);
    if (!item) return;
    const input = document.getElementById("editItemNameInput");
    if (!input) return;

    const v = input.value.trim();
    if (!v) {
        alert("名稱不能空白");
        return;
    }
    item.name = v;
    saveData();
    closeMessageBox();
    refreshItemSelect();   // 下拉選單也要更新名稱
    renderItems();
}

function editBranchMark(itemId, branchIndex) {
    const item = items.find(i => i.id === itemId);
    if (!item || !item.branches[branchIndex]) return;

    const b = item.branches[branchIndex];
    const current = normalizeMark(b.mark);

    const options = branchMarks.map(m =>
        `<option value="${m}" ${m === current ? "selected" : ""}>${m}</option>`
    ).join("");

    const contentHTML = `
        <p style="margin:0 0 8px 0; color:#666;">
            ${escapeHtml(b.code)}　${escapeHtml(b.desc)}　<strong>${escapeHtml(b.result)}</strong>
        </p>
        <p style="margin:0 0 6px 0;">結果是</p>
        <select id="editBranchMarkSelect"
                style="width:100%; padding:8px; font-size:1.1em; border:2px solid #8B4513; border-radius:8px;">
            ${options}
        </select>
        <div style="margin-top:16px; text-align:right;">
            <button type="button" onclick="closeMessageBox()"
                    style="padding:8px 16px; margin-right:8px; border:none; border-radius:8px; background:#ddd; cursor:pointer;">取消</button>
            <button type="button" onclick="saveBranchMark('${itemId}', ${branchIndex})"
                    style="padding:8px 16px; border:none; border-radius:8px; background:#8B4513; color:#fff; cursor:pointer;">確定</button>
        </div>
    `;
    showMessageBox("分支結果", contentHTML);
}

function saveBranchMark(itemId, branchIndex) {
    const item = items.find(i => i.id === itemId);
    if (!item || !item.branches[branchIndex]) return;

    const sel = document.getElementById("editBranchMarkSelect");
    if (!sel) return;

    item.branches[branchIndex].mark = sel.value;
    saveData();
    closeMessageBox();
    renderItems();
}

function godStyle(godName) {
  const g = siuData && siuData.gods[godName];
  const color = g ? (elementColor[g.element] || "#8B4513") : "#8B4513";
  return `color:${color}; cursor:pointer; font-weight:bold;`;
}

function copyItemText(itemId) {
    const item = items.find(i => i.id === itemId);
    if (!item) return;

    const lines = [];
    lines.push(item.name);
	lines.push(item.note || "卦象");
    //lines.push(item.gregorian);
    lines.push(item.lunarTime);
    lines.push(`${item.monthGod}　${item.dayGod}　${item.hourGod}`);
    //lines.push("");

    if (!item.branches.length) {
        lines.push("（無分支）");
    } else {
        item.branches.forEach((b, i) => {
            const mark = normalizeMark(b.mark);
            const desc = b.desc || "";
            // 例：1. 88K  某簡述  → 赤口　應課
            lines.push(`${b.code}  ${desc}  → ${b.result}　${mark}`);
        });
    }

    const text = lines.join("\n");

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            if (typeof showMessageBox === "function") {
                showMessageBox("已複製", "<p>項目內容已複製到剪貼簿</p>");
            } else {
                alert("已複製到剪貼簿");
            }
        }).catch(() => fallbackCopy(text));
    } else {
        fallbackCopy(text);
    }
}

function editItemNote(itemId) {
    const item = items.find(i => i.id === itemId);
    if (!item) return;
    const current = item.note || "卦象";

    const contentHTML = `
        <p style="margin:0 0 6px 0;">項目簡述</p>
        <input type="text" id="editItemNoteInput" value="${escapeHtml(current)}"
               style="width:100%; padding:8px; font-size:1em; border:2px solid #8B4513; border-radius:8px; box-sizing:border-box;">
        <div style="margin-top:16px; text-align:right;">
            <button type="button" onclick="closeMessageBox()"
                    style="padding:8px 16px; margin-right:8px; border:none; border-radius:8px; background:#ddd; cursor:pointer;">取消</button>
            <button type="button" onclick="saveItemNote('${itemId}')"
                    style="padding:8px 16px; border:none; border-radius:8px; background:#8B4513; color:#fff; cursor:pointer;">儲存</button>
        </div>
    `;
    showMessageBox("修改項目簡述", contentHTML);
    setTimeout(() => {
        const input = document.getElementById("editItemNoteInput");
        if (input) { input.focus(); input.select(); }
    }, 50);
}

function saveItemNote(itemId) {
    const item = items.find(i => i.id === itemId);
    if (!item) return;
    const input = document.getElementById("editItemNoteInput");
    if (!input) return;

    const v = input.value.trim();
    item.note = v || "卦象";   // 空白就回到預設
    saveData();
    closeMessageBox();
    renderItems();
}

function editBranchCode(itemId, branchIndex) {
    const item = items.find(i => i.id === itemId);
    if (!item || !item.branches[branchIndex]) return;

    const b = item.branches[branchIndex];
    const current = b.code || "";

    const contentHTML = `
        <p style="margin:0 0 6px 0;">分支代號（只准英數）</p>
        <input type="text" id="editBranchCodeInput" value="${escapeHtml(current)}"
               style="width:100%; padding:8px; font-size:1.1em; border:2px solid #8B4513; border-radius:8px; box-sizing:border-box;"
               oninput="this.value = this.value.replace(/[^A-Za-z0-9]/g, '')">
        <div style="margin-top:16px; text-align:right;">
            <button type="button" onclick="closeMessageBox()"
                    style="padding:8px 16px; margin-right:8px; border:none; border-radius:8px; background:#ddd; cursor:pointer;">取消</button>
            <button type="button" onclick="saveBranchCode('${itemId}', ${branchIndex})"
                    style="padding:8px 16px; border:none; border-radius:8px; background:#8B4513; color:#fff; cursor:pointer;">儲存</button>
        </div>
    `;
    showMessageBox("修改分支代號", contentHTML);
    setTimeout(() => {
        const input = document.getElementById("editBranchCodeInput");
        if (input) { input.focus(); input.select(); }
    }, 50);
}

function saveBranchCode(itemId, branchIndex) {
    const item = items.find(i => i.id === itemId);
    if (!item || !item.branches[branchIndex]) return;

    const input = document.getElementById("editBranchCodeInput");
    if (!input) return;

    const newCode = input.value.trim();
    if (!newCode) {
        alert("代號不能空白");
        return;
    }
    if (!/^[A-Za-z0-9]+$/.test(newCode)) {
        alert("只准數字或英文");
        return;
    }

    // 更新代號
    item.branches[branchIndex].code = newCode;
    item.branches[branchIndex].number = codeToNumber(newCode);

    // 從被改的這支開始，往後全部重算六神
    recalcBranchesFrom(item, branchIndex);

    saveData();
    closeMessageBox();
    renderItems();
}

function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try {
        document.execCommand("copy");
        if (typeof showMessageBox === "function") {
            showMessageBox("已複製", "<p>項目內容已複製到剪貼簿</p>");
        } else {
            alert("已複製到剪貼簿");
        }
    } catch (e) {
        alert("複製失敗，請手動選取");
    }
    document.body.removeChild(ta);
}

function addSampleItem() {
    const year = 2026, month = 5, day = 14, hour = 14, minute = 30;
    const result = window.get8c(year, month, day, hour, minute);
    if (!result || result.error) return;

    // 用現有規則算月／日／時神（跟 queryLiuren 同一套）
    const monthNumStr = String(result.lunar.month).replace("閏", "");
    const lunarMonthNum = chineseMonthToNum[monthNumStr];
    const chineseDayList = ["初一","初二","初三","初四","初五","初六","初七","初八","初九","初十",
                            "十一","十二","十三","十四","十五","十六","十七","十八","十九","二十",
                            "廿一","廿二","廿三","廿四","廿五","廿六","廿七","廿八","廿九","三十"];
    const lunarDayNum = chineseDayList.indexOf(result.lunar.day) + 1;
    const monthGodIndex = (lunarMonthNum - 1) % 6;
    const dayGodIndex = (monthGodIndex + (lunarDayNum - 1)) % 6;
    const hourPos = branchToPos[result.branches.hour];
    const hourGodIndex = (dayGodIndex + (hourPos - 1)) % 6;

    const sample = {
        id: "sample-26-054",
        name: "六合彩",
        note: "Sample 26/054",
        gregorian: "2026-05-14 14:30",
        lunarTime: `${result.lunar.full}　${result.branches.hour}時`,
        monthGod: liurenGods[monthGodIndex],
        dayGod: liurenGods[dayGodIndex],
        hourGod: liurenGods[hourGodIndex],
        hourGodIndex,
        branches: []
    };

    const raw = [
        { code: "5",  desc: "第二號碼" },
        { code: "7",  desc: "第一號碼" },
        { code: "13", desc: "第五號碼" },
        { code: "15", desc: "第六號碼" },
        { code: "31", desc: "第四號碼" }
    ];

    raw.forEach(row => {
        const n = codeToNumber(row.code);
        const startIndex = sample.branches.length === 0
            ? sample.hourGodIndex
            : liurenGods.indexOf(sample.branches[sample.branches.length - 1].result);
        const god = godFromStart(startIndex, n);
        sample.branches.push({
            code: row.code,
            desc: row.desc,
            number: n,
            result: god,
            mark: "未知🧿"
        });
    });

    items.push(sample);
    selectedItemId = sample.id;
    saveData();
}

