/**
 * api.js — API 抽象层
 *
 * 所有方法返回 Promise，调用 Flask 后端 API。
 * 自动附加 Bearer Token（从 localStorage 读取）。
 *
 * 方法命名约定：
 *   getXxx()      → 读取数据
 *   setXxx()      → 写入/覆盖
 *   toggleXxx()   → 切换布尔状态
 *   selectMode()  → 选择关系（创建搭档）
 *   loadModeData()→ 批量加载模式数据
 */

// ============================================================
// HTTP 请求基方法
// ============================================================

/**
 * Flask 后端地址
 *
 * 本地开发: "http://127.0.0.1:5000"
 * Docker/Nginx 代理: ""（空字符串，同源请求自动走 Nginx 反向代理）
 *
 * 修改此处即可切换环境。
 */
const API_BASE = "http://127.0.0.1:5000";

async function _req(method, path, body) {
  const headers = { "Content-Type": "application/json" };
  const token = localStorage.getItem("token");
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || "请求失败");
  return json.data;
}

function _get(path)       { return _req("GET", path); }
function _post(path, b)   { return _req("POST", path, b); }
function _put(path, b)    { return _req("PUT", path, b); }
function _patch(path, b)  { return _req("PATCH", path, b); }
function _del(path)       { return _req("DELETE", path); }

// ============================================================
// API 对象
// ============================================================

const api = {};

// ============================================================
// 认证
// ============================================================

api.auth = {
  register(data)  { return _post("/api/auth/register", data); },
  login(data)     { return _post("/api/auth/login", data); },
  logout()        { return _post("/api/auth/logout"); },
  me()            { return _get("/api/auth/me"); },
  health()        { return _get("/api/auth/health"); },
  forgotPassword(email) { return _post("/api/auth/forgot-password", { email }); },
  resetPassword(token, newPassword) { return _post("/api/auth/reset-password", { reset_token: token, new_password: newPassword }); },
};

// ============================================================
// 用户
// ============================================================

api.getUser = async function () {
  const data = await _get("/api/auth/me");
  return { id: data.id, name: data.display_name || data.username };
};

api.updateUser = async function (data) {
  return _put("/api/auth/me", data);
};

// ============================================================
// 搭档关系
// ============================================================

api.selectMode = async function (modeKey) {
  // 先查该模式是否已有关系
  const current = await _get(`/api/partnerships/current?mode=${modeKey}`);
  if (current) {
    if (current.status === "active") {
      return { mode: modeKey, partnership: current, _active: true };
    }
    if (current.status === "inviting") {
      return {
        mode: current.mode,
        partnership: current,
        inviteCode: current.inviteCode,
        _inviting: true,
      };
    }
  }
  // 创建新邀请
  const result = await _post("/api/partnerships", { mode: modeKey });
  return result;
};

api.getPartnership = async function () {
  return _get("/api/partnerships/current");
};

/** 通过邀请码加入搭档关系 */
api.joinPartnership = async function (inviteCode) {
  return _post("/api/partnerships/join", { inviteCode });
};

/** 检查特定模式的搭档关系状态 */
api.checkPartnership = async function (modeKey) {
  const m = modeKey || api._mode;
  return m ? _get("/api/partnerships/current?mode=" + m) : _get("/api/partnerships/current");
};

/** 获取用户所有搭档关系 */
api.getAllPartnerships = async function () {
  return _get("/api/partnerships/all");
};

// ============================================================
// 多搭档模式：按 mode 管理 partnership ID
// ============================================================

let _pids = {};  // { "couple": "pid1", "buddy": "pid2", ... }

api.setPid = function (modeKey, pid) {
  if (pid) _pids[modeKey] = pid;
};

api.pid = function (modeKey) {
  return _pids[modeKey || Object.keys(_pids)[0]];
};

api.loadModeData = async function (modeKey) {
  // 查找该模式的活跃 partnership
  let partnership = await _get(`/api/partnerships/current?mode=${modeKey}`);
  if (!partnership) throw new Error("暂无此模式的搭档关系");
  if (partnership.status !== "active") throw new Error("该模式搭档尚未绑定");
  const pid = partnership.id;
  _pids[modeKey] = pid;

  const data = await _get(`/api/partnerships/${pid}/mode-data`);

  return {
    tasks: data.tasks || [],
    partnerTasks: data.partnerTasks || [],
    mood: data.mood || "bright",
    nudge: data.nudge || false,
    activeDress: data.activeDress || null,
    purchases: data.purchases || {},
    memories: data.memories || {},
    joined: data.joined || {},
    partnership: data.partnership || partnership,
    partner: data.partner || null,
  };
};

// ============================================================
// 任务
// ============================================================

api.getTasks = async function () {
  
  return _get(`/api/partnerships/${api.pid(api._mode)}/tasks`);
};

api.toggleTask = async function (modeKey, taskId) {
  
  return _patch(`/api/partnerships/${api.pid(api._mode)}/tasks/${taskId}`);
};

// ============================================================
// 心情
// ============================================================

api.setMood = async function (modeKey, moodId) {
  
  return _put(`/api/partnerships/${api.pid(api._mode)}/mood`, { mood: moodId });
};

