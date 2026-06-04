/* ============================================================
   state.js — 配置常量 + 应用状态 + 工具函数
   ============================================================ */

var app = document.querySelector("#app");
var shell = document.querySelector(".phone-shell");

// ============================================================
// 静态内容配置
// ============================================================
const modeOrder = ["couple", "buddy", "bestie", "roommate"];

const modes = {
  couple: {
    label: "情侣",
    title: "情侣模式",
    color: "#f45f82",
    color2: "#ff9db1",
    soft: "#fff0f4",
    image: "./assets/couple-hero.png",
    headline: "爱在一起，元气满满",
    subline: "把早起、运动和陪伴变成每天的小约定。",
    relationText: "甜蜜陪伴，共同成长",
    streakLabel: "连续打卡",
    streak: 0,
    pairNames: ["小元", "小气"],
    promise: "晚饭后散步 20 分钟，今天也一起把状态找回来。",
    nudge: "想你啦，记得喝水和早点休息。",
    goal: "本周情侣目标",
    pkTitle: "默契值挑战",
    pkLeft: "陪伴分",
    pkRight: "心动值",
    challenges: [
      { id: "heart", title: "7 天默契升温", detail: "每天完成一个共同小任务" },
      { id: "walk2", title: "晚风散步局", detail: "累计 3 次饭后同行" }
    ],
  },
  buddy: {
    label: "基友",
    title: "基友模式",
    color: "#1e83f3",
    color2: "#33c69a",
    soft: "#edf6ff",
    image: "./assets/buddy-hero.png",
    headline: "兄弟齐心，燃爆每一天",
    subline: "用 PK、互助和训练节奏把元气拉满。",
    relationText: "一起流汗，快乐翻倍",
    streakLabel: "训练连胜",
    streak: 0,
    pairNames: ["阿杰", "阿航"],
    promise: "周榜第一就是我们，今晚把 3 公里补上。",
    nudge: "别掉队，热身已经安排好了。",
    goal: "本周热血 PK",
    pkTitle: "本周热血 PK",
    pkLeft: "我方战队",
    pkRight: "基友战队",
    challenges: [
      { id: "rank", title: "周榜冲刺", detail: "累计积分超过 3600" },
      { id: "core2", title: "核心不掉线", detail: "连续 5 天训练 15 分钟" }
    ],
  },
  bestie: {
    label: "闺蜜",
    title: "闺蜜模式",
    color: "#9858ef",
    color2: "#ff81b2",
    soft: "#f7f0ff",
    image: "./assets/bestie-hero.png",
    headline: "一起变美变好，做彼此的光",
    subline: "同步心情、护肤和睡前节奏，温柔互相照亮。",
    relationText: "懂你陪你，一起闪闪发光",
    streakLabel: "精致连线",
    streak: 0,
    pairNames: ["糖糖", "柚柚"],
    promise: "今晚 23:30 前入睡，明天一起元气出门。",
    nudge: "你今天真的很棒，别忘了夸夸自己。",
    goal: "本周变好计划",
    pkTitle: "今日心情同步",
    pkLeft: "开心能量",
    pkRight: "治愈能量",
    challenges: [
      { id: "sleep7", title: "7 天早睡同行", detail: "保持睡眠节奏稳定" },
      { id: "mood", title: "心情互助站", detail: "每天互送一句正向反馈" }
    ],
  },
  roommate: {
    label: "室友",
    title: "室友模式",
    color: "#f17919",
    color2: "#1caf63",
    soft: "#fff3e7",
    image: "./assets/roommate-hero.png",
    headline: "同住一屋，元气相伴",
    subline: "把提醒、分工和共享任务变成更舒服的合住日常。",
    relationText: "同住同心，互相照应",
    streakLabel: "合住默契",
    streak: 0,
    pairNames: ["阿宁", "小鹿"],
    promise: "保持整洁、互相尊重，一起把小家经营好。",
    nudge: "今晚我倒垃圾，你记得早点休息。",
    goal: "共享任务进度",
    pkTitle: "今日提醒",
    pkLeft: "生活秩序",
    pkRight: "共享空间",
    challenges: [
      { id: "clean2", title: "整洁小屋计划", detail: "一周三次共享清洁" },
      { id: "study2", title: "晚间学习搭子", detail: "累计 5 小时专注学习" }
    ],
  }
};

const tabs = [
  { id: "home", label: () => __("nav.home"), icon: "home" },
  { id: "tasks", label: () => __("nav.tasks"), icon: "list" },
  { id: "records", label: () => __("nav.records"), icon: "chart" },
  { id: "discover", label: () => __("nav.discover"), icon: "spark" },
  { id: "mine", label: () => __("nav.mine"), icon: "user" }
];

const moods = [
  { id: "bright", face: ":)", label: "开心" },
  { id: "calm", face: "--", label: "平静" },
  { id: "tired", face: "..", label: "有点累" },
  { id: "low", face: ":-", label: "低落" },
  { id: "good", face: "++", label: "超棒" }
];

const premiumDresses = [
  { id: "dynamic-theme", title: "动态元气主题", price: "3.9", tag: "高级装扮", detail: "强化视觉和仪式感，搭档空间背景随关系主题变化。", color: "#23b26d", color2: "#5cc8ff", soft: "#ecfbf3" },
  { id: "festival-skin", title: "节日限定皮肤", price: "2.9", tag: "节日限定", detail: "适合情人节、毕业季、开学季、运动会等节点更新。", color: "#ff6b83", color2: "#ffc05a", soft: "#fff2f4" },
  { id: "avatar-frame", title: "限定头像框", price: "1.9", tag: "专属表达", detail: "给搭档头像和关系卡增加专属边框，不影响基础使用。", color: "#8a63f7", color2: "#ff8fc7", soft: "#f6f0ff" }
];

