// GamChuMode.js - 金主模式（Google 登入 + Firestore 雲端同步 - Debug 版）
let isGamChuMode = false;
let currentUser = null;

//console.log("GamChuMode.js 已載入");

// Google 登入
async function googleLogin() {
    try {
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.addScope('profile');   // 確保取得 given_name（名）
        const result = await auth.signInWithPopup(provider);
        currentUser = result.user;
        console.log("登入成功", currentUser.uid);
        // 取得 Google 帳戶的「名」(given_name)，只顯示名、不顯示姓
        await fetchGivenName(result.credential, currentUser.uid);
        updateAuthUI();
        // 同步更新右上角登入按鈕（避免 onAuthStateChanged 早於快取完成而顯示全名）
        const loginBtn = document.getElementById('loginBtn');
        if (loginBtn) loginBtn.textContent = resolveDisplayName(currentUser, '已登入');
        loadFromCloud();   // 登入後立即載入雲端資料
        //已移除alert
		//alert(`✅ 登入成功！\n${currentUser.displayName}`);
    } catch (error) {
        console.error("登入失敗", error);
        //已移除alert
		//alert("登入失敗：" + error.message);
    }
}

// 從 Google userinfo 取得「名」(given_name)，存入 localStorage 供顯示用
async function fetchGivenName(credential, uid) {
    try {
        const accessToken = credential && credential.accessToken;
        if (!accessToken) { console.warn('無 access token，跳過 given_name 取得'); return; }
        const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { 'Authorization': 'Bearer ' + accessToken }
        });
        if (!res.ok) { console.warn('userinfo 回應異常', res.status); return; }
        const data = await res.json();
        if (data && data.given_name) {
            localStorage.setItem('givenName_' + uid, data.given_name);
            console.log('已取得 given_name:', data.given_name);
        } else {
            console.warn('userinfo 無 given_name 欄位', data);
        }
    } catch (e) {
        console.warn('取得 given_name 失敗', e);
    }
}

// 顯示名解析：優先用快取的 given_name（名），否則退回 displayName / email
function resolveDisplayName(user, fallback) {
    if (!user) return fallback || '';
    let given = '';
    try { given = localStorage.getItem('givenName_' + user.uid) || ''; } catch (e) {}
    return given || user.displayName || user.email || (fallback || '');
}

function logout() {
    auth.signOut().then(() => {
        currentUser = null;
        updateAuthUI();
    });
}

function updateAuthUI() {
    const loginArea = document.getElementById('loginArea');
    const userArea = document.getElementById('userArea');
    if (!loginArea || !userArea) return;

    if (currentUser) {
        loginArea.style.display = 'none';
        userArea.style.display = 'block';
        document.getElementById('userNameDisplay').textContent = resolveDisplayName(currentUser);
        const photo = document.getElementById('userPhoto');
        if (photo && currentUser.photoURL) photo.src = currentUser.photoURL;
    } else {
        loginArea.style.display = 'block';
        userArea.style.display = 'none';
    }
}

