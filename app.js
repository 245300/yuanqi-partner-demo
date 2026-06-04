/* app.js — 元气搭档启动引导 */
let _sseConnection = null;

function _startSSE(pid) {
  _stopSSE();
  const token = localStorage.getItem("token");
  if (!token || !pid) return;

  const url = `${API_BASE}/api/partnerships/${pid}/events?token=${encodeURIComponent(token)}`;
  const es = new EventSource(url);

  es.addEventListener("sync", (e) => {
    try {
      const data = JSON.parse(e.data);

      // 任务变更
      if (data.tasks) {
        state.cache.tasks = data.tasks;
      }
      if (data.partnerTasks) {
        state.cache.partnerTasks = data.partnerTasks;
      }

      // 提醒变更
      if (data.nudge !== undefined) {
        state.cache.nudge = data.nudge;
      }

      // 统计数据
      if (data.streak !== undefined) {
        if (!state.cache.stats) state.cache.stats = {};
        state.cache.stats.streak = data.streak;
      }
      if (data.heatmap) {
        if (!state.cache.stats) state.cache.stats = {};
        state.cache.stats.heatmap = data.heatmap;
      }

      // 积分
      if (data.partner_points !== undefined) {
        state.cache.partnerPoints = data.partner_points;
      }

      // 通知
      if (data.notification_count !== undefined) {
        // 异步加载通知详情
        api.getNotifications().then(ns => {
          state.cache.notifications = ns || [];
          render();
        }).catch(() => {});
      }

      // 针对通知的自定义事件
      window.dispatchEvent(new CustomEvent("sse-sync", { detail: data }));

      // 重新渲染当前页面（只要数据变更就刷新）
      if (state.tab === "home" || state.tab === "tasks" || state.tab === "records") {
        render();
      }
    } catch (_) {}
  });

  es.onerror = () => {
    es.close();
    _sseConnection = null;
    setTimeout(() => { if (state.mode) _startSSE(pid); }, 3000);
  };

  _sseConnection = es;
}

function _stopSSE() {
  if (_sseConnection) {
    _sseConnection.close();
    _sseConnection = null;
  }
}

/** 搭档加入后的处理逻辑（提取为复用函数） */
async function _onPartnerJoined() {
  _stopSSE();
  state.partnerStatus = "bound";
  state.tab = "home";
  state.toast = "";
  state.inviteCode = null;

  state.loading = true;
  state.loadingLabel = "加载中...";
  render();

  const modeData = await api.loadModeData(state.mode);
  state.cache.tasks = modeData.tasks;
  state.cache.partnerTasks = modeData.partnerTasks || [];
  state.cache.mood = modeData.mood;
  state.cache.nudge = modeData.nudge;
  state.cache.activeDress = modeData.activeDress;
  state.cache.purchases = modeData.purchases;
  state.cache.memories = modeData.memories;
  state.cache.joined = modeData.joined;
  state.cache.partner = modeData.partner;
  await _preloadStats();

  state.loading = false;
  showToast(__("toast.partnerJoined"));
  render();
}

// ============================================================
// 预加载 — 首页需要的统计数据
// ============================================================
async function _preloadStats() {
  if (!api.pid(api._mode)) return;
  try {
    const stats = await api.getStats();
    state.cache.stats = stats;
  } catch (_) {}
  try {
    const pts = await api.getPoints();
    state.cache.partnerPoints = pts.partner_points;
  } catch (_) {}
}

// ============================================================
// 初始化 — 应用启动时检查登录态
// ============================================================
async function init() {
  // 初始化国际化
  if (typeof i18n !== "undefined") {
    i18n.init();
  }

  // 深色模式（从 localStorage 恢复）
  const savedDark = localStorage.getItem("yuanqi_dark");
  if (savedDark === "1") {
    _applyDarkMode(true);
  }

  // 实时时钟
  function updateStatusTime() {
    const el = document.getElementById("status-time");
    if (el) {
      const now = new Date();
      el.textContent = now.getHours().toString().padStart(2, "0") + ":" + now.getMinutes().toString().padStart(2, "0");
    }
  }
  updateStatusTime();
  setInterval(updateStatusTime, 30000); // 每30秒更新
  const token = localStorage.getItem("token");

  // 有 token → 验证是否有效
  if (token) {
    try {
      state.authLoading = true;
      render();

      const user = await api.auth.me();
      state.auth = user;
      state.cache.user = { id: user.id, name: user.display_name };

      // 同步加载设置
      if (user.settings) {
        state.cache.settings = user.settings;
      } else {
        try {
          const settings = await api.getSettings();
          state.cache.settings = settings;
        } catch (_) { /* 用默认值 */ }
      }

      // 后台加载所有搭档关系（用于选关系页标记"已绑定"）
      api.getAllPartnerships().then(ps => {
        state.cache._allPartnerships = ps || [];
        render();
      }).catch(() => {});

      state.authLoading = false;
      render();
      return;
    } catch (err) {
      // token 无效 → 清除
      localStorage.removeItem("token");
      state.authLoading = false;
      render();
      return;
    }
  }

  // 无 token → 直接显示登录
  state.authLoading = false;
  render();
}

