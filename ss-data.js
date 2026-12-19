// ss-data.js - 小六壬連環：常數、狀態、核心計算與渲染

let siuData = null;

const liurenGods = ["大安", "留連", "速喜", "赤口", "小吉", "空亡"];
const branchMarks = ["未知🧿", "應課🙏", "應劫🗡️", "反轉💣", "不明💭"];

// 舊資料／匯入檔可能只有文字沒有圖示，統一補回
const markIconMap = {
    "未知": "未知🧿",
    "應課": "應課🙏",
    "應劫": "應劫🗡️",
    "反轉": "反轉💣",
    "不明": "不明💭"
};
function normalizeMark(mark) {
    const m = String(mark || "").trim();
    if (!m) return "未知🧿";
    return markIconMap[m] || m;
}

const chineseMonthToNum = {
    "正":1, "二":2, "三":3, "四":4, "五":5, "六":6,
    "七":7, "八":8, "九":9, "十":10, "十一":11, "十二":12
};

const branchToPos = {
    "子":1, "丑":2, "寅":3, "卯":4, "辰":5, "巳":6,
    "午":7, "未":8, "申":9, "酉":10, "戌":11, "亥":12
};
const elementColor = {
  "木": "#2E7D32",
  "水": "#1565C0",
  "火": "#C62828",
  "金": "#F9A825",
  "土": "#8D6E63"
};

let currentDayGodIndex = 0;
let currentSnapshot = null;
let manualDateStr = null;  // "YYYY-MM-DD" 或 null
let items = [];
let selectedItemId = "";


function getNowHK() {
    const now = new Date();
    const nowInHK = new Date(now.getTime() + 8 * 3600 * 1000);
    const iso = nowInHK.toISOString();
    //const dateStr = iso.split('T')[0];
	let dateStr = manualDateStr || iso.split('T')[0];
    const timeStr = iso.split('T')[1].slice(0, 5);
    const [year, month, day] = dateStr.split('-').map(Number);
    const [hour, minute] = timeStr.split(':').map(Number);
    return { year, month, day, hour, minute, dateStr, timeStr };
}

function queryLiuren() {
    const { year, month, day, hour, minute, dateStr, timeStr } = getNowHK();

    const result = window.get8c(year, month, day, hour, minute);

    if (result.error) {
        document.getElementById('here').innerHTML = `<p style="color:red; font-size:1.2em;">${result.error}</p>`;
        currentSnapshot = null;
        return;
    }

    let monthDisplay = result.lunar.month;
    let monthNumStr = monthDisplay.replace('閏', '');
    const lunarMonthNum = chineseMonthToNum[monthNumStr];

    const chineseDayList = ["初一","初二","初三","初四","初五","初六","初七","初八","初九","初十",
                            "十一","十二","十三","十四","十五","十六","十七","十八","十九","二十",
                            "廿一","廿二","廿三","廿四","廿五","廿六","廿七","廿八","廿九","三十"];
    const lunarDayNum = chineseDayList.indexOf(result.lunar.day) + 1;

    let monthGodIndex = (lunarMonthNum - 1) % 6;
    const monthGod = liurenGods[monthGodIndex];

    let dayGodIndex = (monthGodIndex + (lunarDayNum - 1)) % 6;
    const dayGod = liurenGods[dayGodIndex];
    currentDayGodIndex = dayGodIndex;

    const hourBranch = result.branches.hour;
    const hourPos = branchToPos[hourBranch];
    let hourGodIndex = (dayGodIndex + (hourPos - 1)) % 6;
    const hourGod = liurenGods[hourGodIndex];

    const gregorian = `${dateStr} ${timeStr}`;
    const lunarTime = `${result.lunar.full}　${hourBranch}時`;

    currentSnapshot = {
        gregorian,
        lunarTime,
        monthGod,
        dayGod,
        hourGod,
        hourGodIndex
    };

    renderCurrentGods();
}

function renderCurrentGods() {
    if (!currentSnapshot) return;
    const s = currentSnapshot;
	document.getElementById('here').innerHTML = `
		<div class="date-info">
			${s.gregorian}<br>
			${s.lunarTime}
		</div>
		<table>
			<tr>
				<td style="color: green; cursor:pointer;" onclick="resetToNow()" title="重設為現在">月神♻️</td>
				<td style="color: gold; cursor:pointer;" onclick="showDayModal()" title="改日期">日神🖌️</td>
				<td style="color: gold; cursor:pointer;" onclick="showHourModal()" title="改時辰">時神🖌️</td>
			</tr>
			<tr>
				<td class="god-name" style="${godStyle(s.monthGod)}" onclick="showGodInfo('${s.monthGod}')">${s.monthGod}</td>
				<td class="god-name" style="${godStyle(s.dayGod)};" onclick="showGodInfo('${s.dayGod}')">${s.dayGod}</td>
				<td class="god-name" style="${godStyle(s.hourGod)};" onclick="showGodInfo('${s.hourGod}')">${s.hourGod}</td>
			</tr>
		</table>
		<p style="margin-top:15px; color:#666; font-size:0.95em;">
			月上起日　日上起時　六神順時循環
		</p>
	`;
}

function sanitizeBranchCode(el) {
    el.value = el.value.replace(/[^A-Za-z0-9]/g, '');
}

function codeToNumber(code) {
    const last = code.slice(-1);
    if (/[A-Za-z]/.test(last)) {
        return last.toUpperCase().charCodeAt(0) - 64;
    }
    const n = parseInt(last, 10);
    return n === 0 ? 10 : n;
}

function godFromStart(startIndex, n) {
    return liurenGods[(startIndex + (n - 1)) % 6];
}

// 由指定分支開始，往後重算六神（刪除／插入／排序／改代號後使用）
function recalcBranchesFrom(item, startIndex) {
    if (!item || !Array.isArray(item.branches)) return;
    const from = Math.max(0, startIndex || 0);

    for (let i = from; i < item.branches.length; i++) {
        const branch = item.branches[i];
        const n = branch.number || codeToNumber(branch.code || "");
        branch.number = n;

        let startGodIndex;
        if (i === 0) {
            startGodIndex = item.hourGodIndex || 0;
        } else {
            startGodIndex = liurenGods.indexOf(item.branches[i - 1].result);
        }
        if (startGodIndex < 0) startGodIndex = 0;

        branch.result = godFromStart(startGodIndex, n);
    }
}

