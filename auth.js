/* auth.js */

function renderLogin() {
  return `
    <section class="screen" style="background:transparent">
      <div class="auth-backdrop">
        <div class="auth-blob auth-blob--1"></div>
        <div class="auth-blob auth-blob--2"></div>
        <div class="auth-blob auth-blob--3"></div>
      </div>
      <div class="auth-container">
        <div class="auth-card">
          <div class="auth-brand">
            <div class="auth-brand-icon">✦</div>
            <span class="brand-kicker">${__("app.name")}</span>
            <h1>${__("auth.welcome")}</h1>
            <p>${__("auth.subtitle")}</p>
          </div>
          ${state.authError ? `<div class="auth-error">${h(state.authError)}</div>` : ""}
          <div class="auth-form">
            <div class="auth-input-wrap">
              <span class="input-icon">${icon("user")}</span>
              <input class="auth-input" id="login-email" type="email" placeholder="${__("auth.email")}" autocomplete="email" value="">
            </div>
            <div class="auth-input-wrap">
              <span class="input-icon">${icon("bolt")}</span>
              <input class="auth-input" id="login-password" type="password" placeholder="${__("auth.password")}" autocomplete="current-password" value="">
            </div>
            <button class="auth-submit" data-action="login" ${state.loading ? "disabled" : ""}>
              ${state.loading ? __("auth.loggingIn") : __("auth.login")}
            </button>
          </div>
          <p class="auth-switch">
            ${__("auth.noAccount")}
            <button class="auth-link" data-action="show-register">${__("auth.register")}</button>
          </p>
          <p style="text-align:center;margin-top:8px">
            <button class="auth-link" data-action="show-reset-password" style="font-size:12px">${__("auth.forgotPassword")}</button>
          </p>
        </div>
      </div>
    </section>
  `;
}

// ============================================================
// 渲染 —— 密码重置
// ============================================================
function renderResetPassword() {
  return `
    <section class="screen" style="background:transparent">
      <div class="auth-backdrop">
        <div class="auth-blob auth-blob--1"></div>
        <div class="auth-blob auth-blob--2"></div>
        <div class="auth-blob auth-blob--3"></div>
      </div>
      <div class="auth-container">
        <div class="auth-card">
          <div class="auth-brand">
            <div class="auth-brand-icon">✦</div>
            <span class="brand-kicker">${__("app.name")}</span>
            <h1>${__("auth.resetPassword")}</h1>
            <p>${state._resetStep === "done" ? "" : ""}</p>
          </div>
          ${state.authError ? `<div class="auth-error">${h(state.authError)}</div>` : ""}
          <div class="auth-form">
            ${state._resetStep === "done" ? `
              <p style="text-align:center;color:var(--accent);font-weight:700">${__("auth.resetSuccess")}</p>
              <button class="auth-submit" data-action="show-login">${__("auth.backToLogin")}</button>
            ` : state._resetToken ? `
              <div class="auth-input-wrap">
                <span class="input-icon">${icon("bolt")}</span>
                <input class="auth-input" id="reset-new-password" type="password" placeholder="${__("auth.newPassword")}" autocomplete="new-password" value="">
              </div>
              <button class="auth-submit" data-action="do-reset-password" ${state.loading ? "disabled" : ""}>
                ${state.loading ? "..." : __("auth.resetPassword")}
              </button>
            ` : `
              <div class="auth-input-wrap">
                <span class="input-icon">${icon("user")}</span>
                <input class="auth-input" id="reset-email" type="email" placeholder="${__("auth.email")}" autocomplete="email" value="">
              </div>
              <button class="auth-submit" data-action="send-reset-token" ${state.loading ? "disabled" : ""}>
                ${state.loading ? "..." : __("auth.resetPassword")}
              </button>
            `}
          </div>
          <p class="auth-switch">
            <button class="auth-link" data-action="show-login">${__("auth.backToLogin")}</button>
          </p>
        </div>
      </div>
    </section>
  `;
}

// ============================================================
// 渲染 —— 注册页
// ============================================================
function renderRegister() {
  return `
    <section class="screen" style="background:transparent">
      <div class="auth-backdrop">
        <div class="auth-blob auth-blob--1"></div>
        <div class="auth-blob auth-blob--2"></div>
        <div class="auth-blob auth-blob--3"></div>
      </div>
      <div class="auth-container">
        <div class="auth-card">
          <div class="auth-brand">
            <div class="auth-brand-icon">✦</div>
            <span class="brand-kicker">${__("app.name")}</span>
            <h1>${__("auth.createAccount")}</h1>
            <p>${__("auth.registerSubtitle")}</p>
          </div>
          ${state.authError ? `<div class="auth-error">${h(state.authError)}</div>` : ""}
          <div class="auth-form">
            <div class="auth-input-wrap">
              <span class="input-icon">${icon("user")}</span>
              <input class="auth-input" id="register-username" type="text" placeholder="${__("auth.username")}" autocomplete="username" value="">
            </div>
            <div class="auth-input-wrap">
              <span class="input-icon">${icon("heart")}</span>
              <input class="auth-input" id="register-email" type="email" placeholder="${__("auth.email")}" autocomplete="email" value="">
            </div>
            <div class="auth-input-wrap">
              <span class="input-icon">${icon("bolt")}</span>
              <input class="auth-input" id="register-password" type="password" placeholder="${__("auth.passwordHint")}" autocomplete="new-password" value="">
            </div>
            <button class="auth-submit" data-action="register" ${state.loading ? "disabled" : ""}>
              ${state.loading ? __("auth.registering") : __("auth.register")}
            </button>
          </div>
          <p class="auth-switch">
            ${__("auth.hasAccount")}
            <button class="auth-link" data-action="show-login">${__("auth.login")}</button>
          </p>
        </div>
      </div>
    </section>
  `;
}