// ============================================================
// 渲染 —— 入口
// ============================================================
function render() {
  // ========== 认证流程 ==========
  if (!state.auth) {
    // 无 token 或 token 验证中
    if (state.authLoading) {
      setTheme(null);
      app.innerHTML = renderLoadingOverlay();
      return;
    }
    setTheme(null);
    if (state.showResetPassword) {
      app.innerHTML = renderResetPassword();
      return;
    }
    if (state.showRegister) {
      app.innerHTML = renderRegister();
      return;
    }
    app.innerHTML = renderLogin();
    return;
  }

  // 错误状态（选择页之前）
  if (state.error && !state.mode) {
    setTheme(null);
    app.innerHTML = renderErrorGlobal();
    return;
  }

  // 邀请中 — 不管 mode 是否已设置，优先显示邀请码
  if (state.partnerStatus === "inviting") {
    setTheme(null);
    app.innerHTML = renderInviteCode();
    return;
  }

  // 选择关系页
  if (!state.mode) {
    setTheme(null);
    if (state.showJoinInput) {
      app.innerHTML = renderJoinInput();
      return;
    }
    if (state.loading) {
      app.innerHTML = renderLoadingOverlay();
      return;
    }
    app.innerHTML = renderSelect();
    return;
  }

  // 已选模式 → 主界面
  const mode = modes[state.mode];

  // 搭档信息 = 来自真实 partnership，不随模式切换变化
  const partnerInfo = state.cache.partner;
  const partnershipMode = (partnerInfo || state.cache.partnership)
    ? (state.cache.partnership?.mode || state.mode)
    : state.mode;
  const realModeLabel = modes[partnershipMode] ? modes[partnershipMode].label : mode.label;
  const realModeTitle = modes[partnershipMode] ? modes[partnershipMode].title : mode.title;

  setTheme(mode);

  // 动画标志：只在 tab 切换时触发页面转场动画
  const contentAnimClass = state._tabSwitched ? ' tab-content' : '';
  state._tabSwitched = false;

  app.innerHTML = `
    <section class="screen">
      <header class="app-top">
        <button class="icon-button" type="button" data-action="back-select" title="返回关系选择" aria-label="返回关系选择">
          ${icon("back")}
        </button>
        <div class="brand">
          <span class="brand-kicker">${__("app.name")}</span>
          <h2>${state.partnerStatus === "bound" ? realModeTitle : mode.title}</h2>
        </div>
        <button class="icon-button" type="button" data-action="send-nudge" title="发送提醒" aria-label="发送提醒">
          ${icon(state.cache.nudge ? "check" : "bolt")}
        </button>
        <div style="display:flex;gap:6px">
          ${(() => {
            const uc = state.cache.notifications.filter((n) => n.status === "sent").length;
            return `
              <button class="icon-button" type="button" data-action="show-notifications" title="通知" aria-label="通知" style="position:relative">
                ${icon("bell")}
                ${uc > 0 ? `<span class="notif-badge">${uc > 9 ? "9+" : uc}</span>` : ""}
              </button>
            `;
          })()}
        </div>
      </header>
      ${renderModeStrip()}
      <div class="screen-scroll">
        <div class="${contentAnimClass || 'tab-content-init'}">
          ${renderContent()}
        </div>
      </div>
      ${renderBottomNav()}
    </section>
    ${state.showNotifications ? renderNotificationPanel() : ""}
    ${state._showOnboarding ? renderOnboarding() : ""}
  `;
}

// ============================================================
// 渲染 —— 内容区（带 loading / error / 空状态处理）
// ============================================================

init();
