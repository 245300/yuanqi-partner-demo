/* shared.js */

// ============================================================
// 引导教程
// ============================================================
function renderOnboarding() {
  const steps = [
    { icon: "👫", title: "选择关系", desc: "情侣/基友/闺蜜/室友，各有专属任务" },
    { icon: "🏆", title: "打卡赚积分", desc: "完成任务得积分，商城可兑换" },
    { icon: "📊", title: "查看进度", desc: "连续天数、热力图、搭档进度一览" },
    { icon: "🔔", title: "互相提醒", desc: "发送元气提醒，搭档实时收到" },
  ];
  return `
    <div class="notif-overlay" style="z-index:999;align-items:center">
      <div style="width:88%;max-width:320px;background:var(--paper);border-radius:20px;padding:28px 20px 20px;text-align:center;box-shadow:var(--shadow);animation:auth-card-enter 0.4s ease">
        <div style="font-size:40px;margin-bottom:8px">✨</div>
        <h2 style="margin:0 0 4px;font-size:20px">${__("app.name")}</h2>
        <p style="margin:0 0 18px;color:var(--muted);font-size:13px">和搭档一起开启元气之旅</p>
        <div style="display:grid;gap:10px;text-align:left;margin-bottom:18px">
          ${steps.map(s => `<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;background:var(--soft)">
            <span style="font-size:24px">${s.icon}</span>
            <div><strong style="font-size:13px">${s.title}</strong><span style="font-size:11px;color:var(--muted)"> ${s.desc}</span></div>
          </div>`).join("")}
        </div>
        <button class="primary-button" data-action="complete-onboarding" style="width:100%;min-height:44px">${__("tasks.done") || "开始使用"}</button>
      </div>
    </div>
  `;
}

function renderHero(mode) {
  return `
    <div class="hero-block">
      <article class="hero">
        <img src="${mode.image}" alt="${mode.label}模式首页视觉" onerror="this.classList.add('img-error')">
      </article>
      <article class="hero-summary">
        <span>${mode.title}</span>
        <strong>${mode.relationText}</strong>
        <p>${mode.subline}</p>
        ${state.partnerStatus === "bound" && state.cache.partner ? `
        <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--line);display:flex;justify-content:space-between;font-size:12px">
          <span>${__("mine.me")}: <strong>${state.auth ? h(state.auth.display_name || state.auth.username) : "?"}</strong></span>
          <span>${__("mine.partner")}: <strong>${h(state.cache.partner.display_name) || h(state.cache.partner.partner_name)}</strong></span>
        </div>` : state.partnerStatus === "inviting" ? `
        <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--line);font-size:12px;color:#b8860b;text-align:center">
          邀请已发送，等待搭档加入...
        </div>` : ""}
      </article>
    </div>
  `;
}

// ============================================================
// 渲染 —— 任务页

function renderTasks(mode) {
  const summary = completion();
  return `
    ${renderHero(mode)}
    <section class="section-title">
      <h3>${__("tasks.title")}</h3>
      <span>${summary.percent}%</span>
    </section>
    <article class="card progress-card">
      <div class="progress-head">
        <span>${mode.goal}</span>
        <span>${__("home.completed", { done: summary.done, total: summary.total })}</span>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="--progress:${summary.percent}%"></div></div>
    </article>
    <section class="section-title">
      <h3>${__("tasks.today")}</h3>
      <span>${__("tasks.status")}</span>
    </section>
    <div class="task-list">
      ${state.cache.tasks.map(renderTask).join("")}
    </div>
    ${state.cache.partnerTasks && state.cache.partnerTasks.length > 0 ? `
    <section class="section-title" style="margin-top:16px">
      <h3>${state.cache.partner ? h(state.cache.partner.display_name) : __("mine.partner")} 的任务</h3>
      <span>${state.cache.partnerTasks.filter(t=>t.done).length}/${state.cache.partnerTasks.length}</span>
    </section>
    <div class="task-list">
      ${state.cache.partnerTasks.map(t => `
        <div class="task-item${t.done ? ' is-done' : ''}" style="pointer-events:none">
          <span class="mini-icon">${icon(t.done ? 'check' : 'plus')}</span>
          <span class="task-copy">
            <strong>${t.title}</strong>
            <span>${t.detail}</span>
          </span>
          <span style="display:grid;justify-items:end;gap:3px;min-width:52px">
            <span class="task-state">${t.done ? __("tasks.done") : __("tasks.pending")}</span>
            <span style="font-size:10px;color:var(--accent);font-weight:700">+${t.pointValue}pts</span>
          </span>
        </div>
      `).join('')}
    </div>
    ` : ''}
  `;
}

function renderBottomNav() {
  return `
    <nav class="bottom-nav" aria-label="底部导航">
      ${tabs
        .map(
          (tab) => `
        <button class="nav-item${state.tab === tab.id ? " is-active" : ""}" type="button" data-action="tab" data-tab="${tab.id}">
          ${icon(tab.icon)}
          <span>${tab.label()}</span>
        </button>
      `
        )
        .join("")}
    </nav>
  `;
}