function toggleGamChuMode() {
    const modalHTML = `
        <div id="gamchuModal" style="position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); z-index:9999; display:flex; align-items:center; justify-content:center; padding:10px; box-sizing:border-box;">
            <div style="background:white; border-radius:16px; width:100%; max-width:380px; box-shadow:0 10px 30px rgba(0,0,0,0.2); overflow:hidden; position:relative;">
                
                <!-- 右上角 X 關閉按鈕 -->
                <button onclick="closeGamChuModal()" 
                        style="position:absolute; top:12px; right:12px; background:none; border:none; font-size:28px; color:#888; cursor:pointer; z-index:10; padding:0; width:36px; height:36px; display:flex; align-items:center; justify-content:center;">
                    ✕
                </button>

                <!-- Header -->
                <div style="padding:20px 24px 12px 24px; background:#fffaf0; border-bottom:1px solid #eee; display:flex; align-items:center; gap:12px;">
                    <span style="font-size:28px;">🔐</span>
                    <h2 style="margin:0; color:#8B4513; font-size:1.4em;">登入 Google 啟用儲存</h2>
                </div>
               
                <!-- Body -->
                <div style="padding:24px;">
                    <div id="loginArea" style="text-align:center; margin-bottom:20px;">
                        <button onclick="googleLogin()" style="padding:12px 24px; background:#4285f4; color:white; border:none; border-radius:8px; font-size:1.05em; cursor:pointer; width:100%;">
                            🔑 使用 Google 登入
                        </button>
                        <p style="margin-top:12px; color:#666; font-size:0.9em;">登入後紀錄自動雲端同步</p>
                    </div>

                    <div id="userArea" style="display:none; text-align:center; margin-bottom:20px;">
                        <img id="userPhoto" style="width:64px; height:64px; border-radius:50%; margin-bottom:10px; border:2px solid #f9e79f;">
                        <div id="userNameDisplay" style="font-weight:600; margin-bottom:8px; color:#333;"></div>
                        <button onclick="logout()" style="padding:6px 20px; background:#ef4444; color:white; border:none; border-radius:9999px; font-size:0.95em;">登出</button>
                    </div>

                    <!-- 金主模式開關 -->
                    <div style="background:#f9f7f0; padding:16px; border-radius:12px; margin-bottom:20px;">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <span style="font-size:1.1em; font-weight:500;">開啟功能</span>
                            <button onclick="toggleGamChuSwitch()" id="modeSwitch" style="padding:6px 20px; border:none; border-radius:9999px; font-weight:bold; cursor:pointer; min-width:70px;">
                                ON
                            </button>
                        </div>
                    </div>
                    
                    <!-- 其他內容 -->
                    <div style="background:#fff9e6; padding:18px; border-radius:12px; text-align:center; margin-bottom:20px;">
                        <div style="color:#d97706; font-weight:600; margin-bottom:8px;">課金打賞</div>
                        <div style="color:#b45309; font-size:0.95em;">CHANnal of Kowloon Creation</div>
                        <div style="margin:16px 0 8px; font-size:1.05em;">
                            <strong>FPS</strong>
                            <span id="fpsNumber" style="background:#fef3c7; padding:6px 14px; border-radius:8px; font-family:monospace; font-size:1.1em; cursor:pointer;" onclick="copyFPS()">127097723</span>
                        </div>
                        <div style="font-size:0.85em; color:#d97706;">長按數字可複製</div>
                    </div>
                    <div style="text-align:center; color:#666; font-size:0.95em; line-height:1.5;">
                        歡迎自由打賞，意見回饋請於 FPS 備註留言。
                    </div>				
                </div>
            </div>
        </div>
    `;

    const oldModal = document.getElementById('gamchuModal');
    if (oldModal) oldModal.remove();
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    updateAuthUI();
    updateSwitchUI();
}

// 其他函數
function toggleGamChuSwitch() {
    isGamChuMode = !isGamChuMode;
    localStorage.setItem('gamChuMode', isGamChuMode);
    updateSwitchUI();
    
    const recordArea = document.getElementById('jinZhuRecordArea');
    if (recordArea) recordArea.style.display = isGamChuMode ? 'block' : 'none';

    // 切換時也同步一次
    if (isGamChuMode && currentUser) {
        saveToCloud();
    }
}

function updateSwitchUI() {
    const btn = document.getElementById('modeSwitch');
    if (btn) {
        btn.textContent = isGamChuMode ? 'ON' : 'OFF';
        btn.style.backgroundColor = isGamChuMode ? '#10b981' : '#e5e7eb';
        btn.style.color = isGamChuMode ? 'white' : '#374151';
    }
}

function copyFPS() {
    const fps = "127097723";
    const el = document.getElementById('fpsNumber');
    
    // 更穩定的複製方式
    try {
        // 方法1: 使用 Clipboard API
        navigator.clipboard.writeText(fps).then(() => {
            const originalText = el.textContent;
            el.textContent = "已複製！";
            setTimeout(() => { el.textContent = originalText; }, 1500);
        });
    } catch (err) {
        // 方法2: 後備方案（建立臨時 textarea）
        const textarea = document.createElement('textarea');
        textarea.value = fps;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        
        const originalText = el.textContent;
        el.textContent = "已複製！";
        setTimeout(() => { el.textContent = originalText; }, 1500);
    }
}

function closeGamChuModal() {
    const modal = document.getElementById('gamchuModal');
    if (modal) modal.remove();
}

// ==================== Firestore 同步 ==================== move to Firebase****.js

function toggleGamChuSwitch() {
    isGamChuMode = !isGamChuMode;
    localStorage.setItem('gamChuMode', isGamChuMode);
    updateSwitchUI();
    
    const recordArea = document.getElementById('jinZhuRecordArea');
    if (recordArea) recordArea.style.display = isGamChuMode ? 'block' : 'none';

    if (isGamChuMode && currentUser) saveToCloud();
}

// 監聽登入狀態
auth.onAuthStateChanged(user => {
    currentUser = user;
    updateAuthUI();
    // 同步右上角登入按鈕（如頁面有 #loginBtn，例如 index.html / ss.html）
    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn) loginBtn.textContent = user ? resolveDisplayName(user, '已登入') : '登入';
    if (user) {
        console.log("用戶已登入，UID:", user.uid);
        loadFromCloud();
    }
});

window.toggleGamChuMode = toggleGamChuMode;
window.googleLogin = googleLogin;
window.logout = logout;
window.resolveDisplayName = resolveDisplayName;
window.copyFPS = copyFPS;
window.closeGamChuModal = closeGamChuModal;
window.toggleGamChuSwitch = toggleGamChuSwitch;
