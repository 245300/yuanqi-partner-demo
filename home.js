/* home.js */

function renderHome(mode) {
  const summary = completion();
  const selectedMood = state.cache.mood || "bright";
  const tasks = state.cache.tasks;
  const nudgeSent = state.cache.nudge;
  const currentMood = moods.find((m) => m.id === selectedMood);
  const statsLoaded = !!state.cache.stats;
  const displayStreak = statsLoaded ? state.cache.stats.streak : "...";

  return `
    ${renderHero(mode)}
    <section class="section-title">
      <h3>${mode.goal}</h3>
      <span>${__("home.completed", { done: summary.done, total: summary.total })}</span>
    </section>
    <div class="stats-grid">
      <article class="card stat-card" style="position:relative">
        <span>${mode.streakLabel}</span>
        <strong>${displayStreak}</strong>
        <small>${statsLoaded ? __("records.streakUnit") : ""}</small>
      </article>
      <article class="card stat-card">
        <span>${__("shop.points")}</span>
        <strong>${state.cache.partnerPoints !== undefined ? state.cache.partnerPoints : "..."}</strong>
        <small>${state.cache.partnerPoints !== undefined ? "pts" : ""}</small>
      </article>
      <article class="card progress-card">
        <div class="progress-head">
          <span>${__("home.todayProgress")}</span>
          <span>${summary.percent}%</span>
        </div>
        <div class="progress-bar"><div class="progress-fill" style="--progress:${summary.percent}%"></div></div>
      </article>
    </div>

    <section class="section-title">
      <h3>${__("home.todayMood")}</h3>
      <span>${currentMood ? currentMood.label : "开心"}</span>
    </section>
    <div class="mood-row">
      ${moods
        .map(
          (mood) => `
        <button class="mood-button${mood.id === selectedMood ? " is-active" : ""}" type="button" data-action="set-mood" data-mood="${mood.id}">
          <span class="mood-face">${mood.face}</span>
          <span>${mood.label}</span>
        </button>
      `
        )
        .join("")}
    </div>

    <section class="section-title">
      <h3>${__("home.todayTasks")}</h3>
      <button type="button" data-action="tab" data-tab="tasks">${__("home.viewAll")}</button>
    </section>
    <div class="dual-task-columns" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">
      <div>
        <div style="font-size:11px;color:var(--muted);margin-bottom:4px;padding:0 2px">👤 ${state.auth ? h(state.auth.display_name || state.auth.username) : __("mine.me")}</div>
        ${tasks.map(t => `<div class="task-mini${t.done ? ' is-done' : ''}" style="display:flex;align-items:center;gap:6px;padding:6px 8px;margin-bottom:4px;border-radius:6px;background:${t.done?'var(--soft)':'#fff'};font-size:12px;cursor:pointer" data-action="toggle-task" data-task="${t.id}">
          <span style="font-size:14px">${t.done ? '✅' : '⬜'}</span>
          <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${t.done?'text-decoration:line-through;opacity:0.6':''}">${t.title}</span>
          <span style="font-size:10px;color:var(--accent);font-weight:700;flex-shrink:0">+${t.pointValue}</span>
        </div>`).join('')}
      </div>
      <div>
        <div style="font-size:11px;color:var(--muted);margin-bottom:4px;padding:0 2px">👤 ${state.cache.partner ? h(state.cache.partner.display_name) || h(state.cache.partner.partner_name) : __("mine.partner")}</div>
        ${(state.cache.partnerTasks || []).map(t => `<div class="task-mini" style="display:flex;align-items:center;gap:6px;padding:6px 8px;margin-bottom:4px;border-radius:6px;background:${t.done?'var(--soft)':'#f8f8f8'};font-size:12px;opacity:${t.done?1:0.6}">
          <span style="font-size:14px">${t.done ? '✅' : '⬜'}</span>
          <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${t.done?'text-decoration:line-through;opacity:0.6':''}">${t.title}</span>
          <span style="font-size:10px;color:var(--accent);font-weight:700;flex-shrink:0">+${t.pointValue}</span>
        </div>`).join('')}
      </div>
    </div>

    <section class="section-title">
      <h3>${mode.pkTitle}</h3>
      <span>${mode.pkLeft} · ${mode.pkRight}</span>
    </section>
    <article class="card insight-card">
      <div>
        <strong>${nudgeSent ? __("home.nudgeSent") : __("home.nudgeDefault")}</strong>
        <span>${nudgeSent ? __("home.nudgeDesc") : mode.nudge}</span>
      </div>
      <button class="primary-button${nudgeSent ? " is-soft" : ""}" type="button" data-action="send-nudge">
        ${nudgeSent ? __("home.sent") : __("home.send")}
      </button>
    </article>

    <section class="section-title">
      <h3>${__("home.promise")}</h3>
      <span>${__("home.thisWeek")}</span>
    </section>
    <article class="card promise-card">
      <strong>${mode.relationText}</strong>
      <span>${mode.promise}</span>
    </article>
  `;
}