// ============================================================
// 任务单行
// ============================================================
function renderTask(task) {
  return `
    <button class="task-item${task.done ? " is-done" : ""}" type="button" data-action="toggle-task" data-task="${task.id}">
      <span class="mini-icon">${icon(task.done ? "check" : "plus")}</span>
      <span class="task-copy">
        <strong>${h(task.title)}</strong>
        <span>${h(task.detail)}</span>
      </span>
      <span style="display:grid;justify-items:end;gap:3px;min-width:52px">
        <span class="task-state">${task.done ? __("tasks.done") : __("tasks.pending")}</span>
        <span style="font-size:10px;color:var(--accent);font-weight:700">+${task.pointValue || 10}pts</span>
      </span>
    </button>
  `;
}

// ============================================================
// 骨架屏 & 加载
// ============================================================
function renderLoadingOverlay() {
  return '<section class="screen"><div class="loading-overlay"><div class="loading-spinner"></div><span>...</span></div></section>';
}

function renderSkeleton() {
  return Array(5).fill('<div class="skeleton-line skeleton"></div>').join("");
}

// ============================================================
// 错误状态
// ============================================================
function renderErrorGlobal() {
  return `
    <section class="screen">
      <div class="error-state">
        <div class="error-icon">!</div>
        <strong>${__("error.title")}</strong>
        <p>${h(state.error)}</p>
        <button class="error-retry" type="button" data-action="retry-init">${__("error.retry")}</button>
      </div>
    </section>`;
}

function renderErrorInline(msg) {
  return '<div class="error-banner">' + icon("refresh") + " " + h(msg) + "</div>";
}

// ============================================================
// Tab 分发
// ============================================================
function renderCurrentTab() {
  const mode = modes[state.mode];
  if (state.tab === "tasks") return renderTasks(mode);
  if (state.tab === "records") return renderRecords(mode);
  if (state.tab === "discover") return renderDiscover(mode);
  if (state.tab === "mine") return renderMine(mode);
  return renderHome(mode);
}

function renderContent() {
  if (state.error) return renderErrorInline(state.error);
  if (state.loading && state.loadingLabel === "加载中...") return renderSkeleton();
  return renderCurrentTab();
}

// ============================================================
// 模式切换条
// ============================================================
function renderModeStrip() {
  return '<nav class="mode-strip" aria-label="关系模式切换">' +
    modeOrder.map(key => {
      const m = modes[key];
      const active = key === state.mode ? " is-active" : "";
      return '<button class="mode-chip' + active + '" type="button" data-action="switch-mode" data-mode="' + key + '">' + m.label + "</button>";
    }).join("") +
    "</nav>";
}

// ============================================================
// 关系选择卡片
// ============================================================
function renderRelationCard(key) {
  const m = modes[key];
  const hasActive = state.cache._allPartnerships
    ? state.cache._allPartnerships.some(p => p.mode === key && p.status === "active") : false;
  const hasInviting = state.cache._allPartnerships
    ? state.cache._allPartnerships.some(p => p.mode === key && p.status === "inviting") : false;
  return '<button class="relation-card" type="button" data-action="choose-mode" data-mode="' + key + '" style="--mode-color:' + m.color + '">' +
    '<img src="' + m.image + '" alt="' + m.label + '模式预览" onerror="this.classList.add(\'img-error\')">' +
    '<span class="relation-copy"><strong>' + m.label + (hasActive ? ' <span style="color:var(--accent);font-size:12px">&#10003;已绑定</span>' : hasInviting ? ' <span style="color:#b8860b;font-size:12px">&#9200;邀请中</span>' : '') + '</strong><span>' + m.relationText + '</span></span>' +
    '<span class="arrow" aria-hidden="true">' + icon("back") + "</span></button>";
}

// ============================================================
// 通知面板
// ============================================================
function renderNotificationPanel() {
  const notifs = state.cache.notifications || [];
  return '<div class="notif-overlay" data-action="close-notifications">' +
    '<div class="notif-panel" onclick="event.stopPropagation()">' +
    '<div class="notif-header"><h3>' + __("notif.title") + '</h3>' +
    '<button class="icon-button" type="button" data-action="close-notifications" aria-label="关闭">' + icon("close") + "</button></div>" +
    '<div class="notif-list">' +
    (notifs.length === 0
      ? '<div class="empty-state"><strong>' + __("notif.empty") + '</strong><span>' + __("notif.emptyDesc") + "</span></div>"
      : notifs.map(n => '<div class="notif-item' + (n.status === "sent" ? " is-unread" : "") + '" data-action="mark-notification-read" data-nudge="' + n.id + '">' +
        '<div class="notif-dot"></div>' +
        '<div class="notif-body"><strong>' + h(n.senderName) + '</strong><span>' + __("notif.sentNudge") + '</span>' +
        '<small>' + (n.createdAt ? new Date(n.createdAt).toLocaleString("zh-CN", {month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}) : "") + "</small></div>" +
        (n.status === "sent" ? '<span class="notif-unread-badge">' + __("notif.badge") + "</span>" : "") + "</div>").join("")) +
    "</div></div></div>";
}