const memoryProducts = [
  { id: "memory-card", title: "搭档纪念卡", price: "0.9", tag: "纪念内容", detail: "把共同坚持的一天沉淀成可保存、可分享的纪念卡。" },
  { id: "checkin-poster", title: "连续打卡海报", price: "0.9", tag: "分享表达", detail: "生成连续打卡海报，适合朋友圈、班群或搭档空间展示。" },
  { id: "monthly-report", title: "月度回忆报告", price: "2.9", tag: "月度报告", detail: "回顾本月运动、提醒、心情和关系成长轨迹。" },
  { id: "growth-archive", title: "关系成长档案", price: "2.9", tag: "成长档案", detail: "长期保存你们的共同目标、徽章、照片和习惯变化。" }
];

const bundleProduct = { id: "bundle", title: "6.9 元组合包", price: "6.9", tag: "试点组合", detail: "包含节日限定皮肤、搭档纪念卡、连续打卡海报和月度回忆报告。" };
const bundleIncludes = ["festival-skin", "memory-card", "checkin-poster", "monthly-report"];

// ============================================================
// 应用状态
// ============================================================
const state = {
  auth: null, authLoading: true, authError: null, showRegister: false,
  showResetPassword: false, _resetStep: null, _resetToken: null,
  mode: null, tab: "home", loading: false, loadingLabel: "", error: null,
  toast: "", toastTimer: null,
  partnerStatus: null, inviteCode: null, showJoinInput: false,
  pollTimer: null, showNotifications: false, editingProfile: false,
  _showCreateShopItem: false, _tabSwitched: false, _showOnboarding: false,
  cache: {
    user: null, partnership: null, tasks: [], partnerTasks: [],
    mood: "bright", nudge: false, joined: {}, purchases: {},
    activeDress: null, memories: {}, partnerPoints: undefined,
    settings: { dailyReminder: true, partnerHelp: true, themeFollow: true },
    stats: null, notifications: [], partner: null,
    shopItems: null, shopInventory: null, achievementDefs: null,
    _allPartnerships: null,
  },
};

// ============================================================
// 工具函数
// ============================================================
function completion() {
  const tasks = state.cache.tasks;
  if (!tasks || !tasks.length) return { done: 0, total: 0, percent: 0 };
  const done = tasks.filter((t) => t.done).length;
  return { done, total: tasks.length, percent: Math.round((done / tasks.length) * 100) };
}

function isPurchased(productId) { return Boolean(state.cache.purchases[productId]); }
function isGenerated(productId) { return Boolean(state.cache.memories[productId]); }

function ownedProducts() {
  return [...premiumDresses, ...memoryProducts, bundleProduct].filter((item) => isPurchased(item.id));
}

function setTheme(modeOrTheme) {
  let theme = modeOrTheme || { color: "#18a353", color2: "#ff6b83", soft: "#eaf8ee" };
  if (modeOrTheme && state.mode) {
    const dressId = state.cache.activeDress;
    if (dressId) {
      const dress = premiumDresses.find((item) => item.id === dressId);
      if (dress) theme = dress;
    }
  }
  const shell = document.querySelector(".phone-shell");
  if (shell) {
    shell.style.setProperty("--accent", theme.color);
    shell.style.setProperty("--accent-2", theme.color2);
    shell.style.setProperty("--soft", theme.soft);
  }
}

/** 应用深色模式 */
function _applyDarkMode(enabled) {
  if (enabled) {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  if (state.cache.settings) state.cache.settings.darkMode = enabled;
  localStorage.setItem("yuanqi_dark", enabled ? "1" : "0");
}

function showToast(msg) {
  state.toast = msg;
  if (state.toastTimer) clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    state.toast = "";
    state.toastTimer = null;
    if (state.mode) render();
  }, 3000);
}

/** 确认弹窗 — 返回 Promise<boolean> */
function _confirm(message) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.style.cssText = "position:absolute;inset:0;z-index:999;background:rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;";
    overlay.innerHTML = `
      <div style="background:#fff;border-radius:16px;padding:24px 20px;max-width:280px;width:90%;text-align:center;box-shadow:0 24px 80px rgba(0,0,0,0.18);animation:auth-card-enter 0.25s ease">
        <p style="margin:0 0 20px;font-size:15px;line-height:1.6">${h(message)}</p>
        <div style="display:flex;gap:10px">
          <button class="primary-button" id="confirm-yes" style="flex:1;min-height:40px">${__("tasks.done") || "确定"}</button>
          <button class="primary-button is-soft" id="confirm-no" style="flex:1;min-height:40px">${__("cancel") || "取消"}</button>
        </div>
      </div>
    `;
    const screen = document.querySelector(".screen") || document.querySelector("#app");
    screen.appendChild(overlay);
    document.getElementById("confirm-yes").onclick = () => { overlay.remove(); resolve(true); };
    document.getElementById("confirm-no").onclick = () => { overlay.remove(); resolve(false); };
  });
}

function h(str) {
  if (str === null || str === undefined) return "";
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}