api.getMood = async function () {
  
  const data = await _get(`/api/partnerships/${api.pid(api._mode)}/mood`);
  return data.mood;
};

// ============================================================
// 提醒
// ============================================================

api.toggleNudge = async function () {
  
  const data = await _post(`/api/partnerships/${api.pid(api._mode)}/nudge`);
  return data.sent;
};

api.updateProfile = async function (data) {
  return _put("/api/auth/profile", data);
};

api.uploadAvatar = async function (file) {
  const token = localStorage.getItem("token");
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE}/api/auth/avatar`, {
    method: "POST",
    headers: token ? { "Authorization": `Bearer ${token}` } : {},
    body: formData,
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || "上传失败");
  return json.data;
};

api.getNotifications = async function () {
  if (!api.pid(api._mode)) return [];
  return _get(`/api/partnerships/${api.pid(api._mode)}/notifications`);
};

api.markNotificationRead = async function (nudgeId) {
  if (!api.pid(api._mode)) return;
  return _post(`/api/partnerships/${api.pid(api._mode)}/notifications/${nudgeId}/read`);
};

api.getPartnerInfo = async function () {
  if (!api.pid(api._mode)) return null;
  return _get(`/api/partnerships/${api.pid(api._mode)}/partner`);
};

api.getStats = async function () {
  
  return _get(`/api/partnerships/${api.pid(api._mode)}/stats`);
};

api.exportCSV = async function () {
  

  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}/api/partnerships/${api.pid(api._mode)}/export/csv`, {
    headers: token ? { "Authorization": `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json.error || "导出失败");
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `yuanqi_checkin_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

api.getNudge = async function () {
  
  const data = await _get(`/api/partnerships/${api.pid(api._mode)}/nudge`);
  return data.sent;
};

// ============================================================
// 挑战
// ============================================================

api.toggleChallenge = async function (modeKey, challengeId) {
  
  const data = await _post(`/api/partnerships/${api.pid(api._mode)}/commerce/challenges/${challengeId}/join`);
  return data.joined;
};

// ============================================================
// 商业化 - 购买
// ============================================================

api.buyProduct = async function (modeKey, productId) {
  
  return _post(`/api/partnerships/${api.pid(api._mode)}/commerce/purchases`, { productId });
};

api.isPurchased = async function (modeKey, productId) {
  // 实时获取 - 直接从 api.loadModeData 的缓存中判断更高效
  // 此方法主要给 app.js 的 isPurchased() 计算属性用
  const data = await _get(`/api/partnerships/${api.pid(api._mode)}/commerce/purchases`);
  return data.purchased ? data.purchased.includes(productId) : false;
};

// ============================================================
// 商业化 - 装扮
// ============================================================

api.useDress = async function (modeKey, productId) {
  
  return _put(`/api/partnerships/${api.pid(api._mode)}/commerce/dress`, { productId });
};

api.getActiveDress = async function () {
  
  const data = await _get(`/api/partnerships/${api.pid(api._mode)}/commerce/dress`);
  return data.activeDress;
};

// ============================================================
// 商业化 - 纪念
// ============================================================

api.generateMemory = async function (modeKey, productId) {
  
  return _post(`/api/partnerships/${api.pid(api._mode)}/commerce/memories`, { productId });
};

api.isGenerated = async function (modeKey, productId) {
  const data = await _get(`/api/partnerships/${api.pid(api._mode)}/commerce/memories`);
  return data.generated ? data.generated.includes(productId) : false;
};

// ============================================================
// 设置
// ============================================================

api.getSettings = async function () {
  return _get("/api/settings");
};

api.updateSetting = async function (key, value) {
  const payload = {};
  payload[key] = value;
  return _put("/api/settings", payload);
};

// ============================================================
// 积分 & 商城
// ============================================================

api.getPoints = async function () {
  
  return _get(`/api/partnerships/${api.pid(api._mode)}/shop/points`);
};

api.getShopItems = async function () {
  
  return _get(`/api/partnerships/${api.pid(api._mode)}/shop/items`);
};

api.createShopItem = async function (data) {
  
  return _post(`/api/partnerships/${api.pid(api._mode)}/shop/items`, data);
};

api.deleteShopItem = async function (itemId) {
  
  return _del(`/api/partnerships/${api.pid(api._mode)}/shop/items/${itemId}`);
};

api.buyShopItem = async function (itemId) {
  
  return _post(`/api/partnerships/${api.pid(api._mode)}/shop/buy`, { itemId });
};

api.getInventory = async function () {
  
  return _get(`/api/partnerships/${api.pid(api._mode)}/shop/inventory`);
};

api.useInventoryItem = async function (invId) {
  
  return _post(`/api/partnerships/${api.pid(api._mode)}/shop/inventory/${invId}/use`);
};

// ============================================================
// 成就
// ============================================================

api.getAchievementDefs = async function () {
  if (!api.pid(api._mode)) return [];
  return _get(`/api/partnerships/${api.pid(api._mode)}/achievements/definitions`);
};

// ============================================================
// 全局暴露
// ============================================================
window.api = api;
