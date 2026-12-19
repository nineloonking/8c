// Firebase4p8c.js - Firebase 配置（已抽離，方便部署）
const firebaseConfig = {
  apiKey: "AIzaSyDgqy_XItlIPJZI5bxlyYc7h1LTeQ8tuPk",                    // ← GitHub Actions 會自動替換
  authDomain: "p8c-d1673.firebaseapp.com",
  projectId: "p8c-d1673",
  storageBucket: "p8c-d1673.firebasestorage.app",
  messagingSenderId: "352251453242",
  appId: "1:352251453242:web:37cfd6e5bd12f05c10fa03"
};

window.firebaseConfig = firebaseConfig;
//console.log("✅ Firebase Config 已載入");


// ==================== Firestore 同步（通用版，index.html / ss.html 共用） ====================
// 各頁喺初始化時設定：
//   window.CLOUD_STORAGE_KEY — localStorage 鍵名（例如 '8cRecords'、'smallsixren-data'）
//   window.CLOUD_FIELD       — Firestore users/{uid} 入面嘅欄位名（例如 'records'、'smallsixren'）
//   window.onCloudDataLoaded — （Optional）雲端資料載入後嘅回調，通知頁面重新渲染
// 用 merge:true 寫入，所以兩頁共用同一個 doc 都唔會互相洗走對方嘅欄位。

async function saveToCloud() {
    if (!currentUser || !window.CLOUD_STORAGE_KEY) return;
    const raw = localStorage.getItem(window.CLOUD_STORAGE_KEY);
    if (raw === null) return;
    const field = window.CLOUD_FIELD || 'data';
    try {
        await db.collection('users').doc(currentUser.uid).set({
            [field]: JSON.parse(raw),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        console.log("✅ 已上傳到雲端");
    } catch (e) {
        console.error("❌ 上傳失敗", e);
    }
}

async function loadFromCloud() {
    if (!currentUser || !window.CLOUD_STORAGE_KEY) return;
    const field = window.CLOUD_FIELD || 'data';
    try {
        console.log("正在從雲端下載...");
        const doc = await db.collection('users').doc(currentUser.uid).get();
        if (doc.exists && doc.data()[field]) {
            localStorage.setItem(window.CLOUD_STORAGE_KEY, JSON.stringify(doc.data()[field]));
            // 通知頁面重新載入
            if (typeof window.onCloudDataLoaded === 'function') {
                window.onCloudDataLoaded();
            }
            console.log("✅ 已從雲端載入");
        } else {
            console.log("雲端無資料");
        }
    } catch (e) {
        console.error("❌ 下載失敗", e);
    }
}