// ============================================================
// 渲染 —— 加载覆盖层
// ============================================================
function renderLoadingOverlay() {
  return `
    <section class="screen">
      <div class="loading-overlay">
        <div class="loading-spinner"></div>
        <span>${state.loadingLabel || "..."}</span>
      </div>
    </section>
  `;
}

// ============================================================
// 渲染 —— 骨架屏
// ============================================================
function renderSkeleton() {
  return `
    <div class="skeleton-hero skeleton"></div>
    <div class="skeleton-line skeleton"></div>
    <div class="skeleton-card skeleton"></div>
    <div class="skeleton-card skeleton"></div>
    <div class="skeleton-line skeleton" style="width:40%"></div>
  `;
}

// ============================================================
// 渲染 —— 邀请码展示（创建邀请后等待搭档加入）
// ============================================================
function renderInviteCode() {
  const mode = state.mode ? modes[state.mode] : null;
  const code = state.inviteCode || "......";
  return `
    <section class="screen">
      <div class="invite-screen">
        <div class="invite-header">
          <button class="icon-button" type="button" data-action="back-select" title="返回" aria-label="返回">
            ${icon("back")}
          </button>
        </div>
        <div class="invite-body">
          <div class="invite-icon">✦</div>
          <h2>${__("select.inviteTitle")}</h2>
          <p class="invite-desc">${__("select.inviteDesc", { partner: mode ? mode.label : __("mine.partner") })}</p>

          <div class="invite-code-box">
            <span class="invite-code-text">${code}</span>
          </div>

          <button class="invite-copy-btn" data-action="copy-code">
            ${__("select.copyInvite")}
          </button>

          <div class="invite-status-area">
            <div class="invite-spinner"></div>
            <span>${__("select.waiting")}</span>
          </div>

          <button class="auth-link" data-action="check-partnership" style="font-size:13px">
            ${__("select.checkStatus")}
          </button>
        </div>
      </div>
    </section>
  `;
}

// ============================================================
// 渲染 —— 输入邀请码（受邀方）
// ============================================================
function renderJoinInput() {
  return `
    <section class="screen">
      <div class="invite-screen">
        <div class="invite-header">
          <button class="icon-button" type="button" data-action="back-select" title="返回" aria-label="返回">
            ${icon("back")}
          </button>
        </div>
        <div class="invite-body">
          <div class="invite-icon">✦</div>
          <h2>${__("select.joinTitle")}</h2>
          <p class="invite-desc">${__("select.joinDesc")}</p>

          ${state.authError ? `<div class="auth-error">${h(state.authError)}</div>` : ""}

          <div class="auth-form">
            <div class="auth-input-wrap">
              <span class="input-icon">${icon("heart")}</span>
              <input class="auth-input" id="join-code" type="text" placeholder="${__("auth.inviteCodePlaceholder")}" maxlength="8" value="" style="text-transform:uppercase;letter-spacing:2px;font-weight:700">
            </div>
            <button class="auth-submit" data-action="join" ${state.loading ? "disabled" : ""}>
              ${state.loading ? __("select.joining") : __("select.joinBtn")}
            </button>
          </div>
        </div>
      </div>
    </section>
  `;
}

// ============================================================
// 渲染 —— 关系选择页
// ============================================================
function renderSelect() {
  return `
    <section class="screen">
      <header class="select-top">
        <div class="brand">
          <span class="brand-kicker">${__("app.name")}</span>
          <h1>${__("select.title")}</h1>
          <p>${__("select.subtitle")}</p>
        </div>
        <button class="icon-button" type="button" data-action="logout" title="${__("auth.logout")}" aria-label="${__("auth.logout")}" style="flex-shrink:0;transform:rotate(180deg)">
          ${icon("back")}
        </button>
      </header>
      <div class="screen-scroll">
        <div class="relation-list">
          ${modeOrder.map((key) => renderRelationCard(key)).join("")}
        </div>
        <div class="select-note">
          <span class="note-pill">共同打卡</span>
          <span class="note-pill">互相提醒</span>
          <span class="note-pill">关系主题</span>
        </div>
        <p style="text-align:center;margin-top:20px">
          <button class="auth-link" data-action="show-join">${__("select.join")}</button>
        </p>
      </div>
    </section>
  `;
}