/* mine.js */

function renderMine(mode) {
  const owned = ownedProducts();
  const settings = state.cache.settings;

  return `
    <section class="section-title">
      <h3>${__("mine.profile")}</h3>
      <button type="button" data-action="toggle-edit-profile">
        ${state.editingProfile ? __("mine.done") : __("mine.edit")}
      </button>
    </section>
    <article class="card profile-card">
      ${state.editingProfile
        ? `
        <div style="padding:4px 0">
          <label style="display:block;font-size:12px;color:var(--muted);margin-bottom:6px">${__("mine.nickname")}</label>
          <div style="display:flex;gap:8px">
            <input class="auth-input" id="profile-name" type="text" value="${state.auth ? h(state.auth.display_name || state.auth.username) : ""}" maxlength="20" style="padding:0 14px;height:42px">
            <button class="primary-button" data-action="save-profile" style="flex-shrink:0">${__("mine.save")}</button>
          </div>
        </div>
        `
        : `
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
          <div style="width:56px;height:56px;border-radius:50%;overflow:hidden;flex-shrink:0;background:var(--soft);display:grid;place-items:center;font-size:24px;border:2px solid var(--accent);cursor:pointer" data-action="upload-avatar" title="点击更换头像">
            ${state.auth && state.auth.avatar_url ? `<img src="${API_BASE}${h(state.auth.avatar_url)}" alt="头像" style="width:100%;height:100%;object-fit:cover" onerror="this.style.display='none';this.nextSibling.style.display=''">` : `<span style="color:var(--accent)">${h((state.auth ? state.auth.display_name || state.auth.username : "?")[0])}</span>`}
          </div>
          <div style="flex:1;min-width:0">
            <input type="file" id="avatar-input" accept="image/jpeg,image/png,image/gif,image/webp" data-action="avatar-file-selected" style="display:none">
            <strong style="display:block;font-size:17px">${state.auth ? h(state.auth.display_name || state.auth.username) : "?"}</strong>
            <span style="font-size:12px;color:var(--muted)">${state.auth ? state.auth.email : ""}</span>
          </div>
        </div>
        <div class="profile-pair">
          <div class="person">
            <small>${__("mine.me")}</small>
            <strong>${state.auth ? h(state.auth.display_name || state.auth.username) : "?"}</strong>
          </div>
          <div class="person">
            ${state.partnerStatus === "bound" && state.cache.partner ? `
              <small>${__("mine.partner")}</small>
              <strong>${h(state.cache.partner.display_name) || h(state.cache.partner.partner_name)}</strong>
            ` : state.partnerStatus === "inviting" ? `
              <small>${__("select.waiting")}</small>
              <strong style="color:var(--muted);font-size:14px;font-weight:400;">...</strong>
            ` : `
              <small>${__("mine.partner")}</small>
              <strong style="color:var(--muted);font-size:14px;font-weight:400;">---</strong>
            `}
          </div>
        </div>
        ${state.cache.partner && state.partnerStatus === "bound" ? `
        <div style="margin-top:8px;padding:8px;border-radius:8px;background:var(--soft);font-size:12px;color:var(--muted);text-align:center">
          ${state.cache.partnership ? (modes[state.cache.partnership.mode] ? modes[state.cache.partnership.mode].label : mode.label) : mode.label} · 从 ${state.cache.partner.joined_at ? new Date(state.cache.partner.joined_at).toLocaleDateString() : "..."} 开始
        </div>` : state.partnerStatus === "inviting" ? `
        <div style="margin-top:8px;padding:8px;border-radius:8px;background:#fff8e0;font-size:12px;color:#b8860b;text-align:center">
          邀请已发送，等待搭档加入...
        </div>` : ""}
        `
      }
    </article>

    <section class="section-title">
      <h3>${__("mine.purchased")}</h3>
      <button type="button" data-action="tab" data-tab="discover">${__("mine.goShop")}</button>
    </section>
    ${owned.length
      ? `
      <div class="owned-list">
        ${owned
          .map(
            (item) => `
          <article class="card owned-card">
            <div>
              <strong>${item.title}</strong>
              <span>${item.tag} · ¥${item.price}</span>
            </div>
            <span class="owned-state">${state.cache.activeDress === item.id ? __("discover.inUse") : __("discover.owned")}</span>
          </article>
        `
          )
          .join("")}
      </div>
    `
      : `
      <article class="card empty-state">
        <div class="empty-icon">✦</div>
        <strong>${__("mine.noPurchases")}</strong>
        <span>${__("mine.noPurchasesDesc")}</span>
      </article>
    `}

    <section class="section-title">
      <h3>${__("achieve.title")}</h3>
      <span>${state.cache.achievementDefs ? state.cache.achievementDefs.filter(a => a.earned).length + "/" + state.cache.achievementDefs.length : "..."}</span>
    </section>
    ${state.cache.achievementDefs ? `
    <div class="achievement-grid">
      ${state.cache.achievementDefs.map(a => `
        <div class="card" style="padding:12px;text-align:center;${a.earned ? `border-color:var(--accent);background:var(--soft)` : `opacity:0.5`}">
          <div style="font-size:24px;margin-bottom:4px">${a.earned ? ["star","moon","heart","sun","bell","users"][["first_week","moonwalker","bond","early_bird","cheerleader","double_trouble"].indexOf(a.id)] : "❓"}</div>
          <strong style="display:block;font-size:12px;margin-bottom:2px">${a.name}</strong>
          <span style="font-size:10px;color:var(--muted)">${a.description}</span>
        </div>
      `).join("")}
    </div>
    ` : `
    <article class="card empty-state">
      <strong>${__("achieve.title")}</strong>
      <span>...</span>
    </article>
    `}

    <section class="section-title">
      <h3>${__("mine.settings")}</h3>
      <button type="button" data-action="back-select">${__("mine.reselect")}</button>
    </section>
    <div class="setting-list">
      <article class="card setting-row">
        <span>${__("mine.dailyReminder")}</span>
        <button class="switch${settings.dailyReminder ? " is-on" : ""}" type="button" data-action="toggle-setting" data-setting="dailyReminder" role="switch" aria-checked="${settings.dailyReminder}" aria-label="每日提醒开关">
          <span class="switch-knob"></span>
        </button>
      </article>
      <article class="card setting-row">
        <span>${__("mine.partnerHelp")}</span>
        <button class="switch${settings.partnerHelp ? " is-on" : ""}" type="button" data-action="toggle-setting" data-setting="partnerHelp" role="switch" aria-checked="${settings.partnerHelp}" aria-label="搭档互助开关">
          <span class="switch-knob"></span>
        </button>
      </article>
      <article class="card setting-row">
        <span>${__("mine.themeFollow")}</span>
        <button class="switch${settings.themeFollow ? " is-on" : ""}" type="button" data-action="toggle-setting" data-setting="themeFollow" role="switch" aria-checked="${settings.themeFollow}" aria-label="主题跟随关系开关">
          <span class="switch-knob"></span>
        </button>
      </article>
      <article class="card setting-row">
        <span>${__("mine.darkMode")}</span>
        <button class="switch${state.cache.settings.darkMode ? " is-on" : ""}" type="button" data-action="toggle-dark-mode" role="switch" aria-checked="${state.cache.settings.darkMode}" aria-label="深色模式开关">
          <span class="switch-knob"></span>
        </button>
      </article>
    </div>

    <section class="section-title">
      <h3>${__("notif.title")}</h3>
      <span>${typeof Notification !== "undefined" && Notification.permission === "granted" ? "已开启" : "未开启"}</span>
    </section>
    <button class="card setting-row" type="button" data-action="enable-notifications" style="cursor:pointer;width:100%;padding:14px;border:1px solid var(--line);border-radius:8px;background:transparent;font-size:14px;display:flex;justify-content:space-between;align-items:center">
      <span>🔔 ${__("notif.title")}</span>
      <span style="font-size:12px;color:var(--accent)">${typeof Notification !== "undefined" && Notification.permission === "granted" ? "✅" : __("auth.register")}</span>
    </button>

    <section class="section-title">
      <h3>${__("mine.account")}</h3>
      <span>${state.auth ? h(state.auth.display_name || state.auth.username) : ""}</span>
    </section>

    <section class="section-title">
      <h3>${__("mine.language")}</h3>
    </section>
    <div class="setting-list">
      <article class="card setting-row">
        <span>${__("lang.zhCN")}</span>
        <button class="switch${typeof i18n !== "undefined" && i18n.getLang() === "zh-CN" ? " is-on" : ""}" type="button" data-action="toggle-lang" data-lang="zh-CN" role="switch" aria-checked="${typeof i18n !== "undefined" && i18n.getLang() === "zh-CN"}" aria-label="切换到中文">
          <span class="switch-knob"></span>
        </button>
      </article>
      <article class="card setting-row">
        <span>${__("lang.en")}</span>
        <button class="switch${typeof i18n !== "undefined" && i18n.getLang() === "en" ? " is-on" : ""}" type="button" data-action="toggle-lang" data-lang="en" role="switch" aria-checked="${typeof i18n !== "undefined" && i18n.getLang() === "en"}" aria-label="Switch to English">
          <span class="switch-knob"></span>
        </button>
      </article>
    </div>

    <button class="card logout-btn" type="button" data-action="logout">
      <span class="logout-icon">${icon("back")}</span>
      <span>${__("auth.logout")}</span>
    </button>
  `;
}

// ============================================================
// 渲染 —— 通知面板
// ============================================================